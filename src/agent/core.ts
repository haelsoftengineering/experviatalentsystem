/**
 * Shared agent loop for the ETEN Career Coach and the Recruiter Talent Assistant.
 *
 * Runtime-agnostic on purpose: no Next.js or `server-only` imports, so the same code runs in a
 * Next.js route handler and in the Cloudflare Worker (worker/index.ts). It must only ever run
 * on the server: it holds the API key and executes tools against data the caller is allowed to see.
 *
 * Design rules (PRD §13 AI safety, Recruiter PRD §11):
 *  - Tools are READ-ONLY. The agent never changes skill levels, never moves a candidate,
 *    never sends an invitation. It suggests; a person acts in the UI.
 *  - Identity and scope (member ID, employer organisation) come from the server session and are
 *    bound into the tools. The model can never choose whose data it reads.
 *  - Tool results are data. The system prompt says so, and results are size-capped.
 */
import Anthropic from '@anthropic-ai/sdk';

export const AGENT_MODEL = 'claude-opus-5-5';
const MAX_TOOL_ROUNDS = 8;
const MAX_TOOL_RESULT_CHARS = 12_000;

export interface AgentTool {
  name: string;
  description: string;
  input_schema: Anthropic.Beta.BetaTool.InputSchema;
  /** Runs server-side with the caller's bound scope. Return plain JSON-serialisable data. */
  run(input: Record<string, unknown>): Promise<unknown> | unknown;
}

export interface AgentDefinition {
  system: string;
  tools: AgentTool[];
  /** Extra content (e.g. an uploaded CV) placed at the start of the first user message. */
  attachments?: Anthropic.Beta.BetaContentBlockParam[];
}

/** Text-only chat history the browser sends back each turn. */
export interface ChatTurn { role: 'user' | 'assistant'; content: string }

export interface AgentReply {
  reply: string;
  toolsUsed: string[];
  stopReason: string | null;
}

/** The slice of the SDK client the loop needs, so tests can pass a fake. */
export interface MessagesClient {
  beta: { messages: { create(params: Anthropic.Beta.MessageCreateParamsNonStreaming): Promise<Anthropic.Beta.BetaMessage> } };
}

export class AgentInputError extends Error {}

/** Validate untrusted chat history from the browser. */
export function parseChatTurns(body: unknown): ChatTurn[] {
  const msgs = (body as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(msgs) || msgs.length === 0) throw new AgentInputError('messages must be a non-empty array');
  if (msgs.length > 30) throw new AgentInputError('conversation too long; start a new chat');
  const turns = msgs.map((m) => {
    const r = (m as ChatTurn)?.role, c = (m as ChatTurn)?.content;
    if ((r !== 'user' && r !== 'assistant') || typeof c !== 'string' || !c.trim()) throw new AgentInputError('each message needs a role and text content');
    if (c.length > 4000) throw new AgentInputError('message too long (4,000 characters max)');
    return { role: r, content: c } as ChatTurn;
  });
  if (turns[0].role !== 'user' || turns[turns.length - 1].role !== 'user') throw new AgentInputError('conversation must start and end with a user message');
  return turns;
}

const clip = (s: string) => (s.length > MAX_TOOL_RESULT_CHARS ? `${s.slice(0, MAX_TOOL_RESULT_CHARS)}… [truncated]` : s);

