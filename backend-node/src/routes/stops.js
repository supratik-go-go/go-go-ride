// Bus stops: list, nearby, details, voice search, and the admin's edits and "same place".
import { Router } from 'express'
import { all, byId, insert, like, placeholders, run, scalar, tx, update } from '../db.js'
import { requireAdmin } from '../middleware/auth.js'
import { stopById, stopOut } from '../serialize.js'
import { logActivity } from '../services/activityLog.js'
import { understandTrip } from '../services/voiceSearch.js'
import { provided, writeChanges } from '../utils/changes.js'
import { ApiError } from '../utils/errors.js'
import { haversineKm } from '../utils/geo.js'
import { ok, okPage } from '../utils/http.js'
import { newId } from '../utils/ids.js'
import { ENUMS } from '../validation/enums.js'
import { enumOf, float, int, list, model, optional, pageParams, parseBody, pyFloat, pyRound2, q, raise, str, withDefault } from '../validation/pydantic.js'

const router = Router()

// Voice search: what the phone heard (its best guesses, most likely first), in English, Hindi or Bengali.
const VoiceTripBody = model({ heard: list(str({ min: 1, max: 200 }), { min: 1 }) })

const StopBody = model({
  name: str({ min: 2, max: 80 }),
  area: optional(str({ max: 80 })),
  city: withDefault(str({ max: 80 }), 'Kolkata'),
  latitude: optional(float({ ge: -90, le: 90 })),
  longitude: optional(float({ ge: -180, le: 180 })),
  status: withDefault(enumOf(ENUMS.recordStatus), 'ACTIVE'),
})

const StopUpdateBody = model({
  name: optional(str({ min: 2, max: 80 })),
  area: optional(str()),
  city: optional(str()),
  latitude: optional(float({ ge: -90, le: 90 })),
  longitude: optional(float({ ge: -180, le: 180 })),
  status: optional(enumOf(ENUMS.recordStatus)),
})

/** Per-stop counts of buses (busesAvailable; a bus out and back counts once) and route memberships (routes). */
async function stopCounts(stopIds) {
  const buses = new Map()
  const routes = new Map()
  if (!stopIds.length) return { buses, routes }
  const ph = placeholders(stopIds)
  for (const r of await all(`SELECT stop_id AS id, COUNT(DISTINCT bus_id) AS n FROM bus_timetable WHERE stop_id IN (${ph}) GROUP BY stop_id`, ...stopIds)) {
    buses.set(r.id, Number(r.n))
  }
  for (const r of await all(`SELECT stop_id AS id, COUNT(id) AS n FROM bus_route_stops WHERE stop_id IN (${ph}) GROUP BY stop_id`, ...stopIds)) {
    routes.set(r.id, Number(r.n))
  }
  return { buses, routes }
}

const stopColumns = (s) => ({
  id: s.id,
  name: s.name,
  area: s.area ?? null,
  city: s.city ?? null,
  latitude: s.latitude ?? null,
  longitude: s.longitude ?? null,
  status: s.status ?? null,
})

/** StopListItem: built from a dict without timestamps, so createdAt/updatedAt are null (as in Python). */
const stopListItem = (s, counts) => ({
  ...stopColumns(s),
  createdAt: null,
  updatedAt: null,
  busesAvailable: counts.buses.get(s.id) || 0,
  routes: counts.routes.get(s.id) || 0,
})

router.post('/stops/voice-trip', async (req, res) => {
  const b = parseBody(req, VoiceTripBody)
  ok(res, await understandTrip(b.heard))
})

router.get('/stops', async (req, res) => {
  const d = []
  const page = pageParams(d, req.query)
  const city = q(d, req.query, 'city', str())
  const status = q(d, req.query, 'status', enumOf(ENUMS.recordStatus))
  raise(d)

  const where = []
  const params = []
  if (page.search) {
    // A stop's second-language name is searched too.
    where.push('(name LIKE ? OR area LIKE ? OR other_name LIKE ?)')
    params.push(like(page.search), like(page.search), like(page.search))
  }
  if (city) {
    where.push('city = ?')
    params.push(city)
  }
  if (status) {
    where.push('status = ?')
    params.push(status)
  }
  const clause = where.length ? ` WHERE ${where.join(' AND ')}` : ''
  const total = Number((await scalar(`SELECT COUNT(id) FROM bus_stops${clause}`, ...params)) || 0)
  const stops = await all(`SELECT * FROM bus_stops${clause} ORDER BY name, id LIMIT ? OFFSET ?`, ...params, page.limit, page.skip)
  const counts = await stopCounts(stops.map((s) => s.id))
  okPage(res, stops.map((s) => stopListItem(s, counts)), total, page)
})

