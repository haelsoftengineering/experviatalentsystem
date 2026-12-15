'use client';
import { useMemo } from 'react';
import { computeGap } from '@/domain/gap';
import { skillStanding } from '@/domain/proficiency';
import { recommend } from '@/domain/recommendations';
import { MENTORS, POD_ACTIVITIES, PODS, PROGRAMMES } from '@/data/catalogue';
import { roleById, skillById } from '@/data/taxonomy';
import { today, useStore } from './store';

export const skillName = (id: string) => skillById(id)?.name ?? id;

/** Read-model computed from store state. Pure functions live in src/domain. */
export function useDerived() {
  const { s } = useStore();
  return useMemo(() => {
    const target = roleById(s.profile.targetRoleId);
    const current = roleById(s.profile.currentRoleId);
    const skillIds = Array.from(new Set([...s.skills.map((k) => k.skillId), ...s.assessments.map((a) => a.skillId)]));
    const standings = skillIds.map((id) => skillStanding(id, s.skills, s.assessments));
    const gap = target ? computeGap(target, s.skills, s.assessments) : undefined;
    const recs = target && gap
      ? recommend({ role: target, gap, skillName, programmes: PROGRAMMES, learning: s.learning, pods: PODS, memberPodIds: s.podIds, podActivities: POD_ACTIVITIES, mentors: MENTORS, mentorship: s.mentorship, portfolio: s.portfolio, today: today() })
      : [];
    const openRecs = recs.filter((r) => !s.recState[r.id] || s.recState[r.id] === 'new');
    const pendingReviews = s.assessments.filter((a) => a.status === 'pending_review');
    return { target, current, standings, gap, recs, openRecs, pendingReviews };
  }, [s]);
}
