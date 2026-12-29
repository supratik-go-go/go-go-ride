// Running Car: shared rides ("Coming Soon" in the app until the first ride is scheduled) and its waiting list.
import { Router } from 'express'
import { all, at, byId, get, insert, run, scalar, update } from '../db.js'
import { isAdmin, optionalUser, requireAdmin, requireUser } from '../middleware/auth.js'
import { rideOut } from '../serialize.js'
import { publicRide } from '../services/privacy.js'
import { ApiError } from '../utils/errors.js'
import { ok, okPage } from '../utils/http.js'
import { newId } from '../utils/ids.js'
import { ENUMS } from '../validation/enums.js'
import { Query, fail, float, int, oneOf, optional, parseBody, parseIsoParts, phone, required, saveChanges, str } from '../validation/pyfields.js'

const router = Router()

/** Feature status - drives the 'Coming Soon' card. COMING_SOON until at least one scheduled ride exists, then LIVE. */
router.get('/rides/status', async (req, res) => {
  const active = Number((await scalar('SELECT count(id) FROM shared_rides WHERE status IN (?, ?)', 'SCHEDULED', 'RUNNING')) || 0)
  const waitlist = Number((await scalar('SELECT count(id) FROM ride_waitlist')) || 0)
  ok(res, {
    feature: 'RUNNING_CAR',
    status: active > 0 ? 'LIVE' : 'COMING_SOON',
    activeRides: active,
    waitlistCount: waitlist,
    tagline: 'Book shared rides on your route. Affordable, faster and smarter.',
  })
})

const NotifyMeBody = {
  phone: required(phone()),
  area: optional(str({ max: 80 })),
}

/** Join the launch waitlist - the 'Notify Me' button. */
router.post('/rides/notify-me', optionalUser, async (req, res) => {
  const { data: b } = parseBody(req, NotifyMeBody)
  const user = req.user
  let entry = await get('SELECT * FROM ride_waitlist WHERE phone = ?', b.phone)
  if (!entry) {
    entry = await insert('ride_waitlist', { id: newId(), userId: user ? user.id : null, phone: b.phone, area: b.area, createdAt: Date.now() })
  } else {
    await saveChanges(update, 'ride_waitlist', entry, { area: b.area, userId: user ? user.id : entry.userId }, { touch: false })
    entry = await byId('ride_waitlist', entry.id)
  }
  ok(res, { id: entry.id, phone: entry.phone, area: entry.area ?? null }, 'We will notify you as soon as Running Car goes live', 201)
})

const VEHICLES = ENUMS.vehicleType
const RIDE_STATUS = ENUMS.rideStatus

/**
 * Python's datetime.fromisoformat(s.replace("Z", "+00:00")).replace(tzinfo=None):
 * the written clock time is kept and any offset is dropped (not converted).
 * Python answers an unparseable value with a 500; here it is a 400.
 */
function departureMs(value, field = 'departureAt') {
  const p = parseIsoParts(value)
  if (!p) fail([{ field, message: 'Input should be a valid datetime' }])
  return p.wall
}

router.get('/rides', async (req, res) => {
  const q = new Query(req.query)
  const page = q.page()
  const fromStopId = q.str('fromStopId')
  const toStopId = q.str('toStopId')
  const date = q.str('date')
  const vehicleType = q.oneOf('vehicleType', VEHICLES)
  const status = q.oneOf('status', RIDE_STATUS)
  q.done()

  const where = ['status = ?']
  const params = [status || 'SCHEDULED']
  if (fromStopId) {
    where.push('from_stop_id = ?')
    params.push(fromStopId)
  }
  if (toStopId) {
    where.push('to_stop_id = ?')
    params.push(toStopId)
  }
  if (vehicleType) {
    where.push('vehicle_type = ?')
    params.push(vehicleType)
  }
  if (date) {
    // datetime.fromisoformat(date): an offset, when given, is honoured here.
    const p = parseIsoParts(date)
    if (!p) fail([{ field: 'date', message: 'Input should be a valid date or datetime' }])
    const dayStart = p.wall - p.offsetMs
    where.push('departs_at >= ?', 'departs_at < ?')
    params.push(at(dayStart), at(dayStart + 86400000))
  } else {
    where.push('departs_at >= ?')
    params.push(at(Date.now()))
  }
  const sqlWhere = where.join(' AND ')
  const total = Number((await scalar(`SELECT count(id) FROM shared_rides WHERE ${sqlWhere}`, ...params)) || 0)
  const rows = await all(`SELECT * FROM shared_rides WHERE ${sqlWhere} ORDER BY departs_at, id LIMIT ? OFFSET ?`, ...params, page.limit, page.skip)
  okPage(res, await Promise.all(rows.map(async (r) => publicRide(await rideOut(r)))), total, page)
})

