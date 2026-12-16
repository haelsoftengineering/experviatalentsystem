/**
 * Badge artwork as SVG strings (no DOM, so the Worker, the app and the image script can all use it).
 * Brand colours follow src/app/globals.css.
 */
import { levelLabel } from '@/domain/proficiency';
import { credentialId, type SkillBadge, type VerifiedProvenance } from '@/domain/badges';
import type { ProficiencyLevel } from '@/domain/types';

const C = { navy: '#110263', navy2: '#1d0f7a', brand: '#4a16c4', brand2: '#6a3ce0', lav: '#c9b8ff', gold: '#ffe58a', teal: '#0e9f86', white: '#ffffff' };
const FONT = `'Plus Jakarta Sans', 'Segoe UI', system-ui, -apple-system, Helvetica, Arial, sans-serif`;

export const escXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Greedy word wrap into at most `max` lines; the last line is shortened with an ellipsis. */
export function wrap(text: string, width: number, max: number): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const w of text.split(/\s+/).filter(Boolean)) {
    if (!cur) cur = w;
    else if ((cur + ' ' + w).length <= width) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  if (lines.length > max) {
    const kept = lines.slice(0, max);
    kept[max - 1] = kept[max - 1].slice(0, width - 1).replace(/\s+\S*$/, '') + '…';
    return kept;
  }
  return lines;
}

const routeName = (p: VerifiedProvenance) => (p === 'formally_assessed' ? 'ASSESSED' : 'EVIDENCE-VALIDATED');
const routeColour = (p: VerifiedProvenance) => (p === 'formally_assessed' ? C.lav : '#7fe0cd');

function pips(level: ProficiencyLevel, cx: number, y: number, size: number, gap: number) {
  const total = 4 * size + 3 * gap;
  return [1, 2, 3, 4].map((i) => {
    const x = cx - total / 2 + (i - 1) * (size + gap);
    return `<rect x="${x}" y="${y}" width="${size}" height="${Math.round(size * 0.42)}" rx="${Math.round(size * 0.21)}" fill="${i <= level ? C.gold : 'rgba(255,255,255,.18)'}"/>`;
  }).join('');
}

/** Hexagonal seal with check mark, centred on (cx, cy). */
function seal(cx: number, cy: number, r: number, p: VerifiedProvenance) {
  const pts = (rr: number) => Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
  const s = r / 40;
  return `<polygon points="${pts(r)}" fill="${C.gold}"/>
<polygon points="${pts(r * 0.84)}" fill="${p === 'formally_assessed' ? C.brand : C.teal}"/>
<path d="M ${cx - 15 * s} ${cy + 1 * s} l ${10 * s} ${10 * s} l ${20 * s} ${-21 * s}" fill="none" stroke="${C.white}" stroke-width="${7 * s}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/** Square badge (600 × 600) with the holder's details: shown on the verification page and offered as a download. */
export function badgeSvg(b: Pick<SkillBadge, 'id' | 'skillName' | 'level' | 'provenance' | 'holderName' | 'verifiedAt'>): string {
  const name = wrap(b.skillName, 20, 2);
  const nameY = name.length === 1 ? 318 : 296;
  const holder = wrap(b.holderName, 30, 1)[0] ?? '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600" role="img" aria-label="${escXml(`${b.skillName}, ETEN Verified Skill, Level ${b.level} ${levelLabel(b.level)}, held by ${b.holderName}`)}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.navy2}"/><stop offset="1" stop-color="${C.navy}"/></linearGradient></defs>
<rect width="600" height="600" rx="48" fill="url(#g)"/>
<rect x="14" y="14" width="572" height="572" rx="38" fill="none" stroke="${C.gold}" stroke-opacity=".55" stroke-width="2"/>
<circle cx="520" cy="80" r="150" fill="${C.brand2}" opacity=".18"/>
${seal(300, 128, 62, b.provenance)}
<text x="300" y="232" text-anchor="middle" font-family="${FONT}" font-size="19" font-weight="800" letter-spacing="4" fill="${C.gold}">ETEN VERIFIED SKILL</text>
${name.map((l, i) => `<text x="300" y="${nameY + i * 50}" text-anchor="middle" font-family="${FONT}" font-size="44" font-weight="800" fill="${C.white}">${escXml(l)}</text>`).join('\n')}
${pips(b.level, 300, 380, 58, 12)}
<text x="300" y="440" text-anchor="middle" font-family="${FONT}" font-size="24" font-weight="700" fill="${C.white}">Level ${b.level} · ${levelLabel(b.level)}</text>
<text x="300" y="474" text-anchor="middle" font-family="${FONT}" font-size="15" font-weight="800" letter-spacing="2.5" fill="${routeColour(b.provenance)}">${routeName(b.provenance)} · ${escXml(b.verifiedAt.slice(0, 7))}</text>
<line x1="90" y1="502" x2="510" y2="502" stroke="${C.white}" stroke-opacity=".15"/>
<text x="300" y="534" text-anchor="middle" font-family="${FONT}" font-size="19" font-weight="700" fill="${C.white}">${escXml(holder)}</text>
<text x="300" y="560" text-anchor="middle" font-family="${FONT}" font-size="13" font-weight="600" letter-spacing="1" fill="${C.lav}">${b.id ? `${escXml(credentialId(b.id))} · ` : ''}Expervia Technologies</text>
</svg>`;
}

/**
 * Social preview image (1200 × 627, LinkedIn's recommended size) for a level and verification route.
 * It carries no personal data, so the same eight images serve every badge; the page title names the skill and holder.
 * Rendered to JPEG by scripts/badges/render-og.mjs, because LinkedIn does not show SVG previews.
 */
export function ogSvg(level: ProficiencyLevel, p: VerifiedProvenance): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="627" viewBox="0 0 1200 627">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.navy2}"/><stop offset="1" stop-color="${C.navy}"/></linearGradient></defs>
<rect width="1200" height="627" fill="url(#g)"/>
<circle cx="1080" cy="60" r="300" fill="${C.brand2}" opacity=".16"/>
<circle cx="120" cy="640" r="220" fill="${C.brand2}" opacity=".12"/>
${seal(300, 313, 170, p)}
<text x="560" y="200" font-family="${FONT}" font-size="30" font-weight="800" letter-spacing="6" fill="${C.gold}">ETEN VERIFIED SKILL</text>
<text x="560" y="290" font-family="${FONT}" font-size="76" font-weight="800" fill="${C.white}">Level ${level}</text>
<text x="560" y="366" font-family="${FONT}" font-size="56" font-weight="700" fill="${C.white}">${levelLabel(level)}</text>
${[1, 2, 3, 4].map((i) => `<rect x="${560 + (i - 1) * 96}" y="400" width="84" height="22" rx="11" fill="${i <= level ? C.gold : 'rgba(255,255,255,.18)'}"/>`).join('')}
<text x="560" y="480" font-family="${FONT}" font-size="26" font-weight="800" letter-spacing="3" fill="${routeColour(p)}">${routeName(p)}</text>
<text x="560" y="528" font-family="${FONT}" font-size="24" font-weight="600" fill="${C.lav}">Reviewed by an authorised assessor</text>
<text x="560" y="564" font-family="${FONT}" font-size="24" font-weight="700" fill="${C.white}">Expervia Technologies</text>
</svg>`;
}
