# Changelog

## 2026-12-15 — Expervia Recruiter (preview)
- Added Expervia Recruiter at `/recruiter`: own homepage, brand, public and role-adaptive navigation.
- Employer, candidate and consultant dashboards with sample data; ATS pipeline with validated stage moves; consent-first talent discovery; explainable matching reusing Talent Intelligence provenance rules.
- Additive migration `002_recruiter` (rc_* tables), service contracts, two reference API handlers, 13 new tests.
- ETEN routes moved into the `(eten)` route group; URLs unchanged. ETEN landing footer links to Recruiter.
- Static preview now also emits `preview-dist/recruiter/index.html`.