const rideOr404 = async (id) => {
  const ride = await byId('shared_rides', id)
  if (!ride) throw ApiError.notFound('Ride not found')
  return ride
}

router.get('/rides/:id', async (req, res) => {
  ok(res, publicRide(await rideOut(await rideOr404(req.params.id))))
})

const RideBody = {
  fromStopId: required(str()),
  toStopId: required(str()),
  routeId: optional(str()),
  driverId: optional(str()),
  vehicleType: oneOf(VEHICLES, { default: 'CAR' }),
  departureAt: required(str()),
  totalSeats: int({ ge: 1, le: 8, default: 4 }),
  farePerSeat: required(float({ ge: 0 })),
}

// Only an admin picks someone else as the driver: a ride shows its driver's phone number publicly.
const assertDriverChoice = (user, driverId) => {
  if (driverId && driverId !== user.id && !isAdmin(user)) throw ApiError.forbidden('Only an admin can choose the driver')
}

router.post('/rides', requireUser, async (req, res) => {
  const { data: b } = parseBody(req, RideBody)
  if (b.fromStopId === b.toStopId) throw ApiError.badRequest('Pick two different stops')
  assertDriverChoice(req.user, b.driverId)
  const now = Date.now()
  const ride = await insert('shared_rides', {
    id: newId(),
    routeId: b.routeId,
    fromStopId: b.fromStopId,
    toStopId: b.toStopId,
    driverId: b.driverId || req.user.id,
    vehicleType: b.vehicleType,
    departsAt: departureMs(b.departureAt),
    totalSeats: b.totalSeats,
    seatsLeft: b.totalSeats,
    farePerSeat: b.farePerSeat,
    status: 'SCHEDULED',
    createdAt: now,
    updatedAt: now,
  })
  ok(res, await rideOut(await byId('shared_rides', ride.id)), 'Ride published', 201)
})

const RideUpdateBody = {
  fromStopId: optional(str()),
  toStopId: optional(str()),
  routeId: optional(str()),
  driverId: optional(str()),
  vehicleType: optional(oneOf(VEHICLES)),
  departureAt: optional(str()),
  totalSeats: optional(int({ ge: 1, le: 8 })),
  farePerSeat: optional(float({ ge: 0 })),
  status: optional(oneOf(RIDE_STATUS)),
}

router.patch('/rides/:id', requireUser, async (req, res) => {
  const { data, set } = parseBody(req, RideUpdateBody)
  const ride = await rideOr404(req.params.id)
  if (ride.driverId !== req.user.id && !isAdmin(req.user)) throw ApiError.forbidden('You can only edit your own rides')
  if (set.includes('driverId')) assertDriverChoice(req.user, data.driverId)

  const patch = {}
  for (const key of set) if (key !== 'departureAt') patch[key] = data[key]
  if (data.departureAt) patch.departsAt = departureMs(data.departureAt)
  await saveChanges(update, 'shared_rides', ride, patch)
  ok(res, await rideOut(await byId('shared_rides', ride.id)), 'Ride updated')
})

router.delete('/rides/:id', requireAdmin, async (req, res) => {
  const ride = await rideOr404(req.params.id)
  await run('DELETE FROM shared_rides WHERE id = ?', ride.id)
  ok(res, null, 'Ride removed')
})

export default router
