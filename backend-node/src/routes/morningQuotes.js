// The 5 AM morning quote (owner, 2026-12-11). The server can't send anything at 5 AM (Hostinger
// stops idle apps and there are no timers), so each phone asks for the next days' quotes when the
// app opens and schedules them itself. A dated quote (a festival) wins on its day; other days take
// turns between Bengali and English. Admins keep the list at /admin/morning-quotes.
import { Router } from 'express'
import { requireAdmin } from '../middleware/auth.js'
import { all, byId, insert, like, run, scalar, update } from '../db.js'
import { ApiError } from '../utils/errors.js'
import { ok, okPage } from '../utils/http.js'
import { newId } from '../utils/ids.js'
import { logActivity } from '../services/activityLog.js'
import { bool, enumOf, int, model, optional, pageParams, parseBody, q, raise, str } from '../validation/pydantic.js'
import { addDays, dateOnly, isoZ, startOfDay, todayMs } from '../utils/time.js'

const router = Router()

const KINDS = ['BENGALI', 'ENGLISH', 'FESTIVAL']
const DEFAULT_TITLE = { BENGALI: 'সুপ্রভাত ☀️', ENGLISH: 'Good morning ☀️', FESTIVAL: 'শুভেচ্ছা 🎉' }
const DATE = /^\d{4}-\d{2}-\d{2}$/

const validDate = (v) => DATE.test(v) && dateOnly(startOfDay(v)) === v
const dateProblem = (v) => {
  if (v.showOn && !validDate(v.showOn)) return 'Pick a real date'
  if (v.kind === 'FESTIVAL' && !v.showOn) return "Pick the festival's date"
  if (v.everyYear && !v.showOn) return 'Pick the date that repeats every year'
  return null
}

const QuoteBody = model(
  {
    kind: enumOf(KINDS),
    title: optional(str({ max: 60 })),
    text: str({ min: 3, max: 300 }),
    author: optional(str({ max: 80 })),
    showOn: optional(str()),
    everyYear: optional(bool()),
    active: optional(bool()),
  },
  { after: dateProblem },
)

const QuotePatch = model({
  kind: optional(enumOf(KINDS)),
  title: optional(str({ max: 60 })),
  text: optional(str({ min: 3, max: 300 })),
  author: optional(str({ max: 80 })),
  showOn: optional(str()),
  everyYear: optional(bool()),
  active: optional(bool()),
})

const clean = (v) => (v === null || v === undefined ? null : String(v).trim() || null)

const quoteOut = (r) => ({
  id: r.id,
  kind: r.kind,
  title: r.title,
  text: r.text,
  author: r.author,
  showOn: dateOnly(r.showOn),
  everyYear: Boolean(r.everyYear),
  active: Boolean(r.active),
  createdAt: isoZ(r.createdAt),
  updatedAt: isoZ(r.updatedAt),
})

const sameMonthDay = (a, b) => dateOnly(a).slice(5) === dateOnly(b).slice(5)

/** The quote for one day: that day's dated quote, else Bengali and English take turns. */
function quoteFor(dayMs, rows) {
  const dated = rows.filter((r) => r.showOn !== null)
  const festival = dated.find((r) => !r.everyYear && r.showOn === dayMs) || dated.find((r) => r.everyYear && sameMonthDay(r.showOn, dayMs))
  if (festival) return festival
  const daily = rows.filter((r) => r.showOn === null && r.kind !== 'FESTIVAL')
  const bengali = daily.filter((r) => r.kind === 'BENGALI')
  const english = daily.filter((r) => r.kind === 'ENGLISH')
  const n = Math.floor(dayMs / 86400000)
  if (bengali.length && english.length) {
    const list = n % 2 === 0 ? bengali : english
    return list[Math.floor(n / 2) % list.length]
  }
  return daily.length ? daily[n % daily.length] : null
}

// ---------------------------------------------------------------- public

router.get('/morning-quotes', async (req, res) => {
  const d = []
  const days = q(d, req.query, 'days', int({ ge: 1, le: 31 })) ?? 14
  raise(d)
  const rows = await all('SELECT * FROM morning_quotes WHERE active = 1 ORDER BY created_at, id')
  const today = todayMs()
  const out = []
  for (let i = 0; i < days; i += 1) {
    const day = addDays(today, i)
    const r = quoteFor(day, rows)
    if (r) out.push({ date: dateOnly(day), id: r.id, kind: r.kind, title: clean(r.title) || DEFAULT_TITLE[r.kind], text: r.text, author: r.author })
  }
  ok(res, out)
})

