# Expervia Recruiter jobs (Google job search)

Every **real, open** vacancy in this folder is published as its own page at `/recruiter/jobs/<slug>/`, listed on
`/recruiter/jobs/`, added to `sitemap.xml`, and marked up with schema.org `JobPosting` so it can appear in
Google's job search results.

> Only publish vacancies that genuinely exist and are open. Google removes sites from job search for fake,
> sample or expired postings. The sample vacancies in the click-through preview are never published here.

## Add a vacancy

1. Create `content/recruiter/jobs/<company>-<job-title>.md`. The file name (lowercase words joined by hyphens) becomes the URL.
2. Fill in the front matter and write the **full** job description below it (at least 80 words: what the job is,
   responsibilities, requirements and skills, working hours, how to apply). The build refuses thin descriptions.
3. Commit to `main`. Cloudflare rebuilds and the page goes live. Then ask Google to crawl it (see below).

```markdown
---
title: Cloud Engineer
company: Lumen Ledger Ltd
company_website: https://example.com
summary: Build and run the secure Azure and AWS environments behind our payments platform.
posted: 2026-12-16
closes: 2027-01-31
employment_type: full_time
workplace: hybrid
city: Lagos
region: Lagos State
country: NG
salary_min: 900000
salary_max: 1400000
salary_currency: NGN
salary_period: month
experience: 2+ years hands-on with a major cloud platform
experience_months: 24
apply_url: https://example.com/careers/cloud-engineer
---

## About the role
...

## What you will do
- ...

## What you need
- ...

## Hours and benefits
...
```

| Field | Required | Notes |
|---|---|---|
| `title` | yes | The job title only. No job codes, salary, dates, locations or company names. |
| `company` | yes | The hiring organisation's name. Use `Confidential` for anonymous hiring. |
| `summary` | yes | One or two sentences, shown on the jobs list and in search snippets. |
| `posted` | yes | `YYYY-MM-DD`, the date the vacancy was first published. |
| `closes` | yes | `YYYY-MM-DD`. After this date the page is removed at the next build (see "Closing vacancies"). |
| `employment_type` | yes | `full_time`, `part_time`, `contract`, `temporary`, `internship` or `volunteer`. Comma separated if more than one. |
| `workplace` | no | `onsite` (default), `hybrid` or `remote` (100% remote only). |
| `city`, `country` | yes, unless remote | `country` is a two-letter code: `NG`, `GH`, `KE`, `ZA`, `GB` ... |
| `region`, `street`, `postal_code` | no | Make the location more precise. Recommended by Google. |
| `remote_countries` | yes, if remote | Where applicants may live, for example `NG, GH, KE`. |
| `salary_min`, `salary_max` | no | Only if the employer provided them. Needs `salary_currency` (`NGN`, `USD` ...) and `salary_period` (`hour`, `day`, `week`, `month`, `year`). |
| `experience` | no | Shown on the page, for example `3+ years in DevOps`. |
| `experience_months` | no | The same as a number of months, for Google. |
| `education` | no | `high_school`, `associate_degree`, `bachelor_degree`, `professional_certificate` or `postgraduate_degree`. |
| `apply_url` or `apply_email` | one of them | Where the Apply button goes. `apply_url` must be `https://`. |
| `company_logo` | no | Full `https://` URL of a square logo. |
| `job_id` | no | The employer's reference. Defaults to the slug. |
| `managed` | no | `true` shows "Recruitment managed by Expervia". |
| `updated` | no | `YYYY-MM-DD`, set it when you change a live vacancy so Google recrawls it. |
| `draft` | no | `true` keeps it off the live site. `SHOW_DRAFTS=1 npm run preview:build` previews drafts. |

Everything in the markup (salary, location, closing date) is also shown on the page, as Google requires.

## Closing vacancies

* Google stops showing a vacancy after its `closes` date (`validThrough`).
* The next build after that date deletes the page (it then returns 404) and drops it from the sitemap.
  Cloudflare only rebuilds when something is pushed, so to remove filled or closed vacancies promptly either delete
  the file, set an earlier `closes` date, or trigger a rebuild (a Cloudflare deploy hook on a daily schedule does this
  automatically).
* Visitors who open a page after its closing date see "This vacancy closed …" and no Apply button.

## Getting listed faster

1. In Google Search Console, add the site, submit `https://<site>/sitemap.xml`, and use **URL Inspection → Request
   indexing** for a new vacancy.
2. Check a page with Google's [Rich Results Test](https://search.google.com/test/rich-results).
3. Google recommends its Indexing API for job pages; it needs a Google Cloud service account and is not set up yet.
