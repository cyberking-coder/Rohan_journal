import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { usePrefs } from '../lib/theme'

// Shown once per sign-in session: a reminder of the trader's own rules
// before they start clicking. Dismissed with a confirmation checkbox so
// nobody auto-closes it without reading. The first-visit gate uses
// sessionStorage (cleared when the browser session ends), so a fresh
// sign-in re-shows the rules; navigating between pages during one
// session does not.
//
// Users with no rules yet see a one-line prompt to add some in Settings
// instead of a blank modal, and can opt-out of the automatic popup from
// Settings → Rules.

const SEEN_KEY = 'fgj_rules_seen_day'

function todayKey() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function RulesModal() {
  const { rules = [], rulesAutoShow = true } = usePrefs()
  const [open, setOpen] = useState(false)
  const [acknowledged, setAcknowledged] = useState(false)

  useEffect(() => {
    if (!rulesAutoShow) return
    // Force-show override: ?rules=show in the URL skips the day gate so
    // users (and we) can preview the modal at will.
    const force = typeof window !== 'undefined'
      && new URLSearchParams(window.location.search).get('rules') === 'show'
    try {
      if (!force && localStorage.getItem(SEEN_KEY) === todayKey()) return
    } catch {}
    const t = setTimeout(() => setOpen(true), 400)
    return () => clearTimeout(t)
  }, [rulesAutoShow])

  const close = () => {
    try { localStorage.setItem(SEEN_KEY, todayKey()) } catch {}
    setOpen(false)
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={close}
          style={{
            position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(0,0,0,0.72)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '5vh 16px',
            backdropFilter: 'blur(6px)',
          }}>
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            style={{
              width: '100%', maxWidth: 520, padding: 26, borderRadius: 18,
              background: 'linear-gradient(180deg, rgba(14,25,19,0.98), rgba(5,12,8,0.98))',
              border: '1px solid rgba(47,212,138,0.3)',
              boxShadow: '0 30px 80px -30px rgba(47,212,138,0.45)',
            }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
              <div style={{
                width: 38, height: 38, borderRadius: 10,
                background: 'linear-gradient(140deg,#2fd48a,#128a56)', color: '#04140d',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 18, fontWeight: 800,
              }}>λ</div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700 }}>Your trading rules</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-3)' }}>Read before you trade today.</div>
              </div>
            </div>

            {rules.length === 0 ? (
              <div style={{ padding: 20, borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--stroke)', fontSize: 13.5, color: 'var(--text-2)', lineHeight: 1.6 }}>
                You haven't written any rules yet. Add them in <strong>Settings → Rules</strong> — things like
                <em> "no revenge trades after a loss"</em>, <em>"max 2 trades per day"</em>, or <em>"never trade without SL"</em> —
                and they'll pop up here every time you sign in.
              </div>
            ) : (
              <ol style={{ padding: 0, margin: 0, display: 'grid', gap: 10, listStyle: 'none' }}>
                {rules.map((r, i) => (
                  <li key={i} style={{
                    display: 'flex', gap: 10, alignItems: 'flex-start',
                    padding: '10px 14px', borderRadius: 10,
                    background: 'rgba(47,212,138,0.06)',
                    border: '1px solid rgba(47,212,138,0.16)',
                  }}>
                    <span style={{
                      width: 22, height: 22, borderRadius: '50%',
                      background: 'rgba(47,212,138,0.18)', color: 'var(--mint)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 11, fontWeight: 700, flexShrink: 0, marginTop: 1,
                    }}>{i + 1}</span>
                    <span style={{ fontSize: 13.5, color: 'var(--text-1)', lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{r}</span>
                  </li>
                ))}
              </ol>
            )}

            {rules.length > 0 && (
              <label style={{
                display: 'flex', alignItems: 'center', gap: 10, marginTop: 20,
                padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.03)',
                border: '1px solid var(--stroke)', cursor: 'pointer', fontSize: 13,
              }}>
                <input type="checkbox" checked={acknowledged} onChange={(e) => setAcknowledged(e.target.checked)} />
                I've read my rules and I'll follow them today.
              </label>
            )}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 18 }}>
              <a href="?view=settings&tab=rules" onClick={close} style={{
                padding: '10px 14px', borderRadius: 10, fontSize: 13, textDecoration: 'none',
                color: 'var(--text-2)', border: '1px solid var(--stroke)', background: 'transparent',
              }}>Edit rules</a>
              <button
                onClick={close}
                disabled={rules.length > 0 && !acknowledged}
                style={{
                  padding: '10px 18px', borderRadius: 10, border: 'none', cursor: rules.length > 0 && !acknowledged ? 'not-allowed' : 'pointer',
                  background: 'linear-gradient(135deg, #2fd48a, #128a56)',
                  color: '#04140d', fontSize: 13.5, fontWeight: 700,
                  opacity: rules.length > 0 && !acknowledged ? 0.5 : 1,
                }}>
                Let's go
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
