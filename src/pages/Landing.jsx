import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '../lib/AuthContext'
import { PLANS, priceFor } from '../lib/plans'

/**
 * Signed-out landing page. First thing a visitor sees — the product's name,
 * what it does, and one green CTA to sign up. "Features", "Backtesting",
 * "AI Reports", "Free Tools" and "Pricing" anchor-link to the sections
 * below; "Sign in" and "Get Started" both run Google OAuth.
 */
export default function Landing() {
  const { signInWithGoogle } = useAuth()
  const [busy, setBusy] = useState(false)
  const start = async () => { setBusy(true); try { await signInWithGoogle() } finally { setBusy(false) } }

  useEffect(() => {
    document.documentElement.style.scrollBehavior = 'smooth'
    return () => { document.documentElement.style.scrollBehavior = '' }
  }, [])

  return (
    <div style={{ background: '#040b08', color: 'var(--text)', minHeight: '100vh' }}>
      <GreenGlow />
      <Header onSignIn={start} onStart={start} busy={busy} />
      <Hero onStart={start} busy={busy} />
      <Features />
      <ToolsSection />
      <AIReportSection />
      <Pricing onStart={start} busy={busy} />
      <Footer />
    </div>
  )
}

/* ─────────────────────────────── Hero + nav ─────────────────────────── */

function GreenGlow() {
  return (
    <div aria-hidden style={{
      position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0,
      background:
        'radial-gradient(60% 50% at 80% 25%, rgba(47,212,138,0.45), transparent 70%), ' +
        'radial-gradient(40% 35% at 65% 10%, rgba(140,255,200,0.35), transparent 75%), ' +
        'radial-gradient(90% 60% at 100% 40%, rgba(16,84,56,0.5), transparent 85%)',
      filter: 'blur(2px)',
    }} />
  )
}

function Header({ onSignIn, onStart, busy }) {
  return (
    <header style={{
      position: 'relative', zIndex: 2,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '22px clamp(18px, 4vw, 48px)', maxWidth: 1400, margin: '0 auto', gap: 24, flexWrap: 'wrap',
    }}>
      <Brand />
      <nav style={{ display: 'flex', gap: 28, fontSize: 14 }}>
        {[
          ['Features', '#features'],
          ['Backtesting', '#backtesting'],
          ['AI Reports', '#ai-reports'],
          ['Free Tools', '#free-tools'],
          ['Pricing', '#pricing'],
        ].map(([label, href]) => (
          <a key={href} href={href} style={{ color: 'var(--text-2)', textDecoration: 'none', fontWeight: 500 }}>{label}</a>
        ))}
      </nav>
      <div style={{ display: 'flex', gap: 10 }}>
        <button onClick={onSignIn} style={pillGhost}>Sign in</button>
        <button onClick={onStart} disabled={busy} style={pillPrimary}>
          Get Started <Arrow />
        </button>
      </div>
    </header>
  )
}

function Brand() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{
        width: 44, height: 44, borderRadius: 11, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'linear-gradient(140deg,#2fd48a,#128a56)', color: '#04140d', fontSize: 22, fontWeight: 700,
        boxShadow: '0 0 0 1px rgba(47,212,138,0.3), 0 10px 30px -14px rgba(47,212,138,0.6)',
      }}>λ</div>
      <div style={{ fontFamily: 'var(--display)', fontSize: 15, fontWeight: 700, letterSpacing: 0.4, lineHeight: 1 }}>
        FOREX GREEK<br /><span style={{ color: 'var(--text-3)' }}>JOURNAL</span>
      </div>
    </div>
  )
}

