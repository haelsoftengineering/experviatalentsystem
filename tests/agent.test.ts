import { describe, expect, it } from 'vitest';
import type Anthropic from '@anthropic-ai/sdk';
import { AgentInputError, AGENT_MODEL, parseChatTurns, parseCvAttachment, runAgent, type MessagesClient } from '@/agent/core';
import { talentAssistantTools } from '@/agent/talentAssistant';
import { careerCoachTools } from '@/agent/careerCoach';
import { signEvidence, verifyEvidence, type GithubEvidence } from '@/agent/github';
import { DEMO_EMPLOYER, DEMO_MEMBER_ID, sampleRecruiterData, skillName } from '@/agent/sampleData';
import { demoServices } from '@/server/demoServices';
import type { Principal } from '@/domain/recruiter/permissions';

const tool = <T extends { name: string }>(tools: T[], name: string) => {
  const t = tools.find((x) => x.name === name);
  if (!t) throw new Error(`missing tool ${name}`);
  return t;
};

describe('chat input validation', () => {
  it('accepts a normal conversation and rejects bad shapes', () => {
    expect(parseChatTurns({ messages: [{ role: 'user', content: 'hi' }] })).toHaveLength(1);
    expect(() => parseChatTurns({ messages: [] })).toThrow(AgentInputError);
    expect(() => parseChatTurns({ messages: [{ role: 'system', content: 'x' }] })).toThrow(AgentInputError);
    expect(() => parseChatTurns({ messages: [{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }] })).toThrow(/end with a user/);
    expect(() => parseChatTurns({ messages: [{ role: 'user', content: 'x'.repeat(4001) }] })).toThrow(/too long/);
  });
  it('turns a PDF CV into a document block and refuses Word files', () => {
    const [block] = parseCvAttachment({ cv: { name: 'cv.pdf', mediaType: 'application/pdf', data: 'JVBERi0x' } });
    expect(block.type).toBe('document');
    expect(parseCvAttachment({})).toEqual([]);
    expect(() => parseCvAttachment({ cv: { name: 'cv.docx', mediaType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', data: 'UEsDBA==' } })).toThrow(/PDF/);
  });
});

describe('Recruiter Talent Assistant privacy', () => {
  const tools = talentAssistantTools(DEMO_EMPLOYER, sampleRecruiterData, skillName);

  it('talent search returns only opted-in candidates', async () => {
    const out = await tool(tools, 'search_talent').run({ vacancy_id: 'v-cloud-eng' }) as { candidates: { candidateId: string }[] };
    const ids = out.candidates.map((c) => c.candidateId);
    expect(ids).not.toContain('ETEN-003150'); // paused
    expect(ids).not.toContain('EXT-000118'); // never opted in
    expect(ids).not.toContain(DEMO_MEMBER_ID); // ETEN membership is not consent
    expect(ids).toContain('ETEN-002291');
  });

  it('shows GitHub only for candidates who switched sharing on', async () => {
    const out = await tool(tools, 'search_talent').run({ vacancy_id: 'v-cloud-eng' }) as { candidates: { candidateId: string; github: unknown }[] };
    const gh = (id: string) => out.candidates.find((c) => c.candidateId === id)?.github;
    expect(gh('ETEN-002291')).toBeTruthy();
    expect(gh('ETEN-000944')).toBeNull(); // connected GitHub but did not share it
  });

  it('cannot read another organisation\'s vacancy', async () => {
    await expect(Promise.resolve().then(() => tool(tools, 'get_vacancy').run({ vacancy_id: 'v-soc' }))).rejects.toThrow(/No vacancy/);
    const listed = await tool(tools, 'list_my_vacancies').run({}) as { id: string }[];
    expect(listed.every((v) => sampleRecruiterData.vacancies.find((x) => x.id === v.id)?.organisationId === 'org-lumen')).toBe(true);
  });

  it('only gives search and pipeline tools to roles allowed to use them', () => {
    const hm: Principal = { userId: 'u-x', role: 'hiring_manager', organisationIds: ['org-lumen'] };
    const names = talentAssistantTools(hm, sampleRecruiterData, skillName).map((t) => t.name);
    expect(names).not.toContain('search_talent');
    expect(names).toContain('get_pipeline');
    const iv: Principal = { userId: 'u-y', role: 'interviewer', organisationIds: ['org-lumen'] };
    expect(talentAssistantTools(iv, sampleRecruiterData, skillName).map((t) => t.name)).not.toContain('get_pipeline');
  });
});

describe('Career Coach scope', () => {
  const tools = careerCoachTools({ services: demoServices, memberId: DEMO_MEMBER_ID, github: null, today: '2026-12-15' });

  it('never exposes mentorship feedback', async () => {
    const all = await Promise.all(tools.map(async (t) => JSON.stringify(await t.run(t.name === 'get_skill_gap' || t.name === 'get_role' ? { role_id: 'cloud-engineer' } : t.name === 'find_learning' ? { skill_id: 'iac' } : { query: '' }))));
    expect(all.join(' ')).not.toContain('Prioritise IaC depth');
  });

  it('keeps provenance honest in the gap view', async () => {
    const gap = await tool(tools, 'get_skill_gap').run({ role_id: 'cloud-engineer' }) as { rows: { status: string; provenance: string | null }[] };
    for (const r of gap.rows.filter((x) => x.status === 'met_verified')) expect(['Assessed', 'Evidence-validated']).toContain(r.provenance);
  });

  it('rejects ids that are not ids', async () => {
    await expect(Promise.resolve().then(() => tool(tools, 'get_role').run({ role_id: '../../etc' }))).rejects.toThrow();
  });
});

describe('GitHub evidence signing', () => {
  const cfg = { clientId: 'id', clientSecret: 'secret' };
  const ev: GithubEvidence = { login: 'a', profileUrl: 'https://github.com/a', publicRepos: 1, followers: 0, accountCreated: '2020-01-01', languages: [], topRepos: [], fetchedAt: '2026-12-16', status: 'not_reviewed' };
  it('round-trips and rejects tampering', async () => {
    const signed = await signEvidence(cfg, ev);
    expect(await verifyEvidence(cfg, signed)).toEqual(ev);
    const forged = Buffer.from(JSON.stringify({ ...ev, login: 'someone-else' })).toString('base64url') + '.' + signed.split('.')[1];
    expect(await verifyEvidence(cfg, forged)).toBeNull();
    expect(await verifyEvidence({ ...cfg, clientSecret: 'other' }, signed)).toBeNull();
    expect(await verifyEvidence(null, signed)).toBeNull();
  });
});

describe('agent loop', () => {
  it('runs a tool and returns the final text', async () => {
    const calls: Anthropic.Beta.MessageCreateParamsNonStreaming[] = [];
    const replies: Partial<Anthropic.Beta.BetaMessage>[] = [
      { stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't1', name: 'list_my_vacancies', input: {} } as Anthropic.Beta.BetaToolUseBlock] },
      { stop_reason: 'end_turn', content: [{ type: 'text', text: 'You have 3 open roles.', citations: null } as Anthropic.Beta.BetaTextBlock] },
    ];
    const client: MessagesClient = { beta: { messages: { create: async (p) => { calls.push(structuredClone(p)); return replies.shift() as Anthropic.Beta.BetaMessage; } } } };
    const out = await runAgent(client, { system: 's', tools: talentAssistantTools(DEMO_EMPLOYER, sampleRecruiterData, skillName) }, [{ role: 'user', content: 'What roles do we have?' }]);
    expect(out.reply).toBe('You have 3 open roles.');
    expect(out.toolsUsed).toEqual(['list_my_vacancies']);
    expect(calls[0].model).toBe(AGENT_MODEL);
    expect(calls[0].thinking).toBeUndefined(); // Opus 5.5 rejects disabled thinking; effort is the control
    const last = calls[1].messages[calls[1].messages.length - 1];
    expect(Array.isArray(last.content) && last.content[0].type).toBe('tool_result');
  });

  it('answers a refusal politely', async () => {
    const client: MessagesClient = { beta: { messages: { create: async () => ({ stop_reason: 'refusal', content: [] }) as unknown as Anthropic.Beta.BetaMessage } } };
    const out = await runAgent(client, { system: 's', tools: [] }, [{ role: 'user', content: 'x' }]);
    expect(out.reply).toMatch(/can't help/);
  });
});
