// Supabase Edge Function — generates an AI performance report.
//
// Why this exists at all, rather than calling Claude from React:
//
//   1. The API key. Anything the browser can read is readable by a compromised
//      dependency, a browser extension, or anyone holding the laptop. The key
//      is a function secret and never leaves this process.
//   2. The quota. A limit enforced in React is decoration — the user can call
//      the REST endpoint directly. The count below runs against the database
//      before any tokens are spent, and `ai_reports` has no client insert
//      policy (see phase7.sql), so this is the only way a row gets written.
//
// Deploy:
//   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
//   supabase functions deploy generate-report
//
// The client sends the *summary* of its trades (see `summariseTrades` in
// src/lib/aiReport.js) rather than the function re-reading them: the caller's
// JWT is forwarded to Supabase for identity, but the trade rows the user is
// asking about are already in their hands. What is NOT trusted from the client
// is anything that decides cost or eligibility — the week bucket and the
// usage count are computed here.

import { createClient } from 'npm:@supabase/supabase-js@^2.45.4'

const MODEL = 'claude-sonnet-5-5'
const WEEKLY_QUOTA = 3
const MAX_TRADES = 200
const DAY = 86400000

// Set ALLOWED_ORIGIN to your app's URL in production. '*' is fine while the
// only caller is you — the function requires a bearer token regardless, so
// this is defence in depth rather than the lock itself.
const ORIGIN = Deno.env.get('ALLOWED_ORIGIN') || '*'

const CORS = {
  'Access-Control-Allow-Origin': ORIGIN,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })

// Monday 00:00 UTC. Mirrors `weekStart` in src/lib/aiReport.js — the client
// copy draws the reset timer, this one decides. If you change the reset rule,
// change both; the client showing a different Monday than the server enforces
// is the failure mode to avoid.
function weekStartKey(ms: number): string {
  const d = new Date(ms)
  const utc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
  const back = (new Date(utc).getUTCDay() + 6) % 7
  return new Date(utc - back * DAY).toISOString().slice(0, 10)
}

// The report body. `strict` + a closed schema means the model cannot return a
// shape the UI doesn't render, so the page needs no defensive parsing beyond
// the archive's tolerance for old rows.
const REPORT_SCHEMA = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'A short, specific headline for this review. Max 60 characters. No generic titles like "Trading Report".',
    },
    summary: {
      type: 'string',
      description: 'One or two sentences stating the single most important thing in this period.',
    },
    sections: {
      type: 'array',
      // Anthropic's structured-output schema rejects minItems/maxItems other
      // than 0 or 1, so the length constraint lives in the description and
      // the system prompt rather than in the schema itself.
      description: 'Three to six distinct sections. Each has a clear heading and a 2-5 sentence body.',
      items: {
        type: 'object',
        properties: {
          heading: { type: 'string' },
          body: {
            type: 'string',
            description: 'Two to five sentences. Cite specific symbols, dates or figures from the data.',
          },
          tone: { type: 'string', enum: ['positive', 'warning', 'critical', 'neutral'] },
        },
        required: ['heading', 'body', 'tone'],
        additionalProperties: false,
      },
    },
  },
  required: ['title', 'summary', 'sections'],
  additionalProperties: false,
}