function Hero({ onStart, busy }) {
  return (
    <section style={{
      position: 'relative', zIndex: 2,
      maxWidth: 1200, margin: '0 auto', padding: '40px clamp(18px, 4vw, 48px) 60px',
    }}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        <div style={{ color: 'var(--text-3)', fontSize: 14, marginBottom: 18 }}>Inside ForexGreek Journal</div>
        <h1 style={{
          fontFamily: 'var(--display)', fontSize: 'clamp(42px, 7vw, 86px)', lineHeight: 1.02,
          fontWeight: 800, letterSpacing: -1.5, margin: 0, color: '#fff',
        }}>
          The Trade. The Mindset.<br />
          <span style={{ color: 'var(--mint)' }}>The Evolution.</span>
        </h1>
        <p style={{
          marginTop: 22, fontSize: 'clamp(15px, 1.4vw, 18px)', color: 'var(--text-2)', maxWidth: 640, lineHeight: 1.55,
        }}>
          Keep your journal, track performance and build consistency.
          Add AI insights and historical analysis to take your trading to the next level.
        </p>
        <div style={{ display: 'flex', gap: 18, alignItems: 'center', marginTop: 32, flexWrap: 'wrap' }}>
          <button onClick={onStart} disabled={busy} style={{ ...pillPrimary, padding: '15px 28px', fontSize: 15 }}>
            Start Free <Arrow />
          </button>
          <a href="#pricing" style={{ color: 'var(--text)', fontSize: 14, textDecoration: 'none', fontWeight: 500 }}>
            Compare Plans →
          </a>
        </div>
      </motion.div>

      <ProductMock />
    </section>
  )
}

/* ─────────────────────────── Product mock card ──────────────────────── */

function ProductMock() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.7 }}
      style={{
        marginTop: 50, position: 'relative',
        borderRadius: 18, overflow: 'hidden',
        background: 'linear-gradient(180deg, rgba(10,30,22,0.9), rgba(5,15,11,0.95))',
        border: '1px solid rgba(47,212,138,0.18)',
        boxShadow: '0 40px 100px -40px rgba(47,212,138,0.4), 0 0 0 1px rgba(255,255,255,0.03) inset',
        display: 'grid', gridTemplateColumns: '220px 1fr', minHeight: 440,
      }}
    >
      <MockSidebar />
      <MockMain />
    </motion.div>
  )
}

function MockSidebar() {
  const items = [
    ['◈', 'Dashboard'], ['⇅', 'Trades'], ['▤', 'Journal'],
    ['⧗', 'Backtest'], ['▲', 'Performance', true], ['★', 'AI Insights'],
    ['≡', 'Reports'], ['◇', 'Trading Plan'], ['◎', 'Notes & Ideas'], ['◍', 'Settings'],
  ]
  return (
    <aside style={{ padding: '18px 14px', borderRight: '1px solid rgba(255,255,255,0.05)', background: 'rgba(0,0,0,0.25)' }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 20, padding: '0 6px' }}>
        <div style={{ width: 24, height: 24, borderRadius: 6, background: 'linear-gradient(140deg,#2fd48a,#128a56)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#04140d', fontWeight: 700 }}>λ</div>
        <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 0.4, lineHeight: 1.1 }}>
          FOREX GREEK<br /><span style={{ color: 'var(--text-3)' }}>JOURNAL</span>
        </div>
      </div>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 2 }}>
        {items.map(([icon, label, active]) => (
          <li key={label} style={{
            display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 8,
            background: active ? 'rgba(47,212,138,0.12)' : 'transparent',
            color: active ? 'var(--mint)' : 'var(--text-2)',
            fontSize: 12.5, fontWeight: 500,
          }}>
            <span style={{ opacity: 0.8 }}>{icon}</span> {label}
          </li>
        ))}
      </ul>
    </aside>
  )
}

