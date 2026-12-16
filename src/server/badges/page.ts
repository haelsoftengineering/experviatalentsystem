/**
 * Public verification page for a shared badge (server-rendered HTML string, no client script).
 * LinkedIn reads the Open Graph tags to build the post preview, and links here from the "Show credential" button.
 */
import {
  BADGE_ISSUER, BADGE_STATE_TEXT, badgeTitle, credentialId, ogImagePath, provenanceLabel, provenanceText, type BadgeState, type SkillBadge,
} from '@/domain/badges';
import { LEVELS, levelLabel } from '@/domain/proficiency';
import { badgeSvg, escXml as e } from '@/lib/badgeArt';

const fmt = (iso: string) => new Date(iso.length === 10 ? iso + 'T00:00:00Z' : iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const CSS = `:root{color-scheme:light;--navy:#110263;--brand:#4a16c4;--lav:#c9b8ff;--lav2:#f1ecfd;--gold:#ffe58a;--ink:#17122e;--ink2:#4a4566;--muted:#6c6788;--line:#e4e0f0;--ok:#0b7a66;--okbg:#e2f5f0;--warn:#8a5a00;--warnbg:#fff3d6;--bad:#b42318;--badbg:#fde8e6}
*{box-sizing:border-box}body{margin:0;background:#f7f6fb;color:var(--ink);font:16px/1.6 'Plus Jakarta Sans',system-ui,-apple-system,'Segoe UI',sans-serif;-webkit-font-smoothing:antialiased}
a{color:var(--brand)}.top{background:var(--navy);padding:14px 20px}.top .in{max-width:980px;margin:auto;display:flex;align-items:center;gap:12px}
.top img{height:28px;width:auto;display:block}.top span{border-left:1px solid rgba(255,255,255,.25);padding-left:12px;font-weight:800;color:var(--gold)}
main{max-width:980px;margin:0 auto;padding:32px 20px 56px}h1{font-size:clamp(26px,3.4vw,36px);line-height:1.15;margin:0 0 6px;color:var(--navy);font-weight:800}
.lead{color:var(--ink2);margin:0 0 22px}.status{display:flex;gap:12px;align-items:flex-start;border-radius:14px;padding:14px 16px;margin:0 0 24px;font-size:15px}
.status b{display:block;font-size:16px}.ok{background:var(--okbg);color:var(--ok)}.warn{background:var(--warnbg);color:var(--warn)}.bad{background:var(--badbg);color:var(--bad)}
.dot{width:12px;height:12px;border-radius:50%;background:currentColor;margin-top:6px;flex:none}
.grid{display:grid;grid-template-columns:minmax(0,340px) minmax(0,1fr);gap:28px;align-items:start}@media(max-width:760px){.grid{grid-template-columns:1fr}}
.art svg{width:100%;height:auto;display:block;border-radius:24px;box-shadow:0 10px 40px rgba(17,2,99,.18)}
.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:6px 20px}dl{margin:0}
.row{display:grid;grid-template-columns:180px 1fr;gap:12px;padding:12px 0;border-bottom:1px solid var(--line)}.row:last-child{border:0}@media(max-width:520px){.row{grid-template-columns:1fr;gap:0}}
dt{color:var(--muted);font-size:14px}dd{margin:0;font-weight:600}dd small{display:block;font-weight:400;color:var(--ink2)}
h2{font-size:18px;margin:32px 0 10px;color:var(--navy)}.scale{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}@media(max-width:640px){.scale{grid-template-columns:1fr 1fr}}
.scale div{background:#fff;border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:13.5px;color:var(--ink2)}.scale .on{border-color:var(--brand);background:var(--lav2)}.scale strong{display:block;color:var(--ink)}
.note{font-size:14px;color:var(--ink2)}footer{border-top:1px solid var(--line);margin-top:36px;padding-top:18px;font-size:14px;color:var(--muted)}`;

function shell(o: { title: string; description: string; url: string; image?: string; body: string }) {
  return `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(o.title)}</title>
<meta name="description" content="${e(o.description)}">
<meta name="robots" content="noindex">
<meta property="og:type" content="website"><meta property="og:site_name" content="ETEN Talent · Expervia Technologies">
<meta property="og:title" content="${e(o.title)}"><meta property="og:description" content="${e(o.description)}"><meta property="og:url" content="${e(o.url)}">
${o.image ? `<meta property="og:image" content="${e(o.image)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="627"><meta name="twitter:card" content="summary_large_image">` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>${CSS}</style></head>
<body><header class="top"><div class="in"><a href="/"><img src="/assets/logo-white.png" alt="Expervia Technologies" width="114" height="28"></a><span>ETEN Talent</span></div></header>
<main>${o.body}
<footer>ETEN verified skill badges are issued by ${BADGE_ISSUER} from the holder’s ETEN skills record, and only for results approved by an authorised assessor. Self-declared and self-assessed levels are never issued as badges. <a href="/">About ETEN Talent</a></footer>
</main></body></html>`;
}

export function verificationPage(o: { state: BadgeState; badge?: SkillBadge; url: string; origin: string }) {
  const st = BADGE_STATE_TEXT[o.state];
  const status = `<div class="status ${st.tone}" role="status"><span class="dot" aria-hidden="true"></span><div><b>${e(st.title)}</b>${e(st.body)} Checked ${fmt(new Date().toISOString())}.</div></div>`;
  const b = o.badge;
  if (!b) {
    return shell({
      title: 'ETEN badge no longer shared', description: 'The holder has stopped sharing this ETEN verified skill badge.', url: o.url,
      body: `<h1>Badge not shared</h1><p class="lead">This link pointed to an ETEN verified skill badge.</p>${status}`,
    });
  }
  const title = `${b.holderName}: ${badgeTitle(b)}`;
  const description = `${b.holderName} holds a verified ${b.skillName} level of ${b.level} (${levelLabel(b.level)}) on the ETEN four-level scale. ${provenanceText(b.provenance)}. Issued by ${BADGE_ISSUER}.`;
  const row = (k: string, v: string, small?: string) => `<div class="row"><dt>${k}</dt><dd>${v}${small ? `<small>${small}</small>` : ''}</dd></div>`;
  const body = `<h1>${e(b.skillName)}: Level ${b.level} (${levelLabel(b.level)})</h1>
<p class="lead">ETEN verified skill badge held by <strong>${e(b.holderName)}</strong></p>
${status}
<div class="grid"><div class="art">${badgeSvg(b)}</div>
<div class="card"><dl>
${row('Holder', e(b.holderName))}
${row('Skill', e(b.skillName), b.domainName ? e(b.domainName) : undefined)}
${row('Verified level', `Level ${b.level} · ${levelLabel(b.level)}`, e(LEVELS[b.level - 1].meaning))}
${row('How it was verified', e(provenanceLabel(b.provenance)), e(provenanceText(b.provenance)) + '.')}
${row('Verified on', fmt(b.verifiedAt))}
${row('Assessment standard', `Rubric ${e(b.rubricVersion)}`, `ETEN skills framework ${e(b.frameworkVersion)}`)}
${row('Credential ID', e(credentialId(b.id)))}
${row('Issued by', BADGE_ISSUER, `Shared by the holder since ${fmt(b.issuedAt)}`)}
</dl></div></div>
<h2>The ETEN four-level scale</h2>
<div class="scale">${LEVELS.map((l) => `<div class="${l.level === b.level ? 'on' : ''}"><strong>L${l.level} ${l.label}</strong>${e(l.meaning)}</div>`).join('')}</div>
<p class="note" style="margin-top:14px">This badge confirms a level on ETEN’s own skills framework. It is not a vendor certification, and it doesn’t show the holder’s assessment answers, feedback or other skills.</p>`;
  return shell({ title, description, url: o.url, image: o.origin + ogImagePath(b.level, b.provenance), body });
}

export function notFoundPage(url: string) {
  return shell({
    title: 'ETEN badge not found', description: 'No ETEN verified skill badge matches this link.', url,
    body: `<h1>Badge not found</h1><p class="lead">No ETEN verified skill badge matches this link. Check that the whole link was copied, or ask the holder for a new one.</p>`,
  });
}