// ---------------------------------------------------------------- admin

router.get('/admin/morning-quotes', requireAdmin, async (req, res) => {
  const d = []
  const page = pageParams(d, req.query)
  const kind = q(d, req.query, 'kind', enumOf(KINDS))
  raise(d)
  const where = []
  const params = []
  if (kind) {
    where.push('kind = ?')
    params.push(kind)
  }
  if (page.search) {
    where.push('(text LIKE ? OR title LIKE ? OR author LIKE ?)')
    params.push(like(page.search), like(page.search), like(page.search))
  }
  const clause = where.length ? ` WHERE ${where.join(' AND ')}` : ''
  const total = Number((await scalar(`SELECT COUNT(id) FROM morning_quotes${clause}`, ...params)) || 0)
  // Festivals first, by date in the year; then the daily ones, newest first.
  const rows = await all(
    `SELECT * FROM morning_quotes${clause} ORDER BY show_on IS NULL, DATE_FORMAT(show_on, '%m%d'), created_at DESC, id LIMIT ? OFFSET ?`,
    ...params,
    page.limit,
    page.skip,
  )
  okPage(res, rows.map(quoteOut), total, page)
})

router.post('/admin/morning-quotes', requireAdmin, async (req, res) => {
  const b = parseBody(req, QuoteBody)
  const now = Date.now()
  const row = await insert('morning_quotes', {
    id: newId(),
    kind: b.kind,
    title: clean(b.title),
    text: b.text.trim(),
    author: clean(b.author),
    showOn: b.showOn ? startOfDay(b.showOn) : null,
    everyYear: b.showOn && b.everyYear ? 1 : 0,
    active: b.active === false ? 0 : 1,
    createdBy: req.user.id,
    createdAt: now,
    updatedAt: now,
  })
  await logActivity({ actorId: req.user.id, action: 'MORNING_QUOTE_ADDED', entityType: 'MORNING_QUOTE', entityId: row.id, message: `Morning quote added: ${row.text.slice(0, 60)}` })
  ok(res, quoteOut(await byId('morning_quotes', row.id)), 'Quote added', 201)
})

router.patch('/admin/morning-quotes/:id', requireAdmin, async (req, res) => {
  const b = parseBody(req, QuotePatch)
  const row = await byId('morning_quotes', req.params.id)
  if (!row) throw ApiError.notFound('Quote not found')
  // Check the quote as it will be after the change.
  const has = (k) => Object.prototype.hasOwnProperty.call(req.body || {}, k)
  const next = {
    kind: b.kind ?? row.kind,
    showOn: has('showOn') ? b.showOn : dateOnly(row.showOn),
    everyYear: has('everyYear') ? Boolean(b.everyYear) : Boolean(row.everyYear),
  }
  const problem = dateProblem(next)
  if (problem) throw ApiError.badRequest(problem)
  await update('morning_quotes', row.id, {
    kind: b.kind ?? undefined,
    title: has('title') ? clean(b.title) : undefined,
    text: b.text ? b.text.trim() : undefined,
    author: has('author') ? clean(b.author) : undefined,
    showOn: has('showOn') ? (next.showOn ? startOfDay(next.showOn) : null) : undefined,
    everyYear: next.showOn && next.everyYear ? 1 : 0,
    active: has('active') && b.active !== null ? (b.active ? 1 : 0) : undefined,
    updatedAt: Date.now(),
  })
  ok(res, quoteOut(await byId('morning_quotes', row.id)), 'Saved')
})

router.delete('/admin/morning-quotes/:id', requireAdmin, async (req, res) => {
  const row = await byId('morning_quotes', req.params.id)
  if (!row) throw ApiError.notFound('Quote not found')
  await run('DELETE FROM morning_quotes WHERE id = ?', row.id)
  await logActivity({ actorId: req.user.id, action: 'MORNING_QUOTE_DELETED', entityType: 'MORNING_QUOTE', entityId: row.id, message: `Morning quote deleted: ${row.text.slice(0, 60)}` })
  ok(res, null, 'Deleted')
})

export default router