function MockMain() {
  return (
    <div style={{ padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div style={{ padding: '8px 14px', background: 'rgba(255,255,255,0.04)', borderRadius: 10, fontSize: 12, color: 'var(--text-3)', flex: '1 1 260px', minWidth: 0 }}>
          🔍  Search trades, notes, setups…<span style={{ float: 'right' }}>⌘ K</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <span style={dot} />
          <span style={dot} />
          <span style={dot} />
        </div>
      </div>
      <div style={{ fontSize: 15, fontWeight: 700 }}>Trade Analysis</div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {['All Trades', 'XAUUSD', 'XAGUSD', 'Others ▾'].map((t, i) => (
          <span key={t} style={{
            padding: '5px 12px', borderRadius: 999, fontSize: 11.5, fontWeight: 600,
            background: i === 0 ? 'rgba(47,212,138,0.18)' : 'rgba(255,255,255,0.04)',
            color: i === 0 ? 'var(--mint)' : 'var(--text-2)',
            border: i === 0 ? '1px solid rgba(47,212,138,0.4)' : '1px solid rgba(255,255,255,0.05)',
          }}>{t}</span>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10 }}>
        <Stat icon="✎" label="Total Trades" value="44" />
        <Stat icon="🏆" label="Win Rate" value="63.6%" />
        <Stat icon="▚" label="Profit Factor" value="2.48" />
        <Stat icon="◉" label="Total P&L" value="+$1,980.00" accent="var(--mint)" />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: 14, flex: 1, minHeight: 200 }}>
        <RecentTrades />
        <EquityCard />
      </div>
    </div>
  )
}

function Stat({ icon, label, value, accent }) {
  return (
    <div style={{ padding: 11, borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
      <div style={{ fontSize: 10.5, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: 0.6 }}>{icon} {label}</div>
      <div style={{ fontSize: 17, fontWeight: 700, marginTop: 4, color: accent || 'var(--text)' }}>{value}</div>
    </div>
  )
}

function RecentTrades() {
  const trades = [
    { sym: 'XAUUSD', side: 'Buy', r: '2.00R', pnl: '+$200.00', up: true },
    { sym: 'XAGUSD', side: 'Buy', r: '1.50R', pnl: '+$150.00', up: true },
    { sym: 'XAUUSD', side: 'Sell', r: '-0.50R', pnl: '-$50.00', up: false },
    { sym: 'XAUUSD', side: 'Buy', r: '1.80R', pnl: '+$180.00', up: true },
    { sym: 'XAGUSD', side: 'Sell', r: '-0.70R', pnl: '-$70.00', up: false },
  ]
  return (
    <div style={{ borderRadius: 10, background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', padding: 10, minWidth: 0 }}>
      <div style={{ fontSize: 11, color: 'var(--text-3)', marginBottom: 8 }}>Recent Trades</div>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6 }}>
        {trades.map((t, i) => (
          <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5 }}>
            <span style={{ width: 20, height: 20, borderRadius: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: t.up ? 'rgba(47,212,138,0.18)' : 'rgba(255,107,107,0.18)', color: t.up ? 'var(--mint)' : 'var(--red)', fontSize: 11 }}>{t.up ? '☺' : '☹'}</span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontWeight: 600 }}>{t.sym}</div>
              <div style={{ color: 'var(--text-3)', fontSize: 10.5 }}>{t.side} · {t.r}</div>
            </div>
            <span style={{ fontWeight: 700, color: t.up ? 'var(--mint)' : 'var(--red)' }}>{t.pnl}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function EquityCard() {
  const pts = [20, 30, 45, 42, 55, 70, 68, 85, 92, 110, 105, 130, 155, 170, 165, 190, 215]
  const w = 320, h = 160
  const max = Math.max(...pts), min = Math.min(...pts)
  const path = pts.map((v, i) => {
    const x = (i / (pts.length - 1)) * w
    const y = h - ((v - min) / (max - min || 1)) * h
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')
  return (
    <div style={{ borderRadius: 10, background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', padding: 10, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
      <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
        {['Equity Curve', 'Performance', 'Monthly', 'Symbols'].map((t, i) => (
          <span key={t} style={{
            padding: '4px 10px', borderRadius: 999, fontSize: 10.5, fontWeight: 600,
            background: i === 0 ? 'rgba(47,212,138,0.18)' : 'transparent',
            color: i === 0 ? 'var(--mint)' : 'var(--text-3)',
            border: '1px solid rgba(255,255,255,0.05)',
          }}>{t}</span>
        ))}
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ width: '100%', height: '100%', minHeight: 140 }}>
        <defs>
          <linearGradient id="eqFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(47,212,138,0.35)" />
            <stop offset="100%" stopColor="rgba(47,212,138,0)" />
          </linearGradient>
        </defs>
        <path d={`${path} L${w},${h} L0,${h} Z`} fill="url(#eqFill)" />
        <path d={path} stroke="#2fd48a" strokeWidth="2" fill="none" strokeLinejoin="round" />
        <circle cx={w - 1} cy={h - ((pts[pts.length - 1] - min) / (max - min || 1)) * h} r="4" fill="#2fd48a" />
      </svg>
    </div>
  )
}

/* ─────────────────────────────── Sections ───────────────────────────── */

function Features() {
  const items = [
    { icon: '▤', title: 'Full journal', body: 'Log every trade with notes, screenshots, tags and ratings. Edit anytime.' },
    { icon: '◈', title: 'Live analytics', body: 'Win rate, profit factor, expectancy, equity curve — recomputed as trades land.' },
    { icon: '⚡', title: 'Auto-sync your MT5', body: 'Cloud sync via MetaApi — read-only investor password, closed trades stream in.' },
    { icon: '✦', title: 'Coaching insights', body: 'Keep doing, do more of, where to improve — in plain language.' },
    { icon: '◆', title: 'Prop-firm tracker', body: 'Daily loss, max loss, consistency. Shows room remaining, not just totals.' },
    { icon: '◎', title: 'Economic calendar', body: 'Upcoming releases with impact flags, filtered to the currencies you trade.' },
  ]
  return (
    <section id="features" style={{ position: 'relative', zIndex: 2, maxWidth: 1200, margin: '0 auto', padding: '80px clamp(18px, 4vw, 48px)' }}>
      <h2 style={{ fontFamily: 'var(--display)', fontSize: 'clamp(28px, 4vw, 44px)', letterSpacing: -0.6, margin: 0 }}>
        Everything a serious trader keeps a journal for.
      </h2>
      <div style={{
        marginTop: 36, display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16,
      }}>
        {items.map((it) => (
          <div key={it.title} style={{
            padding: 22, borderRadius: 16,
            background: 'linear-gradient(180deg, rgba(10,30,22,0.65), rgba(5,15,11,0.4))',
            border: '1px solid rgba(255,255,255,0.05)',
          }}>
            <div style={{
              width: 42, height: 42, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'rgba(47,212,138,0.14)', color: 'var(--mint)', fontSize: 20, marginBottom: 14,
            }}>{it.icon}</div>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>{it.title}</div>
            <div style={{ fontSize: 13.5, color: 'var(--text-3)', lineHeight: 1.55 }}>{it.body}</div>
          </div>
        ))}
      </div>
    </section>
  )
}

function Preview({ id, title, body }) {
  return (
    <section id={id} style={{ position: 'relative', zIndex: 2, maxWidth: 1000, margin: '0 auto', padding: '60px clamp(18px, 4vw, 48px)', textAlign: 'center' }}>
      <h3 style={{ fontFamily: 'var(--display)', fontSize: 'clamp(22px, 3vw, 32px)', margin: 0 }}>{title}</h3>
      <p style={{ marginTop: 14, fontSize: 15, color: 'var(--text-3)', maxWidth: 620, marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.6 }}>{body}</p>
    </section>
  )
}

/* ─────────────────────── Tools (free forever) ─────────────────────── */

function ToolsSection() {
  const items = [
    { icon: '⚖', title: 'Position Size Calculator', body: 'Calculate optimal lot size based on your risk tolerance and stop-loss distance.', tag: 'POPULAR', tagColor: '#ffcf6b' },
    { icon: '⏱', title: 'Forex Market Hours',       body: 'Track real-time trading sessions and find the best times to trade forex pairs.', tag: 'LIVE', tagColor: '#2fd48a' },
    { icon: '◉', title: 'Trader POV',                body: "View a trader's shared dashboard and deep-dive performance in read-only mode.", tag: 'COMING SOON' },
    { icon: '✦', title: 'AI Trade Analyser',         body: 'Get AI-powered analysis and detailed reports on your trading performance.', tag: 'COMING SOON' },
    { icon: '▶', title: 'Demo Trading',              body: 'Practise trading strategies risk-free with virtual funds.', tag: 'COMING SOON' },
  ]
  return (
    <section id="free-tools" style={{
      position: 'relative', zIndex: 2, padding: '90px clamp(18px, 4vw, 48px) 60px',
      textAlign: 'center',
    }}>
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: 8, padding: '7px 18px',
        borderRadius: 999, border: '1px solid rgba(47,212,138,0.4)',
        color: 'var(--mint)', fontSize: 12.5, fontWeight: 600, marginBottom: 20,
      }}>
        <span>▦</span> Tools
      </div>
      <h2 style={{
        fontFamily: 'var(--display)', fontSize: 'clamp(36px, 6vw, 68px)',
        letterSpacing: -1.2, margin: 0, lineHeight: 1.05, color: '#fff',
      }}>
        Tools, <span style={{
          color: 'var(--mint)',
          textDecoration: 'underline',
          textDecorationColor: 'var(--mint)',
          textUnderlineOffset: 8,
          textDecorationThickness: 3,
        }}>Free Forever</span>
      </h2>
      <p style={{
        marginTop: 20, fontSize: 'clamp(14px, 1.3vw, 17px)', color: 'var(--text-2)',
        maxWidth: 640, marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.6,
      }}>
        Essential trading tools to plan, analyse and improve your trading —
        completely free, always.
      </p>

      <div style={{
        marginTop: 50, display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: 16, maxWidth: 1250, margin: '50px auto 0',
      }}>
        {items.map((it) => (
          <div key={it.title} style={{
            position: 'relative', padding: '22px 20px 26px',
            borderRadius: 18,
            background: 'linear-gradient(180deg, rgba(20,45,34,0.55), rgba(5,20,12,0.5))',
            border: '1px solid rgba(47,212,138,0.22)',
            boxShadow: '0 20px 50px -30px rgba(47,212,138,0.35)',
            textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 16, minHeight: 310,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{
                width: 44, height: 44, borderRadius: 11,
                background: 'rgba(47,212,138,0.12)', color: 'var(--mint)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 20, border: '1px solid rgba(47,212,138,0.25)',
              }}>{it.icon}</div>
              {it.tag && (
                <span style={{
                  fontSize: 10, letterSpacing: 0.6, fontWeight: 700,
                  padding: '4px 10px', borderRadius: 999,
                  color: it.tagColor || 'var(--text-3)',
                  border: `1px solid ${it.tagColor || 'var(--stroke)'}`,
                  background: 'rgba(0,0,0,0.3)',
                }}>{it.tag}</span>
              )}
            </div>
            <div>
              <div style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.25, marginBottom: 10 }}>{it.title}</div>
              <div style={{ fontSize: 13, color: 'var(--text-3)', lineHeight: 1.55 }}>{it.body}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

/* ─────────────────────── AI Report hero section ───────────────────── */

function AIReportSection() {
  return (
    <section id="ai-reports" style={{
      position: 'relative', zIndex: 2, padding: '90px clamp(18px, 4vw, 48px)',
      maxWidth: 1250, margin: '0 auto',
    }}>
      <div style={{
        display: 'grid', gap: 48, alignItems: 'center',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
      }}>
        <div>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8, padding: '7px 16px',
            borderRadius: 999, border: '1px solid rgba(47,212,138,0.4)',
            color: 'var(--mint)', fontSize: 12.5, fontWeight: 600, marginBottom: 20,
          }}>
            <span>▌</span> AI Report
          </div>
          <h2 style={{
            fontFamily: 'var(--display)', fontSize: 'clamp(42px, 6vw, 72px)',
            letterSpacing: -1.5, margin: 0, lineHeight: 1.02, color: '#fff',
          }}>
            AI <span style={{
              color: 'var(--mint)',
              textDecoration: 'underline',
              textDecorationColor: 'var(--mint)',
              textUnderlineOffset: 10,
              textDecorationThickness: 3,
            }}>Report</span>
          </h2>
          <p style={{ marginTop: 22, fontSize: 'clamp(14px, 1.3vw, 17px)', color: 'var(--text-2)', maxWidth: 520, lineHeight: 1.6 }}>
            Get a complete, AI-powered analysis of your trades, performance and improvement areas in one report.
          </p>
          <div style={{ display: 'grid', gap: 10, marginTop: 28, maxWidth: 420 }}>
            {[
              { icon: '▚', text: 'Performance Overview' },
              { icon: '◎', text: 'Strengths & Weaknesses' },
              { icon: '💡', text: 'Actionable Insights' },
              { icon: '↗', text: 'Personalised Improvement Plan' },
              { icon: '▤', text: 'Downloadable Report (PDF)' },
            ].map((f) => (
              <div key={f.text} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '12px 18px', borderRadius: 999,
                background: 'linear-gradient(90deg, rgba(47,212,138,0.14), rgba(47,212,138,0.02))',
                border: '1px solid rgba(47,212,138,0.3)',
              }}>
                <span style={{ color: 'var(--mint)', fontSize: 16 }}>{f.icon}</span>
                <span style={{ fontSize: 14, fontWeight: 600 }}>{f.text}</span>
              </div>
            ))}
          </div>
        </div>

        <AIReportMock />
      </div>
    </section>
  )
}

function AIReportMock() {
  return (
    <motion.div
      initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }} transition={{ duration: 0.6 }}
      style={{
        position: 'relative', padding: 22, borderRadius: 18,
        background: 'linear-gradient(180deg, rgba(10,30,22,0.95), rgba(4,14,9,0.98))',
        border: '1px solid rgba(47,212,138,0.3)',
        boxShadow: '0 30px 80px -30px rgba(47,212,138,0.5)',
      }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14 }}>
          <span style={{ color: 'var(--mint)' }}>✦</span> AI Trade Report
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-3)', padding: '4px 10px', border: '1px solid var(--stroke)', borderRadius: 8 }}>
          1 Nov – 30 Nov
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
        <div style={tile}>
          <div style={{ fontSize: 10.5, color: 'var(--text-3)' }}>Overall Performance</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--mint)', marginTop: 4 }}>+12.6R</div>
          <div style={{ fontSize: 11, color: 'var(--mint)', marginTop: 2 }}>▲ +18.4%</div>
        </div>
        <div style={tile}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', height: 70 }}>
            <RingChart pct={67} />
            <div style={{ position: 'absolute', textAlign: 'center' }}>
              <div style={{ fontSize: 10, color: 'var(--text-3)' }}>Win Rate</div>
              <div style={{ fontSize: 18, fontWeight: 800 }}>67%</div>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>
            <span>Wins <strong style={{ color: 'var(--mint)' }}>15</strong></span>
            <span>Losses <strong style={{ color: 'var(--red)' }}>7</strong></span>
            <span>Total <strong style={{ color: 'var(--text)' }}>22</strong></span>
          </div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div style={tile}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--mint)' }}>▦ AI Insights</div>
          {['Your win rate is above average.', 'Best performance during London session.', 'Avoid trading after 8:00 PM.'].map((l) => (
            <div key={l} style={{ display: 'flex', gap: 6, fontSize: 11, marginBottom: 6, color: 'var(--text-2)' }}>
              <span style={{ color: 'var(--mint)' }}>✓</span>{l}
            </div>
          ))}
        </div>
        <div style={tile}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--mint)' }}>◎ Improvement Plan</div>
          {['Be more selective with entries.', 'Maintain 1:4+ risk-reward.', 'Focus on A+ setups only.'].map((l, i) => (
            <div key={l} style={{ display: 'flex', gap: 6, fontSize: 11, marginBottom: 6, color: 'var(--text-2)' }}>
              <span style={{ color: 'var(--mint)', fontWeight: 700 }}>{i + 1}</span>{l}
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

function RingChart({ pct }) {
  const r = 28, c = 2 * Math.PI * r
  return (
    <svg width="70" height="70" viewBox="0 0 70 70">
      <circle cx="35" cy="35" r={r} stroke="rgba(255,255,255,0.08)" strokeWidth="6" fill="none" />
      <circle cx="35" cy="35" r={r} stroke="var(--mint)" strokeWidth="6" fill="none"
        strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)}
        strokeLinecap="round" transform="rotate(-90 35 35)" />
    </svg>
  )
}

const tile = {
  padding: 12, borderRadius: 12,
  background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)',
}

