-- Rolls back 002_recruiter only. Talent Intelligence (ti_*) tables are untouched.
BEGIN;
DROP TABLE IF EXISTS
  rc_audit_event, rc_shortlist, rc_engagement_vacancy, rc_engagement, rc_service_request, rc_disclosure_event,
  rc_invitation, rc_consent_history, rc_discovery_consent, rc_scorecard, rc_interview, rc_application_note,
  rc_stage_event, rc_application, rc_vacancy_competency, rc_vacancy, rc_staff_role, rc_organisation_member,
  rc_organisation, rc_plan;
COMMIT;
