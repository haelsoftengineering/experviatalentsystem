/** In-memory implementation of the service contracts, backed by sample data. Not for production. */
import 'server-only';
import type { Services } from '@/services/api';
import { DOMAINS, ROLES, SKILLS, domainById, roleById } from '@/data/taxonomy';
import { MENTORS, POD_ACTIVITIES, PODS, PROGRAMMES } from '@/data/catalogue';
import * as M from '@/data/sampleMember';
import { applyAcademyEvents } from '@/domain/academySync';
import type { LearningRecord, MemberSkill } from '@/domain/types';

const db = {
  profile: { ...M.PROFILE },
  skills: [...M.SKILLS_DECLARED] as MemberSkill[],
  learning: [...M.LEARNING] as LearningRecord[],
  seenEvents: new Set<string>(M.LEARNING.map((l) => l.lastEventId)),
  mappings: new Set(['map-004817']),
};

export const demoServices: Services = {
  content: {
    listDomains: async (o) => DOMAINS.filter((d) => o?.includeDrafts || d.meta.status === 'published'),
    getDomain: async (id) => domainById(id),
    listRoles: async (domainId) => ROLES.filter((r) => !domainId || r.domainId === domainId),
    getRole: async (id) => roleById(id),
    listSkills: async (q) => SKILLS.filter((s) => !q || s.name.toLowerCase().includes(q.toLowerCase())),
  },
  development: {
    getProfile: async () => db.profile,
    setTargetRole: async (_m, roleId) => { db.profile.targetRoleId = roleId; },
    listSkills: async () => db.skills,
    upsertDeclaredSkill: async (_m, s) => { db.skills = [...db.skills.filter((x) => x.skillId !== s.skillId), s]; },
    removeDeclaredSkill: async (_m, id) => { db.skills = db.skills.filter((x) => x.skillId !== id); },
    listAssessments: async () => M.ASSESSMENTS,
    listPortfolio: async () => M.PORTFOLIO,
  },
  assessments: {
    listAssignedReviews: async () => M.ASSESSMENTS.filter((a) => a.status === 'pending_review'),
    recordOutcome: async () => { throw new Error('Not implemented in demo services'); },
  },
  academy: {
    listProgrammes: async () => PROGRAMMES.filter((p) => p.status === 'published'),
    listLearning: async () => db.learning,
    ingest: async (e) => {
      const { records, log } = applyAcademyEvents(db.learning, [e], db.seenEvents, db.mappings);
      db.learning = records;
      const o = log[0].outcome;
      return o === 'applied' ? 'applied' : o === 'duplicate_ignored' ? 'duplicate' : o === 'unknown_member' ? 'unmapped' : 'stale';
    },
  },
  community: {
    listPods: async () => PODS,
    listMemberPodIds: async () => M.MEMBER_POD_IDS,
    listPodActivities: async (ids) => POD_ACTIVITIES.filter((a) => ids.includes(a.podId)),
    listMentors: async () => MENTORS,
    getMentorship: async () => M.MENTORSHIP,
  },
};
