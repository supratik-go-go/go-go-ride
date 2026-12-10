// Local cars (call the driver) and Running Car shared rides (port of app/api/cars.py).
import { Router } from 'express'
import { isAdmin, optionalUser, requireAdmin, requireUser } from '../auth.js'
import { all, at, byId, get, insert, like, run, scalar, tx, update } from '../db.js'
import { ApiError } from '../errors.js'
import { ok, okPage } from '../http.js'
import { newId } from '../ids.js'
import {
  HHMM,
  Query,
  REQUIRED,
  bool,
  fail,
  float,
  int,
  list,
  oneOf,
  optional,
  parseBody,
  parseIsoParts,
  phone,
  pyRound2,
  required,
  saveChanges,
  str,
} from '../pyfields.js'
import { localCarOut, reviewOut, rideOut } from '../serialize.js'
import { publicReview, publicRide } from '../services/privacy.js'
import { removeUpload, singleFile, saveUpload } from '../uploads.js'
import { ENUMS } from '../validate.js'
import { canRate, markRated } from '../services/ridesTaken.js'

const router = Router()

/**
 * LocalCarDetails: the car plus its 20 best reviews (best rated first, owner 2026-12-11; reviewer
 * names only). Signed in, also whether they may rate (after a ride) and their own review.
 */
async function withReviews(car, user) {
  const reviews = await all(
    'SELECT * FROM reviews WHERE local_vehicle_id = ? AND is_hidden = 0 ORDER BY rating DESC, created_at DESC, id LIMIT 20',
    car.id,
  )
  const { availabilityLabel, ...fields } = await carOut(car)
  const out = { ...fields, reviews: await Promise.all(reviews.map(async (r) => publicReview(await reviewOut(r)))), availabilityLabel }
  if (user) {
    const mine = await get('SELECT * FROM reviews WHERE user_id = ? AND local_vehicle_id = ? ORDER BY created_at DESC, id LIMIT 1', user.id, car.id)
    out.canRate = car.ownerId !== user.id && (await canRate(user, { vehicleId: car.id }))
    out.myReview = mine ? publicReview(await reviewOut(mine)) : null
  }
  return out
}

// ---------------------------------------------------------------- where a driver works, photos

// West Bengal's 23 districts (Tourist Bus and Car drivers pick theirs).
export const WB_DISTRICTS = [
  'Alipurduar', 'Bankura', 'Birbhum', 'Cooch Behar', 'Dakshin Dinajpur', 'Darjeeling', 'Hooghly', 'Howrah',
  'Jalpaiguri', 'Jhargram', 'Kalimpong', 'Kolkata', 'Malda', 'Murshidabad', 'Nadia', 'North 24 Parganas',
  'Paschim Bardhaman', 'Paschim Medinipur', 'Purba Bardhaman', 'Purba Medinipur', 'Purulia', 'South 24 Parganas',
  'Uttar Dinajpur',
]
const MAX_PHOTOS = 4
// Request field -> local_vehicle_places.kind
const AREA_KINDS = { places: 'PLACE', districts: 'DISTRICT', pinCodes: 'PIN' }

/** Vehicles (rows) -> replies, each with its places, districts, PIN codes and photos (two queries in all). */
async function carsOut(rows) {
  if (!rows.length) return []
  const ids = rows.map((r) => r.id)
  const marks = ids.map(() => '?').join(', ')
  const [areas, photos] = await Promise.all([
    all(`SELECT vehicle_id, kind, value FROM local_vehicle_places WHERE vehicle_id IN (${marks}) ORDER BY sort_order, value`, ...ids),
    all(`SELECT id, vehicle_id, url FROM local_vehicle_photos WHERE vehicle_id IN (${marks}) ORDER BY sort_order, created_at, id`, ...ids),
  ])
  return rows.map((car) => {
    const mine = areas.filter((a) => a.vehicleId === car.id)
    const of = (kind) => mine.filter((a) => a.kind === kind).map((a) => a.value)
    return localCarOut(car, {
      places: of('PLACE'),
      districts: of('DISTRICT'),
      pinCodes: of('PIN'),
      photos: photos.filter((p) => p.vehicleId === car.id).map((p) => ({ id: p.id, url: p.url })),
    })
  })
}

const carOut = async (car) => (await carsOut([car]))[0]

/** Replaces the kinds of place the request sent (an empty list clears that kind). */
async function saveAreas(carId, b, sent) {
  for (const [field, kind] of Object.entries(AREA_KINDS)) {
    if (!sent.includes(field)) continue
    await run('DELETE FROM local_vehicle_places WHERE vehicle_id = ? AND kind = ?', carId, kind)
    const values = b[field] || []
    for (const [i, value] of values.entries()) {
      await run('INSERT INTO local_vehicle_places (vehicle_id, kind, value, sort_order) VALUES (?, ?, ?, ?)', carId, kind, value, i)
    }
  }
}

