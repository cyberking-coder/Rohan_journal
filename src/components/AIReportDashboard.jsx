import { useMemo } from 'react'
import { motion } from 'framer-motion'
import Money from './Money'
import { computeAnalytics, byDayOfWeek, bySymbol, maxDrawdown } from '../lib/analytics'
import { net } from '../lib/stats'
import { toneMeta } from '../lib/aiReport'

// Visual dashboard shown above the AI's written sections on each report.
// Everything here is computed client-side from the trades the report was
// generated against — the AI narrative + these visuals together tell the
// trader what happened and how they felt about it.

export default function AIReportDashboard({ report, trades }) {
  // Scope trades to the report's period so a "May 2026" report shows the
  // May equity curve, not an all-time one.
  const scoped = useMemo(() => {
    const start = report.periodStart ? new Date(report.periodStart).getTime() : -Infinity
    const end = report.periodEnd ? new Date(report.periodEnd).getTime() : Infinity
    return (trades || []).filter((t) => {
      const ct = new Date(t.traded_at || t.created_at || 0).getTime()
      return ct >= start && ct <= end
    })
  }, [trades, report.periodStart, report.periodEnd])

  const a = useMemo(() => computeAnalytics(scoped, trades || []), [scoped, trades])
  const dd = useMemo(() => maxDrawdown(scoped), [scoped])
  const dow = useMemo(() => byDayOfWeek(scoped), [scoped])
  const symbols = useMemo(() => bySymbol(scoped).slice(0, 5), [scoped])

  // Edge score: a 0-100 scale blending three qualities that matter together.
  // Each sub-score caps at a sensible plateau rather than going on forever.
  const edgeScore = useMemo(() => {
    const winScore = Math.min(100, (a.winRate / 60) * 100) // 60% win rate = full marks
    const pfScore = Number.isFinite(a.profitFactor)
      ? Math.min(100, (a.profitFactor / 2) * 100)         // PF of 2.0 = full marks
      : 100
    const expScore = a.expectancy > 0 ? Math.min(100, (a.expectancy / 50) * 100) : 0
    return Math.round((winScore + pfScore + expScore) / 3)
  }, [a])

  const strengths = (report.sections || []).filter((s) => s.tone === 'positive').slice(0, 3)
  const weaknesses = (report.sections || []).filter((s) => s.tone === 'critical' || s.tone === 'warning').slice(0, 3)

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      style={{ marginTop: 20, display: 'grid', gap: 14 }}>

      {/* Top KPIs */}
      <div style={{
        display: 'grid', gap: 12,
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
      }}>
        <Kpi tone="mint"  label="Net P&L"        money={a.totalPnl} spark={equitySpark(scoped)} />
        <Kpi tone="blue"  label="Win Rate"       value={`${a.winRate.toFixed(1)}%`} spark={winRateSpark(scoped)} />
        <Kpi tone="amber" label="Profit Factor"  value={Number.isFinite(a.profitFactor) ? a.profitFactor.toFixed(2) : '∞'} />
        <Kpi tone="red"   label="Max Drawdown"   money={-Math.abs(dd.amount || 0)} />
      </div>

      {/* Edge Score + Equity Curve row */}
      <div style={{
        display: 'grid', gap: 14,
        gridTemplateColumns: '240px minmax(0, 1fr)',
      }} className="ai-edge-row">
        <EdgeGauge score={edgeScore} />
        <EquityCard trades={scoped} />
      </div>

      {/* Edge + Weaknesses */}
      <div style={{
        display: 'grid', gap: 14,
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
      }}>
        <EdgePanel kind="edge" sections={strengths} />
        <EdgePanel kind="weak" sections={weaknesses} />
      </div>

      {/* Day of Week + Top Symbols */}
      <div style={{
        display: 'grid', gap: 14,
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
      }}>
        <BarsCard title="Day of Week Performance" rows={dow} />
        <BarsCard title="Top Symbols" rows={symbols} labelKey="symbol" />
      </div>
    </motion.div>
  )
}

/* ─────────────────────── Primitives ─────────────────────── */

