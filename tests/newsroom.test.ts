import path from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error: plain ESM build helper without type declarations
import { parseFrontMatter, renderMarkdown, readingMinutes } from '../scripts/content/markdown.mjs';
// @ts-expect-error: plain ESM build helper without type declarations
import { buildNewsroom, loadContent, parsePost, productUrl, renderFeed } from '../scripts/content/newsroom.mjs';
// @ts-expect-error: plain ESM build helper without type declarations
import { sitemap } from '../scripts/seo/markets.mjs';

const urls = { site: 'https://example.com/', recruiter: '' };
const ctx = { urls, assets: '/assets/', year: 2026 };
const post = (fm: string, body = 'Hello.') => `---\n${fm}\n---\n\n${body}\n`;
const valid = 'title: A post\ndate: 2026-12-01\nsummary: Short summary.';

describe('markdown', () => {
  it('reads front matter with tags, booleans and quotes', () => {
    const { data, body } = parseFrontMatter(post(`title: "Quoted: yes"\ndate: 2026-12-01\ntags: A, B ,C\ndraft: true`, 'Body'));
    expect(data).toEqual({ title: 'Quoted: yes', date: '2026-12-01', tags: ['A', 'B', 'C'], draft: true });
    expect(body.trim()).toBe('Body');
  });

  it('renders headings, lists, quotes and inline formatting', () => {
    const html: string = renderMarkdown('## Intro\n\nSome **bold**, *italic*, `code` and [a link](https://x.com).\n\n- one\n- two\n\n1. first\n2. second\n\n> quoted');
    expect(html).toContain('<h2 id="intro">Intro</h2>');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<em>italic</em>');
    expect(html).toContain('<code>code</code>');
    expect(html).toContain('<a href="https://x.com" rel="noopener">a link</a>');
    expect(html).toContain('<ul><li>one</li><li>two</li></ul>');
    expect(html).toContain('<ol><li>first</li><li>second</li></ol>');
    expect(html).toContain('<blockquote><p>quoted</p></blockquote>');
  });

  it('escapes HTML and drops unsafe links', () => {
    const html: string = renderMarkdown('<script>alert(1)</script> [x](javascript:alert(1))');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('javascript:');
  });

  it('estimates reading time of at least a minute', () => {
    expect(readingMinutes('word')).toBe(1);
    expect(readingMinutes(Array(660).fill('word').join(' '))).toBe(3);
  });
});

describe('posts', () => {
  it('takes the slug from the file name without the date', () => {
    expect(parsePost(post(valid), 'eten/blog/2026-12-01-my-first-post.md').slug).toBe('my-first-post');
  });

  it('rejects posts with missing fields or bad dates', () => {
    expect(() => parsePost(post('title: x\ndate: 2026-12-01'), 'f.md')).toThrow(/summary/);
    expect(() => parsePost(post('title: x\ndate: 1 Dec 2026\nsummary: s'), 'f.md')).toThrow(/YYYY-MM-DD/);
  });

  it('loads the repository content, newest first, without drafts', async () => {
    const content = await loadContent(path.resolve(__dirname, '../content'));
    for (const product of ['eten', 'recruiter']) for (const kind of ['blog', 'press']) {
      const list = content[product][kind] as { date: string; draft: boolean }[];
      expect(list.every((p) => !p.draft)).toBe(true);
      expect([...list].sort((a, b) => b.date.localeCompare(a.date))).toEqual(list);
    }
    expect(content.eten.blog.length).toBeGreaterThan(0);
    expect(content.recruiter.blog.length).toBeGreaterThan(0);
  });
});

describe('newsroom pages', () => {
  const content = {
    eten: { blog: [parsePost(post(valid), 'eten/blog/2026-12-01-a-post.md')], press: [] },
    recruiter: { blog: [], press: [parsePost(post('title: Launch\ndate: 2026-12-02\nsummary: News.', 'We launched.'), 'recruiter/press/2026-12-02-launch.md', 'press')] },
  };
  const out = buildNewsroom(content, ctx);
  const file = (f: string) => out.files.find((x: { file: string }) => x.file === f)?.content as string;

  it('writes index, feed and article pages under each product', () => {
    const files = out.files.map((f: { file: string }) => f.file);
    for (const f of ['blog/index.html', 'blog/feed.xml', 'blog/a-post/index.html', 'press/index.html', 'recruiter/blog/index.html', 'recruiter/press/index.html', 'recruiter/press/launch/index.html']) expect(files).toContain(f);
  });

  it('gives articles a canonical URL and structured data', () => {
    const html = file('blog/a-post/index.html');
    expect(html).toContain('<link rel="canonical" href="https://example.com/blog/a-post/">');
    expect(html).toContain('"@type":"BlogPosting"');
    const rel = file('recruiter/press/launch/index.html');
    expect(rel).toContain('<link rel="canonical" href="https://example.com/recruiter/press/launch/">');
    expect(rel).toContain('"@type":"NewsArticle"');
    expect(rel).toContain('LAGOS, Nigeria, 2 December 2026');
    expect(rel).toContain('About Expervia Technologies');
  });

  it('shows an empty state when a section has no posts', () => {
    expect(file('press/index.html')).toContain('No press releases yet');
    expect(file('recruiter/blog/index.html')).toContain('New articles are on the way');
  });

  it('adds every section and article to the sitemap', () => {
    const locs = out.sitemap.map((e: { loc: string }) => e.loc);
    expect(locs).toEqual(expect.arrayContaining(['https://example.com/blog/', 'https://example.com/blog/a-post/', 'https://example.com/press/', 'https://example.com/recruiter/press/launch/']));
    const xml: string = sitemap(urls, '2026-12-16', out.sitemap);
    expect(xml).toContain('<loc>https://example.com/recruiter/press/launch/</loc>');
  });

  it('uses the Recruiter subdomain when it is set', () => {
    expect(productUrl('recruiter', 'blog/', { ...urls, recruiter: 'https://recruiter.example.com' })).toBe('https://recruiter.example.com/blog/');
  });

  it('writes a valid RSS item per post', () => {
    const rss: string = renderFeed('eten', 'blog', content.eten.blog, ctx);
    expect(rss).toContain('<guid isPermaLink="true">https://example.com/blog/a-post/</guid>');
    expect((rss.match(/<item>/g) ?? []).length).toBe(1);
  });
});