/** Keeps local_vehicles.picture_url on the first photo, for apps before v1.15. */
async function syncCover(car) {
  const first = await get('SELECT url FROM local_vehicle_photos WHERE vehicle_id = ? ORDER BY sort_order, created_at, id LIMIT 1', car.id)
  await saveChanges(update, 'local_vehicles', car, { pictureUrl: first?.url ?? null })
}

const carOr404 = async (id) => {
  const car = await byId('local_vehicles', id)
  if (!car) throw ApiError.notFound('Local car not found')
  return car
}

const assertCarOwner = (car, user) => {
  if (car.ownerId !== user.id && !isAdmin(user)) throw ApiError.forbidden()
}

// ================================================================ local cars

const LOCAL_TYPES = ENUMS.localVehicleType
// An Indian PIN code: six digits, not starting with 0.
const PIN_CODE = /^[1-9]\d{5}$/
const AreaFields = {
  places: optional(list(str({ min: 2, max: 80 }), { max: 10 })),
  districts: optional(list(oneOf(WB_DISTRICTS), { max: WB_DISTRICTS.length })),
  pinCodes: optional(list(str({ pattern: PIN_CODE }), { max: 5 })),
}

/** "where" for the place a passenger searched: a driver's name, main area, vehicle, or a place or district they serve. */
function wordsMatch(words, where, params) {
  const plate = words.replace(/[\s-]/g, '')
  where.push(
    `(driver_name LIKE ? OR area LIKE ? OR vehicle_model LIKE ? OR REPLACE(REPLACE(vehicle_number, ' ', ''), '-', '') LIKE ?
      OR EXISTS (SELECT 1 FROM local_vehicle_places p WHERE p.vehicle_id = local_vehicles.id AND p.kind IN ('PLACE', 'DISTRICT') AND p.value LIKE ?))`,
  )
  params.push(like(words), like(words), like(words), like(plate || words), like(words))
}

/** Local Cars Near You. Driver phone numbers are public by design - the app dials them from 'Call Driver'. */
router.get('/local-cars', async (req, res) => {
  const q = new Query(req.query)
  const page = q.page()
  const area = q.str('area')
  const verified = q.bool('verified')
  const minRating = q.float('minRating', null, { ge: 0, le: 5 })
  const vehicleType = q.oneOf('vehicleType', LOCAL_TYPES)
  // Digits only; a part of a PIN (7212) finds every PIN that starts with it.
  const pinCode = (q.str('pinCode') || '').replace(/\D/g, '').slice(0, 6)
  // One of the West Bengal districts the driver serves (Tourist Bus search).
  const district = q.oneOf('district', WB_DISTRICTS)
  q.done()

  const where = ['status = ?']
  const params = ['ACTIVE']
  if (vehicleType) {
    where.push('vehicle_type = ?')
    params.push(vehicleType)
  }
  if (area) {
    where.push('area LIKE ?')
    params.push(like(area))
  }
  if (verified !== null) {
    where.push('is_verified = ?')
    params.push(verified ? 1 : 0)
  }
  if (minRating !== null) {
    where.push('rating_average >= ?')
    params.push(minRating)
  }
  if (page.search) wordsMatch(page.search, where, params)
  if (district) {
    where.push("EXISTS (SELECT 1 FROM local_vehicle_places p WHERE p.vehicle_id = local_vehicles.id AND p.kind = 'DISTRICT' AND p.value = ?)")
    params.push(district)
  }

  const count = async (w, p) => Number((await scalar(`SELECT count(id) FROM local_vehicles WHERE ${w.join(' AND ')}`, ...p)) || 0)
  const pinWhere = () => [...where, "EXISTS (SELECT 1 FROM local_vehicle_places p WHERE p.vehicle_id = local_vehicles.id AND p.kind = 'PIN' AND p.value LIKE ?)"]
  // No driver in a whole PIN code: drivers in nearby ones (same first 4, then 3 digits), said in meta.pinNearby.
  let pinUsed = pinCode
  let total = await count(pinCode ? pinWhere() : where, pinCode ? [...params, `${pinCode}%`] : params)
  if (pinCode.length === 6 && !total) {
    for (const prefix of [pinCode.slice(0, 4), pinCode.slice(0, 3)]) {
      total = await count(pinWhere(), [...params, `${prefix}%`])
      if (total) {
        pinUsed = prefix
        break
      }
    }
    if (!total) pinUsed = pinCode
  }
  const sqlWhere = (pinCode ? pinWhere() : where).join(' AND ')
  const rows = await all(
    `SELECT * FROM local_vehicles WHERE ${sqlWhere} ORDER BY is_verified DESC, rating_average DESC, created_at, id LIMIT ? OFFSET ?`,
    ...params,
    ...(pinCode ? [`${pinUsed}%`] : []),
    page.limit,
    page.skip,
  )
  okPage(res, await carsOut(rows), total, page, { extraMeta: pinUsed !== pinCode ? { pinNearby: pinUsed } : {} })
})

