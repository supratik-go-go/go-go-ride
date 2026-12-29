// "How was your ride?" - the rides a passenger took (services/ridesTaken.js). Alarms note bus
// rides by themselves; the app notes Track Live trips and Call Driver taps here.
import { Router } from 'express'
import { requireUser } from '../middleware/auth.js'
import { byId, get, run } from '../db.js'
import { ApiError } from '../utils/errors.js'
import { ok } from '../utils/http.js'
import { optional, parseBody, str } from '../validation/pyfields.js'
import { isoZ, todayMs } from '../utils/time.js'
import { noteBusRide, noteVehicleRide, ridesToRate } from '../services/ridesTaken.js'

const router = Router()

router.get('/my-rides/to-rate', requireUser, async (req, res) => {
  ok(res, await ridesToRate(req.user.id))
})

const RideBody = {
  busId: optional(str({ max: 32 })),
  fromStopId: optional(str({ max: 32 })),
  toStopId: optional(str({ max: 32 })),
  localVehicleId: optional(str({ max: 32 })),
}

/** A bus trip today ({ busId, fromStopId, toStopId }) or a call to a driver ({ localVehicleId }). */
router.post('/my-rides', requireUser, async (req, res) => {
  const { data: b } = parseBody(req, RideBody)
  if (Boolean(b.busId) === Boolean(b.localVehicleId)) throw ApiError.badRequest('Send either a bus or a local vehicle')

  if (b.localVehicleId) {
    const car = await byId('local_vehicles', b.localVehicleId)
    if (!car || car.status !== 'ACTIVE') throw ApiError.notFound('Local vehicle not found')
    if (car.ownerId === req.user.id) throw ApiError.badRequest('This is your own listing')
    const ride = await noteVehicleRide(req.user.id, car.id)
    return ok(res, { id: ride.id, endsAt: isoZ(ride.endsAt) }, 'Ride noted', 201)
  }

  if (!b.fromStopId || !b.toStopId) throw ApiError.badRequest('Send the stops you get on and off at')
  const bus = await byId('buses', b.busId)
  if (!bus || bus.status !== 'APPROVED') throw ApiError.notFound('Bus not found')
  const ride = await noteBusRide(req.user.id, bus.id, b.fromStopId, b.toStopId, todayMs())
  if (!ride) throw ApiError.badRequest('This bus does not go from that stop to that stop, or its times are not known yet')
  ok(res, { id: ride.id, endsAt: isoZ(ride.endsAt) }, 'Ride noted', 201)
})

/** "Didn't ride": the app stops asking, and the ride does not allow a rating. */
router.post('/my-rides/:id/dismiss', requireUser, async (req, res) => {
  const ride = await get("SELECT id FROM rides_taken WHERE id = ? AND user_id = ? AND status = 'OPEN'", req.params.id, req.user.id)
  if (!ride) throw ApiError.notFound('Ride not found')
  await run("UPDATE rides_taken SET status = 'DISMISSED' WHERE id = ?", ride.id)
  ok(res, null, "Okay, we won't ask about this ride")
})

export default router
