-- ETEN Talent Intelligence & Career Development — additive schema (PostgreSQL 14+)
-- PRD §9. All tables are NEW and reference the EXISTING ETEN member table by ID.
-- INTEGRATION: replace `members(id)` with ETEN's actual member table/key, and
-- map mentorship/pod references to the existing modules' tables. Run on staging first.
BEGIN;

CREATE TABLE ti_career_domain (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  status text NOT NULL CHECK (status IN ('draft','in_review','published','archived')),
  version text NOT NULL,
  owner_id text NOT NULL,
  reviewed_at date,
  next_review_at date,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ti_skill (
  id text PRIMARY KEY,
  domain_id text NOT NULL REFERENCES ti_career_domain(id),
  name text NOT NULL,
  category text NOT NULL,
  description text NOT NULL,
  taxonomy_version text NOT NULL,
  status text NOT NULL DEFAULT 'active'
);

CREATE TABLE ti_career_role (
  id text PRIMARY KEY,
  domain_id text NOT NULL REFERENCES ti_career_domain(id),
  title text NOT NULL,
  stage text NOT NULL CHECK (stage IN ('entry','mid','senior','lead')),
  summary text NOT NULL,
  role_metadata jsonb NOT NULL DEFAULT '{}'::jsonb, -- responsibilities, entry expectations, project ideas, topics
  version text NOT NULL,
  status text NOT NULL DEFAULT 'published'
);

CREATE TABLE ti_role_transition (
  from_role_id text NOT NULL REFERENCES ti_career_role(id),
  to_role_id text NOT NULL REFERENCES ti_career_role(id),
  kind text NOT NULL CHECK (kind IN ('next','alternative')),
  PRIMARY KEY (from_role_id, to_role_id)
);

CREATE TABLE ti_role_competency (
  role_id text NOT NULL REFERENCES ti_career_role(id),
  skill_id text NOT NULL REFERENCES ti_skill(id),
  required_level smallint NOT NULL CHECK (required_level BETWEEN 1 AND 4),
  importance text NOT NULL CHECK (importance IN ('core','supporting')),
  rubric_version text NOT NULL,
  PRIMARY KEY (role_id, skill_id, rubric_version)
);

-- Immutable snapshots of published content for version history (CAREER-008/010, ADMIN-009)
CREATE TABLE ti_content_version (
  id bigserial PRIMARY KEY,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  version text NOT NULL,
  snapshot jsonb NOT NULL,
  status text NOT NULL,
  published_by text,
  published_at timestamptz,
  sme_reviewer text,
  UNIQUE (entity_type, entity_id, version)
);

CREATE TABLE ti_member_development_profile (
  member_id text PRIMARY KEY, -- existing ETEN member ID (FK to existing members table)
  career_interests text[] NOT NULL DEFAULT '{}',
  current_role_id text REFERENCES ti_career_role(id),
  target_role_id text REFERENCES ti_career_role(id),
  visibility_settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ti_member_skill ( -- self-declared layer only
  member_id text NOT NULL,
  skill_id text NOT NULL REFERENCES ti_skill(id),
  declared_level smallint NOT NULL CHECK (declared_level BETWEEN 1 AND 4),
  note text,
  declared_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz, -- soft delete; history kept for audit
  PRIMARY KEY (member_id, skill_id)
);

CREATE TABLE ti_skill_assessment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id text NOT NULL,
  skill_id text NOT NULL REFERENCES ti_skill(id),
  assessment_type text NOT NULL CHECK (assessment_type IN ('self_assessed','formally_assessed','evidence_validated')),
  level smallint NOT NULL CHECK (level BETWEEN 1 AND 4),
  status text NOT NULL CHECK (status IN ('completed','pending_review','approved','changes_requested')),
  assessor_id text,                -- required when status in (approved, changes_requested) for formal/evidence
  assigned_assessor_id text,
  rubric_version text NOT NULL,
  framework_version text NOT NULL,
  feedback text,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz,
  CHECK (assessment_type = 'self_assessed' OR status NOT IN ('approved','changes_requested') OR assessor_id IS NOT NULL)
);
CREATE INDEX ti_skill_assessment_member ON ti_skill_assessment(member_id, skill_id);
CREATE INDEX ti_skill_assessment_queue ON ti_skill_assessment(assigned_assessor_id) WHERE status = 'pending_review';

CREATE TABLE ti_portfolio_item (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('project','assignment','experience','publication','credential')),
  domain_id text REFERENCES ti_career_domain(id),
  title text NOT NULL,
  summary text NOT NULL,
  member_role text,
  contribution text NOT NULL,
  outcome text,
  technologies text[] NOT NULL DEFAULT '{}',
  start_date date,
  end_date date,
  visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('private','mentor','public')),
  review_status text NOT NULL DEFAULT 'member_submitted' CHECK (review_status IN ('member_submitted','review_requested','reviewed','changes_requested')),
  reviewer_id text,
  reviewed_at timestamptz,
  review_feedback text,
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE ti_portfolio_item_skill (
  portfolio_item_id uuid NOT NULL REFERENCES ti_portfolio_item(id) ON DELETE CASCADE,
  skill_id text NOT NULL REFERENCES ti_skill(id),
  PRIMARY KEY (portfolio_item_id, skill_id)
);

