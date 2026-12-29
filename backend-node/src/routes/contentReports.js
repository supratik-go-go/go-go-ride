// Reports of a review or a local vehicle listing (Google Play asks for them wherever people's own posts
// are shown): an admin hides the post or keeps it.
import { Router } from 'express'
import { all, at, byId, get, insert, run, scalar, tx, update } from '../db.js'
import { requireAdmin, requireUser } from '../middleware/auth.js'
import { logActivity } from '../services/activityLog.js'
import { notifyMany } from '../services/notifications.js'
import { refreshRatings } from '../services/ratings.js'
import { ApiError } from '../utils/errors.js'
import { ok, okPage } from '../utils/http.js'
import { newId } from '../utils/ids.js'
import { isoZ } from '../utils/time.js'
import { enumOf, model, optional, pageParams, parseBody, q, raise, str } from '../validation/pydantic.js'

const router = Router()

const MAX_NEW_REPORTS_PER_USER = 20
const REPORT_KINDS = ['REVIEW', 'VEHICLE']
const REPORT_REASONS = ['SPAM', 'OFFENSIVE', 'PRIVATE', 'UNSAFE', 'OTHER']
const REPORT_STATUSES = ['NEW', 'REMOVED', 'KEPT']

const ReportBody = model({
  kind: enumOf(REPORT_KINDS),
  id: str({ min: 1, max: 32 }),
  reason: enumOf(REPORT_REASONS),
  details: optional(str({ max: 500 })),
})

const ReportReviewBody = model({ status: enumOf(['REMOVED', 'KEPT']) })

/** What the report is about: its column in content_reports, whose it is, and its text at that moment. */
async function reportTarget(kind, id) {
  if (kind === 'REVIEW') {
    const review = await byId('reviews', id)
    return review && !review.isHidden ? { column: 'reviewId', ownerId: review.userId, text: review.comment } : null
  }
  const car = await byId('local_vehicles', id)
  return car ? { column: 'localVehicleId', ownerId: car.ownerId, text: [car.driverName, car.vehicleModel, car.area].filter(Boolean).join(' · ') } : null
}

async function reportOut(r) {
  const [sender, review, vehicle] = await Promise.all([
    r.reportedBy ? get('SELECT id, name, phone FROM users WHERE id = ?', r.reportedBy) : null,
    r.reviewId ? byId('reviews', r.reviewId) : null,
    r.localVehicleId ? byId('local_vehicles', r.localVehicleId) : null,
  ])
  const [author, bus, rated] = await Promise.all([
    review ? get('SELECT id, name, phone FROM users WHERE id = ?', review.userId) : null,
    review?.busId ? get('SELECT id, bus_number, bus_name FROM buses WHERE id = ?', review.busId) : null,
    review?.localVehicleId ? get('SELECT id, driver_name FROM local_vehicles WHERE id = ?', review.localVehicleId) : null,
  ])
  return {
    id: r.id,
    kind: r.kind,
    reason: r.reason,
    details: r.details,
    reportedText: r.reportedText,
    status: r.status,
    reportedBy: sender,
    review: review ? { id: review.id, rating: review.rating, comment: review.comment, hidden: Boolean(review.isHidden), user: author, about: bus ? bus.busName || bus.busNumber : rated?.driverName ?? null } : null,
    vehicle: vehicle ? { id: vehicle.id, driverName: vehicle.driverName, vehicleNumber: vehicle.vehicleNumber, area: vehicle.area, status: vehicle.status } : null,
    createdAt: isoZ(r.createdAt),
    reviewedAt: isoZ(r.reviewedAt),
  }
}

