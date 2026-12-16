// A small, dependency-free Markdown renderer for the Blog and Press pages.
//
// Supports what articles need and nothing more: front matter, headings (##, ###), paragraphs,
// bullet and numbered lists, blockquotes, horizontal rules, **bold**, *italic*, `code` and [links](url).
// All text is HTML-escaped, so a post cannot inject markup or scripts.

export const escapeHtml = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Split a file into front matter and body. Front matter is simple `key: value` lines between `---` fences.
 * `tags: a, b` becomes an array; `true` / `false` become booleans; surrounding quotes are dropped.
 */
export function parseFrontMatter(src) {
  const text = src.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const m = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { data: {}, body: text };
  const data = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim().replace(/^(['"])(.*)\1$/, '$2');
    if (v === 'true') v = true;
    else if (v === 'false') v = false;
    else if (kv[1] === 'tags') v = v.split(',').map((t) => t.trim()).filter(Boolean);
    data[kv[1]] = v;
  }
  return { data, body: text.slice(m[0].length) };
}

const SAFE_URL = /^(https?:\/\/|mailto:|tel:|\/|#|\.\.?\/)/i;

/** Inline formatting on already-escaped text. */
function inline(raw) {
  const codes = [];
  let s = escapeHtml(raw).replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (all, label, href) => {
    const url = href.replace(/&amp;/g, '&');
    if (!SAFE_URL.test(url)) return label;
    const ext = /^https?:\/\//i.test(url) ? ' rel="noopener"' : '';
    return `<a href="${escapeHtml(url)}"${ext}>${label}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[+i]}</code>`);
}

/** Render Markdown to HTML. Headings get ids so they can be linked to. */
export function renderMarkdown(md) {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  const ids = new Set();
  const slugId = (t) => {
    const base = t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
    let id = base;
    for (let n = 2; ids.has(id); n++) id = `${base}-${n}`;
    ids.add(id);
    return id;
  };
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const h = line.match(/^(#{2,4})\s+(.*)$/);
    if (h) {
      const lvl = h[1].length;
      out.push(`<h${lvl} id="${slugId(h[2])}">${inline(h[2])}</h${lvl}>`);
      i++; continue;
    }
    if (/^(-{3,}|\*{3,})\s*$/.test(line)) { out.push('<hr>'); i++; continue; }
    if (/^>\s?/.test(line)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
      out.push(`<blockquote>${renderMarkdown(buf.join('\n'))}</blockquote>`);
      continue;
    }
    const list = line.match(/^(\s*)([-*]|\d+\.)\s+/);
    if (list) {
      const ordered = /\d/.test(list[2]);
      const items = [];
      while (i < lines.length) {
        const li = lines[i].match(/^\s*([-*]|\d+\.)\s+(.*)$/);
        if (li && /\d/.test(li[1]) === ordered) { items.push(li[2]); i++; }
        else if (lines[i].trim() && /^\s{2,}/.test(lines[i]) && items.length) { items[items.length - 1] += ' ' + lines[i].trim(); i++; }
        else break;
      }
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</${tag}>`);
      continue;
    }
    const buf = [];
    while (i < lines.length && lines[i].trim() && !/^(#{2,4}\s|>|\s*([-*]|\d+\.)\s+|-{3,}\s*$)/.test(lines[i])) buf.push(lines[i++].trim());
    out.push(`<p>${inline(buf.join(' '))}</p>`);
  }
  return out.join('\n');
}

/** Plain text of a Markdown body, for word counts and feed summaries. */
export const plainText = (md) => md.replace(/^#+\s+/gm, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*`>_]/g, '').replace(/\s+/g, ' ').trim();

/** Minutes to read at about 220 words a minute, never less than one. */
export const readingMinutes = (md) => Math.max(1, Math.round(plainText(md).split(' ').filter(Boolean).length / 220));
