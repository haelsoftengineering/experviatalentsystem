'use client';
/**
 * "Badges" tab of My Skills: share verified skills as public badges, post them on LinkedIn, or stop sharing.
 *
 * The list of shareable skills comes from the member's own record, but the server decides: it re-checks the
 * ETEN record before issuing, so a level that is only verified in this browser's demo data can't be issued.
 */
import { useCallback, useEffect, useState } from 'react';
import { useStore } from '@/state/store';
import { skillName, useDerived } from '@/state/derived';
import { Card, Empty, fmtDate, Modal, Notice, Pill, ProvenanceBadge } from '@/components/ui';
import { Icon } from '@/components/icons';
import { badgeEligibility, BADGE_STATE_TEXT, credentialId, type BadgeState, type SkillBadge } from '@/domain/badges';
import { levelLabel } from '@/domain/proficiency';
import { badgeSvg } from '@/lib/badgeArt';
import type { SkillStanding } from '@/domain/proficiency';

interface Links { verify: string; image: string; linkedInAddToProfile: string; linkedInShare: string; suggestedPost: string }
type Badge = SkillBadge & { state: BadgeState; links: Links };
type Load = { kind: 'loading' } | { kind: 'ready'; badges: Badge[] } | { kind: 'unavailable'; message: string };

const API = '/api/badges';
async function call(method: string, path = '', body?: unknown): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  const res = await fetch(API + path, { method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({ error: `The badge service answered ${res.status}.` }));
  return { ok: res.ok, data };
}
const svgUrl = (b: Parameters<typeof badgeSvg>[0]) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(badgeSvg(b));

