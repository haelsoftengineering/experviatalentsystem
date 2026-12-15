/**
 * Transparent rules-based recommendation engine (PRD §6.4, REC-001..REC-007).
 *
 * Every recommendation carries the rule that produced it and a plain-language
 * rationale naming the skill or goal it supports. The engine never changes
 * skill levels and never recommends unpublished programmes. AI ranking or
 * explanation can be layered on later, but must keep `origin: 'ai_assisted'`
 * so the UI labels it (REC-008).
 */
import type { AcademyProgramme, CareerRole, LearningRecord, Mentor, MentorshipRelationship, Pod, PodActivity, PortfolioItem, Recommendation } from './types';
import type { GapSummary } from './gap';
import { levelLabel, PROVENANCE } from './proficiency';

export const ENGINE_VERSION = 'rules-1.2.0';

export interface RecContext {
  role: CareerRole;
  gap: GapSummary;
  skillName: (id: string) => string;
  programmes: AcademyProgramme[];
  learning: LearningRecord[];
  pods: Pod[];
  memberPodIds: string[];
  podActivities: PodActivity[];
  mentors: Mentor[];
  mentorship?: MentorshipRelationship;
  portfolio: PortfolioItem[];
  today: string;
}

export function recommend(ctx: RecContext): Recommendation[] {
  const out: Recommendation[] = [];
  const add = (r: Omit<Recommendation, 'id' | 'engineVersion' | 'origin'>) => {
    if (out.some((x) => x.resourceRef === r.resourceRef)) return;
    out.push({ ...r, id: `${r.ruleId}:${r.resourceRef}`, engineVersion: ENGINE_VERSION, origin: 'rules' });
  };
  const gapRows = ctx.gap.rows.filter((r) => r.status === 'gap' || r.status === 'missing');
  const unverified = ctx.gap.rows.filter((r) => r.status === 'met_unverified');
  const doneProgrammes = new Set(ctx.learning.filter((l) => l.status === 'completed').map((l) => l.programmeId));

  // R1 — Academy programme that teaches a skill the target role needs.
  for (const g of gapRows) {
    const prog = ctx.programmes.find((p) => p.status === 'published' && p.skillIds.includes(g.skillId) && !doneProgrammes.has(p.id));
    if (!prog) continue;
    const from = g.current === 0 ? 'not yet on your record' : `at ${levelLabel(g.current)} (${PROVENANCE[g.provenance!].label.toLowerCase()})`;
    add({ type: 'course', title: prog.title, resourceRef: prog.id, skillIds: [g.skillId], ruleId: 'R1-course-for-gap',
      priority: (g.importance === 'core' ? 80 : 50) + g.shortBy * 5,
      rationale: `${ctx.role.title} expects ${ctx.skillName(g.skillId)} at ${levelLabel(g.required)}. It is ${from}. This Academy programme covers it.` });
  }

  // R2 — Claimed but unverified: suggest an assessment rather than more learning.
  for (const g of unverified) {
    add({ type: 'assessment', title: `Validate ${ctx.skillName(g.skillId)}`, resourceRef: `assess:${g.skillId}`, skillIds: [g.skillId], ruleId: 'R2-validate-claim',
      priority: g.importance === 'core' ? 70 : 40,
      rationale: `You meet the ${levelLabel(g.required)} expectation on your own ${PROVENANCE[g.provenance!].label.toLowerCase()} record. A structured assessment or evidence review would confirm it.` });
  }

  // R3 — Practical project from the role definition, if no portfolio evidence in this domain yet.
  const hasDomainEvidence = ctx.portfolio.some((p) => p.domainId === ctx.role.domainId && p.reviewStatus === 'reviewed');
  if (gapRows.length && !hasDomainEvidence && ctx.role.projectIdeas[0]) {
    add({ type: 'project', title: ctx.role.projectIdeas[0], resourceRef: `project:${ctx.role.id}:0`, skillIds: gapRows.slice(0, 3).map((g) => g.skillId), ruleId: 'R3-practical-project',
      priority: 60, rationale: `You have no reviewed project evidence for ${ctx.role.title} yet. A reviewed project can validate several skills at once.` });
  }

  // R4 — Pods mapped to the target domain that the member has not joined.
  for (const pod of ctx.pods.filter((p) => p.domainIds.includes(ctx.role.domainId) && !ctx.memberPodIds.includes(p.id))) {
    add({ type: 'pod', title: `Join ${pod.name}`, resourceRef: pod.id, skillIds: pod.skillIds.filter((s) => gapRows.some((g) => g.skillId === s)), ruleId: 'R4-pod-for-domain',
      priority: 35, rationale: `${pod.name} is mapped to your target domain. Joining is about community and practice; it doesn't count as proof of skill.` });
  }

  // R5 — Upcoming activity in a Pod the member belongs to that practises a gap skill.
  for (const a of ctx.podActivities) {
    if (!ctx.memberPodIds.includes(a.podId) || a.date < ctx.today) continue;
    const hits = a.skillIds.filter((s) => gapRows.some((g) => g.skillId === s));
    if (!hits.length) continue;
    add({ type: 'event', title: a.title, resourceRef: a.id, skillIds: hits, ruleId: 'R5-pod-activity', priority: 55,
      rationale: `Practises ${hits.map(ctx.skillName).join(' and ')}, which ${ctx.role.title} needs. Runs in a Pod you already belong to.` });
  }

  // R6 — Mentorship when there is no active relationship.
  if (!ctx.mentorship || ctx.mentorship.status !== 'active') {
    const m = ctx.mentors.find((x) => x.domainIds.includes(ctx.role.domainId) && x.availability !== 'full');
    if (m) add({ type: 'mentorship', title: `Request mentorship: ${m.topics[0]}`, resourceRef: m.id, skillIds: [], ruleId: 'R6-mentor-match', priority: 45,
      rationale: `Mentors in ${ctx.role.title}'s domain can help you plan your next steps. Booking stays in ETEN Mentorship.` });
  }

  return out.sort((a, b) => b.priority - a.priority);
}
