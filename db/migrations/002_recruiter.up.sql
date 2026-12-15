-- Expervia Recruiter — additive schema (PostgreSQL 14+). Recruiter PRD §9.
-- Runs AFTER 001_talent_intelligence. New rc_* tables only. Nothing existing is altered.
-- Identity: user_id / member_id are the EXISTING ETEN identity keys (text, like ti_*). No user table is created.
-- INTEGRATION: add FK constraints to ETEN's real user/member table once its name is confirmed. Run on staging first.
BEGIN;

CREATE TABLE rc_plan (                        -- configurable plans; prices are never hard-coded in the app
  id text PRIMARY KEY,
  name text NOT NULL,
  monthly_price_minor bigint,                 -- NULL = quoted
  currency text NOT NULL DEFAULT 'NGN',
  entitlements jsonb NOT NULL DEFAULT '{}'::jsonb,
  approved boolean NOT NULL DEFAULT false
);

CREATE TABLE rc_organisation (
  id text PRIMARY KEY,
  name text NOT NULL,
  industry text,
  size_band text,
  location text,
  website text,
  verification text NOT NULL DEFAULT 'unverified' CHECK (verification IN ('unverified','pending','verified')),
  plan_id text REFERENCES rc_plan(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE rc_organisation_member (         -- employer roles; the user signs in with the shared ETEN identity
  organisation_id text NOT NULL REFERENCES rc_organisation(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  role text NOT NULL CHECK (role IN ('employer_admin','recruiter','hiring_manager','interviewer')),
  status text NOT NULL DEFAULT 'invited' CHECK (status IN ('invited','active','removed')),
  PRIMARY KEY (organisation_id, user_id)
);
CREATE INDEX rc_org_member_user ON rc_organisation_member (user_id);

CREATE TABLE rc_staff_role (                  -- Expervia staff: consultants and recruitment admins
  user_id text NOT NULL,
  role text NOT NULL CHECK (role IN ('consultant','recruitment_admin')),
  PRIMARY KEY (user_id, role)
);

CREATE TABLE rc_vacancy (
  id text PRIMARY KEY,
  organisation_id text NOT NULL REFERENCES rc_organisation(id),
  title text NOT NULL,
  role_template_id text REFERENCES ti_career_role(id),   -- shared Talent Intelligence framework
  domain_id text REFERENCES ti_career_domain(id),
  summary text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,            -- responsibilities, experience, application instructions
  location text,
  arrangement text NOT NULL CHECK (arrangement IN ('onsite','hybrid','remote')),
  employment_type text NOT NULL CHECK (employment_type IN ('full_time','part_time','contract','internship')),
  salary_min bigint, salary_max bigint, salary_currency text, salary_period text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','paused','closed','archived')),
  managed boolean NOT NULL DEFAULT false,
  closes_at date,
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  CHECK (salary_min IS NULL OR salary_max IS NULL OR salary_min <= salary_max)
);
CREATE INDEX rc_vacancy_org ON rc_vacancy (organisation_id, status);
CREATE INDEX rc_vacancy_public ON rc_vacancy (status, closes_at) WHERE status = 'published';

CREATE TABLE rc_vacancy_competency (
  vacancy_id text NOT NULL REFERENCES rc_vacancy(id) ON DELETE CASCADE,
  skill_id text NOT NULL REFERENCES ti_skill(id),         -- same skill IDs as member records
  target_level smallint NOT NULL CHECK (target_level BETWEEN 1 AND 4),
  required boolean NOT NULL,
  PRIMARY KEY (vacancy_id, skill_id)
);

CREATE TABLE rc_application (
  id text PRIMARY KEY,
  vacancy_id text NOT NULL REFERENCES rc_vacancy(id),
  organisation_id text NOT NULL REFERENCES rc_organisation(id),  -- denormalised for tenant filtering
  candidate_id text NOT NULL,                                     -- ETEN member ID or external candidate ID
  source text NOT NULL CHECK (source IN ('public_job_page','eten_invitation','recruiter_added','managed_sourcing')),
  stage text NOT NULL DEFAULT 'new' CHECK (stage IN ('new','initial_review','screening','shortlisted','assessment','interview','final_review','offer','hired','rejected','withdrawn')),
  idempotency_key text NOT NULL UNIQUE,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  withdrawn_at timestamptz
);
CREATE UNIQUE INDEX rc_application_one_active ON rc_application (vacancy_id, candidate_id) WHERE stage <> 'withdrawn';
CREATE INDEX rc_application_org ON rc_application (organisation_id, stage);

CREATE TABLE rc_stage_event (                 -- append-only history of every stage change
  id bigserial PRIMARY KEY,
  application_id text NOT NULL REFERENCES rc_application(id),
  from_stage text,
  to_stage text NOT NULL,
  actor_id text NOT NULL,
  reason text,
  at timestamptz NOT NULL DEFAULT now(),
  CHECK (to_stage <> 'rejected' OR reason IS NOT NULL)
);

CREATE TABLE rc_application_note (            -- internal; never exposed to candidates
  id bigserial PRIMARY KEY,
  application_id text NOT NULL REFERENCES rc_application(id),
  author_id text NOT NULL,
  body text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE rc_interview (
  id text PRIMARY KEY,
  application_id text NOT NULL REFERENCES rc_application(id),
  scheduled_at timestamptz NOT NULL,
  format text NOT NULL CHECK (format IN ('video','onsite','phone')),
  panel jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','completed','cancelled'))
);

CREATE TABLE rc_scorecard (
  id text PRIMARY KEY,
  interview_id text REFERENCES rc_interview(id),
  application_id text NOT NULL REFERENCES rc_application(id),
  evaluator_id text NOT NULL,
  rubric_version text NOT NULL,
  scores jsonb NOT NULL,                      -- per competency, 1–4
  recommendation text CHECK (recommendation IN ('strong_yes','yes','no','strong_no')),
  submitted_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE rc_discovery_consent (           -- owned by the candidate; absence = not discoverable
  candidate_id text PRIMARY KEY,
  status text NOT NULL CHECK (status IN ('opted_in','paused','withdrawn')),
  scope text NOT NULL CHECK (scope IN ('card','profile')),
  open_to jsonb NOT NULL DEFAULT '{}'::jsonb,
  availability text NOT NULL CHECK (availability IN ('immediately','1_month','3_months','not_looking')),
  consent_version text NOT NULL,
  granted_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE rc_consent_history (             -- immutable trail of grants, changes and withdrawals
  id bigserial PRIMARY KEY,
  candidate_id text NOT NULL,
  status text NOT NULL,
  scope text NOT NULL,
  consent_version text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE rc_invitation (
  id text PRIMARY KEY,
  candidate_id text NOT NULL,
  organisation_id text NOT NULL REFERENCES rc_organisation(id),
  vacancy_id text NOT NULL REFERENCES rc_vacancy(id),
  sent_by text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'sent' CHECK (status IN ('sent','accepted','declined','expired')),
  sent_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  responded_at timestamptz
);

CREATE TABLE rc_disclosure_event (            -- every time candidate data reaches an organisation
  id bigserial PRIMARY KEY,
  candidate_id text NOT NULL,
  organisation_id text NOT NULL REFERENCES rc_organisation(id),
  scope text NOT NULL CHECK (scope IN ('card','profile')),
  basis text NOT NULL CHECK (basis IN ('discovery_consent','invitation_accepted','application')),
  at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE rc_service_request (
  id text PRIMARY KEY,
  organisation_name text NOT NULL,
  contact_name text NOT NULL,
  contact_email text,
  roles text NOT NULL,
  hires int NOT NULL CHECK (hires > 0),
  timeline text,
  location text,
  scope text NOT NULL CHECK (scope IN ('full','sourcing_only','screening_and_assessment')),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','converted')),
  received_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE rc_engagement (
  id text PRIMARY KEY,
  organisation_id text NOT NULL REFERENCES rc_organisation(id),
  service_request_id text REFERENCES rc_service_request(id),
  title text NOT NULL,
  hires int NOT NULL,
  consultant_id text,
  status text NOT NULL CHECK (status IN ('requested','scoping','sourcing','screening','shortlist_shared','interviewing','offer','placed','closed')),
  commercial_model text NOT NULL CHECK (commercial_model IN ('project_fee','retainer','placement_fee','to_be_quoted')),
  commercial_ref text,                        -- contract/invoice reference in Expervia finance systems
  milestones jsonb NOT NULL DEFAULT '[]'::jsonb,
  placements_confirmed int NOT NULL DEFAULT 0,
  requested_at timestamptz NOT NULL DEFAULT now(),
  target_date date
);
CREATE TABLE rc_engagement_vacancy (
  engagement_id text NOT NULL REFERENCES rc_engagement(id) ON DELETE CASCADE,
  vacancy_id text NOT NULL REFERENCES rc_vacancy(id),
  PRIMARY KEY (engagement_id, vacancy_id)
);

CREATE TABLE rc_shortlist (
  id text PRIMARY KEY,
  engagement_id text NOT NULL REFERENCES rc_engagement(id),
  candidate_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  shared_fields text NOT NULL DEFAULT 'card' CHECK (shared_fields IN ('card','profile')),
  shared_at timestamptz,
  expires_at timestamptz
);

CREATE TABLE rc_audit_event (
  id bigserial PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  actor_id text NOT NULL,
  organisation_id text,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  detail jsonb,
  correlation_id text
);
CREATE INDEX rc_audit_org ON rc_audit_event (organisation_id, at DESC);

COMMIT;