function Pricing({ onStart, busy }) {
  const [billing, setBilling] = useState('yearly')
  return (
    <section id="pricing" style={{ position: 'relative', zIndex: 2, maxWidth: 1200, margin: '0 auto', padding: '80px clamp(18px, 4vw, 48px)' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ display: 'inline-block', padding: '5px 14px', borderRadius: 999, background: 'rgba(47,212,138,0.12)', color: 'var(--mint)', fontSize: 11.5, fontWeight: 700, letterSpacing: 1, marginBottom: 14 }}>PRICING</div>
        <h2 style={{ fontFamily: 'var(--display)', fontSize: 'clamp(32px, 4.5vw, 56px)', margin: 0, letterSpacing: -0.6 }}>
          Plans for Every Trader
        </h2>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 26 }}>
        <div style={{ display: 'inline-flex', padding: 4, borderRadius: 999, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
          {['yearly', 'monthly'].map((b) => (
            <button key={b} onClick={() => setBilling(b)} style={{
              padding: '9px 18px', borderRadius: 999, border: 'none', cursor: 'pointer',
              background: billing === b ? 'rgba(255,255,255,0.08)' : 'transparent',
              color: billing === b ? 'var(--text)' : 'var(--text-3)',
              fontWeight: 600, fontSize: 13.5,
            }}>
              {b === 'yearly' ? 'Yearly' : 'Monthly'}
              {b === 'yearly' && <span style={{ marginLeft: 8, padding: '2px 7px', borderRadius: 999, background: 'rgba(47,212,138,0.2)', color: 'var(--mint)', fontSize: 10.5 }}>Save 17%</span>}
            </button>
          ))}
        </div>
      </div>
      <div style={{ marginTop: 36, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18, maxWidth: 1080, margin: '36px auto 0' }}>
        {PLANS.map((p) => <PricingCard key={p.id} plan={p} billing={billing} onStart={onStart} busy={busy} />)}
      </div>
    </section>
  )
}

