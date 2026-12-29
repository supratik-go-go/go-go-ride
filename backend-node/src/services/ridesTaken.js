// Rides a passenger took, for "How was your ride?" (table rides_taken). A bus ride is noted when
// they set an alarm or open Track Live for their trip, a Local Vehicle ride when they tap Call
// Driver. Once the ride should be over the app asks for a rating, and only people with a finished
// ride can rate (owner, 2026-12-11: ratings come after the ride, so they can be trusted).
import { all, at, day, get, insert, run, scalar } from '../db.js'
import { newId } from '../utils/ids.js'
import { isAdmin } from '../middleware/auth.js'
import { dateOnly, isoZ, toMinutes, todayMs } from '../utils/time.js'
import { findLeg, tripsOf } from './buses.js'

const IST_MINUTES = 330
const CALL_RIDE_MINUTES = 30 // a local trip is usually over half an hour after the call
const RATE_DAYS = 30 // how long after a ride it can still be rated
const ASK_DAYS = 7 // the app asks only about the last week's rides
const ASK_AGAIN_DAYS = 30 // a bus or driver rated recently is not asked about again
const DAY_MS = 86400000

/**
 * When a trip on `dateMs` (a date-only value) reaches `toStopId`, in real ms; null when this bus
 * does not go from one stop to the other, or its times are not known.
 */
export async function busRideEnd(busId, fromStopId, toStopId, dateMs) {
  for (const trip of await tripsOf(busId)) {
    if (!findLeg(trip, fromStopId, toStopId)) continue
    const on = trip.find((s) => s.stopId === fromStopId)
    const off = trip.find((s) => s.stopId === toStopId)
    if (!(off.arrivalTime || off.departureTime) || !(on.departureTime || on.arrivalTime)) continue
    let minutes = toMinutes(off.arrivalTime || off.departureTime)
    if (minutes < toMinutes(on.departureTime || on.arrivalTime)) minutes += 1440 // past midnight
    return dateMs + (minutes - IST_MINUTES) * 60000
  }
  return null
}

/** Notes a bus ride (one per bus and day; a later note moves it to the newer trip). */
export async function noteBusRide(userId, busId, fromStopId, toStopId, dateMs, alarmId = null) {
  const endsAt = await busRideEnd(busId, fromStopId, toStopId, dateMs)
  if (endsAt === null) return null
  const open = await get(
    "SELECT id FROM rides_taken WHERE user_id = ? AND bus_id = ? AND ride_date = ? AND status = 'OPEN'",
    userId,
    busId,
    day(dateMs),
  )
  if (open) {
    await run(
      'UPDATE rides_taken SET from_stop_id = ?, to_stop_id = ?, ends_at = ?, alarm_id = COALESCE(?, alarm_id) WHERE id = ?',
      fromStopId,
      toStopId,
      at(endsAt),
      alarmId,
      open.id,
    )
    return { id: open.id, endsAt }
  }
  const row = await insert('rides_taken', {
    id: newId(),
    userId,
    busId,
    localVehicleId: null,
    alarmId,
    fromStopId,
    toStopId,
    rideDate: dateMs,
    endsAt,
    status: 'OPEN',
    createdAt: Date.now(),
  })
  return { id: row.id, endsAt }
}

/** Notes a call to a Local Vehicle driver; calling again the same day moves the ride's end. */
export async function noteVehicleRide(userId, vehicleId) {
  const endsAt = Date.now() + CALL_RIDE_MINUTES * 60000
  const open = await get(
    "SELECT id FROM rides_taken WHERE user_id = ? AND local_vehicle_id = ? AND ride_date = ? AND status = 'OPEN'",
    userId,
    vehicleId,
    day(todayMs()),
  )
  if (open) {
    await run('UPDATE rides_taken SET ends_at = ? WHERE id = ?', at(endsAt), open.id)
    return { id: open.id, endsAt }
  }
  const row = await insert('rides_taken', {
    id: newId(),
    userId,
    busId: null,
    localVehicleId: vehicleId,
    alarmId: null,
    fromStopId: null,
    toStopId: null,
    rideDate: todayMs(),
    endsAt,
    status: 'OPEN',
    createdAt: Date.now(),
  })
  return { id: row.id, endsAt }
}

const targetSql = (target) => (target.busId ? ['bus_id = ?', target.busId] : ['local_vehicle_id = ?', target.vehicleId])