// Registered before /local-cars/:id.
router.get('/local-cars/mine/list', requireUser, async (req, res) => {
  const rows = await all('SELECT * FROM local_vehicles WHERE owner_id = ? ORDER BY created_at, id', req.user.id)
  ok(res, await carsOut(rows))
})

router.get('/local-cars/:id', optionalUser, async (req, res) => {
  const car = await carOr404(req.params.id)
  ok(res, await withReviews(car, req.user))
})

const STATUS = ENUMS.recordStatus

const LocalCarBody = {
  driverName: required(str({ min: 2, max: 80 })),
  phone: required(phone()),
  area: required(str({ min: 2, max: 80 })),
  ...AreaFields,
  vehicleType: oneOf(LOCAL_TYPES, { default: 'CAR' }),
  carModel: optional(str({ max: 80 })),
  carNumber: optional(str({ max: 20 })),
  availableFrom: str({ pattern: HHMM, default: '06:00' }),
  availableTo: str({ pattern: HHMM, default: '22:00' }),
  status: oneOf(STATUS, { default: 'ACTIVE' }),
}

router.post('/local-cars', requireUser, async (req, res) => {
  const { data: b, set } = parseBody(req, LocalCarBody)
  const admin = isAdmin(req.user)
  const now = Date.now()
  const car = await tx(async () => {
    const row = await insert('local_vehicles', {
      id: newId(),
      ownerId: req.user.id,
      driverName: b.driverName,
      phone: b.phone,
      area: b.area,
      vehicleType: b.vehicleType,
      vehicleModel: b.carModel,
      vehicleNumber: b.carNumber,
      pictureUrl: null,
      availableFrom: b.availableFrom,
      availableUntil: b.availableTo,
      ratingAverage: 0,
      ratingCount: 0,
      isVerified: admin ? 1 : 0,
      status: b.status,
      createdAt: now,
      updatedAt: now,
    })
    await saveAreas(row.id, b, set)
    return row
  })
  ok(
    res,
    await carOut(await byId('local_vehicles', car.id)),
    admin ? 'Local car added' : 'Submitted - our team will verify your details',
    201,
  )
})

// LocalCarUpdateBody: no PhoneMixin here, so the phone is stored as sent (same as Python).
const LocalCarUpdateBody = {
  driverName: optional(str({ min: 2, max: 80 })),
  phone: optional(str()),
  area: optional(str()),
  ...AreaFields,
  vehicleType: optional(oneOf(LOCAL_TYPES)),
  carModel: optional(str()),
  carNumber: optional(str()),
  availableFrom: optional(str({ pattern: HHMM })),
  availableTo: optional(str({ pattern: HHMM })),
  status: optional(oneOf(STATUS)),
}

// Request field -> column (camelCase) where the names differ.
const CAR_COLUMNS = { carModel: 'vehicleModel', carNumber: 'vehicleNumber', availableTo: 'availableUntil' }

router.patch('/local-cars/:id', requireUser, async (req, res) => {
  const { data, set } = parseBody(req, LocalCarUpdateBody)
  const car = await carOr404(req.params.id)
  assertCarOwner(car, req.user)
  const columns = set.filter((k) => !AREA_KINDS[k])
  await tx(async () => {
    await saveChanges(update, 'local_vehicles', car, Object.fromEntries(columns.map((k) => [CAR_COLUMNS[k] || k, data[k]])))
    await saveAreas(car.id, data, set)
  })
  ok(res, await carOut(await byId('local_vehicles', car.id)), 'Local car updated')
})

router.post('/local-cars/:id/photo', requireUser, singleFile, async (req, res) => {
  // FastAPI validates the File() parameter before the handler runs.
  if (!req.file) fail([{ field: 'file', message: REQUIRED }])
  const car = await carOr404(req.params.id)
  assertCarOwner(car, req.user)
  // Apps before v1.15 have one photo: it replaces the first one.
  const url = saveUpload(req.file, 'cars')
  const first = await get('SELECT * FROM local_vehicle_photos WHERE vehicle_id = ? ORDER BY sort_order, created_at, id LIMIT 1', car.id)
  if (first) await run('UPDATE local_vehicle_photos SET url = ? WHERE id = ?', url, first.id)
  else await insert('local_vehicle_photos', { id: newId(), vehicleId: car.id, url, sortOrder: 0, createdAt: Date.now() })
  await saveChanges(update, 'local_vehicles', car, { pictureUrl: url })
  removeUpload(first?.url ?? car.pictureUrl, 'cars')
  ok(res, await carOut(await byId('local_vehicles', car.id)), 'Photo updated')
})