function PricingCard({ plan, billing, onStart, busy }) {
  const price = priceFor(plan, billing)
  const popular = plan.popular
  return (
    <div style={{
      padding: 24, borderRadius: 16,
      background: popular
        ? 'linear-gradient(180deg, rgba(47,212,138,0.14), rgba(47,212,138,0.02))'
        : 'rgba(255,255,255,0.03)',
      border: popular ? '1px solid rgba(47,212,138,0.5)' : '1px solid rgba(255,255,255,0.06)',
      boxShadow: popular ? '0 20px 60px -30px rgba(47,212,138,0.5)' : 'none',
      position: 'relative', display: 'flex', flexDirection: 'column',
    }}>
      {popular && (
        <div style={{
          position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)',
          padding: '4px 12px', borderRadius: 999, fontSize: 10.5, fontWeight: 700, letterSpacing: 0.8,
          background: 'linear-gradient(135deg, #2fd48a, #128a56)', color: '#04140d', textTransform: 'uppercase',
        }}>Most Popular</div>
      )}
      <div style={{ fontSize: 20, fontWeight: 700, color: plan.accent }}>{plan.name}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 10 }}>
        <span style={{ fontSize: 16, color: 'var(--text-3)' }}>$</span>
        <span style={{ fontSize: 40, fontWeight: 800, color: 'var(--text)' }}>{price}</span>
        <span style={{ fontSize: 13, color: 'var(--text-3)' }}>/month</span>
      </div>
      <div style={{ fontSize: 11.5, color: 'var(--text-3)', marginBottom: 18 }}>
        {billing === 'yearly' ? 'if billed yearly' : 'billed monthly'}
      </div>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10, flex: 1 }}>
        {plan.features.map((f) => (
          <li key={f} style={{ display: 'flex', gap: 8, fontSize: 13, color: 'var(--text-2)' }}>
            <span style={{ color: 'var(--mint)', marginTop: 2 }}>✓</span>{f}
          </li>
        ))}
      </ul>
      <button onClick={onStart} disabled={busy} style={{
        marginTop: 22, padding: '12px 16px', borderRadius: 12, border: 'none', cursor: 'pointer',
        fontWeight: 600, fontSize: 14,
        background: popular ? 'linear-gradient(135deg, #2fd48a, #128a56)' : 'rgba(255,255,255,0.06)',
        color: popular ? '#04140d' : 'var(--text)',
      }}>{plan.id === 'free' ? 'Start Free' : plan.cta}</button>
    </div>
  )
}