CREATE TABLE ti_portfolio_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  portfolio_item_id uuid NOT NULL REFERENCES ti_portfolio_item(id) ON DELETE CASCADE,
  evidence_type text NOT NULL CHECK (evidence_type IN ('link','file')),
  reference text NOT NULL,         -- https URL or object-storage key (never a public bucket path)
  security_scan_status text NOT NULL DEFAULT 'pending' CHECK (security_scan_status IN ('pending','clean','rejected','not_applicable'))
);

CREATE TABLE ti_assessment_evidence (
  assessment_id uuid NOT NULL REFERENCES ti_skill_assessment(id),
  portfolio_item_id uuid NOT NULL REFERENCES ti_portfolio_item(id),
  PRIMARY KEY (assessment_id, portfolio_item_id)
);

CREATE TABLE ti_development_goal (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id text NOT NULL,
  target_role_id text REFERENCES ti_career_role(id),
  goal_text text NOT NULL,
  target_date date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','achieved','paused'))
);

CREATE TABLE ti_development_action (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id uuid NOT NULL REFERENCES ti_development_goal(id) ON DELETE CASCADE,
  action_type text NOT NULL,
  title text NOT NULL,
  linked_resource_ref text,
  skill_ids text[] NOT NULL DEFAULT '{}',
  due_date date,
  status text NOT NULL DEFAULT 'todo' CHECK (status IN ('todo','in_progress','done')),
  completion_source text CHECK (completion_source IN ('member','academy_event','assessor','mentor','pod_leader'))
);

CREATE TABLE ti_recommendation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id text NOT NULL,
  recommendation_type text NOT NULL,
  resource_ref text NOT NULL,
  rationale text NOT NULL,
  rule_id text NOT NULL,
  engine_version text NOT NULL,
  origin text NOT NULL CHECK (origin IN ('rules','ai_assisted')),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','accepted','saved','dismissed')),
  reported_inaccurate boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (member_id, rule_id, resource_ref)
);

CREATE TABLE ti_academy_identity_map (
  member_id text PRIMARY KEY,
  academy_learner_id text NOT NULL UNIQUE,
  mapping_id text NOT NULL UNIQUE,
  verified_at timestamptz NOT NULL
);

CREATE TABLE ti_learning_integration_event ( -- raw inbound log; source_event_id is the idempotency key
  source_event_id text PRIMARY KEY,
  member_mapping_id text NOT NULL,
  event_type text NOT NULL,
  programme_ref text NOT NULL,
  event_time timestamptz NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  sync_status text NOT NULL CHECK (sync_status IN ('applied','stale_ignored','unknown_member','failed')),
  correlation_id text
);

CREATE TABLE ti_learning_record ( -- read-model of Academy status; Academy stays source of truth
  member_id text NOT NULL,
  programme_ref text NOT NULL,
  status text NOT NULL CHECK (status IN ('link_opened','enrolled','in_progress','completed')),
  progress_pct smallint CHECK (progress_pct BETWEEN 0 AND 100),
  last_event_id text,
  last_event_at timestamptz,
  sync_status text NOT NULL DEFAULT 'synced',
  PRIMARY KEY (member_id, programme_ref)
);

CREATE TABLE ti_mentorship_milestone_link (
  mentorship_relationship_id text NOT NULL, -- existing ETEN mentorship relationship
  development_goal_id uuid NOT NULL REFERENCES ti_development_goal(id) ON DELETE CASCADE,
  milestone_reference text NOT NULL,
  permission_scope text[] NOT NULL DEFAULT '{}', -- e.g. {goals,pathway,skills,portfolio}
  PRIMARY KEY (mentorship_relationship_id, milestone_reference)
);

CREATE TABLE ti_pod_development_activity (
  id text PRIMARY KEY,
  pod_id text NOT NULL, -- existing ETEN pod
  activity_reference text NOT NULL,
  skill_ids text[] NOT NULL DEFAULT '{}',
  domain_ids text[] NOT NULL DEFAULT '{}',
  activity_date date NOT NULL
);

CREATE TABLE ti_member_activity_goal_link (
  member_id text NOT NULL,
  activity_id text NOT NULL REFERENCES ti_pod_development_activity(id),
  goal_id uuid NOT NULL REFERENCES ti_development_goal(id) ON DELETE CASCADE,
  PRIMARY KEY (member_id, activity_id)
);

CREATE TABLE ti_audit_event (
  id bigserial PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  actor_id text NOT NULL,
  actor_role text NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  old_values jsonb,
  new_values jsonb,
  correlation_id text
);
CREATE INDEX ti_audit_entity ON ti_audit_event(entity_type, entity_id);

COMMIT;
