-- Rolls back 003_skill_badges only.
BEGIN;
DROP TABLE IF EXISTS ti_skill_badge;
COMMIT;
