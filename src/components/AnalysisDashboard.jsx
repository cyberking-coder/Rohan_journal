import { motion } from 'framer-motion'
import Money from './Money'
import { useAuth } from '../lib/AuthContext'

// Finance-dashboard-style redesign for the Analysis page top block.
// Four KPI tiles with glowing icon circles + period-over-period deltas,
// a "Good morning" header and a right-column Profit & Loss summary.
// Driven by the analytics the rest of the page already computes, so
// nothing new is fetched or inferred.

function greetingFor(hour) {
  if (hour < 5) return 'Good evening'
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function deltaOf(current, previous) {
  if (!Number.isFinite(previous) || previous === 0) return null
  return ((current - previous) / Math.abs(previous)) * 100
}

export function GreetingHeader({ periodLabel }) {
  const { user } = useAuth()
  const meta = user?.user_metadata || {}
  const first = (meta.full_name || meta.name || user?.email?.split('@')[0] || 'Trader').split(' ')[0]
  const greet = greetingFor(new Date().getHours())
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between',
      gap: 14, flexWrap: 'wrap', marginBottom: 20,
    }}>
      <div>
        <h1 style={{
          fontFamily: 'var(--display)', fontSize: 28, fontWeight: 700, margin: 0, letterSpacing: -0.4,
        }}>{greet}, {first}!</h1>
        <div style={{ fontSize: 13, color: 'var(--text-3)', marginTop: 4 }}>
          Here's your trading overview for {periodLabel.toLowerCase()}.
        </div>
      </div>
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: 8,
        padding: '9px 16px', borderRadius: 10,
        background: 'var(--card-2)', border: '1px solid var(--stroke)',
        fontSize: 12.5, color: 'var(--text-2)', fontWeight: 600,
      }}>
        <span>📅</span>{periodLabel}
      </div>
    </div>
  )
}

export function KpiTile({ icon, label, value, delta, tone = 'mint', money, moneyColored, sub }) {
  const palette = {
    mint:  { bg: 'rgba(47,212,138,0.18)',  ring: 'rgba(47,212,138,0.4)',  icon: 'var(--mint)' },
    blue:  { bg: 'rgba(76,141,255,0.18)',  ring: 'rgba(76,141,255,0.4)',  icon: '#4c8dff' },
    red:   { bg: 'rgba(255,107,107,0.18)', ring: 'rgba(255,107,107,0.4)', icon: 'var(--red)' },
    amber: { bg: 'rgba(255,207,107,0.18)', ring: 'rgba(255,207,107,0.4)', icon: 'var(--amber)' },
  }[tone]

  const positive = delta !== null && delta !== undefined && delta >= 0

  return (
    <motion.div className="card"
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
      style={{
        padding: 18, position: 'relative', overflow: 'hidden',
        background: `linear-gradient(140deg, ${palette.bg.replace('0.18', '0.08')}, transparent 70%), var(--card)`,
      }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: palette.bg, color: palette.icon, fontSize: 20,
          border: `1px solid ${palette.ring}`,
          boxShadow: `0 10px 24px -10px ${palette.ring}`,
        }}>{icon}</div>
      </div>
      <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5, color: 'var(--text-3)', marginBottom: 4 }}>
        {label}
      </div>
      <div className="mono" style={{ fontSize: 24, fontWeight: 700, letterSpacing: -0.4, lineHeight: 1.1 }}>
        {money !== undefined
          ? <Money value={money} digits={2} colored={moneyColored} />
          : value}
      </div>
      <div style={{
        marginTop: 8, display: 'flex', alignItems: 'center', gap: 6,
        fontSize: 12, color: delta === null || delta === undefined
          ? 'var(--text-3)' : positive ? 'var(--mint)' : 'var(--red)',
      }}>
        {delta === null || delta === undefined ? (
          <span style={{ color: 'var(--text-3)' }}>{sub ?? '—'}</span>
        ) : (
          <>
            <span>{positive ? '↑' : '↓'}</span>
            <span style={{ fontWeight: 700 }}>{Math.abs(delta).toFixed(1)}%</span>
            <span style={{ color: 'var(--text-3)', fontWeight: 500 }}>vs previous</span>
          </>
        )}
      </div>
    </motion.div>
  )
}

export function KpiRow({ current, previous }) {
  const dPnl = deltaOf(current.totalPnl, previous?.totalPnl)
  const dWinRate = deltaOf(current.winRate, previous?.winRate)
  const dTrades = deltaOf(current.tradeCount, previous?.tradeCount)
  const dExpectancy = deltaOf(current.expectancy, previous?.expectancy)

  return (
    <div style={{
      display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
      gap: 14, marginBottom: 20,
    }}>
      <KpiTile tone="blue" icon="◈" label="Total Trades"
        value={String(current.tradeCount)} delta={dTrades}
        sub={`${current.winCount}W / ${current.lossCount}L`} />
      <KpiTile tone="mint" icon="▲" label="Win Rate"
        value={`${current.winRate.toFixed(1)}%`} delta={dWinRate} />
      <KpiTile tone={current.totalPnl >= 0 ? 'mint' : 'red'} icon="$"
        label="Net P&L" money={current.totalPnl} moneyColored delta={dPnl} />
      <KpiTile tone="amber" icon="✦" label="Expectancy"
        money={current.expectancy} moneyColored delta={dExpectancy} />
    </div>
  )
}

export function PnLSummary({ a }) {
  const grossWin = a.grossProfit ?? 0
  const grossLoss = Math.abs(a.grossLoss ?? 0)
  const pf = Number.isFinite(a.profitFactor) ? a.profitFactor.toFixed(2) : '∞'
  const positive = (a.totalPnl ?? 0) >= 0
  const rows = [
    { label: 'Total Wins', value: grossWin, color: 'var(--mint)' },
    { label: 'Total Losses', value: -grossLoss, color: 'var(--red)' },
    { label: 'Avg Win', value: a.avgWin ?? 0, color: 'var(--text-2)' },
    { label: 'Avg Loss', value: a.avgLoss ?? 0, color: 'var(--text-2)' },
    { label: 'Profit Factor', value: null, raw: pf, color: 'var(--text-2)' },
  ]
  return (
    <motion.div className="card"
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
      style={{ padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div style={{ fontSize: 15, fontWeight: 700 }}>Profit & Loss</div>
        <span style={{ fontSize: 11, color: 'var(--text-3)' }}>This period</span>
      </div>
      <div style={{ display: 'grid', gap: 10 }}>
        {rows.map((r) => (
          <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
            <span style={{ color: 'var(--text-3)' }}>{r.label}</span>
            <span className="mono" style={{ fontWeight: 600, color: r.color }}>
              {r.raw ?? <Money value={r.value} digits={2} />}
            </span>
          </div>
        ))}
      </div>
      <div style={{
        marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--stroke)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <span style={{ fontSize: 13, fontWeight: 700 }}>Net Result</span>
        <span className="mono" style={{
          fontSize: 20, fontWeight: 800,
          color: positive ? 'var(--mint)' : 'var(--red)',
        }}>
          <Money value={a.totalPnl ?? 0} digits={2} />
        </span>
      </div>
    </motion.div>
  )
}
