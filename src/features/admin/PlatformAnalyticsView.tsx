'use client';
/**
 * Platform analytics for Expervia administrators: sign-ups, skill verifications and hires across
 * ETEN Talent and Expervia Recruiter, in one place.
 *
 * Two sources, labelled on screen:
 *  - Monthly trends come from the nightly aggregate (sample file today, GET /api/admin/analytics later).
 *  - "Live Recruiter pipeline" is calculated from the Recruiter pipeline itself with the same function
 *    as each employer's Outcomes page, so the two always agree.
 */
import { useCallback, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { useStore } from '@/state/store';
import { RecruiterStoreProvider, RC_TODAY, useRecruiter, useSkillEvidence } from '@/state/recruiterStore';
import { can, MIN_COHORT, ROLE_LABEL } from '@/domain/permissions';
import {
  analyticsCsv, MARKET_LABEL, MARKETS, METRICS, platformOutcomes, summarise, type MarketCode, type MetricKey, type MonthRow, type PlatformSummary,
} from '@/domain/platformAnalytics';
import { FUNNEL_LABEL, SOURCE_LABEL, type FunnelStep } from '@/domain/recruiter/journey';
import { MARKET_SHARE, PLATFORM_FRESHNESS, PLATFORM_MONTHS, PRODUCT_LAUNCH, RECRUITER_PILOT_START } from '@/data/platformAnalytics';
import { Card, Empty, fmtDate, PageHead, SampleNote, Stat } from '@/components/ui';
import { Icon } from '@/components/icons';
import { AppLink, R } from '@/lib/nav';

/** Categorical slots, validated together (lightness band, chroma, CVD and normal-vision separation, contrast on white). */
const C = { eten: '#6a3ce0', recruiter: '#0e9f86', employer: '#c2620a' } as const;

type ProductFilter = 'both' | 'eten' | 'recruiter';
const RANGES = [3, 6, 12] as const;

const monthName = (m: string, long = false) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: long ? 'long' : 'short', year: long ? 'numeric' : '2-digit', timeZone: 'UTC' });
const pct = (r: number | null, digits = 0) => (r === null ? '—' : `${(r * 100).toFixed(digits)}%`);
const fmt = (n: number) => n.toLocaleString('en-GB');
const nextMonth = (m: string, add: number) => { const d = new Date(`${m}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + add); return d.toISOString().slice(0, 7); };

/** Width of an element in CSS pixels, so charts draw at 1:1 and their text stays a readable size. */
function useWidth(fallback: number): [(el: HTMLDivElement | null) => void, number] {
  const [w, setW] = useState(fallback);
  const ro = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLDivElement | null) => {
    ro.current?.disconnect();
    ro.current = null;
    if (!el) return;
    ro.current = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    ro.current.observe(el);
    setW(Math.max(260, Math.round(el.getBoundingClientRect().width)) || fallback);
  }, [fallback]);
  return [ref, w];
}

export function PlatformAnalyticsView() {
  const { s } = useStore();
  if (!can(s.role, 'view_aggregate_analytics')) {
    return <Empty icon="lock" title="Platform analytics is for Expervia administrators">Switch the demo role to ETEN Administrator to see it.</Empty>;
  }
  return <RecruiterStoreProvider><Dashboard /></RecruiterStoreProvider>;
}

function Dashboard() {
  const { s } = useStore();
  const [months, setMonths] = useState<(typeof RANGES)[number]>(6);
  const [market, setMarket] = useState<MarketCode | 'all'>('all');
  const [product, setProduct] = useState<ProductFilter>('both');
  const sum = useMemo(() => summarise(PLATFORM_MONTHS, { months, market, shares: MARKET_SHARE, launched: PRODUCT_LAUNCH }), [months, market]);
  const showEten = product !== 'recruiter';
  const showRc = product !== 'eten';

  const csvKeys = (Object.keys(METRICS) as MetricKey[]).filter((k) => (METRICS[k].product === 'eten' ? showEten : showRc));
  const csvHref = `data:text/csv;charset=utf-8,${encodeURIComponent(`# Expervia platform analytics (sample); ${months} months to ${PLATFORM_FRESHNESS.lastMonth}; market=${market}; cells under ${MIN_COHORT} suppressed\n${analyticsCsv(sum, csvKeys)}`)}`;
  const vsPrev = `vs previous ${months} months`;

  return (
    <div className="stack-lg">
      <PageHead kicker={<><Icon name="chart" size={15} /> ETEN Talent + Expervia Recruiter · signed in as {ROLE_LABEL[s.role]}</>} title="Platform analytics"
        lead="Sign-ups, skill verifications and hires across both platforms. Aggregates only: no individual members or candidates are shown." />

      <div className="filters">
        <div className="seg-ctl" role="group" aria-label="Period">
          {RANGES.map((m) => <button key={m} className={months === m ? 'on' : ''} aria-pressed={months === m} onClick={() => setMonths(m)}>{m} months</button>)}
        </div>
        <div className="seg-ctl" role="group" aria-label="Platform">
          {([['both', 'Both platforms'], ['eten', 'ETEN Talent'], ['recruiter', 'Recruiter']] as const).map(([v, l]) => <button key={v} className={product === v ? 'on' : ''} aria-pressed={product === v} onClick={() => setProduct(v)}>{l}</button>)}
        </div>
        <select className="sel" value={market} onChange={(e) => setMarket(e.target.value as MarketCode | 'all')} aria-label="Country">
          <option value="all">All countries</option>
          {MARKETS.map((m) => <option key={m} value={m}>{MARKET_LABEL[m]}</option>)}
        </select>
        <span className="grow" />
        <span className="fresh small"><Icon name="clock" size={14} /> {monthName(sum.months[0], true)} to {monthName(sum.months[sum.months.length - 1], true)} · data as of {fmtDate(PLATFORM_FRESHNESS.generatedAt)}</span>
        <a className="btn btn-ghost btn-sm" href={csvHref} download={`expervia-platform-analytics-${months}m-${market}.csv`}><Icon name="external" size={14} /> Export CSV</a>
      </div>

      <div className="stats">
        {showEten && <Kpi label="New ETEN members" k="etenSignups" sum={sum} vs={vsPrev} tone="brand" />}
        {showEten && <Kpi label="Skills verified" k="verificationsApproved" sum={sum} vs={vsPrev} tone="ok" />}
        {showRc && <Kpi label="New Recruiter candidates" k="recruiterCandidates" sum={sum} vs={vsPrev} />}
        {showRc && <Kpi label="Employers registered" k="employers" sum={sum} vs={vsPrev} />}
        {showRc && <Kpi label="Vacancies published" k="vacanciesPublished" sum={sum} vs={vsPrev} />}
        {showRc && <Kpi label="Hires" k="hires" sum={sum} vs={vsPrev} tone="ok" extra={sum.current.hires ? `${pct(sum.rates.verifiedHireShare)} with every required skill verified` : undefined} />}
      </div>

      <Card title="Sign-ups by month" sub={showRc && sum.months[0] < RECRUITER_PILOT_START ? `Recruiter opened to pilot employers in ${monthName(RECRUITER_PILOT_START, true)}, so its lines start there.` : 'New accounts each month'}>
        <TrendChart rows={sum.series} series={[
          ...(showEten ? [{ key: 'etenSignups' as const, label: 'ETEN members', color: C.eten }] : []),
          ...(showRc ? [{ key: 'recruiterCandidates' as const, label: 'Recruiter candidates', color: C.recruiter }, { key: 'employers' as const, label: 'Employers', color: C.employer }] : []),
        ]} />
      </Card>

      <div className="grid g-2">
        {showEten && (
          <Card title="Skill verifications" sub="Assessor outcomes each month. Only approved outcomes count as verified.">
            <div className="mini-stats">
              <MiniStat label="Requested" value={fmt(sum.current.verificationsRequested)} />
              <MiniStat label="Approval rate" value={pct(sum.rates.verificationApproval)} />
              <MiniStat label="Verified per 100 new members" value={sum.rates.verifiedPer100Members === null ? '—' : sum.rates.verifiedPer100Members.toFixed(0)} />
            </div>
            <StackedBars rows={sum.series} segments={[
              { key: 'verificationsApproved', label: 'Approved (verified)', color: C.recruiter },
              { key: 'verificationsChangesRequested', label: 'Changes requested', color: C.employer },
            ]} />
          </Card>
        )}
        {showRc && (
          <Card title="Hires" sub="Hires each month, split by whether the person met every required skill with verified evidence.">
            <div className="mini-stats">
              <MiniStat label="Applications" value={fmt(sum.current.applications)} />
              <MiniStat label="Application to hire" value={pct(sum.rates.applicationToHire, 1)} />
              <MiniStat label="ETEN discovery opt-ins" value={fmt(sum.current.discoveryOptIns)} />
            </div>
            <StackedBars rows={sum.series} segments={[
              { key: 'hiresVerified', label: 'Verified skills', color: C.recruiter },
              { key: 'hiresOther', label: 'Other hires', color: C.eten, derive: (r) => r.hires - r.hiresVerified },
            ]} />
          </Card>
        )}
      </div>

      <ByCountry sum={sum} showEten={showEten} showRc={showRc} />

      {showRc && <LivePipeline />}

      <Card title="How these figures are defined">
        <dl className="pa-defs">
          {(Object.keys(METRICS) as MetricKey[]).filter((k) => (METRICS[k].product === 'eten' ? showEten : showRc)).map((k) => (
            <div key={k}><dt>{METRICS[k].label}</dt><dd className="muted small">{METRICS[k].def}</dd></div>
          ))}
          <div><dt>Country</dt><dd className="muted small">The member’s or employer’s country. Cells under {MIN_COHORT} are hidden so small groups can’t be identified.</dd></div>
        </dl>
      </Card>
      <SampleNote>Monthly figures are sample data until the nightly aggregate is connected. The live Recruiter section reads this preview’s own Recruiter pipeline. Skills and development insight stay in <AppLink href={R.admin}>Talent Admin</AppLink>.</SampleNote>
    </div>
  );
}

function Kpi({ label, k, sum, vs, tone, extra }: { label: string; k: MetricKey; sum: PlatformSummary; vs: string; tone?: 'brand' | 'ok'; extra?: string }) {
  const c = sum.change[k];
  const delta = c === null
    ? (!sum.previous ? 'Not enough history to compare'
      : METRICS[k].product === 'recruiter' && sum.previous && sum.months[0] <= nextMonth(RECRUITER_PILOT_START, sum.months.length) ? `No full earlier period: Recruiter opened in ${monthName(RECRUITER_PILOT_START, true)}`
      : 'No earlier figure to compare')
    : <span className={c >= 0 ? 'delta-up' : 'delta-down'}><span aria-hidden>{c >= 0 ? '▲' : '▼'}</span> {c >= 0 ? 'up' : 'down'} {pct(Math.abs(c))} {vs}</span>;
  return <Stat label={label} value={fmt(sum.current[k])} tone={tone} note={<>{delta}{extra && <span className="block">{extra}</span>}</>} />;
}

const MiniStat = ({ label, value }: { label: string; value: ReactNode }) => <div className="mini-stat"><b>{value}</b><span className="muted small">{label}</span></div>;

/* ── Charts ──────────────────────────────────────────────────────── */


function niceMax(v: number) {
  if (v <= 0) return 10;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v)!;
}

function ViewToggle({ table, set }: { table: boolean; set: (v: boolean) => void }) {
  return <button className="btn btn-ghost btn-sm chart-toggle" onClick={() => set(!table)}>{table ? 'Chart' : 'Table'} view</button>;
}

type Series = { key: MetricKey; label: string; color: string };

function TrendChart({ rows, series }: { rows: MonthRow[]; series: Series[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const [box, W] = useWidth(640);
  const narrow = W < 520;
  const H = narrow ? 220 : 260;
  const PAD = { l: 40, r: narrow ? 44 : 160, t: 12, b: 28 };
  if (!series.length) return null;
  const max = niceMax(Math.max(...rows.flatMap((r) => series.map((s) => r[s.key]))));
  const iw = W - PAD.l - PAD.r, ih = H - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (rows.length === 1 ? iw / 2 : (i / (rows.length - 1)) * iw);
  const y = (v: number) => PAD.t + ih - (v / max) * ih;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  // Lines start at the first month with data, so a product that launched mid-period isn't drawn along zero.
  const pathFor = (k: MetricKey) => {
    const first = rows.findIndex((r) => r[k] > 0);
    if (first < 0) return '';
    return rows.slice(first).map((r, j) => `${j ? 'L' : 'M'}${x(first + j).toFixed(1)},${y(r[k]).toFixed(1)}`).join('');
  };
  // End labels, nudged apart so they never overlap.
  const ends = series.map((s) => ({ ...s, v: rows[rows.length - 1][s.key], y: y(rows[rows.length - 1][s.key]) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 14) ends[i].y = ends[i - 1].y + 14;
  const onMove = (e: MouseEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * iw;
    setHover(Math.max(0, Math.min(rows.length - 1, Math.round((px / iw) * (rows.length - 1)))));
  };

  return (
    <div className="chart">
      <div className="chart-bar">
        {series.length > 1 && <div className="legend">{series.map((s) => <span key={s.key} className="legend-item"><span className="sw-line" style={{ background: s.color }} />{s.label}</span>)}</div>}
        <span className="grow" /><ViewToggle table={table} set={setTable} />
      </div>
      {table ? (
        <div className="scroll"><table className="tbl">
          <thead><tr><th>Month</th>{series.map((s) => <th key={s.key} className="num">{s.label}</th>)}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r.month}><td>{monthName(r.month)}</td>{series.map((s) => <td key={s.key} className="num">{fmt(r[s.key])}</td>)}</tr>)}</tbody>
        </table></div>
      ) : (
        <div className="chart-wrap" ref={box}>
          <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={`Line chart: ${series.map((s) => s.label).join(', ')} by month. Use Table view for the figures.`}>
            {ticks.map((t) => <g key={t}><line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} className="grid-line" /><text x={PAD.l - 8} y={y(t) + 4} textAnchor="end" className="axis">{fmt(t)}</text></g>)}
            {rows.map((r, i) => (rows.length * 64 <= W - PAD.l - PAD.r || i % 2 === (rows.length - 1) % 2) && <text key={r.month} x={x(i)} y={H - 8} textAnchor="middle" className="axis">{monthName(r.month)}</text>)}
            {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={PAD.t + ih} className="crosshair" />}
            {series.map((s) => <path key={s.key} d={pathFor(s.key)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />)}
            {hover !== null && series.map((s) => rows[hover][s.key] > 0 && <circle key={s.key} cx={x(hover)} cy={y(rows[hover][s.key])} r={4.5} fill={s.color} stroke="#fff" strokeWidth={2} />)}
            {ends.map((e) => <text key={e.key} x={W - PAD.r + 8} y={e.y + 4} className="end-label"><tspan className="end-val">{fmt(e.v)}</tspan>{!narrow && ` ${e.label}`}</text>)}
            <rect x={PAD.l} y={PAD.t} width={iw} height={ih} fill="transparent" onMouseMove={onMove} onMouseLeave={() => setHover(null)} />
          </svg>
          {hover !== null && (
            <div className="chart-tip" style={{ left: `${(x(hover) / W) * 100}%` }} role="status">
              <b>{monthName(rows[hover].month, true)}</b>
              {series.map((s) => <span key={s.key}><span className="sw-line" style={{ background: s.color }} />{s.label}<b className="num">{fmt(rows[hover][s.key])}</b></span>)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

type Segment = { key: string; label: string; color: string; derive?: (r: MonthRow) => number };

function StackedBars({ rows, segments }: { rows: MonthRow[]; segments: Segment[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const val = (r: MonthRow, s: Segment) => (s.derive ? s.derive(r) : r[s.key as MetricKey]);
  const max = niceMax(Math.max(...rows.map((r) => segments.reduce((t, s) => t + val(r, s), 0))));
  const [box, w] = useWidth(600);
  const h = 200, pl = 34, pr = 8, pt = 10, pb = 26;
  const iw = w - pl - pr, ih = h - pt - pb;
  const slot = iw / rows.length, bw = Math.min(28, slot * 0.6);
  const y = (v: number) => (v / max) * ih;
  const ticks = [0, 0.5, 1].map((f) => f * max);

  return (
    <div className="chart">
      <div className="chart-bar">
        <div className="legend">{segments.map((s) => <span key={s.key} className="legend-item"><span className="sw" style={{ background: s.color }} />{s.label}</span>)}</div>
        <span className="grow" /><ViewToggle table={table} set={setTable} />
      </div>
      {table ? (
        <div className="scroll"><table className="tbl">
          <thead><tr><th>Month</th>{segments.map((s) => <th key={s.key} className="num">{s.label}</th>)}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r.month}><td>{monthName(r.month)}</td>{segments.map((s) => <td key={s.key} className="num">{fmt(val(r, s))}</td>)}</tr>)}</tbody>
        </table></div>
      ) : (
        <div className="chart-wrap" ref={box}>
          <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={`Stacked bar chart by month: ${segments.map((s) => s.label).join(' and ')}. Use Table view for the figures.`}>
            {ticks.map((t) => <g key={t}><line x1={pl} x2={w - pr} y1={pt + ih - y(t)} y2={pt + ih - y(t)} className="grid-line" /><text x={pl - 6} y={pt + ih - y(t) + 4} textAnchor="end" className="axis">{fmt(t)}</text></g>)}
            {rows.map((r, i) => {
              const cx = pl + slot * i + slot / 2;
              let base = pt + ih;
              const parts = segments.map((s) => ({ s, v: val(r, s) })).filter((p) => p.v > 0);
              return (
                <g key={r.month} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} opacity={hover === null || hover === i ? 1 : 0.55}>
                  <rect x={pl + slot * i} y={pt} width={slot} height={ih} fill="transparent" />
                  {parts.map((p, j) => {
                    const hh = y(p.v);
                    const top = base - hh;
                    const last = j === parts.length - 1;
                    // 2px surface gap between stacked segments; only the top of the stack is rounded.
                    const gap = j > 0 ? 2 : 0;
                    const el = last
                      ? <path key={p.s.key} d={roundTop(cx - bw / 2, top, bw, Math.max(0, hh - gap), Math.min(4, hh / 2))} fill={p.s.color} />
                      : <rect key={p.s.key} x={cx - bw / 2} y={top} width={bw} height={Math.max(0, hh - gap)} fill={p.s.color} />;
                    base = top;
                    return el;
                  })}
                  {(slot >= 44 || i % 2 === (rows.length - 1) % 2) && <text x={cx} y={h - 8} textAnchor="middle" className="axis">{monthName(r.month)}</text>}
                </g>
              );
            })}
          </svg>
          {hover !== null && (
            <div className="chart-tip" style={{ left: `${((pl + slot * hover + slot / 2) / w) * 100}%` }} role="status">
              <b>{monthName(rows[hover].month, true)}</b>
              {segments.map((s) => <span key={s.key}><span className="sw" style={{ background: s.color }} />{s.label}<b className="num">{fmt(val(rows[hover], s))}</b></span>)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const roundTop = (x: number, y: number, w: number, h: number, r: number) =>
  h <= 0 ? '' : `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;

/* ── By country ─────────────────────────────────────────────────── */

function ByCountry({ sum, showEten, showRc }: { sum: PlatformSummary; showEten: boolean; showRc: boolean }) {
  const cols: MetricKey[] = [
    ...(showEten ? (['etenSignups', 'verificationsApproved', 'discoveryOptIns'] as const) : []),
    ...(showRc ? (['recruiterCandidates', 'employers', 'vacanciesPublished', 'hires'] as const) : []),
  ];
  const cell = (v: number | null) => (v === null ? <span className="muted" title={`Fewer than ${MIN_COHORT}, hidden to protect privacy`}>&lt;{MIN_COHORT}</span> : fmt(v));
  return (
    <Card title="By country" sub={`Totals for the selected ${sum.months.length} months, all countries. Cells under ${MIN_COHORT} are hidden.`}>
      <div className="scroll"><table className="tbl stk">
        <thead><tr><th>Country</th>{cols.map((k) => <th key={k} className="num">{METRICS[k].label}</th>)}</tr></thead>
        <tbody>{sum.byMarket.map((r) => (
          <tr key={r.market} className={sum.market === r.market ? 'row-on' : ''}><td><b>{MARKET_LABEL[r.market]}</b></td>{cols.map((k) => <td key={k} className="num">{cell(r.values[k])}</td>)}</tr>
        ))}</tbody>
      </table></div>
    </Card>
  );
}

/* ── Live Recruiter pipeline (same calculation as the employer Outcomes page) ── */

function LivePipeline() {
  const { s } = useRecruiter();
  const ev = useSkillEvidence();
  const { all: o, perOrganisation } = useMemo(() => platformOutcomes({
    organisations: s.organisations, vacancies: s.vacancies, applications: s.applications, stageEvents: s.stageEvents, interviews: s.interviews,
    offers: s.offers, invitations: s.invitations, evidence: ev, today: RC_TODAY,
  }), [s, ev]);
  const steps = Object.keys(FUNNEL_LABEL) as FunnelStep[];
  const max = Math.max(1, o.funnel.applied);
  return (
    <section className="stack">
      <div className="section-head">
        <h2>Live Recruiter pipeline</h2>
        <p className="muted small">Calculated from every employer’s pipeline in Recruiter right now, the same way as each employer’s own Outcomes page. Not filtered by period or country.</p>
      </div>
      <div className="stats">
        <Stat label="Hires" value={o.hires} tone="ok" note={`${o.verifiedHires} with every required skill verified`} />
        <Stat label="Median time to hire" value={o.medianDaysToHire === null ? '—' : `${o.medianDaysToHire} days`} note="Application to accepted offer" />
        <Stat label="Offer acceptance" value={pct(o.offerAcceptance.rate)} note={`${o.offerAcceptance.accepted} accepted · ${o.offerAcceptance.declined} declined`} />
        <Stat label="Invitation acceptance" value={pct(o.invitations.rate)} note={`${o.invitations.sent} sent · ${o.invitations.awaiting} awaiting`} />
      </div>
      <div className="grid g-3-2">
        <Card title="Hiring funnel, all employers" sub="How far each application got. Rejected and withdrawn applications count up to the furthest stage they reached.">
          <div className="hbars" role="table" aria-label="Hiring funnel">
            {steps.map((st, i) => {
              const n = o.funnel[st]; const prev = i ? o.funnel[steps[i - 1]] : null;
              return (
                <div key={st} className="hbar-row" role="row" style={{ gridTemplateColumns: '96px 1fr 84px' }}>
                  <span className="small" role="rowheader">{FUNNEL_LABEL[st]}</span>
                  <span className="hbar-track"><span style={{ width: `${(n / max) * 100}%`, background: C.recruiter }} /></span>
                  <span className="num small" role="cell">{n}{prev ? <span className="muted"> · {Math.round((n / prev) * 100)}%</span> : null}</span>
                </div>
              );
            })}
          </div>
        </Card>
        <Card title="Where applications came from">
          <div className="scroll"><table className="tbl">
            <thead><tr><th>Source</th><th className="num">Applications</th><th className="num">Hires</th></tr></thead>
            <tbody>{o.bySource.map((r) => <tr key={r.source}><td>{r.source === 'eten_invitation' ? 'Employer invitation' : SOURCE_LABEL[r.source]}</td><td className="num">{r.applications}</td><td className="num">{r.hires}</td></tr>)}</tbody>
          </table></div>
        </Card>
      </div>
      <Card title="By employer">
        <div className="scroll"><table className="tbl stk">
          <thead><tr><th>Employer</th><th>Verification</th><th className="num">Vacancies</th><th className="num">Applications</th><th className="num">Hires</th><th className="num">Verified-skill hires</th><th className="num">Median days to hire</th></tr></thead>
          <tbody>{perOrganisation.map((r) => (
            <tr key={r.organisation.id}>
              <td><b>{r.organisation.name}</b><span className="block muted small">{r.organisation.industry} · {r.organisation.location}</span></td>
              <td><span className={`pill ${r.organisation.verification === 'verified' ? 'pill-ok' : 'pill-warn'}`}>{r.organisation.verification}</span></td>
              <td className="num">{r.vacancies}</td><td className="num">{r.applications}</td><td className="num">{r.hires}</td><td className="num">{r.verifiedHires}</td>
              <td className="num">{r.medianDaysToHire ?? '—'}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </Card>
    </section>
  );
}