function Footer() {
  return (
    <footer style={{ position: 'relative', zIndex: 2, borderTop: '1px solid rgba(255,255,255,0.06)', padding: '36px clamp(18px, 4vw, 48px)', marginTop: 40 }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', justifyContent: 'space-between', gap: 18, flexWrap: 'wrap', alignItems: 'center' }}>
        <Brand />
        <div style={{ fontSize: 12, color: 'var(--text-3)' }}>© {new Date().getFullYear()} Forex Greek Journal. Trading involves risk.</div>
      </div>
    </footer>
  )
}

/* ─────────────────────────────── Primitives ─────────────────────────── */

function Arrow() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden style={{ marginLeft: 6 }}>
      <path d="M7 17L17 7M17 7H9M17 7v8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const pillGhost = {
  padding: '10px 18px', borderRadius: 999, border: '1px solid rgba(255,255,255,0.15)',
  background: 'transparent', color: 'var(--text)', fontSize: 13.5, fontWeight: 600, cursor: 'pointer',
}

const pillPrimary = {
  display: 'inline-flex', alignItems: 'center', padding: '10px 18px', borderRadius: 999, border: 'none',
  background: 'linear-gradient(135deg, #2fd48a, #128a56)', color: '#04140d',
  fontSize: 13.5, fontWeight: 700, cursor: 'pointer',
}

const dot = { width: 10, height: 10, borderRadius: 999, background: 'rgba(255,255,255,0.1)' }
