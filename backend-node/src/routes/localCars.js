// Local vehicles (Toto/Auto, Car, Tourist Bus): passengers find a driver and call; drivers list their vehicles.
import { Router } from 'express'
import { all, byId, get, insert, like, run, scalar, tx, update } from '../db.js'
import { isAdmin, optionalUser, requireAdmin, requireUser } from '../middleware/auth.js'
import { reviewOut } from '../serialize.js'
import { AREA_KINDS, MAX_LISTINGS, MAX_PHOTOS, WB_DISTRICTS, carOut, carsOut, saveAreas, syncCover, wordsMatch } from '../services/localCars.js'
import { publicReview } from '../services/privacy.js'
import { canRate, markRated } from '../services/ridesTaken.js'
import { removeUpload, saveUpload, singleFile } from '../services/uploads.js'
import { ApiError } from '../utils/errors.js'
import { ok, okPage } from '../utils/http.js'
import { newId } from '../utils/ids.js'
import { ENUMS } from '../validation/enums.js'
import { HHMM, Query, REQUIRED, bool, fail, int, list, oneOf, optional, parseBody, phone, pyRound2, required, saveChanges, str } from '../validation/pyfields.js'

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

const carOr404 = async (id) => {
  const car = await byId('local_vehicles', id)
  if (!car) throw ApiError.notFound('Local car not found')
  return car
}

const assertCarOwner = (car, user) => {
  if (car.ownerId !== user.id && !isAdmin(user)) throw ApiError.forbidden()
}

const LOCAL_TYPES = ENUMS.localVehicleType
// An Indian PIN code: six digits, not starting with 0.
const PIN_CODE = /^[1-9]\d{5}$/
const AreaFields = {
  places: optional(list(str({ min: 2, max: 80 }), { max: 10 })),
  districts: optional(list(oneOf(WB_DISTRICTS), { max: WB_DISTRICTS.length })),
  pinCodes: optional(list(str({ pattern: PIN_CODE }), { max: 5 })),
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
  if (!admin) {
    const have = Number((await scalar('SELECT count(id) FROM local_vehicles WHERE owner_id = ?', req.user.id)) || 0)
    if (have >= MAX_LISTINGS) throw ApiError.badRequest(`You can list up to ${MAX_LISTINGS} vehicles. Remove one first, or contact GO-GO Ride support.`)
  }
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

const LocalCarUpdateBody = {
  driverName: optional(str({ min: 2, max: 80 })),
  phone: optional(phone()),
  area: optional(str({ min: 2, max: 80 })),
  ...AreaFields,
  vehicleType: optional(oneOf(LOCAL_TYPES)),
  carModel: optional(str({ max: 80 })),
  carNumber: optional(str({ max: 20 })),
  availableFrom: optional(str({ pattern: HHMM })),
  availableTo: optional(str({ pattern: HHMM })),
  status: optional(oneOf(STATUS)),
}

// Request field -> column (camelCase) where the names differ.
const CAR_COLUMNS = { carModel: 'vehicleModel', carNumber: 'vehicleNumber', availableTo: 'availableUntil' }
// What our team checked before giving the Verified badge.
const VERIFIED_COLUMNS = ['driverName', 'phone', 'vehicleNumber']

router.patch('/local-cars/:id', requireUser, async (req, res) => {
  const { data, set } = parseBody(req, LocalCarUpdateBody)
  const car = await carOr404(req.params.id)
  assertCarOwner(car, req.user)
  const admin = isAdmin(req.user)
  const switchedOn = data.status === 'ACTIVE' && car.status !== 'ACTIVE'
  // Only an admin brings back a listing that was removed after a report.
  if (switchedOn && !admin && (await get("SELECT id FROM content_reports WHERE local_vehicle_id = ? AND status = 'REMOVED' LIMIT 1", car.id))) {
    throw ApiError.forbidden('Our team removed this listing after a report. Contact GO-GO Ride support.')
  }
  const patch = Object.fromEntries(set.filter((k) => !AREA_KINDS[k]).map((k) => [CAR_COLUMNS[k] || k, data[k]]))
  // The badge was for the old details, so our team checks the new ones.
  const checkAgain = !admin && Boolean(car.isVerified) && VERIFIED_COLUMNS.some((k) => k in patch && (patch[k] ?? null) !== (car[k] ?? null))
  if (checkAgain) patch.isVerified = 0
  await tx(async () => {
    await saveChanges(update, 'local_vehicles', car, patch)
    await saveAreas(car.id, data, set)
    if (switchedOn && admin) await run("UPDATE content_reports SET status = 'KEPT' WHERE local_vehicle_id = ? AND status = 'REMOVED'", car.id)
  })
  ok(res, await carOut(await byId('local_vehicles', car.id)), checkAgain ? 'Saved - our team will verify the new details' : 'Local car updated')
})

router.post('/local-cars/:id/photo', requireUser, singleFile, async (req, res) => {
  // FastAPI validates the File() parameter before the handler runs.
  if (!req.file) fail([{ field: 'file', message: REQUIRED }])
  const car = await carOr404(req.params.id)
  assertCarOwner(car, req.user)
  // Apps before v1.15 have one photo: it replaces the first one.
  const url = saveUpload(req.file, 'cars', { photosOnly: true })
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
  const url = saveUpload(req.file, 'cars', { photosOnly: true })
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
    const agg = await get('SELECT avg(rating) AS avg, count(id) AS count FROM reviews WHERE local_vehicle_id = ? AND is_hidden = 0', car.id)
    await saveChanges(update, 'local_vehicles', car, {
      ratingAverage: pyRound2(Number(agg.avg || 0)),
      ratingCount: Number(agg.count || 0),
    })
    return row
  })
  ok(res, await reviewOut(await byId('reviews', review.id)), 'Thanks for your feedback', 201)
})

export default router
