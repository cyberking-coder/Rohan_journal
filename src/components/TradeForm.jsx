import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import RatingSlider from './RatingSlider'
import TagPicker from './TagPicker'
import { screenshotSrc, uploadScreenshot } from '../lib/storage'
import { contractSizeFor, computePnl, ASSET_GROUPS, STRATEGIES } from '../lib/instruments'
import { parseRR, fmtRR, ratingOf } from '../lib/stats'
import { normaliseTags, usedTags } from '../lib/tags'

const SESSIONS = ['London', 'New York', 'Asia', 'Overlap']
const CUSTOM = '__custom__'

const field = {
  background: 'var(--input-bg)', border: '1px solid var(--stroke)', color: 'var(--text)',
  borderRadius: 10, padding: '11px 13px', fontSize: 14, width: '100%', outline: 'none',
}
const labelStyle = { fontSize: 11.5, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6, display: 'block' }

function Labeled({ label, hint, children }) {
  return (
    <div>
      <label style={labelStyle}>{label}{hint && <span style={{ textTransform: 'none', letterSpacing: 0, color: 'var(--mint)', marginLeft: 6, fontWeight: 500 }}>{hint}</span>}</label>
      {children}
    </div>
  )
}

export default function TradeForm({ open, onClose, onSubmit, userId, initial = null, trades = [] }) {
  const isEdit = Boolean(initial)
  const [form, setForm] = useState(blank())
  // 1-10, matching the journal's rating scale (see supabase/phase3.sql).
  const [rating, setRating] = useState(6)
  const [saving, setSaving] = useState(false)
  const [pnlTouched, setPnlTouched] = useState(false)
  const [csTouched, setCsTouched] = useState(false)
  const [rrTouched, setRrTouched] = useState(false)
  const [customSym, setCustomSym] = useState(false)
  const [autoCalc, setAutoCalc] = useState(false)
  // Two screenshot slots: 'before' is the entry/setup chart; 'after' is the
  // post-exit outcome chart. Legacy trades only have 'before' — their old
  // `screenshot_url` column is what `shot.before` writes back to.
  const [shot, setShot] = useState({
    before: { file: null, preview: null },
    after:  { file: null, preview: null },
  })
  const [err, setErr] = useState(null)

  // The user's own vocabulary, so a tag they invented once is one keystroke
  // away on every later trade instead of being retyped and mis-spelled.
  const tagSuggestions = useMemo(() => usedTags(trades), [trades])

  function blank() {
    return {
      symbol: 'XAUUSD', side: 'Long', strategy: STRATEGIES[0], session: 'New York',
      entry: '', exit: '', sl: '', tp: '', qty: '0.10', pnl: '', fees: '2', rr: '',
      contractSize: '100',
      notes: '', tags: [], traded_at: new Date().toISOString().slice(0, 16),
    }
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  // Auto-detect contract size from the symbol (unless user overrode it).
  useEffect(() => {
    if (csTouched || !form.symbol) return
    const cs = contractSizeFor(form.symbol)
    setForm((f) => ({ ...f, contractSize: String(cs) }))
  }, [form.symbol, csTouched])

  // Auto-calculate R:R = reward ÷ risk from entry / stop-loss / take-profit.
  useEffect(() => {
    if (rrTouched) return
    const e = parseFloat(form.entry)
    const sl = parseFloat(form.sl)
    const tp = parseFloat(form.tp)
    if (![e, sl, tp].every(isFinite)) return
    const risk = Math.abs(e - sl)
    const reward = Math.abs(tp - e)
    if (!risk) return
    setForm((f) => ({ ...f, rr: fmtRR(reward / risk) }))
  }, [form.entry, form.sl, form.tp, rrTouched])

  // Auto-calculate P&L = price move × lots × contract size (unless overridden).
  useEffect(() => {
    if (pnlTouched) return
    const pnl = computePnl({
      entry: form.entry, exit: form.exit, lots: form.qty,
      side: form.side, contractSize: form.contractSize,
    })
    if (pnl === null) { setAutoCalc(false); return }
    setForm((f) => ({ ...f, pnl: String(pnl) }))
    setAutoCalc(true)
  }, [form.entry, form.exit, form.qty, form.side, form.contractSize, pnlTouched])

  function onPickFile(slot) {
    return (e) => {
      const f = e.target.files?.[0]
      if (!f) return
      if (!f.type.startsWith('image/')) { setErr('Please choose an image file.'); return }
      if (f.size > 6 * 1024 * 1024) { setErr('Image must be under 6 MB.'); return }
      setErr(null)
      setShot((s) => {
        if (s[slot].preview) URL.revokeObjectURL(s[slot].preview)
        return { ...s, [slot]: { file: f, preview: URL.createObjectURL(f) } }
      })
    }
  }

  function removeFile(slot) {
    setShot((s) => {
      if (s[slot].preview) URL.revokeObjectURL(s[slot].preview)
      return { ...s, [slot]: { file: null, preview: null } }
    })
  }

  function resetAll() {
    setForm(blank()); setRating(6); setPnlTouched(false); setCsTouched(false); setRrTouched(false); setAutoCalc(false)
    setCustomSym(false)
    setShot((s) => {
      if (s.before.preview) URL.revokeObjectURL(s.before.preview)
      if (s.after.preview) URL.revokeObjectURL(s.after.preview)
      return { before: { file: null, preview: null }, after: { file: null, preview: null } }
    })
    setErr(null)
  }

  // Prefill when opening to edit an existing trade; reset for a new one.
  useEffect(() => {
    if (!open) return
    if (initial) {
      setForm({
        symbol: initial.symbol || 'XAUUSD',
        side: initial.side || 'Long',
        strategy: initial.strategy || STRATEGIES[0],
        session: initial.session || 'New York',
        entry: initial.entry ?? '', exit: initial.exit ?? '', sl: '', tp: '',
        qty: initial.qty ?? '0.10',
        pnl: initial.pnl ?? '',
        fees: initial.fees ?? '2',
        rr: initial.rr ? fmtRR(initial.rr) : '',
        contractSize: String(contractSizeFor(initial.symbol) || 100),
        notes: initial.notes || '',
        tags: Array.isArray(initial.tags) ? initial.tags : [],
        traded_at: initial.traded_at
          ? new Date(initial.traded_at).toISOString().slice(0, 16)
          : new Date().toISOString().slice(0, 16),
      })
      setRating(ratingOf(initial) ?? 6)
      setPnlTouched(true)  // keep the stored P&L
      setRrTouched(true)   // keep the stored R:R
      setCsTouched(false)
      setCustomSym(!ASSET_GROUPS.some((g) => g.items.includes(initial.symbol)))
      // The stored value is a storage path, not a URL — the bucket is private,
      // so displaying it needs a short-lived signed link. Legacy rows holding
      // a full URL pass straight through.
      setShot({ before: { file: null, preview: null }, after: { file: null, preview: null } })
      screenshotSrc(initial.screenshot_url).then((src) => {
        if (src) setShot((s) => ({ ...s, before: { file: null, preview: src } }))
      })
      screenshotSrc(initial.screenshot_url_after).then((src) => {
        if (src) setShot((s) => ({ ...s, after: { file: null, preview: src } }))
      })
      setErr(null)
    } else {
      resetAll()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial])

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    setErr(null)
    try {
      // For each slot: upload if the user picked a new file; keep the
      // existing stored value if the preview is still showing an already-
      // saved screenshot; drop it if the slot was cleared.
      const resolveSlot = async (slot, existing) => {
        const s = shot[slot]
        if (s.file) return await uploadScreenshot(s.file, userId)
        return s.preview ? (existing || null) : null
      }
      const screenshot_url = await resolveSlot('before', initial?.screenshot_url)
      const screenshot_url_after = await resolveSlot('after', initial?.screenshot_url_after)

      const record = {
        symbol: form.symbol.toUpperCase() || 'N/A',
        side: form.side,
        strategy: form.strategy,
        session: form.session,
        entry: parseFloat(form.entry) || 0,
        exit: parseFloat(form.exit) || 0,
        qty: parseFloat(form.qty) || 0,
        pnl: parseFloat(form.pnl) || 0,
        fees: parseFloat(form.fees) || 0,
        rr: parseRR(form.rr),
        journal_rating: rating,
        notes: form.notes,
        // Normalised on the way out rather than on the way in, so a tag typed
        // in an unusual spelling is stored the same as the picked one.
        tags: normaliseTags(form.tags),
        screenshot_url,
        screenshot_url_after,
        traded_at: new Date(form.traded_at).toISOString(),
      }
      const res = await onSubmit(record)
      if (res?.error) throw new Error(res.error.message || 'Could not save trade')
      resetAll()
      onClose()
    } catch (e2) {
      setErr(e2.message || 'Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
          style={{
            position: 'fixed', inset: 0, zIndex: 50,
            background: 'rgba(4,7,6,0.72)', backdropFilter: 'blur(6px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
          }}
        >
          <motion.form
            onClick={(e) => e.stopPropagation()}
            onSubmit={submit}
            initial={{ opacity: 0, y: 30, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ ease: [0.22, 1, 0.36, 1], duration: 0.35 }}
            className="card"
            style={{ width: 'min(640px, 100%)', maxHeight: '92vh', overflowY: 'auto', padding: 26 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
              <div>
                <div className="eyebrow">{isEdit ? 'Edit entry' : 'New entry'}</div>
                <h2 style={{ fontFamily: 'var(--display)', fontSize: 22, marginTop: 4 }}>{isEdit ? 'Edit Trade' : 'Log a Trade'}</h2>
              </div>
              <button type="button" onClick={onClose} style={{ fontSize: 22, color: 'var(--text-3)' }}>✕</button>
            </div>

            <div className="form-grid">
              <Labeled label="Asset">
                {customSym ? (
                  <div style={{ position: 'relative' }}>
                    <input style={field} value={form.symbol} onChange={set('symbol')} placeholder="e.g. USDINR" autoFocus required />
                    <button type="button" title="Back to list"
                      onClick={() => { setCustomSym(false); setForm((f) => ({ ...f, symbol: 'XAUUSD' })) }}
                      style={{ position: 'absolute', right: 8, top: 8, fontSize: 11, color: 'var(--mint)', background: 'rgba(47,212,138,0.1)', padding: '3px 7px', borderRadius: 6 }}>list</button>
                  </div>
                ) : (
                  <select style={field} value={form.symbol}
                    onChange={(e) => {
                      if (e.target.value === CUSTOM) { setCustomSym(true); setForm((f) => ({ ...f, symbol: '' })) }
                      else set('symbol')(e)
                    }}>
                    {ASSET_GROUPS.map((g) => (
                      <optgroup key={g.label} label={g.label}>
                        {g.items.map((a) => <option key={a} value={a}>{a}</option>)}
                      </optgroup>
                    ))}
                    <option value={CUSTOM}>Custom…</option>
                  </select>
                )}
              </Labeled>
              <Labeled label="Side">
                <select style={field} value={form.side} onChange={set('side')}>
                  <option>Long</option><option>Short</option>
                </select>
              </Labeled>
              <Labeled label="Date / Time"><input type="datetime-local" style={field} value={form.traded_at} onChange={set('traded_at')} /></Labeled>

              <Labeled label="Strategy">
                <select style={field} value={form.strategy} onChange={set('strategy')}>
                  {STRATEGIES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </Labeled>
              <Labeled label="Session">
                <select style={field} value={form.session} onChange={set('session')}>
                  {SESSIONS.map((s) => <option key={s}>{s}</option>)}
                </select>
              </Labeled>
              <Labeled label="Lots" hint="e.g. 0.10"><input type="number" step="any" style={field} value={form.qty} onChange={set('qty')} placeholder="0.10" /></Labeled>

              <Labeled label="Entry"><input type="number" step="any" style={field} value={form.entry} onChange={set('entry')} placeholder="2000.00" /></Labeled>
              <Labeled label="Stop Loss"><input type="number" step="any" style={field} value={form.sl} onChange={set('sl')} placeholder="1997.00" /></Labeled>
              <Labeled label="Take Profit"><input type="number" step="any" style={field} value={form.tp} onChange={set('tp')} placeholder="2006.00" /></Labeled>

              <Labeled label="Exit" hint="actual close"><input type="number" step="any" style={field} value={form.exit} onChange={set('exit')} placeholder="2006.00" /></Labeled>
              <Labeled label="R : R" hint={rrTouched ? 'manual' : 'auto'}>
                <div style={{ position: 'relative' }}>
                  <input type="text" style={field} value={form.rr}
                    onChange={(e) => { setRrTouched(true); set('rr')(e) }}
                    placeholder="1:2" />
                  {rrTouched && (
                    <button type="button" title="Back to auto"
                      onClick={() => setRrTouched(false)}
                      style={{ position: 'absolute', right: 8, top: 8, fontSize: 11, color: 'var(--mint)', background: 'rgba(47,212,138,0.1)', padding: '3px 7px', borderRadius: 6 }}>auto</button>
                  )}
                </div>
              </Labeled>

              <Labeled label="Contract Size" hint={csTouched ? undefined : 'auto'}>
                <input type="number" step="any" style={field} value={form.contractSize}
                  onChange={(e) => { setCsTouched(true); set('contractSize')(e) }}
                  placeholder="100" />
              </Labeled>
              <Labeled label="Net P&L" hint={autoCalc && !pnlTouched ? 'auto' : undefined}>
                <div style={{ position: 'relative' }}>
                  <input
                    type="number" step="any"
                    style={{ ...field, color: parseFloat(form.pnl) < 0 ? 'var(--red)' : parseFloat(form.pnl) > 0 ? 'var(--mint)' : 'var(--text)', fontFamily: 'var(--mono)', fontWeight: 600 }}
                    value={form.pnl}
                    onChange={(e) => { setPnlTouched(true); set('pnl')(e) }}
                    placeholder="auto"
                    required
                  />
                  {pnlTouched && (
                    <button type="button" title="Back to auto"
                      onClick={() => setPnlTouched(false)}
                      style={{ position: 'absolute', right: 8, top: 8, fontSize: 11, color: 'var(--mint)', background: 'rgba(47,212,138,0.1)', padding: '3px 7px', borderRadius: 6 }}>
                      auto
                    </button>
                  )}
                </div>
              </Labeled>
              <Labeled label="Commission ($)"><input type="number" step="any" style={field} value={form.fees} onChange={set('fees')} /></Labeled>
            </div>

            {/* Live calculation breakdown */}
            <PnlBreakdown form={form} />

            <div style={{ marginTop: 14 }}>
              <label style={labelStyle}>Rating</label>
              <div style={{ paddingTop: 6 }}><RatingSlider value={rating} onChange={setRating} /></div>
            </div>

            {/* Screenshots — one for the setup before entry, one for the
                outcome after exit. Both are optional. */}
            <div style={{ marginTop: 16 }}>
              <label style={labelStyle}>Chart Screenshots</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                <ScreenshotSlot
                  label="Before (entry / setup)"
                  preview={shot.before.preview}
                  onPick={onPickFile('before')}
                  onRemove={() => removeFile('before')}
                />
                <ScreenshotSlot
                  label="After (exit / outcome)"
                  preview={shot.after.preview}
                  onPick={onPickFile('after')}
                  onRemove={() => removeFile('after')}
                />
              </div>
            </div>

            <div style={{ marginTop: 14 }}>
              <Labeled label="Tags" hint="what you saw, and what you did">
                <TagPicker
                  value={form.tags}
                  onChange={(tags) => setForm((f) => ({ ...f, tags }))}
                  suggestions={tagSuggestions}
                />
              </Labeled>
            </div>

            <div style={{ marginTop: 14 }}>
              <Labeled label="Notes">
                <textarea style={{ ...field, minHeight: 70, resize: 'vertical' }} value={form.notes} onChange={set('notes')} placeholder="Setup, emotions, execution grade..." />
              </Labeled>
            </div>

            {err && <div style={{ marginTop: 14, color: 'var(--red)', fontSize: 13, background: 'rgba(255,107,107,0.08)', padding: '10px 12px', borderRadius: 10 }}>{err}</div>}

            <div style={{ display: 'flex', gap: 12, marginTop: 20, justifyContent: 'flex-end' }}>
              <button type="button" onClick={onClose} style={{ padding: '11px 20px', borderRadius: 11, border: '1px solid var(--stroke)', color: 'var(--text-2)' }}>Cancel</button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="submit" disabled={saving}
                style={{
                  padding: '11px 24px', borderRadius: 11, fontWeight: 600,
                  background: 'linear-gradient(120deg, #3ee39a, #23b978)', color: '#04140d',
                  opacity: saving ? 0.7 : 1,
                }}
              >{saving ? 'Saving…' : isEdit ? 'Update Trade' : 'Save Trade'}</motion.button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function PnlBreakdown({ form }) {
  const e = parseFloat(form.entry)
  const x = parseFloat(form.exit)
  const lots = parseFloat(form.qty)
  const cs = parseFloat(form.contractSize) || 1
  if (![e, x, lots].every(isFinite) || !lots) return null

  const move = form.side === 'Long' ? x - e : e - x
  const pnl = Math.round(move * lots * cs * 100) / 100
  const perDollar = Math.round(lots * cs * 100) / 100
  const pos = pnl >= 0

  const fmt = (n) => `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  return (
    <div style={{
      marginTop: 12, padding: '11px 14px', borderRadius: 11,
      border: '1px solid var(--stroke)', background: 'var(--input-bg)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8,
      fontSize: 13,
    }}>
      <span style={{ color: 'var(--text-2)', fontFamily: 'var(--mono)' }}>
        {lots} lot × <span style={{ color: move >= 0 ? 'var(--mint)' : 'var(--red)' }}>{move >= 0 ? '+' : ''}{move.toFixed(2)}</span> move × {cs}
      </span>
      <span style={{ color: 'var(--text-3)', fontSize: 11.5 }}>
        every $1.00 move = {fmt(perDollar)}
      </span>
      <span style={{ fontFamily: 'var(--mono)', fontWeight: 700, fontSize: 15, color: pos ? 'var(--mint)' : 'var(--red)' }}>
        = {fmt(pnl)}
      </span>
    </div>
  )
}

function ScreenshotSlot({ label, preview, onPick, onRemove }) {
  return (
    <div>
      <div style={{ fontSize: 11, color: 'var(--text-3)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.4 }}>
        {label}
      </div>
      {preview ? (
        <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--stroke)' }}>
          <img src={preview} alt={label} style={{ width: '100%', maxHeight: 200, objectFit: 'contain', background: 'var(--input-bg)', display: 'block' }} />
          <button type="button" onClick={onRemove}
            style={{ position: 'absolute', top: 6, right: 6, background: 'rgba(4,7,6,0.75)', color: '#fff', borderRadius: 8, padding: '4px 8px', fontSize: 11 }}>
            Remove
          </button>
        </div>
      ) : (
        <label style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4,
          border: '1px dashed var(--stroke)', borderRadius: 12, padding: '22px 14px', cursor: 'pointer',
          color: 'var(--text-3)', fontSize: 12, background: 'var(--input-bg)', textAlign: 'center',
        }}>
          <span style={{ fontSize: 20 }}>🖼️</span>
          <span>Click to upload (PNG/JPG, ≤ 6 MB)</span>
          <input type="file" accept="image/*" onChange={onPick} style={{ display: 'none' }} />
        </label>
      )}
    </div>
  )
}