function Kpi({ tone = 'mint', label, value, money, spark }) {
  const palette = {
    mint:  { accent: 'var(--mint)',  bg: 'rgba(47,212,138,0.14)' },
    blue:  { accent: '#4c8dff',      bg: 'rgba(76,141,255,0.14)' },
    amber: { accent: 'var(--amber)', bg: 'rgba(255,207,107,0.14)' },
    red:   { accent: 'var(--red)',   bg: 'rgba(255,107,107,0.14)' },
  }[tone] || { accent: 'var(--text)', bg: 'rgba(255,255,255,0.05)' }

  return (
    <div style={{
      position: 'relative', overflow: 'hidden',
      padding: 16, borderRadius: 14,
      background: `linear-gradient(145deg, ${palette.bg}, transparent 70%), var(--card)`,
      border: '1px solid var(--stroke)',
    }}>
      <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.5, color: 'var(--text-3)', marginBottom: 6 }}>{label}</div>
      <div className="mono" style={{ fontSize: 20, fontWeight: 700, letterSpacing: -0.4, color: 'var(--text)' }}>
        {money !== undefined ? <Money value={money} digits={2} colored /> : value}
      </div>
      {spark && <Sparkline points={spark} color={palette.accent} />}
    </div>
  )
}

function Sparkline({ points, color }) {
  if (!points || points.length < 2) return null
  const w = 180, h = 36
  const min = Math.min(...points), max = Math.max(...points)
  const path = points.map((v, i) => {
    const x = (i / (points.length - 1)) * w
    const y = h - ((v - min) / (max - min || 1)) * h
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')
  const area = `${path} L${w},${h} L0,${h} Z`
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ width: '100%', height: 36, marginTop: 10 }}>
      <defs>
        <linearGradient id={`spark-${color.replace(/[^a-z0-9]/gi, '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#spark-${color.replace(/[^a-z0-9]/gi, '')})`} />
      <path d={path} stroke={color} strokeWidth="1.5" fill="none" />
    </svg>
  )
}

function equitySpark(trades) {
  const sorted = [...trades].sort((a, b) => new Date(a.traded_at) - new Date(b.traded_at))
  let eq = 0
  return sorted.map((t) => (eq += net(t)))
}

function winRateSpark(trades) {
  // Rolling 10-trade win rate over time.
  const sorted = [...trades].sort((a, b) => new Date(a.traded_at) - new Date(b.traded_at))
  const out = []
  const window = 10
  for (let i = 0; i < sorted.length; i++) {
    const start = Math.max(0, i - window + 1)
    const slice = sorted.slice(start, i + 1)
    const wins = slice.filter((t) => net(t) > 0).length
    out.push((wins / slice.length) * 100)
  }
  return out
}

function EdgeGauge({ score }) {
  const r = 70
  const c = Math.PI * r   // half-circle circumference
  const pct = Math.max(0, Math.min(100, score)) / 100
  const color = score >= 70 ? 'var(--mint)' : score >= 45 ? 'var(--amber)' : 'var(--red)'
  const label = score >= 70 ? 'STRONG' : score >= 45 ? 'DEVELOPING' : 'NEEDS WORK'

  return (
    <div style={{
      padding: 20, borderRadius: 14,
      background: `radial-gradient(circle at 50% 100%, ${color.replace(')', ',0.15)').replace('var(', 'rgba(')}, transparent 70%), var(--card)`,
      border: '1px solid var(--stroke)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between',
    }}>
      <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.6, color: 'var(--text-3)' }}>Edge Score</div>
      <div style={{ position: 'relative', width: 180, height: 110 }}>
        <svg viewBox="0 0 180 110" width="180" height="110">
          <path d={`M 20 90 A ${r} ${r} 0 0 1 160 90`}
            stroke="rgba(255,255,255,0.08)" strokeWidth="14" fill="none" strokeLinecap="round" />
          <path d={`M 20 90 A ${r} ${r} 0 0 1 160 90`}
            stroke={color} strokeWidth="14" fill="none" strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c * (1 - pct)} />
        </svg>
        <div style={{
          position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', paddingTop: 20,
        }}>
          <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--text)' }}>{score}</div>
          <div style={{ fontSize: 10, letterSpacing: 0.8, color }}>{label}</div>
        </div>
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-3)', textAlign: 'center', lineHeight: 1.5 }}>
        Win rate · Profit factor · Expectancy
      </div>
    </div>
  )
}