const SYSTEM = `You review a retail forex trader's own journal and give them an honest performance read.

Return ONLY a single JSON object matching this shape, nothing else — no code fences, no prose before or after:

{
  "title": string,          // short specific headline, ≤60 chars, not generic
  "summary": string,        // 1-2 sentences naming the single most important thing
  "sections": [             // 3 to 6 entries
    {
      "heading": string,
      "body": string,       // 2 to 5 sentences; cite specific symbols, dates, figures
      "tone": "positive" | "warning" | "critical" | "neutral"
    }
  ]
}

Rules:
- Work only from the data given. Never invent a trade, a figure or a date.
- Be specific. "You lost money on GBPJPY" is useless; "GBPJPY is 1-for-6 and -$412, your worst pair by a distance" is not.
- Read the journal notes, not just the P&L. The trader's own stated mistakes and emotions are the most valuable signal in the file.
- Say the uncomfortable thing when the data supports it. A review that only praises is worthless. Equally, do not manufacture criticism when a period was genuinely good.
- If the sample is small or the journal is mostly empty, say so plainly and scale your confidence down rather than over-reading noise.
- No disclaimers, no "consult a financial advisor", no filler. The trader asked for a read on their own trading.`
- If the sample is small or the journal is mostly empty, say so plainly and scale your confidence down rather than over-reading noise.
- No disclaimers, no "consult a financial advisor", no filler. The trader asked for a read on their own trading.`

// Caps chosen to be generous for a real journal entry and useless for abuse.
const MAX_NOTE = 400
const MAX_FIELD = 60

const str = (v: unknown, max: number) =>
  typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null

const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0)

/** Rebuilds the prompt input from known fields only, each length-capped. */
function sanitise(input: any) {
  return {
    count: num(input.count),
    netPnl: num(input.netPnl),
    winRate: num(input.winRate),
    wins: num(input.wins),
    losses: num(input.losses),
    avgWin: num(input.avgWin),
    avgLoss: num(input.avgLoss),
    largestWin: num(input.largestWin),
    largestLoss: num(input.largestLoss),
    journaledCount: num(input.journaledCount),
    periodStart: str(input.periodStart, 40),
    periodEnd: str(input.periodEnd, 40),
    symbols: (Array.isArray(input.symbols) ? input.symbols : []).slice(0, 20).map((s: any) => ({
      symbol: str(s?.symbol, 20),
      trades: num(s?.trades),
      net: num(s?.net),
      wins: num(s?.wins),
    })),
    trades: input.trades.slice(-MAX_TRADES).map((t: any) => ({
      date: str(t?.date, 12),
      symbol: str(t?.symbol, 20),
      direction: str(t?.direction, MAX_FIELD),
      pnl: num(t?.pnl),
      rating: t?.rating == null ? null : num(t.rating),
      setup: str(t?.setup, MAX_NOTE),
      mistakes: str(t?.mistakes, MAX_NOTE),
      lessons: str(t?.lessons, MAX_NOTE),
      emotions: str(t?.emotions, MAX_FIELD * 2),
      notes: str(t?.notes, MAX_NOTE),
    })),
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405)

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY')
  if (!apiKey) {
    return json({ error: 'This deployment has no ANTHROPIC_API_KEY set, so reports cannot be generated.' }, 501)
  }

  const authHeader = req.headers.get('Authorization') || ''
  if (!authHeader.startsWith('Bearer ')) return json({ error: 'Sign in to generate a report.' }, 401)

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

  // Identity comes from the caller's JWT, verified by Supabase — never from
  // the request body. A client that could name its own user_id could read and
  // bill another user's quota.
  const authed = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
  })
  const { data: userData, error: userErr } = await authed.auth.getUser()
  const user = userData?.user
  if (userErr || !user) return json({ error: 'Sign in to generate a report.' }, 401)

  // Writes bypass RLS deliberately: ai_reports has no insert policy, precisely
  // so that this is the only path that can create one.
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })

  const now = Date.now()
  const week = weekStartKey(now)

  const { count, error: countErr } = await admin
    .from('ai_reports')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('week_start', week)

  if (countErr) return json({ error: `Couldn't check your quota: ${countErr.message}` }, 500)

  const used = count ?? 0
  if (used >= WEEKLY_QUOTA) {
    // Monday 00:00 UTC of next week.
    const resetsAt = new Date(`${week}T00:00:00Z`).getTime() + 7 * DAY
    return json({ error: 'Weekly report limit reached.', quota: { used, limit: WEEKLY_QUOTA, resetsAt } }, 429)
  }

  let payload: any
  try {
    payload = await req.json()
  } catch {
    return json({ error: 'Malformed request body.' }, 400)
  }

  const summary = payload?.summary
  if (!summary || typeof summary !== 'object' || !Array.isArray(summary.trades)) {
    return json({ error: 'Missing trade summary.' }, 400)
  }
  if (summary.trades.length < 5) {
    return json({ error: 'Not enough trades to review.' }, 400)
  }
  // The client trims its own notes, but the client is not to be trusted with
  // anything that decides cost. Without this, 200 trades each carrying a
  // megabyte of text is a valid request, and every one of those bytes is
  // billed as input tokens. Rebuilt field by field, with hard caps, so
  // whatever else is in the body simply doesn't reach the model.
  const clean = sanitise(summary)

  const anthropic = null  // SDK removed — call the REST API directly below.

  console.log('generate-report v28: calling Anthropic REST (no SDK, no output_config)')

  let message: any
  try {
    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 8000,
        system: SYSTEM,
        messages: [{
          role: 'user',
          content: `Here is my closed trade history and journal. Write my performance review.\n\n${JSON.stringify(clean)}`,
        }],
      }),
    })
    const bodyText = await resp.text()
    if (!resp.ok) {
      const stamp = new Date().toISOString()
      console.error('generate-report v29: anthropic', resp.status, bodyText.slice(0, 500))
      return json({ error: `[v29 ${stamp}] The model call failed: ${resp.status} ${bodyText.slice(0, 400)}` }, 502)
    }
    message = JSON.parse(bodyText)
  } catch (err) {
    console.error('generate-report v28: network error', err)
    return json({ error: `The model call failed: ${(err as Error).message}` }, 502)
  }

  // Checked before reading content: on a refusal the content blocks are not
  // the report, and parsing them would produce nonsense.
  if (message.stop_reason === 'refusal') {
    return json({ error: 'The model declined to write this report.' }, 422)
  }

  const text = (message.content || [])
    .filter((b: any) => b.type === 'text')
    .map((b: any) => b.text)
    .join('')

  let report: any
  try {
    // The model is told to return bare JSON, but we strip common wrappers
    // just in case (code fences, a leading explanation block). We grab the
    // substring from the first '{' to the last '}' and parse that.
    const first = text.indexOf('{')
    const last = text.lastIndexOf('}')
    const trimmed = first >= 0 && last > first ? text.slice(first, last + 1) : text
    report = JSON.parse(trimmed)
  } catch {
    return json({ error: 'The model returned an unreadable report.' }, 502)
  }

  const { data: row, error: insertErr } = await admin
    .from('ai_reports')
    .insert({
      user_id: user.id,
      week_start: week,
      title: String(report.title || 'Performance review').slice(0, 120),
      summary: String(report.summary || ''),
      sections: report.sections || [],
      period_start: clean.periodStart || null,
      period_end: clean.periodEnd || null,
      trade_count: clean.trades.length,
      model: message.model || MODEL,
      input_tokens: message.usage?.input_tokens ?? null,
      output_tokens: message.usage?.output_tokens ?? null,
    })
    .select()
    .single()

  if (insertErr) return json({ error: `Couldn't save the report: ${insertErr.message}` }, 500)

  return json({
    report: row,
    quota: { used: used + 1, limit: WEEKLY_QUOTA },
  })
})
