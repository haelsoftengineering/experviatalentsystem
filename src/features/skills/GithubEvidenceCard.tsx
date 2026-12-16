'use client';
import { Card } from '@/components/ui';
import { useGithubEvidence } from '@/lib/githubEvidence';

/**
 * "GitHub evidence" on My Skills. Public data only, connected by the member, labelled
 * "Not reviewed": it never changes a level. An assessor can use it in an evidence review.
 */
export function GithubEvidenceCard() {
  const { evidence, error, disconnect } = useGithubEvidence();
  return (
    <Card
      title="GitHub evidence"
      sub={evidence ? 'From your public GitHub. Not reviewed: it does not change your levels until an assessor checks it.'
        : 'Software engineers and programmers can connect GitHub so the Career Coach can talk through your projects. We read public repositories only and never post anything.'}
      action={evidence
        ? <button className="btn btn-ghost btn-sm" onClick={disconnect}>Disconnect</button>
        : <a className="btn btn-primary btn-sm" href="/api/github/connect">Connect GitHub</a>}
    >
      {error && <p className="small" style={{ color: 'var(--bad)' }}>{error}</p>}
      {evidence ? (
        <div className="stack" style={{ gap: 8 }}>
          <p className="small" style={{ margin: 0 }}>
            <a href={evidence.profileUrl} target="_blank" rel="noopener noreferrer"><strong>@{evidence.login}</strong></a>
            {' '}· {evidence.publicRepos} public repositories · read {evidence.fetchedAt} <span className="pill pill-gold">Not reviewed</span>
          </p>
          {evidence.languages.length > 0 && <p className="small" style={{ margin: 0 }}>Languages: {evidence.languages.map((l) => `${l.name} ${l.share}%`).join(', ')}</p>}
          <ul className="list compact">
            {evidence.topRepos.slice(0, 5).map((r) => (
              <li key={r.url} className="small"><a href={r.url} target="_blank" rel="noopener noreferrer">{r.name}</a>{r.language ? ` · ${r.language}` : ''}{r.description ? ` · ${r.description}` : ''}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="small muted" style={{ margin: 0 }}>Not connected. Recruiter employers see your GitHub summary only if you switch on GitHub sharing in Recruiter privacy settings.</p>
      )}
    </Card>
  );
}