/** v1.15: adds one photo (a vehicle has at most 4). */
router.post('/local-cars/:id/photos', requireUser, singleFile, async (req, res) => {
  if (!req.file) fail([{ field: 'file', message: REQUIRED }])
  const car = await carOr404(req.params.id)
  assertCarOwner(car, req.user)
  if (!req.file.mimetype.startsWith('image/')) throw ApiError.badRequest('Only JPG, PNG or WEBP photos are allowed')
  const have = await get('SELECT count(id) AS n, max(sort_order) AS last FROM local_vehicle_photos WHERE vehicle_id = ?', car.id)
  if (Number(have.n) >= MAX_PHOTOS) throw ApiError.badRequest(`A vehicle can have up to ${MAX_PHOTOS} photos. Remove one first.`)
  const url = saveUpload(req.file, 'cars')
  await insert('local_vehicle_photos', { id: newId(), vehicleId: car.id, url, sortOrder: have.last == null ? 0 : Number(have.last) + 1, createdAt: Date.now() })
  await syncCover(car)
  ok(res, await carOut(await byId('local_vehicles', car.id)), 'Photo added', 201)
})

router.delete('/local-cars/:id/photos/:photoId', requireUser, async (req, res) => {
  const car = await carOr404(req.params.id)
  assertCarOwner(car, req.user)
  const photo = await get('SELECT * FROM local_vehicle_photos WHERE id = ? AND vehicle_id = ?', req.params.photoId, car.id)
  if (!photo) throw ApiError.notFound('Photo not found')
  await run('DELETE FROM local_vehicle_photos WHERE id = ?', photo.id)
  await syncCover(car)
  removeUpload(photo.url, 'cars')
  ok(res, await carOut(await byId('local_vehicles', car.id)), 'Photo removed')
})

router.delete('/local-cars/:id', requireUser, async (req, res) => {
  const car = await carOr404(req.params.id)
  assertCarOwner(car, req.user)
  const photos = await all('SELECT url FROM local_vehicle_photos WHERE vehicle_id = ?', car.id)
  await tx(async () => {
    // SQLAlchemy's cascade="all, delete-orphan" removes the car's reviews first (places and photos go by themselves).
    await run('DELETE FROM reviews WHERE local_vehicle_id = ?', car.id)
    await run('DELETE FROM local_vehicles WHERE id = ?', car.id)
  })
  for (const p of photos) removeUpload(p.url, 'cars')
  ok(res, null, 'Local car removed')
})

router.patch('/local-cars/:id/verify', requireAdmin, async (req, res) => {
  const { data: b } = parseBody(req, { verified: required(bool()) })
  const car = await carOr404(req.params.id)
  await saveChanges(update, 'local_vehicles', car, { isVerified: b.verified })
  ok(res, await carOut(await byId('local_vehicles', car.id)), b.verified ? 'Driver verified' : 'Verification removed')
})

const ReviewBody = {
  rating: required(int({ ge: 1, le: 5 })),
  comment: optional(str({ max: 500 })),
}

// One rating per passenger and driver (a second one changes the first), and only after a ride.
router.post('/local-cars/:id/reviews', requireUser, async (req, res) => {
  const { data: b } = parseBody(req, ReviewBody)
  const car = await carOr404(req.params.id)
  if (car.ownerId === req.user.id) throw ApiError.forbidden("You can't rate your own listing")
  if (!(await canRate(req.user, { vehicleId: car.id }))) {
    throw ApiError.forbidden('You can rate a driver after a ride. Call them from GO-GO Ride, and the app will ask you after your trip.')
  }
  const review = await tx(async () => {
    let row = await get('SELECT * FROM reviews WHERE user_id = ? AND local_vehicle_id = ? ORDER BY created_at DESC, id LIMIT 1', req.user.id, car.id)
    if (row) {
      await run('UPDATE reviews SET rating = ?, comment = ? WHERE id = ?', b.rating, b.comment ?? null, row.id)
    } else {
      row = await insert('reviews', {
        id: newId(),
        userId: req.user.id,
        busId: null,
        localVehicleId: car.id,
        rating: b.rating,
        comment: b.comment,
        createdAt: Date.now(),
      })
    }
    await markRated(req.user.id, { vehicleId: car.id })
    const agg = await get('SELECT avg(rating) AS avg, count(id) AS count FROM reviews WHERE local_vehicle_id = ?', car.id)
    await saveChanges(update, 'local_vehicles', car, {
      ratingAverage: pyRound2(Number(agg.avg || 0)),
      ratingCount: Number(agg.count || 0),
    })
    return row
  })
  ok(res, await reviewOut(await byId('reviews', review.id)), 'Thanks for your feedback', 201)
})

// ================================================================ rides (Running Car)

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
