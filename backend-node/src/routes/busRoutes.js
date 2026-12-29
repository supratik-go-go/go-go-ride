// Bus routes (S12, Howrah - Garia): list, popular ones, details, and the admin's edits.
import { Router } from 'express'
import { all, at, byId, insert, like, run, scalar, tx } from '../db.js'
import { requireAdmin } from '../middleware/auth.js'
import { routeStopOut, stopById } from '../serialize.js'
import { logActivity } from '../services/activityLog.js'
import { busCountsByRoute, countBusesOnRoute } from '../services/buses.js'
import { provided, writeChanges } from '../utils/changes.js'
import { ApiError } from '../utils/errors.js'
import { ok, okPage } from '../utils/http.js'
import { newId } from '../utils/ids.js'
import { ENUMS } from '../validation/enums.js'
import { enumOf, float, int, list, model, optional, pageParams, parseBody, q, raise, str, withDefault } from '../validation/pydantic.js'

const router = Router()

const RouteStopBody = model({
  stopId: str(),
  distanceFromStartKm: withDefault(float(), 0),
})

const RouteBody = model({
  name: str({ min: 2, max: 120 }),
  routeNumber: str({ min: 1, max: 20, upper: true }),
  fromStopId: optional(str()),
  toStopId: optional(str()),
  distanceKm: withDefault(float({ ge: 0 }), 0),
  status: withDefault(enumOf(ENUMS.recordStatus), 'ACTIVE'),
  stops: optional(list(RouteStopBody)),
})

const RouteUpdateBody = model({
  name: optional(str()),
  routeNumber: optional(str()),
  fromStopId: optional(str()),
  toStopId: optional(str()),
  distanceKm: optional(float({ ge: 0 })),
  status: optional(enumOf(ENUMS.recordStatus)),
  stops: optional(list(RouteStopBody)),
})

/**
 * RouteOut as the Python service returns it: _route_payload() carries no
 * fromStopId/toStopId/createdAt/updatedAt, so those serialise as null.
 */
async function routePayload(route, busCounts) {
  const count = busCounts ? busCounts.get(route.id) || 0 : await countBusesOnRoute(route.id)
  const [fromStop, toStop, stops] = await Promise.all([stopById(route.fromStopId), stopById(route.toStopId), routeStops(route.id)])
  return {
    id: route.id,
    name: route.name,
    routeNumber: route.routeNumber,
    distanceKm: route.distanceKm ?? null,
    status: route.status,
    fromStopId: null,
    toStopId: null,
    createdAt: null,
    updatedAt: null,
    fromStop,
    toStop,
    stops: await Promise.all(stops.map(routeStopOut)),
    totalBuses: count,
  }
}

const routeStops = (routeId) => all('SELECT * FROM bus_route_stops WHERE route_id = ? ORDER BY stop_order', routeId)

async function insertRouteStops(routeId, stops) {
  for (const [index, s] of stops.entries()) {
    await insert('bus_route_stops', { id: newId(), routeId, stopId: s.stopId, stopOrder: index + 1, distanceFromStartKm: s.distanceFromStartKm })
  }
}

router.get('/routes', async (req, res) => {
  const d = []
  const page = pageParams(d, req.query)
  const status = q(d, req.query, 'status', enumOf(ENUMS.recordStatus))
  raise(d)

  const where = []
  const params = []
  if (status) {
    where.push('status = ?')
    params.push(status)
  }
  if (page.search) {
    where.push('(name LIKE ? OR route_number LIKE ? OR other_name LIKE ?)')
    params.push(like(page.search), like(page.search.toUpperCase()), like(page.search))
  }
  const clause = where.length ? ` WHERE ${where.join(' AND ')}` : ''
  const total = Number((await scalar(`SELECT COUNT(id) FROM bus_routes${clause}`, ...params)) || 0)
  const routes = await all(`SELECT * FROM bus_routes${clause} ORDER BY route_number, id LIMIT ? OFFSET ?`, ...params, page.limit, page.skip)
  const counts = await busCountsByRoute(routes.map((r) => r.id))
  okPage(res, await Promise.all(routes.map((r) => routePayload(r, counts))), total, page)
})

