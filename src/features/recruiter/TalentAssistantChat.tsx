'use client';
import { AgentChat } from '@/components/AgentChat';

/** Recruiter Talent Assistant (src/agent/talentAssistant.ts). Opted-in candidates only; suggestions, never decisions. */
export function TalentAssistantChat() {
  return (
    <AgentChat
      endpoint="/api/agent/recruiter"
      title="Talent Assistant"
      badge="Suggestions only · you decide"
      accent="recruiter"
      intro="I can search the ETEN talent pool for your vacancies, explain each match, summarise your pipeline and draft outreach. I only see professionals who opted in to discovery."
      suggestions={['Who are the strongest matches for our Cloud Engineer role?', 'Summarise the pipeline for our DevOps vacancy', 'What should we probe in interviews for the top candidate?', 'Draft an invitation message for a candidate']}
      footnote="Powered by Claude on Expervia Recruiter data. It cannot invite, move or reject candidates. Verified, self-reported and GitHub evidence are always kept apart."
    />
  );
}
