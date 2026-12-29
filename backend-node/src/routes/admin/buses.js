// Admin panel: approving buses people add, and importing buses from Excel.
import { Router } from 'express'
import { all, at, byId, like, run, scalar, tx, update } from '../../db.js'
import { requireAdmin } from '../../middleware/auth.js'
import { busById, busOut } from '../../serialize.js'
import { logActivity } from '../../services/activityLog.js'
import * as busImport from '../../services/busImport.js'
import { notify } from '../../services/notifications.js'
import { singleFile } from '../../services/uploads.js'
import { ApiError } from '../../utils/errors.js'
import { ok, okPage } from '../../utils/http.js'
import { listQuery, validateBody } from '../../validation/adminFields.js'
import { BUS_QUEUE, ENUMS } from '../../validation/enums.js'

const router = Router()

// Defaults to PENDING + UNDER_REVIEW, with owner contact, documents and stopages.
router.get('/admin/bus-requests', requireAdmin, async (req, res) => {
  const page = listQuery(req.query, { status: ENUMS.busStatus })
  const where = []
  const params = []
  if (page.status) {
    where.push('status = ?')
    params.push(page.status)
  } else {
    where.push('status IN (?, ?)')
    params.push(...BUS_QUEUE)
  }
  if (page.search) {
    where.push('(bus_number LIKE ? OR owner_id IN (SELECT id FROM users WHERE name LIKE ?))')
    params.push(like(page.search.toUpperCase()), like(page.search))
  }
  const clause = where.join(' AND ')
  const total = Number((await scalar(`SELECT COUNT(id) FROM buses WHERE ${clause}`, ...params)) || 0)
  const items = await all(`SELECT * FROM buses WHERE ${clause} ORDER BY submitted_at DESC, id LIMIT ? OFFSET ?`, ...params, page.limit, page.skip)
  okPage(res, await Promise.all(items.map(busOut)), total, page)
})

const BusStatusBody = [
  { name: 'status', type: 'enum', values: ENUMS.busStatus, required: true },
  { name: 'reason', type: 'str', max: 300 },
]

// Approve, reject, or move a bus to review. A rejection needs a reason; the owner
// is notified and the action is audited.
router.patch('/admin/buses/:busId/status', requireAdmin, async (req, res) => {
  const b = validateBody(req, BusStatusBody)
  const admin = req.user
  const status = b.status
  if (status === 'REJECTED' && !b.reason) throw ApiError.badRequest('Give the owner a reason for the rejection')

  const bus = await byId('buses', req.params.busId)
  if (!bus) throw ApiError.notFound('Bus not found')
  // Many buses are known only by name (the bus number is optional).
  bus.busNumber = bus.busNumber || bus.busName

  const readable = status.toLowerCase().replaceAll('_', ' ')
  let activity
  let title
  let message
  if (status === 'APPROVED') {
    activity = `Bus ${bus.busNumber} approved`
    title = 'Your bus is live'
    message = `${bus.busNumber} has been verified and is now listed on GO-GO Ride.`
  } else if (status === 'REJECTED') {
    activity = `Bus ${bus.busNumber} rejected - ${b.reason}`
    title = 'Bus request rejected'
    message = `${bus.busNumber} was rejected: ${b.reason}`
  } else {
    activity = `Bus ${bus.busNumber} moved to ${readable}`
    title = 'Bus request update'
    message = `${bus.busNumber} is now ${readable}.`
  }

  await tx(async () => {
    const now = Date.now()
    await update('buses', bus.id, {
      status,
      rejectionReason: status === 'REJECTED' ? b.reason : null,
      reviewedAt: now,
      reviewedBy: admin.id,
      updatedAt: now,
    })
    if (status === 'APPROVED') {
      // Stops typed by a contributor go public with the bus they came with.
      await run(
        'UPDATE bus_stops SET status = ?, updated_at = ? WHERE status = ? AND id IN (SELECT stop_id FROM bus_timetable WHERE bus_id = ?)',
        'ACTIVE',
        at(now),
        'INACTIVE',
        bus.id,
      )
    }
    await logActivity({ actorId: admin.id, action: `BUS_${status}`, entityType: 'BUS', entityId: bus.id, message: activity })
    await notify({ userId: bus.ownerId, title, message, type: 'USER' })
  })
  ok(res, await busById(bus.id), 'Bus status updated')
})

// ---------------------------------------------------------------- bus import from Excel

// Without ?apply=1 nothing is written: the admin sees what each row would do first.
router.post('/admin/buses/import', requireAdmin, singleFile, async (req, res) => {
  const file = req.file
  if (!file?.size) throw ApiError.badRequest('Choose the Excel file to import')
  if (!/\.xlsx$/i.test(file.originalname || '')) throw ApiError.badRequest('Save the sheet as an Excel .xlsx file and choose that')
  const plan = await busImport.planImport(await busImport.readSheet(file.buffer))
  const applied = req.query.apply === '1' ? await busImport.applyImport(plan, req.user, { publish: req.body?.publish !== 'false' }) : null
  const count = (action) => plan.filter((p) => p.action === action).length
  ok(res, {
    summary: { create: count('create'), update: count('update'), error: count('error') },
    applied,
    rows: plan.map((p) => ({
      row: p.row,
      busNumber: p.busNumber,
      busName: p.busName,
      action: p.action,
      ac: p.ac,
      fare: p.fare,
      days: p.days,
      stops: p.stops.map((s) => ({ name: s.name, time: s.time, isNew: !s.stopId })),
      trips: p.trips ? p.trips.length : 1,
      estimatedTimes: p.estimated ?? 0,
      warnings: p.warnings ?? [],
      errors: p.errors,
    })),
  })
})

export default router