function EquityCard({ trades }) {
  const sorted = [...trades].sort((a, b) => new Date(a.traded_at) - new Date(b.traded_at))
  let eq = 0
  const pts = sorted.map((t) => (eq += net(t)))
  if (pts.length < 2) {
    return (
      <div style={emptyCard}><div style={{ color: 'var(--text-3)', fontSize: 13 }}>Not enough trades for an equity curve.</div></div>
    )
  }
  const w = 420, h = 160
  const min = Math.min(0, ...pts), max = Math.max(...pts)
  const path = pts.map((v, i) => {
    const x = (i / (pts.length - 1)) * w
    const y = h - ((v - min) / (max - min || 1)) * h
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')
  const area = `${path} L${w},${h} L0,${h} Z`

  return (
    <div style={{
      padding: 20, borderRadius: 14, border: '1px solid var(--stroke)',
      background: 'var(--card)',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div style={{ fontSize: 13, fontWeight: 700 }}>Equity Curve (this period)</div>
        <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: pts[pts.length - 1] >= 0 ? 'var(--mint)' : 'var(--red)' }}>
          <Money value={pts[pts.length - 1]} digits={2} />
        </div>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ width: '100%', height: 160 }}>
        <defs>
          <linearGradient id="eq-ai" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2fd48a" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#2fd48a" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1="0" y1={h - ((0 - min) / (max - min || 1)) * h} x2={w} y2={h - ((0 - min) / (max - min || 1)) * h}
          stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
        <path d={area} fill="url(#eq-ai)" />
        <path d={path} stroke="#2fd48a" strokeWidth="2" fill="none" strokeLinejoin="round" />
      </svg>
    </div>
  )
}

function EdgePanel({ kind, sections }) {
  const isEdge = kind === 'edge'
  const color = isEdge ? 'var(--mint)' : 'var(--red)'
  const title = isEdge ? "Trader's Edge" : 'Weaknesses to Fix'
  const icon = isEdge ? '◆' : '!'
  return (
    <div style={{
      padding: 20, borderRadius: 14, border: `1px solid ${isEdge ? 'rgba(47,212,138,0.3)' : 'rgba(255,107,107,0.3)'}`,
      background: isEdge
        ? 'linear-gradient(180deg, rgba(47,212,138,0.08), rgba(47,212,138,0.02))'
        : 'linear-gradient(180deg, rgba(255,107,107,0.08), rgba(255,107,107,0.02))',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <span style={{
          width: 30, height: 30, borderRadius: '50%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: color, color: '#04140d', fontWeight: 800,
        }}>{icon}</span>
        <div style={{ fontSize: 14, fontWeight: 700, color }}>{title}</div>
      </div>
      {sections.length === 0 ? (
        <div style={{ fontSize: 12.5, color: 'var(--text-3)', fontStyle: 'italic' }}>
          Nothing stood out in this category this period.
        </div>
      ) : (
        <ul style={{ padding: 0, margin: 0, listStyle: 'none', display: 'grid', gap: 10 }}>
          {sections.map((s, i) => (
            <li key={i} style={{
              padding: '10px 12px', borderRadius: 10,
              background: 'rgba(0,0,0,0.25)', border: '1px solid rgba(255,255,255,0.05)',
            }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{s.heading}</div>
              <div style={{ fontSize: 12, color: 'var(--text-2)', lineHeight: 1.5 }}>{s.body}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function BarsCard({ title, rows, labelKey = 'label' }) {
  if (!rows?.length) {
    return <div style={emptyCard}><div style={{ color: 'var(--text-3)', fontSize: 13 }}>No data.</div></div>
  }
  const values = rows.map((r) => r.pnl ?? r.value ?? 0)
  const max = Math.max(1, ...values.map(Math.abs))
  return (
    <div style={{
      padding: 20, borderRadius: 14, border: '1px solid var(--stroke)',
      background: 'var(--card)',
    }}>
      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14 }}>{title}</div>
      <div style={{ display: 'grid', gap: 10 }}>
        {rows.map((r, i) => {
          const v = r.pnl ?? r.value ?? 0
          const pct = (Math.abs(v) / max) * 100
          const positive = v >= 0
          return (
            <div key={i}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                <span style={{ color: 'var(--text-2)' }}>{r[labelKey] ?? r.label ?? r.symbol}</span>
                <span className="mono" style={{ color: positive ? 'var(--mint)' : 'var(--red)', fontWeight: 600 }}>
                  <Money value={v} digits={2} />
                </span>
              </div>
              <div style={{ height: 6, borderRadius: 999, background: 'rgba(255,255,255,0.05)', overflow: 'hidden' }}>
                <div style={{
                  width: `${pct}%`, height: '100%',
                  background: positive ? 'linear-gradient(90deg, #2fd48a, #128a56)' : 'linear-gradient(90deg, #ff6b6b, #c93939)',
                  borderRadius: 999,
                }} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const emptyCard = {
  padding: 24, borderRadius: 14, border: '1px solid var(--stroke)',
  background: 'var(--card)', display: 'flex', alignItems: 'center', justifyContent: 'center',
  minHeight: 120,
}