router.post('/content-reports', requireUser, async (req, res) => {
  const b = parseBody(req, ReportBody)
  const target = await reportTarget(b.kind, b.id)
  const what = b.kind === 'REVIEW' ? 'review' : 'listing'
  if (!target) throw ApiError.notFound(`This ${what} is no longer there`)
  if (target.ownerId === req.user.id) throw ApiError.badRequest(`This is your own ${what}`)
  const thanks = `Thank you. Our team will check this ${what}.`
  const column = b.kind === 'REVIEW' ? 'review_id' : 'local_vehicle_id'
  if (await get(`SELECT id FROM content_reports WHERE ${column} = ? AND reported_by = ? AND status = 'NEW'`, b.id, req.user.id)) return ok(res, null, thanks)
  const waiting = Number((await scalar("SELECT COUNT(id) FROM content_reports WHERE reported_by = ? AND status = 'NEW'", req.user.id)) || 0)
  if (waiting >= MAX_NEW_REPORTS_PER_USER) throw ApiError.badRequest('You have many reports waiting. Please wait for our team to check them.')
  const first = !(await get(`SELECT id FROM content_reports WHERE ${column} = ? AND status = 'NEW'`, b.id))
  const now = Date.now()
  const row = await insert('content_reports', {
    id: newId(),
    kind: b.kind,
    reviewId: null,
    localVehicleId: null,
    [target.column]: b.id,
    reason: b.reason,
    details: b.details?.trim() || null,
    reportedText: target.text || null,
    status: 'NEW',
    reportedBy: req.user.id,
    reviewedBy: null,
    reviewedAt: null,
    createdAt: now,
    updatedAt: now,
  })
  await logActivity({ actorId: req.user.id, action: 'CONTENT_REPORTED', entityType: 'CONTENT_REPORT', entityId: row.id, message: `${req.user.name} reported a ${what}` })
  // One notification per reported thing, however many people report it.
  if (first) {
    const admins = await all("SELECT id FROM users WHERE role IN ('ADMIN', 'SUPER_ADMIN') AND status = 'ACTIVE'")
    await notifyMany(admins.map((a) => a.id), { title: `A ${what} was reported`, message: 'Please check it in Reported Posts.', link: '/admin/content-reports' })
  }
  ok(res, null, thanks, 201)
})

router.get('/admin/content-reports', requireAdmin, async (req, res) => {
  const d = []
  const page = pageParams(d, req.query)
  const status = q(d, req.query, 'status', enumOf(REPORT_STATUSES))
  raise(d)
  const clause = status ? ' WHERE status = ?' : ''
  const params = status ? [status] : []
  const total = Number((await scalar(`SELECT COUNT(id) FROM content_reports${clause}`, ...params)) || 0)
  const rows = await all(`SELECT * FROM content_reports${clause} ORDER BY created_at DESC, id LIMIT ? OFFSET ?`, ...params, page.limit, page.skip)
  okPage(res, await Promise.all(rows.map(reportOut)), total, page)
})

/** REMOVED hides the review or switches the listing off; KEPT puts it back. It settles every report of the same thing. */
router.patch('/admin/content-reports/:id', requireAdmin, async (req, res) => {
  const b = parseBody(req, ReportReviewBody)
  const row = await byId('content_reports', req.params.id)
  if (!row) throw ApiError.notFound('Report not found')
  const removed = b.status === 'REMOVED'
  const now = Date.now()
  await tx(async () => {
    if (row.reviewId) {
      await run('UPDATE reviews SET is_hidden = ? WHERE id = ?', removed ? 1 : 0, row.reviewId)
      await refreshRatings([await byId('reviews', row.reviewId)])
    } else if (removed || row.status === 'REMOVED') {
      await update('local_vehicles', row.localVehicleId, { status: removed ? 'INACTIVE' : 'ACTIVE', updatedAt: now })
    }
    const settle = row.reviewId
      ? "UPDATE content_reports SET status = ?, reviewed_by = ?, reviewed_at = ?, updated_at = ? WHERE id = ? OR (review_id = ? AND status = 'NEW')"
      : "UPDATE content_reports SET status = ?, reviewed_by = ?, reviewed_at = ?, updated_at = ? WHERE id = ? OR (local_vehicle_id = ? AND status = 'NEW')"
    await run(settle, b.status, req.user.id, at(now), at(now), row.id, row.reviewId ?? row.localVehicleId)
  })
  const what = row.reviewId ? 'review' : 'listing'
  await logActivity({ actorId: req.user.id, action: removed ? 'CONTENT_REMOVED' : 'CONTENT_KEPT', entityType: 'CONTENT_REPORT', entityId: row.id, message: `Reported ${what} ${removed ? 'removed' : 'kept'}` })
  ok(res, await reportOut(await byId('content_reports', row.id)), removed ? `The ${what} no longer shows in the app` : `The ${what} stays in the app`)
})

export default router