export function BadgesPanel({ focusSkillId }: { focusSkillId?: string }) {
  const { s, toast } = useStore();
  const { standings } = useDerived();
  const [load, setLoad] = useState<Load>({ kind: 'loading' });
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<SkillStanding | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const r = await call('GET');
      setLoad(r.ok ? { kind: 'ready', badges: r.data.badges as Badge[] } : { kind: 'unavailable', message: String(r.data.error ?? 'Badge sharing is unavailable.') });
    } catch {
      setLoad({ kind: 'unavailable', message: 'Badge sharing needs the live site. It isn’t available when the preview is opened from a file or without the Worker.' });
    }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const badges = load.kind === 'ready' ? load.badges : [];
  const verified = standings.filter((st) => badgeEligibility(st).eligible);
  const notYet = standings.filter((st) => !badgeEligibility(st).eligible && st.provenance);
  const current = (st: SkillStanding) => badges.find((b) => b.skillId === st.skillId && b.assessmentId === st.verified?.id);
  const earlier = badges.filter((b) => !verified.some((st) => current(st)?.id === b.id));

  const share = async (st: SkillStanding) => {
    setConfirm(null); setBusy(st.skillId); setError(null);
    try {
      const r = await call('POST', '', { skillId: st.skillId });
      if (!r.ok) setError(`${skillName(st.skillId)}: ${String(r.data.error ?? 'could not be shared.')}`);
      else { toast('Badge shared. Anyone with the link can now verify it.'); await refresh(); }
    } catch { setError('Couldn’t reach the badge service. Try again in a moment.'); }
    setBusy(null);
  };
  const withdraw = async (b: Badge) => {
    setBusy(b.id); setError(null);
    try {
      const r = await call('DELETE', `/${b.id}`);
      if (!r.ok) setError(String(r.data.error ?? 'Couldn’t stop sharing.'));
      else { toast('Stopped sharing. The link now says the badge is no longer shared.'); await refresh(); }
    } catch { setError('Couldn’t reach the badge service. Try again in a moment.'); }
    setBusy(null);
  };
  const copy = async (text: string, what: string) => {
    try { await navigator.clipboard.writeText(text); toast(`${what} copied`); } catch { window.prompt(`Copy the ${what.toLowerCase()}:`, text); }
  };

  return (
    <div className="stack">
      <Card title="Shareable skill badges" sub="Turn a verified skill into a badge with its own public verification page, then add it to LinkedIn. Only skills an assessor has verified can be shared, and nothing is public until you share it.">
        {load.kind === 'unavailable' && <Notice tone="warn">{load.message}</Notice>}
        {error && <Notice tone="warn">{error}</Notice>}
        {verified.length ? (
          <div className="badge-list">
            {verified.map((st) => {
              const b = current(st);
              const rec = st.verified!;
              const shared = b && b.status === 'shared';
              return (
                <article key={st.skillId} className={`badge-item ${focusSkillId === st.skillId ? 'focus' : ''}`}>
                  <img className="badge-art" alt="" width={120} height={120}
                    src={svgUrl({ id: b?.status === 'shared' ? b.id : '', skillName: skillName(st.skillId), level: rec.level, provenance: rec.type as SkillBadge['provenance'], holderName: s.profile.name, verifiedAt: rec.decidedAt ?? rec.submittedAt })} />
                  <div className="badge-body">
                    <div className="badge-title">
                      <h3>{skillName(st.skillId)}</h3>
                      {shared ? <Pill tone={BADGE_STATE_TEXT[b.state].tone === 'ok' ? 'ok' : 'warn'} icon="globe">Shared</Pill> : <Pill icon="lock">Not shared</Pill>}
                    </div>
                    <p className="small"><strong>L{rec.level} {levelLabel(rec.level)}</strong> · <ProvenanceBadge p={rec.type} compact /> · verified {fmtDate(rec.decidedAt ?? rec.submittedAt)} · rubric {rec.rubricVersion}</p>
                    {shared ? (
                      <>
                        <p className="small muted">Credential ID {credentialId(b.id)} · shared since {fmtDate(b.issuedAt)}</p>
                        <div className="row-actions start">
                          <a className="btn btn-primary btn-sm" href={b.links.linkedInAddToProfile} target="_blank" rel="noopener noreferrer"><Icon name="plus" size={15} /> Add to LinkedIn profile</a>
                          <a className="btn btn-soft btn-sm" href={b.links.linkedInShare} target="_blank" rel="noopener noreferrer"><Icon name="send" size={15} /> Post on LinkedIn</a>
                          <button className="btn btn-ghost btn-sm" onClick={() => copy(b.links.suggestedPost, 'Post text')}>Copy post text</button>
                          <button className="btn btn-ghost btn-sm" onClick={() => copy(b.links.verify, 'Link')}><Icon name="link" size={15} /> Copy link</button>
                          <a className="btn btn-ghost btn-sm" href={b.links.verify} target="_blank" rel="noopener noreferrer"><Icon name="external" size={15} /> Public page</a>
                          <a className="btn btn-ghost btn-sm" href={b.links.image} download={`eten-badge-${b.id}.svg`}>Download image</a>
                          <button className="btn btn-ghost btn-sm" disabled={busy === b.id} onClick={() => withdraw(b)}>Stop sharing</button>
                        </div>
                      </>
                    ) : (
                      <div className="row-actions start">
                        <button className="btn btn-primary btn-sm" disabled={load.kind !== 'ready' || busy === st.skillId} onClick={() => setConfirm(st)}>
                          <Icon name="badge" size={15} /> {b ? 'Share again' : 'Share badge'}
                        </button>
                        {b && <span className="small muted">Shared before. Sharing again brings back the same link.</span>}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : <Empty title="No verified skills yet" icon="badge">Badges are for skills an assessor has verified. Use “Get verified” on the Skills record tab to start.</Empty>}
      </Card>

      {earlier.length > 0 && (
        <Card title="Earlier badges" sub="Badges for results that have since changed, or that you’ve stopped sharing. Their links show the current state.">
          <ul className="plain-list">
            {earlier.map((b) => (
              <li key={b.id} className="small">
                <strong>{b.skillName}</strong> L{b.level} {levelLabel(b.level)} · {credentialId(b.id)} · <Pill tone={b.state === 'withdrawn' ? 'neutral' : 'warn'}>{BADGE_STATE_TEXT[b.state].title}</Pill>
                {b.status === 'shared' && <button className="btn btn-ghost btn-sm" style={{ marginLeft: 8 }} disabled={busy === b.id} onClick={() => withdraw(b)}>Stop sharing</button>}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {notYet.length > 0 && (
        <Card title="Not shareable yet" sub="Self-declared and self-assessed levels, pending reviews and unreviewed evidence can’t become badges.">
          <ul className="plain-list">
            {notYet.map((st) => {
              const e = badgeEligibility(st);
              return <li key={st.skillId} className="small"><strong>{skillName(st.skillId)}</strong> <ProvenanceBadge p={st.provenance} compact /> <span className="muted">{!e.eligible && e.reason}</span></li>;
            })}
          </ul>
        </Card>
      )}

      {confirm && (
        <Modal open title={`Share your ${skillName(confirm.skillId)} badge?`} onClose={() => setConfirm(null)}
          footer={<><button className="btn btn-ghost" onClick={() => setConfirm(null)}>Cancel</button><button className="btn btn-primary" onClick={() => share(confirm)}>Share badge</button></>}>
          <p>Anyone with the link will see:</p>
          <ul className="small">
            <li>your name, {s.profile.name}</li>
            <li>{skillName(confirm.skillId)} at L{confirm.level} {levelLabel(confirm.level)}, and how it was verified</li>
            <li>the date it was verified and the rubric version</li>
          </ul>
          <p className="small muted">They won’t see your assessor’s name or feedback, your answers, your other skills or your member ID. Search engines are asked not to index the page.</p>
          <Notice>You can stop sharing at any time. The link then says the badge is no longer shared, and shows none of its details.</Notice>
        </Modal>
      )}
    </div>
  );
}
