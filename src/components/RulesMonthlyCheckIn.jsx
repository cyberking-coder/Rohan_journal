import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { usePrefs } from '../lib/theme'

// Monthly "did you follow your rules?" nudge. Shown on the Analysis page
// once per calendar month (per browser), gated on localStorage so a
// reload or re-nav doesn't re-ask. For each rule the trader picks one
// of three: Stuck to it, Sometimes, Broke it. Answers are stored on the
// user's prefs under rulesReviews, keyed by YYYY-MM, so a future review
// screen can trend rule adherence over time.

const KEY_PREFIX = 'fgj_rules_review_'

function monthKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export default function RulesMonthlyCheckIn() {
  const { rules = [], rulesReviews = {}, setPref } = usePrefs()
  const key = useMemo(() => monthKey(), [])
  const [open, setOpen] = useState(false)
  const [answers, setAnswers] = useState({})

  useEffect(() => {
    if (!rules.length) return
    if (rulesReviews[key]) return   // already answered this month
    try { if (localStorage.getItem(KEY_PREFIX + key)) return } catch {}
    const t = setTimeout(() => setOpen(true), 800)
    return () => clearTimeout(t)
  }, [rules.length, rulesReviews, key])

  const dismiss = () => {
    try { localStorage.setItem(KEY_PREFIX + key, '1') } catch {}
    setOpen(false)
  }

  const submit = async () => {
    const payload = rules.map((r, i) => ({ rule: r, grade: answers[i] || 'skipped' }))
    await setPref('rulesReviews', { ...rulesReviews, [key]: { at: new Date().toISOString(), answers: payload } })
    dismiss()
  }

  if (!rules.length) return null

  const allAnswered = rules.every((_, i) => answers[i])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          style={{
            marginBottom: 20, padding: 20, borderRadius: 16,
            background: 'linear-gradient(180deg, rgba(47,212,138,0.09), rgba(47,212,138,0.02))',
            border: '1px solid rgba(47,212,138,0.3)',
          }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700 }}>
                Did you follow your rules this month?
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 3 }}>
                Honest answers only — this stays private.
              </div>
            </div>
            <button onClick={dismiss} title="Ask me later" style={{
              fontSize: 12, color: 'var(--text-3)', padding: '4px 10px',
              background: 'transparent', border: '1px solid var(--stroke)', borderRadius: 8,
            }}>Later</button>
          </div>

          <div style={{ display: 'grid', gap: 10 }}>
            {rules.map((rule, i) => (
              <div key={i} style={{
                padding: 12, borderRadius: 10,
                background: 'rgba(0,0,0,0.25)', border: '1px solid rgba(255,255,255,0.05)',
              }}>
                <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
                  <span style={{
                    width: 22, height: 22, borderRadius: '50%', fontSize: 11, fontWeight: 700,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: 'rgba(47,212,138,0.18)', color: 'var(--mint)', flexShrink: 0, marginTop: 1,
                  }}>{i + 1}</span>
                  <div style={{ fontSize: 13.5, color: 'var(--text-1)', lineHeight: 1.5 }}>{rule}</div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {[
                    { k: 'kept', label: 'Stuck to it', color: 'var(--mint)' },
                    { k: 'partial', label: 'Sometimes', color: 'var(--amber)' },
                    { k: 'broke', label: 'Broke it', color: 'var(--red)' },
                  ].map((opt) => {
                    const chosen = answers[i] === opt.k
                    return (
                      <button
                        key={opt.k}
                        onClick={() => setAnswers((a) => ({ ...a, [i]: opt.k }))}
                        style={{
                          padding: '7px 12px', borderRadius: 999, fontSize: 12, fontWeight: 600,
                          background: chosen ? opt.color : 'transparent',
                          color: chosen ? '#04140d' : opt.color,
                          border: `1px solid ${opt.color}`,
                          cursor: 'pointer',
                        }}>{opt.label}</button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
            <button onClick={submit} disabled={!allAnswered} style={{
              padding: '10px 18px', borderRadius: 10, border: 'none', cursor: allAnswered ? 'pointer' : 'not-allowed',
              background: 'linear-gradient(135deg, #2fd48a, #128a56)', color: '#04140d',
              fontSize: 13.5, fontWeight: 700, opacity: allAnswered ? 1 : 0.5,
            }}>Save review</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