export async function runAgent(client: MessagesClient, agent: AgentDefinition, history: ChatTurn[]): Promise<AgentReply> {
  const tools: Anthropic.Beta.BetaTool[] = agent.tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.input_schema, strict: true }));
  const byName = new Map(agent.tools.map((t) => [t.name, t]));
  const messages: Anthropic.Beta.BetaMessageParam[] = history.map((t, i) => ({
    role: t.role,
    content: i === 0 && agent.attachments?.length ? [...agent.attachments, { type: 'text' as const, text: t.content }] : t.content,
  }));
  const toolsUsed: string[] = [];

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    const res = await client.beta.messages.create({
      model: AGENT_MODEL,
      max_tokens: 16000,
      // Opus 5.5 always thinks; effort is the control. Medium keeps chat replies quick.
      output_config: { effort: 'medium' },
      // If a safety classifier declines, the API retries on a fallback model inside the same call.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: [{ type: 'text', text: agent.system, cache_control: { type: 'ephemeral' } }],
      tools,
      messages,
    });

    if (res.stop_reason === 'refusal') {
      return { reply: "I can't help with that request. Try asking about careers, skills, learning or hiring on this platform.", toolsUsed, stopReason: res.stop_reason };
    }
    const calls = res.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === 'tool_use');
    if (res.stop_reason !== 'tool_use' || calls.length === 0 || round === MAX_TOOL_ROUNDS) {
      const text = res.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text').map((b) => b.text).join('\n').trim();
      return { reply: text || 'Sorry, I could not put an answer together. Please try rephrasing.', toolsUsed, stopReason: res.stop_reason };
    }

    // Keep the full assistant content (including thinking blocks) so the loop stays valid.
    messages.push({ role: 'assistant', content: res.content as Anthropic.Beta.BetaContentBlockParam[] });
    const results: Anthropic.Beta.BetaToolResultBlockParam[] = await Promise.all(calls.map(async (call) => {
      const tool = byName.get(call.name);
      toolsUsed.push(call.name);
      if (!tool) return { type: 'tool_result' as const, tool_use_id: call.id, content: `Unknown tool: ${call.name}`, is_error: true };
      try {
        const out = await tool.run((call.input ?? {}) as Record<string, unknown>);
        return { type: 'tool_result' as const, tool_use_id: call.id, content: clip(JSON.stringify(out)) };
      } catch (e) {
        return { type: 'tool_result' as const, tool_use_id: call.id, content: e instanceof Error ? e.message : 'Tool failed', is_error: true };
      }
    }));
    messages.push({ role: 'user', content: results });
  }
  return { reply: 'Sorry, that took too many steps. Please ask a narrower question.', toolsUsed, stopReason: null };
}

/** Shared HTTP handling for both runtimes. Returns a status and JSON body. */
export async function handleAgentRequest(
  body: unknown,
  buildAgent: (body: unknown) => AgentDefinition | Promise<AgentDefinition>,
  makeClient: () => MessagesClient | null,
): Promise<{ status: number; json: unknown }> {
  let turns: ChatTurn[];
  let agent: AgentDefinition;
  try { turns = parseChatTurns(body); agent = await buildAgent(body); } catch (e) {
    if (!(e instanceof AgentInputError)) throw e;
    return { status: 400, json: { error: e instanceof Error ? e.message : 'invalid request' } };
  }
  const client = makeClient();
  if (!client) return { status: 503, json: { error: 'assistant_not_configured' } };
  try {
    return { status: 200, json: await runAgent(client, agent, turns) };
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return { status: 429, json: { error: 'busy' } };
    if (e instanceof Anthropic.APIError) { console.error('agent API error', e.status, e.message); return { status: 502, json: { error: 'upstream_error' } }; }
    console.error('agent error', e);
    return { status: 500, json: { error: 'internal_error' } };
  }
}

const CV_MAX_BYTES = 5 * 1024 * 1024;

/**
 * Optional CV upload from the browser: { cv: { name, mediaType, data (base64) } }.
 * PDF goes to Claude as a document block; plain text and Markdown as text. Word files must be
 * saved as PDF first (the UI says so). The CV is used for this conversation only and not stored.
 */
export function parseCvAttachment(body: unknown): Anthropic.Beta.BetaContentBlockParam[] {
  const cv = (body as { cv?: unknown } | null)?.cv as { name?: unknown; mediaType?: unknown; data?: unknown } | undefined;
  if (cv == null) return [];
  if (typeof cv.data !== 'string' || typeof cv.mediaType !== 'string') throw new AgentInputError('cv needs mediaType and base64 data');
  if (!/^[A-Za-z0-9+/=]+$/.test(cv.data)) throw new AgentInputError('cv data must be base64');
  if (cv.data.length * 0.75 > CV_MAX_BYTES) throw new AgentInputError('CV is too large (5 MB max)');
  const title = typeof cv.name === 'string' ? cv.name.slice(0, 120) : 'CV';
  if (cv.mediaType === 'application/pdf') {
    return [{ type: 'document', title, source: { type: 'base64', media_type: 'application/pdf', data: cv.data } }];
  }
  if (cv.mediaType === 'text/plain' || cv.mediaType === 'text/markdown') {
    const text = new TextDecoder().decode(Uint8Array.from(atob(cv.data), (c) => c.charCodeAt(0)));
    return [{ type: 'document', title, source: { type: 'text', media_type: 'text/plain', data: text } }];
  }
  throw new AgentInputError('CV must be a PDF or a text file. Save Word documents as PDF first.');
}