router.get('/stops/nearby', async (req, res) => {
  const d = []
  const lat = q(d, req.query, 'lat', float({ ge: -90, le: 90 }), { required: true })
  const lng = q(d, req.query, 'lng', float({ ge: -180, le: 180 }), { required: true })
  const radiusKm = q(d, req.query, 'radiusKm', float({ gt: 0, le: 50 }), { fallback: 3 })
  const limit = q(d, req.query, 'limit', int({ ge: 1, le: 50 }), { fallback: 20 })
  raise(d)

  const stops = await all('SELECT * FROM bus_stops WHERE status = ? AND latitude IS NOT NULL AND longitude IS NOT NULL ORDER BY created_at, id', 'ACTIVE')
  const counts = await stopCounts(stops.map((s) => s.id))

  let nearby = []
  for (const stop of stops) {
    const distance = pyRound2(haversineKm(lat, lng, stop.latitude, stop.longitude))
    if (distance > radiusKm) continue
    nearby.push({ ...stopListItem(stop, counts), distanceKm: distance })
  }
  nearby.sort((a, b) => a.distanceKm - b.distanceKm)
  nearby = nearby.slice(0, limit)
  // radiusKm is a float in Python, so it prints as "3.0".
  ok(res, nearby, `${nearby.length} stops within ${pyFloat(radiusKm)} km`)
})

router.get('/stops/:stopId', async (req, res) => {
  const stop = await byId('bus_stops', req.params.stopId)
  if (!stop) throw ApiError.notFound('Bus stop not found')

  const stopages = await all('SELECT * FROM bus_timetable WHERE stop_id = ? ORDER BY departure_time IS NULL, departure_time, id', stop.id)
  // Every bus and route in one question each: a busy stop has hundreds of bus times.
  const byIds = async (table, ids) => {
    const unique = [...new Set(ids.filter(Boolean))]
    const rows = unique.length ? await all(`SELECT * FROM ${table} WHERE id IN (${placeholders(unique)})`, ...unique) : []
    return new Map(rows.map((r) => [r.id, r]))
  }
  const busMap = await byIds('buses', stopages.map((s) => s.busId))
  const routeMap = await byIds('bus_routes', [...busMap.values()].map((b) => b.routeId))
  const buses = []
  for (const s of stopages) {
    const bus = busMap.get(s.busId)
    if (!bus || bus.status !== 'APPROVED') continue
    const route = routeMap.get(bus.routeId)
    buses.push({
      id: bus.id,
      busNumber: bus.busNumber,
      busName: bus.busName ?? null,
      type: bus.isAc ? 'AC' : 'NON_AC',
      category: bus.category,
      fare: bus.fare,
      status: bus.status,
      ratingAvg: bus.ratingAverage,
      route: route ? { id: route.id, name: route.name, routeNumber: route.routeNumber } : null,
      arrivalTime: s.arrivalTime,
      departureTime: s.departureTime,
    })
  }
  ok(res, { ...stopColumns(stop), buses })
})

router.post('/stops', requireAdmin, async (req, res) => {
  const b = parseBody(req, StopBody)
  const now = Date.now()
  const stop = await insert('bus_stops', {
    id: newId(),
    name: b.name,
    area: b.area,
    city: b.city,
    latitude: b.latitude,
    longitude: b.longitude,
    status: b.status,
    createdAt: now,
    updatedAt: now,
  })
  ok(res, stopOut(stop), 'Bus stop added', 201)
})

router.patch('/stops/:stopId', requireAdmin, async (req, res) => {
  const b = parseBody(req, StopUpdateBody)
  const stop = await byId('bus_stops', req.params.stopId)
  if (!stop) throw ApiError.notFound('Bus stop not found')
  await writeChanges('bus_stops', stop, provided(b, ['name', 'area', 'city', 'latitude', 'longitude', 'status']))
  ok(res, await stopById(stop.id), 'Bus stop updated')
})

