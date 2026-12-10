import { useEffect, useState } from 'react'
import { BusFront, X } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { StarRating } from '../ui/Misc'
import { useToast } from '../../context/ToastContext'
import { useAuth } from '../../context/AuthContext'
import { formatDate, todayISO } from '../../utils/format'
import { busService, localCarService, myRideService } from '../../services'
import { ReviewForm } from './Reviews'
import { LOCAL_VEHICLE_TYPES } from './helpers'
import './passenger-ui.css'

const typeOf = (vehicle) => LOCAL_VEHICLE_TYPES.find((t) => t.value === vehicle?.vehicleType)

/** "Biswabina (WB 33 1234)" / "Suman Dey (Toto/Auto)" */
const rideName = (r) =>
  r.bus ? [r.bus.busName || r.bus.busNumber, r.bus.busName && r.bus.busNumber ? `(${r.bus.busNumber})` : ''].join(' ').trim() : `${r.vehicle.driverName} (${typeOf(r.vehicle)?.label || 'Local vehicle'})`

const rideTrip = (r) =>
  r.from && r.to ? `${r.from.name} → ${r.to.name}` : r.bus ? '' : `You called this driver ${r.rideDate === todayISO() ? 'today' : `on ${formatDate(r.rideDate)}`}`

/**
 * "How was your ride?": after a ride the app noted (an alarm or Track Live for a bus, Call Driver for
 * a toto, car or tourist bus), the passenger rates it with stars and optional feedback, or says they
 * didn't ride. Only signed-in passengers see it; `kind` limits it to 'BUS' or 'LOCAL_VEHICLE'.
 */
export function RateRideCard({ kind, style }) {
  const { isAuthenticated } = useAuth()
  const toast = useToast()
  const [rides, setRides] = useState([])
  const [rating, setRating] = useState(null) // { ride, stars } while the form is open

  useEffect(() => {
    if (!isAuthenticated) return undefined
    let live = true
    myRideService
      .toRate()
      .then((list) => live && setRides(Array.isArray(list) ? list : []))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [isAuthenticated])

  const shown = rides.filter((r) => !kind || r.kind === kind)
  const ride = shown[0]
  if (!isAuthenticated || !ride) return null

  const drop = (id) => setRides((list) => list.filter((r) => r.id !== id))

  const notRidden = async () => {
    drop(ride.id)
    try {
      await myRideService.dismiss(ride.id)
    } catch {
      // asked again next time; nothing else to do
    }
  }

  const submit = async (stars, comment) => {
    const r = rating.ride
    try {
      if (r.bus) await busService.review(r.bus.id, stars, comment)
      else await localCarService.review(r.vehicle.id, stars, comment)
      toast.success('Thanks for your feedback!')
      setRating(null)
      drop(r.id)
    } catch (err) {
      toast.error(err)
      throw err
    }
  }

  const emoji = ride.vehicle ? typeOf(ride.vehicle)?.emoji : null
  return (
    <section className="card px-rate-ride" aria-labelledby="px-rate-ride-title" style={style}>
      <button type="button" className="px-rate-ride-x" onClick={notRidden} aria-label="I didn't take this ride">
        <X size={16} />
      </button>
      <div className="px-rate-ride-icon" aria-hidden="true">
        {emoji || <BusFront size={22} />}
      </div>
      <div className="px-rate-ride-body">
        <h2 id="px-rate-ride-title" className="px-rate-ride-title">
          How was your ride?
        </h2>
        <p className="px-rate-ride-name">{rideName(ride)}</p>
        {rideTrip(ride) && <p className="px-rate-ride-trip">{rideTrip(ride)}</p>}
        <div className="px-rate-ride-stars">
          <StarRating value={0} size={30} onChange={(stars) => setRating({ ride, stars })} />
        </div>
        <button type="button" className="px-rate-ride-skip" onClick={notRidden}>
          I didn&apos;t take this ride
        </button>
      </div>

      <Modal open={Boolean(rating)} onClose={() => setRating(null)} title="Rate your ride" subtitle={rating ? rideName(rating.ride) : ''} size="sm">
        {rating && (
          <ReviewForm
            key={`${rating.ride.id}-${rating.stars}`}
            initialRating={rating.stars}
            title={rating.ride.bus ? 'Your rating for this bus' : 'Your rating for this driver'}
            submitLabel="Submit"
            onSubmit={submit}
          />
        )}
      </Modal>
    </section>
  )
}
