# Blog and Press content

Every article on the ETEN Talent and Expervia Recruiter Blog and Press pages is a Markdown file in this folder.
The build (`npm run preview:build`) turns each one into its own page, adds it to the section's index page,
its RSS feed and `sitemap.xml`.

| Folder | Published at |
|---|---|
| `content/eten/blog/` | `/blog/<slug>/` |
| `content/eten/press/` | `/press/<slug>/` |
| `content/recruiter/blog/` | `/recruiter/blog/<slug>/` |
| `content/recruiter/press/` | `/recruiter/press/<slug>/` |

## Add a post

1. Copy an existing file in the right folder and rename it `YYYY-MM-DD-short-title.md`. The part after the date becomes the URL (the slug).
2. Edit the front matter between the `---` lines, then write the article below it.
3. Commit to `main`. Cloudflare rebuilds and the post goes live.

```markdown
---
title: How to choose a technology career path
date: 2026-12-10
summary: One or two sentences. Shown on cards, in search results and in the RSS feed.
author: ETEN Editorial Team
category: Career paths
tags: Career paths, Cloud, Skills
draft: false
---

The first paragraph of the article.

## A section heading

Text with **bold**, *italic*, [a link](https://experviatechnologies.com) and lists:

- one
- two

> A pull quote.
```

| Field | Required | Notes |
|---|---|---|
| `title` | yes | The page heading and `<title>`. |
| `date` | yes | `YYYY-MM-DD`. Newest posts are listed first. |
| `summary` | yes | Also the meta description, so keep it under about 160 characters. |
| `author` | no | Defaults to Expervia Technologies. |
| `category` | no | Blog only. The blog index has a filter for each category. |
| `tags` | no | Comma separated. |
| `location` | no | Press only. The dateline city, default `Lagos, Nigeria`. |
| `updated` | no | `YYYY-MM-DD`, shown as "Updated …" and used as `dateModified`. |
| `slug` | no | Overrides the URL taken from the file name. |
| `draft` | no | `true` keeps the post off the live site. |

Press releases get the dateline, the "About Expervia Technologies" paragraph and the media contact added
automatically, so don't repeat them in the file.

## Preview drafts

`SHOW_DRAFTS=1 npm run preview:build` builds draft posts too, so you can read them in `preview-dist/` before
setting `draft: false`. Never deploy a build made with `SHOW_DRAFTS=1`.
