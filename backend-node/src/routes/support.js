// Help & Support tickets: anyone can write, admins answer.
import { Router } from 'express'
import { all, byId, insert, like, run, scalar, tx, update } from '../db.js'
import { isAdmin, optionalUser, requireAdmin, requireUser } from '../middleware/auth.js'
import { supportTicketOut, ticketResponse } from '../serialize.js'
import { notify } from '../services/notifications.js'
import { ApiError } from '../utils/errors.js'
import { meta, ok } from '../utils/http.js'
import { newId, randomRef } from '../utils/ids.js'
import { ENUMS } from '../validation/enums.js'
import { QueryReader, pyBody, pyEnum, pyOpt, pyPhone, pyStr, z } from '../validation/pyvalidate.js'

const router = Router()

const TicketBody = z.object({
  name: pyStr({ min: 2, max: 80 }),
  phone: pyPhone,
  email: pyOpt(pyStr()),
  category: pyEnum(ENUMS.ticketCategory).default('GENERAL'),
  subject: pyStr({ min: 3, max: 120 }),
  message: pyStr({ min: 5, max: 2000 }),
})

router.post('/support/tickets', optionalUser, async (req, res) => {
  const { data: b } = pyBody(req, TicketBody)
  const now = Date.now()
  const ticket = await insert('support_tickets', {
    id: newId(),
    ticketNumber: randomRef('TKT', 6),
    userId: req.user ? req.user.id : null,
    name: b.name,
    phone: b.phone,
    email: b.email ?? null,
    category: b.category,
    subject: b.subject,
    message: b.message,
    status: 'OPEN',
    priority: 'NORMAL',
    createdAt: now,
    updatedAt: now,
  })
  ok(res, await supportTicketOut(ticket), `Ticket ${ticket.ticketNumber} created. Our team will get back to you.`, 201)
})

router.get('/support/tickets', requireUser, async (req, res) => {
  const q = new QueryReader(req.query)
  const page = q.page()
  const status = q.enum('status', ENUMS.ticketStatus)
  const category = q.enum('category', ENUMS.ticketCategory)
  const priority = q.enum('priority', ENUMS.ticketPriority)
  q.done()

  const where = []
  const params = []
  if (!isAdmin(req.user)) {
    where.push('user_id = ?')
    params.push(req.user.id)
  }
  if (status) {
    where.push('status = ?')
    params.push(status)
  }
  if (category) {
    where.push('category = ?')
    params.push(category)
  }
  if (priority) {
    where.push('priority = ?')
    params.push(priority)
  }
  if (page.search) {
    where.push('(subject LIKE ? OR ticket_number LIKE ? OR name LIKE ?)')
    params.push(like(page.search), like(page.search.toUpperCase()), like(page.search))
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : ''

  const total = Number((await scalar(`SELECT count(id) AS c FROM support_tickets ${clause}`, ...params)) || 0)
  const items = await all(`SELECT * FROM support_tickets ${clause} ORDER BY created_at DESC, id LIMIT ? OFFSET ?`, ...params, page.limit, page.skip)
  res.json({ success: true, message: 'Success', data: await Promise.all(items.map(supportTicketOut)), meta: meta(total, page) })
})

router.get('/support/tickets/:ticketId', requireUser, async (req, res) => {
  const ticket = await byId('support_tickets', req.params.ticketId)
  if (!ticket) throw ApiError.notFound('Ticket not found')
  if (ticket.userId !== req.user.id && !isAdmin(req.user)) throw ApiError.forbidden()
  ok(res, await supportTicketOut(ticket))
})

const TicketUpdateBody = z.object({
  status: pyOpt(pyEnum(ENUMS.ticketStatus)),
  priority: pyOpt(pyEnum(ENUMS.ticketPriority)),
  response: pyOpt(pyStr({ max: 2000 })),
})

router.patch('/support/tickets/:ticketId', requireAdmin, async (req, res) => {
  const { data: b, set } = pyBody(req, TicketUpdateBody)
  const ticket = await byId('support_tickets', req.params.ticketId)
  if (!ticket) throw ApiError.notFound('Ticket not found')

  await tx(async () => {
    // Every field the client sent is written, nulls included (a null status/priority
    // fails the NOT NULL constraint -> 400 DB_ERROR, as in the Python service).
    // The reply is a team message on the ticket now; the app still sees it as "response".
    const current = { ...ticket, response: await ticketResponse(ticket.id) }
    const changed = Object.fromEntries(set.map((k) => [k, b[k] ?? null]).filter(([k, v]) => v !== current[k]))
    const { response, ...columns } = changed
    if (Object.keys(changed).length) await update('support_tickets', ticket.id, { ...columns, updatedAt: Date.now() })
    if ('response' in changed) {
      if (response === null) await run('DELETE FROM support_ticket_messages WHERE ticket_id = ? AND is_from_team = 1', ticket.id)
      else await insert('support_ticket_messages', { id: newId(), ticketId: ticket.id, sentBy: req.user.id, isFromTeam: 1, message: response, createdAt: Date.now() })
    }
    if (b.response && ticket.userId) {
      await notify({ userId: ticket.userId, title: `Reply on ticket ${ticket.ticketNumber}`, message: b.response, type: 'USER' })
    }
  })
  ok(res, await supportTicketOut(await byId('support_tickets', ticket.id)), 'Ticket updated')
})

export default router