router.get('/routes/popular', async (req, res) => {
  const d = []
  const limit = q(d, req.query, 'limit', int({ ge: 1, le: 20 }), { fallback: 6 })
  raise(d)

  const routes = await all('SELECT * FROM bus_routes WHERE status = ? ORDER BY created_at, id', 'ACTIVE')
  const counts = await busCountsByRoute(routes.map((r) => r.id))
  routes.sort((a, b) => (counts.get(b.id) || 0) - (counts.get(a.id) || 0)) // stable, like Python's reverse sort

  const data = await Promise.all(routes.slice(0, limit).map(async (route) => {
    const stops = await routeStops(route.id)
    const first = stops.length ? (await byId('bus_stops', stops[0].stopId))?.name ?? null : null
    const last = stops.length ? (await byId('bus_stops', stops[stops.length - 1].stopId))?.name ?? null : null
    const fromStop = await byId('bus_stops', route.fromStopId)
    const toStop = await byId('bus_stops', route.toStopId)
    return {
      id: route.id,
      name: route.name,
      routeNumber: route.routeNumber,
      from: fromStop ? fromStop.name : first,
      to: toStop ? toStop.name : last,
      distanceKm: route.distanceKm,
      totalBuses: counts.get(route.id) || 0,
    }
  }))
  ok(res, data)
})

router.get('/routes/:routeId', async (req, res) => {
  const route = await byId('bus_routes', req.params.routeId)
  if (!route) throw ApiError.notFound('Route not found')
  const payload = await routePayload(route)
  payload.buses = (await all('SELECT * FROM buses WHERE route_id = ? AND status = ? ORDER BY created_at, id', route.id, 'APPROVED')).map((b) => ({
    id: b.id,
    busNumber: b.busNumber,
    busName: b.busName ?? null,
    type: b.isAc ? 'AC' : 'NON_AC',
    category: b.category,
    fare: b.fare,
    ratingAvg: b.ratingAverage,
  }))
  ok(res, payload)
})

router.post('/routes', requireAdmin, async (req, res) => {
  const b = parseBody(req, RouteBody)
  const admin = req.user
  const routeId = await tx(async () => {
    const now = Date.now()
    const route = await insert('bus_routes', {
      id: newId(),
      name: b.name,
      routeNumber: b.routeNumber,
      fromStopId: b.fromStopId,
      toStopId: b.toStopId,
      distanceKm: b.distanceKm,
      status: b.status,
      createdAt: now,
      updatedAt: now,
    })
    await insertRouteStops(route.id, b.stops || [])
    await logActivity({
      actorId: admin.id,
      action: 'ROUTE_CREATED',
      entityType: 'ROUTE',
      entityId: route.id,
      message: `Route ${route.routeNumber} created (${route.name})`,
    })
    return route.id
  })
  ok(res, await routePayload(await byId('bus_routes', routeId)), 'Route created', 201)
})

router.patch('/routes/:routeId', requireAdmin, async (req, res) => {
  const b = parseBody(req, RouteUpdateBody)
  const route = await byId('bus_routes', req.params.routeId)
  if (!route) throw ApiError.notFound('Route not found')

  await tx(async () => {
    await writeChanges('bus_routes', route, provided(b, ['name', 'routeNumber', 'fromStopId', 'toStopId', 'distanceKm', 'status']))
    if (b.stops !== null) {
      await run('DELETE FROM bus_route_stops WHERE route_id = ?', route.id)
      await insertRouteStops(route.id, b.stops)
    }
    const updated = await byId('bus_routes', route.id)
    await logActivity({
      actorId: req.user.id,
      action: 'ROUTE_UPDATED',
      entityType: 'ROUTE',
      entityId: route.id,
      message: `Route ${updated.routeNumber} updated (${updated.name})`,
    })
  })
  ok(res, await routePayload(await byId('bus_routes', route.id)), 'Route updated')
})

router.delete('/routes/:routeId', requireAdmin, async (req, res) => {
  const route = await byId('bus_routes', req.params.routeId)
  if (!route) throw ApiError.notFound('Route not found')
  await tx(async () => {
    // Buses on the route are detached (routeId -> null), its stop list goes with it.
    await run('UPDATE buses SET route_id = NULL, updated_at = ? WHERE route_id = ?', at(Date.now()), route.id)
    await run('DELETE FROM bus_route_stops WHERE route_id = ?', route.id)
    await run('DELETE FROM bus_routes WHERE id = ?', route.id)
  })
  ok(res, null, 'Route deleted')
})

export default router
