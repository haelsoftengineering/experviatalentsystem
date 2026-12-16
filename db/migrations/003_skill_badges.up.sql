-- Shareable verified-skill badges — additive schema (PostgreSQL 14+). Runs AFTER 001_talent_intelligence.
-- The preview stores badges in Cloudflare KV; this is the equivalent table for ETEN's own database.
-- A badge only ever points at an APPROVED formally_assessed / evidence_validated ti_skill_assessment row.
-- The public page re-checks that row on every view, so the badge never outlives the result behind it.
BEGIN;

CREATE TABLE ti_skill_badge (
  id text PRIMARY KEY CHECK (id ~ '^[a-km-np-z2-9]{16}$'),   -- 80 random bits; also the public URL and credential ID
  member_id text NOT NULL,                                     -- existing ETEN member ID
  skill_id text NOT NULL REFERENCES ti_skill(id),
  assessment_id uuid NOT NULL REFERENCES ti_skill_assessment(id),
  holder_name text NOT NULL,                                   -- name the member agreed to show, captured at share time
  level smallint NOT NULL CHECK (level BETWEEN 1 AND 4),
  provenance text NOT NULL CHECK (provenance IN ('formally_assessed','evidence_validated')),
  status text NOT NULL DEFAULT 'shared' CHECK (status IN ('shared','withdrawn')),
  issued_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (member_id, assessment_id)                            -- one badge per verified result; re-sharing reuses it
);
CREATE INDEX ti_skill_badge_member ON ti_skill_badge(member_id);

COMMIT;
