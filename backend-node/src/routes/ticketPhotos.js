// Photos of a bus ticket, or of the bus itself, from Add Bus Info: an admin reads them and adds the bus.
import { Router } from 'express'
import { all, byId, get, insert, like, scalar, update } from '../db.js'
import { isAdmin, requireAdmin, requireUser } from '../middleware/auth.js'
import { logActivity } from '../services/activityLog.js'
import { assertOwnership } from '../services/buses.js'
import { notify } from '../services/notifications.js'
import { saveUpload, singleFile } from '../services/uploads.js'
import { ApiError } from '../utils/errors.js'
import { ok, okPage } from '../utils/http.js'
import { newId } from '../utils/ids.js'
import { isoZ } from '../utils/time.js'
import { enumOf, model, optional, pageParams, parseBody, q, raise, str } from '../validation/pydantic.js'

const router = Router()

const MAX_NEW_TICKETS_PER_USER = 20
const TICKET_STATUSES = ['NEW', 'USED', 'NOT_USEFUL']
// TICKET: the bus ticket; BUS: the bus itself, with its name, number and route boards (v1.16).
const PHOTO_KINDS = ['TICKET', 'BUS']

const TicketReviewBody = model({
  status: enumOf(TICKET_STATUSES),
  busId: optional(str()),
})

async function ticketOut(r) {
  const [sender, bus] = await Promise.all([
    r.sentBy ? get('SELECT id, name, phone FROM users WHERE id = ?', r.sentBy) : null,
    r.busId ? get('SELECT id, bus_number, bus_name FROM buses WHERE id = ?', r.busId) : null,
  ])
  return {
    id: r.id,
    photoUrl: r.photoUrl,
    kind: r.kind || 'TICKET',
    note: r.note,
    status: r.status,
    sentBy: sender,
    bus: bus ? { id: bus.id, busNumber: bus.busNumber, busName: bus.busName } : null,
    createdAt: isoZ(r.createdAt),
    reviewedAt: isoZ(r.reviewedAt),
  }
}

router.post('/ticket-photos', requireUser, singleFile, async (req, res) => {
  const file = req.file
  // Apps before v1.16 send no kind: their photos are tickets.
  const kind = String(req.body?.kind || 'TICKET').toUpperCase()
  if (!PHOTO_KINDS.includes(kind)) throw ApiError.badRequest('Send a photo of the ticket or of the bus')
  const of = kind === 'BUS' ? 'the bus' : 'the ticket'
  if (!file?.size) throw ApiError.badRequest(`Choose a photo of ${of}`)
  if (!/^image\//.test(file.mimetype)) throw ApiError.badRequest(`Send a photo of ${of} (JPG, PNG or WEBP)`)
  const waiting = Number((await scalar("SELECT COUNT(id) FROM ticket_photos WHERE sent_by = ? AND status = 'NEW'", req.user.id)) || 0)
  if (waiting >= MAX_NEW_TICKETS_PER_USER) throw ApiError.badRequest('You have many tickets waiting to be read. Please wait for our team to check them.')
  // Sent with the Add Bus form (v1.16): the photo belongs to the bus the sender just added.
  const busId = String(req.body?.busId ?? '').trim() || null
  if (busId) {
    if (isAdmin(req.user)) {
      if (!(await byId('buses', busId))) throw ApiError.notFound('Bus not found')
    } else await assertOwnership(busId, req.user.id)
  }
  const note = String(req.body?.note ?? '').trim().slice(0, 1000) || null
  const now = Date.now()
  const row = await insert('ticket_photos', {
    id: newId(),
    sentBy: req.user.id,
    photoUrl: saveUpload(file, 'tickets', { photosOnly: true }),
    kind,
    note,
    status: 'NEW',
    busId,
    reviewedBy: null,
    reviewedAt: null,
    createdAt: now,
    updatedAt: now,
  })
  await logActivity({ actorId: req.user.id, action: 'TICKET_PHOTO_SENT', entityType: 'TICKET_PHOTO', entityId: row.id, message: `${req.user.name} sent a ${kind === 'BUS' ? 'bus photo' : 'bus ticket photo'}` })
  ok(res, await ticketOut(await byId('ticket_photos', row.id)), `Thank you! Our team will read ${kind === 'BUS' ? 'the photo' : 'the ticket'} and add the bus.`, 201)
})

router.get('/admin/ticket-photos', requireAdmin, async (req, res) => {
  const d = []
  const page = pageParams(d, req.query)
  const status = q(d, req.query, 'status', enumOf(TICKET_STATUSES))
  const kind = q(d, req.query, 'kind', enumOf(PHOTO_KINDS))
  const busId = q(d, req.query, 'busId', str({ max: 32 }))
  raise(d)
  const where = []
  const params = []
  if (status) {
    where.push('status = ?')
    params.push(status)
  }
  if (kind) {
    where.push('kind = ?')
    params.push(kind)
  }
  if (busId) {
    where.push('bus_id = ?')
    params.push(busId)
  }
  if (page.search) {
    where.push('note LIKE ?')
    params.push(like(page.search))
  }
  const clause = where.length ? ` WHERE ${where.join(' AND ')}` : ''
  const total = Number((await scalar(`SELECT COUNT(id) FROM ticket_photos${clause}`, ...params)) || 0)
  const rows = await all(`SELECT * FROM ticket_photos${clause} ORDER BY created_at DESC, id LIMIT ? OFFSET ?`, ...params, page.limit, page.skip)
  okPage(res, await Promise.all(rows.map(ticketOut)), total, page)
})

router.patch('/admin/ticket-photos/:id', requireAdmin, async (req, res) => {
  const b = parseBody(req, TicketReviewBody)
  const row = await byId('ticket_photos', req.params.id)
  if (!row) throw ApiError.notFound('Ticket photo not found')
  const bus = b.busId ? await byId('buses', b.busId) : null
  if (b.busId && !bus) throw ApiError.badRequest('That bus does not exist')
  const now = Date.now()
  await update('ticket_photos', row.id, { status: b.status, busId: bus ? bus.id : row.busId, reviewedBy: req.user.id, reviewedAt: now, updatedAt: now })
  if (b.status === 'USED' && row.status !== 'USED' && row.sentBy) {
    const name = bus ? bus.busName || bus.busNumber : null
    const isBus = row.kind === 'BUS'
    const what = isBus ? 'bus photo' : 'bus ticket'
    await notify({
      userId: row.sentBy,
      title: isBus ? 'Your bus photo helped' : 'Your ticket helped',
      message: name ? `Thank you! Your ${what} helped add ${name} to GO-GO Ride.` : `Thank you! Your ${what} helped add a bus to GO-GO Ride.`,
      type: 'USER',
    })
  }
  ok(res, await ticketOut(await byId('ticket_photos', row.id)), 'Saved')
})

export default router
