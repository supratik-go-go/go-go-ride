// Local vehicles: where a driver works (places, districts, PIN codes), their photos, and the reply the app gets.
import { all, get, like, run, update } from '../db.js'
import { localCarOut } from '../serialize.js'
import { saveChanges } from '../validation/pyfields.js'

// West Bengal's 23 districts (Tourist Bus and Car drivers pick theirs).
export const WB_DISTRICTS = [
  'Alipurduar', 'Bankura', 'Birbhum', 'Cooch Behar', 'Dakshin Dinajpur', 'Darjeeling', 'Hooghly', 'Howrah',
  'Jalpaiguri', 'Jhargram', 'Kalimpong', 'Kolkata', 'Malda', 'Murshidabad', 'Nadia', 'North 24 Parganas',
  'Paschim Bardhaman', 'Paschim Medinipur', 'Purba Bardhaman', 'Purba Medinipur', 'Purulia', 'South 24 Parganas',
  'Uttar Dinajpur',
]
export const MAX_PHOTOS = 4
// A driver or a small travel business has a few vehicles; admins add as many as they need.
export const MAX_LISTINGS = 10
// Request field -> local_vehicle_places.kind
export const AREA_KINDS = { places: 'PLACE', districts: 'DISTRICT', pinCodes: 'PIN' }

/** Vehicles (rows) -> replies, each with its places, districts, PIN codes and photos (two queries in all). */
export async function carsOut(rows) {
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

export const carOut = async (car) => (await carsOut([car]))[0]

/** Replaces the kinds of place the request sent (an empty list clears that kind). */
export async function saveAreas(carId, b, sent) {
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
export async function syncCover(car) {
  const first = await get('SELECT url FROM local_vehicle_photos WHERE vehicle_id = ? ORDER BY sort_order, created_at, id LIMIT 1', car.id)
  await saveChanges(update, 'local_vehicles', car, { pictureUrl: first?.url ?? null })
}

/** "where" for the place a passenger searched: a driver's name, main area, vehicle, or a place or district they serve. */
export function wordsMatch(words, where, params) {
  const plate = words.replace(/[\s-]/g, '')
  where.push(
    `(driver_name LIKE ? OR area LIKE ? OR vehicle_model LIKE ? OR REPLACE(REPLACE(vehicle_number, ' ', ''), '-', '') LIKE ?
      OR EXISTS (SELECT 1 FROM local_vehicle_places p WHERE p.vehicle_id = local_vehicles.id AND p.kind IN ('PLACE', 'DISTRICT') AND p.value LIKE ?))`,
  )
  params.push(like(words), like(words), like(words), like(plate || words), like(words))
}
