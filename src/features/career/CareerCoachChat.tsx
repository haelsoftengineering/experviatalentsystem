'use client';
import { AgentChat } from '@/components/AgentChat';
import { readSignedGithub } from '@/lib/githubEvidence';

/** ETEN Career Coach (src/agent/careerCoach.ts). Member's own record only; assistive, never an assessment. */
export function CareerCoachChat() {
  return (
    <AgentChat
      endpoint="/api/agent/career"
      title="Career Coach"
      badge="Assistive guidance · not an assessment"
      intro="I can explain the gap to your target role, suggest what to learn next, review your CV, and talk through your GitHub work. I only see your own ETEN record."
      suggestions={['What is my gap to my target role?', 'What should I learn next?', 'Review my CV (attach it with the clip)', 'Which roles could I move into next?']}
      footnote="Built on your ETEN record with Claude. It cannot change your skill levels; only an ETEN assessor can verify a skill. Your CV is used for this chat only."
      allowCv
      extraBody={() => { const g = readSignedGithub(); return g ? { github: g } : {}; }}
    />
  );
}
