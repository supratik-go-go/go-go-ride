// The star averages kept on buses and local vehicles. A review an admin has hidden doesn't count.
import { get, update } from '../db.js'

/** Recalculate for each { busId } or { localVehicleId } in the list. */
export async function refreshRatings(reviewed) {
  for (const r of reviewed) {
    const [table, column, id] = r.busId ? ['buses', 'bus_id', r.busId] : ['local_vehicles', 'local_vehicle_id', r.localVehicleId]
    if (!id) continue
    const agg = await get(`SELECT AVG(rating) AS avg, COUNT(id) AS count FROM reviews WHERE ${column} = ? AND is_hidden = 0`, id)
    await update(table, id, { ratingAverage: Math.round(Number(agg.avg || 0) * 100) / 100, ratingCount: Number(agg.count || 0) })
  }
}
