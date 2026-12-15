import { useState } from 'react'
import { usePrefs } from '../lib/theme'

// Settings → Rules editor. The list is just strings; we leave quality
// and length to the user, but cap the whole list at 20 entries so the
// modal doesn't turn into a scroll trap.

const MAX_RULES = 20

const STARTER = [
  'No trade without a stop loss.',
  'Max 2 open positions at a time.',
  'Walk away after 2 losses in a row.',
  'Journal every trade — win or lose.',
]

export default function RulesEditor() {
  const { rules = [], rulesAutoShow = true, setPref } = usePrefs()
  const [draft, setDraft] = useState('')

  const save = (next) => setPref('rules', next)

  const add = () => {
    const text = draft.trim()
    if (!text) return
    if (rules.length >= MAX_RULES) return
    save([...rules, text])
    setDraft('')
  }

  const remove = (i) => save(rules.filter((_, idx) => idx !== i))
  const move = (i, dir) => {
    const next = [...rules]
    const j = i + dir
    if (j < 0 || j >= next.length) return
    ;[next[i], next[j]] = [next[j], next[i]]
    save(next)
  }
  const edit = (i, v) => save(rules.map((r, idx) => (idx === i ? v : r)))
  const seedStarter = () => save([...rules, ...STARTER].slice(0, MAX_RULES))

  return (
    <div>
      <div style={{ display: 'grid', gap: 8, marginBottom: 14 }}>
        {rules.length === 0 && (
          <div style={{
            padding: 14, borderRadius: 10, border: '1px dashed var(--stroke)',
            color: 'var(--text-3)', fontSize: 13, textAlign: 'center', background: 'var(--card-2)',
          }}>
            No rules yet. Add your own below, or
            <button onClick={seedStarter} style={{ color: 'var(--mint)', marginLeft: 6, background: 'transparent' }}>
              start from a 4-rule starter pack
            </button>.
          </div>
        )}

        {rules.map((rule, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: 10, borderRadius: 10,
            background: 'rgba(47,212,138,0.05)', border: '1px solid rgba(47,212,138,0.14)',
          }}>
            <span style={{
              width: 24, height: 24, borderRadius: '50%',
              background: 'rgba(47,212,138,0.18)', color: 'var(--mint)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 11.5, fontWeight: 700, flexShrink: 0,
            }}>{i + 1}</span>
            <input
              value={rule}
              onChange={(e) => edit(i, e.target.value)}
              style={{
                flex: 1, padding: '8px 10px', borderRadius: 8, fontSize: 13,
                background: 'var(--input-bg)', border: '1px solid var(--stroke)', color: 'var(--text)',
              }}
            />
            <IconBtn title="Move up" disabled={i === 0} onClick={() => move(i, -1)}>▲</IconBtn>
            <IconBtn title="Move down" disabled={i === rules.length - 1} onClick={() => move(i, 1)}>▼</IconBtn>
            <IconBtn title="Delete" onClick={() => remove(i)} danger>✕</IconBtn>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') add() }}
          placeholder="e.g. Never trade without a stop loss."
          disabled={rules.length >= MAX_RULES}
          style={{
            flex: 1, padding: '10px 12px', borderRadius: 10, fontSize: 13,
            background: 'var(--input-bg)', border: '1px solid var(--stroke)', color: 'var(--text)',
          }}
        />
        <button onClick={add} disabled={!draft.trim() || rules.length >= MAX_RULES}
          style={{
            padding: '10px 16px', borderRadius: 10, border: 'none', cursor: 'pointer',
            background: 'linear-gradient(135deg, #2fd48a, #128a56)', color: '#04140d',
            fontSize: 13.5, fontWeight: 700,
            opacity: !draft.trim() || rules.length >= MAX_RULES ? 0.5 : 1,
          }}>Add rule</button>
      </div>

      <div style={{ fontSize: 11.5, color: 'var(--text-3)', marginTop: 10 }}>
        {rules.length}/{MAX_RULES} rules
      </div>

      <label style={{
        display: 'flex', alignItems: 'center', gap: 10, marginTop: 22,
        padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.03)',
        border: '1px solid var(--stroke)', cursor: 'pointer', fontSize: 13,
      }}>
        <input
          type="checkbox"
          checked={rulesAutoShow}
          onChange={(e) => setPref('rulesAutoShow', e.target.checked)}
        />
        Show my rules automatically once per day when I open the journal
      </label>

      <div style={{ marginTop: 10 }}>
        <button
          onClick={() => {
            try { localStorage.removeItem('fgj_rules_seen_day') } catch {}
            window.location.href = window.location.pathname + '?rules=show'
          }}
          disabled={rules.length === 0}
          style={{
            padding: '9px 14px', borderRadius: 10, fontSize: 12.5, fontWeight: 600,
            background: 'transparent', color: 'var(--text-2)',
            border: '1px solid var(--stroke)', cursor: rules.length === 0 ? 'not-allowed' : 'pointer',
            opacity: rules.length === 0 ? 0.5 : 1,
          }}>
          Show my rules popup now
        </button>
      </div>
    </div>
  )
}

function IconBtn({ children, title, onClick, disabled, danger }) {
  return (
    <button
      title={title}
      disabled={disabled}
      onClick={onClick}
      style={{
        width: 28, height: 28, borderRadius: 7, fontSize: 11,
        background: 'transparent', border: '1px solid var(--stroke)',
        color: danger ? 'var(--red)' : 'var(--text-3)',
        opacity: disabled ? 0.3 : 1, cursor: disabled ? 'not-allowed' : 'pointer',
      }}>
      {children}
    </button>
  )
}
