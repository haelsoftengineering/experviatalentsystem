-- Rollback for 001. Drops ONLY the new ti_* tables; existing ETEN tables are untouched.
-- Back up ti_* data before running in any shared environment.
BEGIN;
DROP TABLE IF EXISTS ti_audit_event, ti_member_activity_goal_link, ti_pod_development_activity, ti_mentorship_milestone_link,
  ti_learning_record, ti_learning_integration_event, ti_academy_identity_map, ti_recommendation, ti_development_action,
  ti_development_goal, ti_assessment_evidence, ti_portfolio_evidence, ti_portfolio_item_skill, ti_portfolio_item,
  ti_skill_assessment, ti_member_skill, ti_member_development_profile, ti_content_version, ti_role_competency,
  ti_role_transition, ti_career_role, ti_skill, ti_career_domain;
COMMIT;