/**
 * Whether `user` may rate a bus ({ busId }) or a driver ({ vehicleId }): admins, anyone who already
 * rated it (to change their rating), and anyone with a ride on it that ended in the last 30 days.
 * Alarms that rang before rides were noted count too.
 */
export async function canRate(user, target) {
  if (!user) return false
  if (isAdmin(user)) return true
  const [where, id] = targetSql(target)
  if (await get(`SELECT id FROM reviews WHERE user_id = ? AND ${where}`, user.id, id)) return true
  const now = Date.now()
  const ride = await get(
    `SELECT id FROM rides_taken WHERE user_id = ? AND ${where} AND status <> 'DISMISSED' AND ends_at <= ? AND ends_at >= ?`,
    user.id,
    id,
    at(now),
    at(now - RATE_DAYS * DAY_MS),
  )
  if (ride) return true
  if (!target.busId) return false
  const rang = await scalar(
    "SELECT COUNT(id) FROM alarms WHERE user_id = ? AND bus_id = ? AND status = 'TRIGGERED' AND travel_date >= ?",
    user.id,
    target.busId,
    day(todayMs() - RATE_DAYS * DAY_MS),
  )
  return Number(rang || 0) > 0
}

/** After a rating: the finished rides on that bus or driver are not asked about again. */
export async function markRated(userId, target) {
  const [where, id] = targetSql(target)
  await run(`UPDATE rides_taken SET status = 'RATED' WHERE user_id = ? AND ${where} AND status = 'OPEN' AND ends_at <= ?`, userId, id, at(Date.now()))
}

/** Rides whose alarm was cancelled or deleted were not taken. */
export async function dropAlarmRide(alarmId) {
  await run("UPDATE rides_taken SET status = 'DISMISSED' WHERE alarm_id = ? AND status = 'OPEN'", alarmId)
}

/**
 * Finished rides to ask about, newest first: the last week's, one per bus or driver, skipping a
 * bus or driver the passenger rated in the last 30 days. At most 3.
 */
export async function ridesToRate(userId) {
  const now = Date.now()
  const rows = await all(
    `SELECT r.*, b.bus_name, b.bus_number, b.status AS bus_status, v.driver_name, v.vehicle_type, v.picture_url, v.status AS vehicle_status,
            f.name AS from_name, t.name AS to_name
       FROM rides_taken r
       LEFT JOIN buses b ON b.id = r.bus_id
       LEFT JOIN local_vehicles v ON v.id = r.local_vehicle_id
       LEFT JOIN bus_stops f ON f.id = r.from_stop_id
       LEFT JOIN bus_stops t ON t.id = r.to_stop_id
      WHERE r.user_id = ? AND r.status = 'OPEN' AND r.ends_at <= ? AND r.ends_at >= ?
        AND NOT EXISTS (
          SELECT 1 FROM reviews w WHERE w.user_id = r.user_id AND w.created_at >= ?
             AND (w.bus_id = r.bus_id OR w.local_vehicle_id = r.local_vehicle_id))
      ORDER BY r.ends_at DESC, r.id
      LIMIT 20`,
    userId,
    at(now),
    at(now - ASK_DAYS * DAY_MS),
    at(now - ASK_AGAIN_DAYS * DAY_MS),
  )
  const seen = new Set()
  const out = []
  for (const r of rows) {
    const key = r.busId || r.localVehicleId
    if (seen.has(key)) continue
    seen.add(key)
    if (r.busId && r.busStatus !== 'APPROVED') continue
    if (r.localVehicleId && r.vehicleStatus !== 'ACTIVE') continue
    out.push({
      id: r.id,
      kind: r.busId ? 'BUS' : 'LOCAL_VEHICLE',
      rideDate: dateOnly(r.rideDate),
      endedAt: isoZ(r.endsAt),
      bus: r.busId ? { id: r.busId, busName: r.busName, busNumber: r.busNumber || null } : null,
      vehicle: r.localVehicleId ? { id: r.localVehicleId, driverName: r.driverName, vehicleType: r.vehicleType, photoUrl: r.pictureUrl || null } : null,
      from: r.fromStopId ? { id: r.fromStopId, name: r.fromName } : null,
      to: r.toStopId ? { id: r.toStopId, name: r.toName } : null,
    })
    if (out.length === 3) break
  }
  return out
}