router.delete('/stops/:stopId', requireAdmin, async (req, res) => {
  const stop = await byId('bus_stops', req.params.stopId)
  if (!stop) throw ApiError.notFound('Bus stop not found')
  // The Python ORM refuses to orphan timetable / route rows (it tries to null their
  // NOT NULL stopId), so a stop still in use is not deleted - no cascade here.
  const inUse =
    (await scalar('SELECT 1 FROM bus_timetable WHERE stop_id = ? LIMIT 1', stop.id)) ||
    (await scalar('SELECT 1 FROM bus_route_stops WHERE stop_id = ? LIMIT 1', stop.id))
  if (inUse) throw new ApiError(400, 'Could not save the record', 'DB_ERROR')
  await run('DELETE FROM bus_stops WHERE id = ?', stop.id)
  ok(res, null, 'Bus stop deleted')
})

// "Same place": two names for one place (Chandrakona and Chandrakona Town). Everything that points at
// this stop moves to the stop kept, this stop's names become other names of it (so search, voice
// search and the Excel import still know them), and this stop is removed. Admins decide which pairs.
const StopMergeBody = model({ intoStopId: str() })
const STOP_COLUMNS = [
  ['bus_routes', 'from_stop_id'],
  ['bus_routes', 'to_stop_id'],
  ['bus_trips', 'from_stop_id'],
  ['bus_trips', 'to_stop_id'],
  ['shared_rides', 'from_stop_id'],
  ['shared_rides', 'to_stop_id'],
  ['alarms', 'get_on_stop_id'],
  ['alarms', 'get_off_stop_id'],
]
const namesOf = (text) => String(text || '').split(',').map((n) => n.trim()).filter(Boolean)

router.post('/stops/:stopId/merge', requireAdmin, async (req, res) => {
  const b = parseBody(req, StopMergeBody)
  const from = await byId('bus_stops', req.params.stopId)
  const into = await byId('bus_stops', b.intoStopId)
  if (!from || !into) throw ApiError.notFound('Bus stop not found')
  if (from.id === into.id) throw ApiError.badRequest('Choose a different stop to join it to')
  const buses = Number((await scalar('SELECT COUNT(DISTINCT bus_id) FROM bus_timetable WHERE stop_id = ?', from.id)) || 0)
  await tx(async () => {
    // A trip or route that already passes the kept stop keeps that row; the other one goes.
    await run('DELETE t FROM bus_timetable t JOIN bus_timetable k ON k.trip_id = t.trip_id AND k.stop_id = ? WHERE t.stop_id = ?', into.id, from.id)
    await run('UPDATE bus_timetable SET stop_id = ? WHERE stop_id = ?', into.id, from.id)
    await run('DELETE r FROM bus_route_stops r JOIN bus_route_stops k ON k.route_id = r.route_id AND k.stop_id = ? WHERE r.stop_id = ?', into.id, from.id)
    await run('UPDATE bus_route_stops SET stop_id = ? WHERE stop_id = ?', into.id, from.id)
    for (const [table, column] of STOP_COLUMNS) await run(`UPDATE ${table} SET ${column} = ? WHERE ${column} = ?`, into.id, from.id)
    await run("DELETE f FROM favorites f JOIN favorites k ON k.user_id = f.user_id AND k.item_type = 'STOP' AND k.item_id = ? WHERE f.item_type = 'STOP' AND f.item_id = ?", into.id, from.id)
    await run("UPDATE favorites SET item_id = ? WHERE item_type = 'STOP' AND item_id = ?", into.id, from.id)
    // The joined stop's own name first, then names the kept stop already had, then the joined stop's
    // other names, as far as the column holds (190 characters).
    const names = []
    for (const n of [from.name, ...namesOf(into.otherName), ...namesOf(from.otherName)]) {
      if (n.toLowerCase() === into.name.toLowerCase() || names.some((x) => x.toLowerCase() === n.toLowerCase())) continue
      if ([...names, n].join(', ').length > 190) continue
      names.push(n)
    }
    await update('bus_stops', into.id, { otherName: names.join(', ') || null, updatedAt: Date.now() })
    await run('DELETE FROM bus_stops WHERE id = ?', from.id)
    await logActivity({
      actorId: req.user.id,
      action: 'STOP_MERGED',
      entityType: 'STOP',
      entityId: into.id,
      message: `${from.name} joined to ${into.name} (${buses} buses moved)`,
    })
  })
  ok(res, await stopById(into.id), `${from.name} is now part of ${into.name}`)
})

export default router
