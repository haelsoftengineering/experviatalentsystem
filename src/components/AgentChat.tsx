'use client';
/**
 * Floating chat panel for the two agents (ETEN Career Coach, Recruiter Talent Assistant).
 * The browser keeps only the text of the conversation; all data access happens server-side
 * in /api/agent/*. Replies render as plain text with light formatting (no HTML injection).
 */
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import './agentChat.css';

interface Turn { role: 'user' | 'assistant'; content: string; error?: boolean }
interface Cv { name: string; mediaType: string; data: string }

export interface AgentChatProps {
  endpoint: string;
  title: string;
  /** Shown under the title, e.g. "Assistive guidance · not an assessment". */
  badge: string;
  intro: string;
  suggestions: string[];
  footnote: string;
  /** Career Coach only: allow attaching a CV. */
  allowCv?: boolean;
  /** Extra fields to send with each request (e.g. the signed GitHub summary). */
  extraBody?: () => Record<string, unknown>;
  accent?: 'eten' | 'recruiter';
}

const ERRORS: Record<number, string> = {
  503: 'The assistant is not switched on yet. An administrator needs to add the Claude API key to this site.',
  429: 'The assistant is busy. Please wait a moment and try again.',
  401: 'Please sign in to use the assistant.',
  403: 'Your role cannot use this assistant.',
};

/** **bold** inside a line. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => (part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>));
}

const LIST = /^\s*([-*•]|\d+[.)])\s+/;

/** Paragraphs and simple bullet/numbered lists. Everything else is plain text. */
function Formatted({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let para: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  const flush = () => {
    if (para.length) out.push(<p key={out.length}>{para.map((l, j) => <Fragment key={j}>{j > 0 && <br />}{inline(l)}</Fragment>)}</p>);
    if (list) {
      const items = list.items.map((l, j) => <li key={j}>{inline(l)}</li>);
      out.push(list.ordered ? <ol key={out.length}>{items}</ol> : <ul key={out.length}>{items}</ul>);
    }
    para = []; list = null;
  };
  for (const raw of text.split('\n')) {
    const line = raw.replace(/^#{1,6}\s+/, '');
    if (!line.trim()) { flush(); continue; }
    if (LIST.test(line)) {
      const ordered = /^\s*\d/.test(line);
      if (para.length || (list && list.ordered !== ordered)) flush();
      list ??= { ordered, items: [] };
      list.items.push(line.replace(LIST, ''));
    } else {
      if (list) flush();
      para.push(line);
    }
  }
  flush();
  return <>{out}</>;
}

const toBase64 = (file: File) => new Promise<string>((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
  r.onerror = () => reject(r.error);
  r.readAsDataURL(file);
});

export function AgentChat({ endpoint, title, badge, intro, suggestions, footnote, allowCv, extraBody, accent = 'eten' }: AgentChatProps) {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [cv, setCv] = useState<Cv | null>(null);
  const [cvError, setCvError] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' }); }, [turns, busy]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    const history = [...turns.filter((t) => !t.error), { role: 'user' as const, content: q }];
    setTurns([...turns, { role: 'user', content: q }]);
    setDraft('');
    setBusy(true);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history.slice(-29).map(({ role, content }) => ({ role, content })), ...(cv ? { cv } : {}), ...(extraBody?.() ?? {}) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(ERRORS[res.status] ?? (typeof data.error === 'string' && res.status === 400 ? data.error : 'Something went wrong. Please try again.'));
      setTurns((t) => [...t, { role: 'assistant', content: data.reply }]);
    } catch (e) {
      setTurns((t) => [...t, { role: 'assistant', content: e instanceof Error ? e.message : 'Something went wrong.', error: true }]);
    } finally {
      setBusy(false);
    }
  }

  async function attach(file: File | undefined) {
    setCvError(null);
    if (!file) return;
    const type = file.type || (file.name.endsWith('.md') ? 'text/markdown' : '');
    if (!['application/pdf', 'text/plain', 'text/markdown'].includes(type)) { setCvError('Please upload a PDF or text file. Save Word documents as PDF first.'); return; }
    if (file.size > 5 * 1024 * 1024) { setCvError('That file is over 5 MB.'); return; }
    setCv({ name: file.name, mediaType: type, data: await toBase64(file) });
    if (!draft) setDraft('Please review my CV against my target role.');
  }

  return (
    <div className={`agent agent-${accent}`}>
      {!open && (
        <button className="agent-fab" onClick={() => setOpen(true)} aria-label={`Open ${title}`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z" /><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" /></svg>
          <span>{title}</span>
        </button>
      )}
      {open && (
        <section className="agent-panel" role="dialog" aria-label={title}>
          <header className="agent-head">
            <div><strong>{title}</strong><span className="agent-badge">{badge}</span></div>
            <div className="agent-head-actions">
              {turns.length > 0 && <button className="agent-link" onClick={() => { setTurns([]); setCv(null); }}>New chat</button>}
              <button className="agent-x" onClick={() => setOpen(false)} aria-label="Close">×</button>
            </div>
          </header>
          <div className="agent-log" ref={logRef} aria-live="polite">
            {turns.length === 0 && (
              <div className="agent-intro">
                <p>{intro}</p>
                <div className="agent-sugg">{suggestions.map((s) => <button key={s} onClick={() => send(s)}>{s}</button>)}</div>
              </div>
            )}
            {turns.map((t, i) => (
              <div key={i} className={`agent-msg agent-${t.role} ${t.error ? 'agent-err' : ''}`}>
                {t.role === 'assistant' ? <Formatted text={t.content} /> : <p>{t.content}</p>}
              </div>
            ))}
            {busy && <div className="agent-msg agent-assistant agent-typing" aria-label="Thinking"><span /><span /><span /></div>}
          </div>
          {allowCv && (cv || cvError) && (
            <div className="agent-chip">
              {cv ? <><span>CV attached: {cv.name}</span><button className="agent-link" onClick={() => setCv(null)}>Remove</button></> : <span className="agent-errtext">{cvError}</span>}
            </div>
          )}
          <form className="agent-input" onSubmit={(e) => { e.preventDefault(); void send(draft); }}>
            {allowCv && (
              <>
                <input ref={fileRef} type="file" accept=".pdf,.txt,.md,application/pdf,text/plain" hidden onChange={(e) => { void attach(e.target.files?.[0]); e.target.value = ''; }} />
                <button type="button" className="agent-attach" title="Attach your CV (PDF or text)" aria-label="Attach your CV" onClick={() => fileRef.current?.click()}>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M21 12.5l-8.5 8.5a5 5 0 01-7-7L14 5.5a3.3 3.3 0 014.7 4.7L10.2 18.7a1.7 1.7 0 01-2.4-2.4L15.5 8.6" /></svg>
                </button>
              </>
            )}
            <textarea value={draft} rows={1} maxLength={4000} placeholder="Ask a question…" onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(draft); } }} />
            <button type="submit" className="agent-send" disabled={busy || !draft.trim()}>Send</button>
          </form>
          <p className="agent-foot">{footnote}</p>
        </section>
      )}
    </div>
  );
}
