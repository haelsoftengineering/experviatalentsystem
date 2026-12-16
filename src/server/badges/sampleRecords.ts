/**
 * Member record source for the public preview: the fictional sample member only.
 * INTEGRATION: replace with a source that reads the member's profile, declared skills and assessment records from
 * ETEN's database (the same data `MemberDevelopmentService` returns). Only records an assessor approved can qualify.
 */
import { ASSESSMENTS, PROFILE, SKILLS_DECLARED } from '@/data/sampleMember';
import type { MemberRecordSource } from './service';

export const DEMO_MEMBER_ID = PROFILE.memberId;

export const sampleRecords: MemberRecordSource = {
  getMember: async (memberId) => (memberId === PROFILE.memberId ? { name: PROFILE.name, skills: SKILLS_DECLARED, assessments: ASSESSMENTS } : null),
};
