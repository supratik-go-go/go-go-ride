// v1.15: ratings come after the ride (owner, 2026-12-11). A ride is noted by an alarm, by Track Live
// (POST /my-rides with the trip) or by Call Driver (POST /my-rides with the vehicle); once it should be
// over, /my-rides/to-rate lists it and the passenger may rate. Reviews are listed best rated first,
// and a passenger has one rating per driver. The clock is frozen at 10:00, so a prepare step moves
// today's rides back an hour to finish them.
import { at, run } from '../../src/db.js'

const BUS_S12 = 'cmua7ihe6001sx4rgeb0nvsvb' // APPROVED, every day: Howrah Station(1) .. Esplanade(5)
const STOP_HOWRAH = 'cmua7ihdx000e1j9kasf7h8qe'
const STOP_ESPLANADE = 'cmua7ihdx000isb1mz8nyi6x0'
const STOP_DUMDUM = 'cmua7ihdx000lv8ka5i5ahtj3' // not on S12
const CAR_DRIVER = 'cmua7ihf3003h3t4alvckh8n5' // owned by the driver account
const CAR_UNOWNED = 'cmua7ihf3003jw0idjtxwqzmn'
const trip = { busId: BUS_S12, fromStopId: STOP_HOWRAH, toStopId: STOP_ESPLANADE }
const IDS = ['id', 'createdAt']

/** Today's open rides end an hour ago (the frozen clock never reaches them). */
const finishRides = async () => {
  await run("UPDATE rides_taken SET ends_at = ? WHERE status = 'OPEN' AND ride_date = '2026-09-22'", at(Date.now() - 3600000))
  return {}
}
const driverRide = async (get) => ({ driverRide: (await get('/my-rides/to-rate', 'driver'))?.[0]?.id })

const cases = [
  { name: 'rate bus: no ride yet', method: 'POST', path: `/buses/${BUS_S12}/reviews`, as: 'passenger', body: { rating: 4 } },
  { name: 'rate car: no ride yet', method: 'POST', path: `/local-cars/${CAR_UNOWNED}/reviews`, as: 'passenger', body: { rating: 4 } },
  { name: 'rate car: own listing', method: 'POST', path: `/local-cars/${CAR_DRIVER}/reviews`, as: 'driver', body: { rating: 5 } },
  { name: 'rides: nothing to rate yet', path: '/my-rides/to-rate', as: 'passenger' },
  { name: 'rides: signed out', path: '/my-rides/to-rate' },

  { name: 'ride: bus trip (Track Live)', method: 'POST', path: '/my-rides', as: 'passenger', body: trip, ignore: IDS },
  { name: 'ride: same bus again is the same ride', method: 'POST', path: '/my-rides', as: 'passenger', body: trip, ignore: IDS },
  { name: 'ride: a stop the bus does not serve', method: 'POST', path: '/my-rides', as: 'passenger', body: { ...trip, toStopId: STOP_DUMDUM } },
  { name: 'ride: bus without stops', method: 'POST', path: '/my-rides', as: 'passenger', body: { busId: BUS_S12 } },
  { name: 'ride: unknown bus', method: 'POST', path: '/my-rides', as: 'passenger', body: { ...trip, busId: 'nope' } },
  { name: 'ride: bus and vehicle together', method: 'POST', path: '/my-rides', as: 'passenger', body: { ...trip, localVehicleId: CAR_UNOWNED } },
  { name: 'ride: neither', method: 'POST', path: '/my-rides', as: 'passenger', body: {} },
  { name: 'ride: signed out', method: 'POST', path: '/my-rides', body: trip },
  { name: 'ride: call a driver', method: 'POST', path: '/my-rides', as: 'passenger', body: { localVehicleId: CAR_UNOWNED }, ignore: IDS },
  { name: 'ride: call your own listing', method: 'POST', path: '/my-rides', as: 'driver', body: { localVehicleId: CAR_DRIVER } },
  { name: 'ride: unknown vehicle', method: 'POST', path: '/my-rides', as: 'passenger', body: { localVehicleId: 'nope' } },
  { name: 'rides: the bus has arrived (08:45), the call is not over', path: '/my-rides/to-rate', as: 'passenger', ignore: ['id'] },
  { name: 'rate car: ride not over yet', method: 'POST', path: `/local-cars/${CAR_UNOWNED}/reviews`, as: 'passenger', body: { rating: 4 } },

  // The driver account rides the same bus; it says it didn't ride.
  { name: 'ride: driver on the bus', method: 'POST', path: '/my-rides', as: 'driver', body: trip, ignore: IDS },
  { name: 'rides: over, so asked to rate', path: '/my-rides/to-rate', as: 'passenger', prepare: finishRides, ignore: ['id'] },
  { name: 'reviews: may rate after the ride', path: `/buses/${BUS_S12}/reviews?limit=2`, as: 'passenger', ignore: IDS },
  { name: 'rate bus: after the ride', method: 'POST', path: `/buses/${BUS_S12}/reviews`, as: 'passenger', body: { rating: 5, comment: 'On time and clean' }, ignore: IDS },
  { name: 'rate car: after the ride', method: 'POST', path: `/local-cars/${CAR_UNOWNED}/reviews`, as: 'passenger', body: { rating: 4, comment: 'Friendly driver' }, ignore: IDS },
  { name: 'rate car: again changes the rating', method: 'POST', path: `/local-cars/${CAR_UNOWNED}/reviews`, as: 'passenger', body: { rating: 2 }, ignore: IDS },
  { name: 'car: details, one rating each, best first', path: `/local-cars/${CAR_UNOWNED}`, as: 'passenger', ignore: IDS },
  { name: 'car: details signed out', path: `/local-cars/${CAR_UNOWNED}`, ignore: IDS },
  { name: 'rides: rated, not asked again', path: '/my-rides/to-rate', as: 'passenger', ignore: ['id'] },
  { name: 'reviews: best first, with my review', path: `/buses/${BUS_S12}/reviews`, as: 'passenger', ignore: IDS },

  { name: "dismiss: someone else's ride", method: 'POST', path: (ctx) => `/my-rides/${ctx.driverRide}/dismiss`, as: 'passenger', prepare: driverRide },
  { name: "dismiss: didn't ride", method: 'POST', path: (ctx) => `/my-rides/${ctx.driverRide}/dismiss`, as: 'driver' },
  { name: 'dismiss: already gone', method: 'POST', path: (ctx) => `/my-rides/${ctx.driverRide}/dismiss`, as: 'driver' },
  { name: 'rides: dismissed, not asked again', path: '/my-rides/to-rate', as: 'driver' },
  { name: "rate bus: a ride they didn't take", method: 'POST', path: `/buses/${BUS_S12}/reviews`, as: 'driver', body: { rating: 1 } },
  { name: 'rate bus: admins may always rate', method: 'POST', path: `/buses/${BUS_S12}/reviews`, as: 'admin', body: { rating: 3 }, ignore: IDS },
  { name: 'reviews: best rated first', path: `/buses/${BUS_S12}/reviews`, ignore: IDS },
]

export default cases
