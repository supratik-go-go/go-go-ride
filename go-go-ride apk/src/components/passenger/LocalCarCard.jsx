import { Link } from 'react-router-dom'
import { BadgeCheck, Camera, CarFront, Clock, Hash, MapPin, MapPinned, Phone, Star } from 'lucide-react'
import { Button } from '../ui/Button'
import { assetUrl } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { myRideService } from '../../services'
import { formatPhone, label } from '../../utils/format'
import { LOCAL_VEHICLE_TYPES, ratingText, servesText } from './helpers'
import './passenger-ui.css'

/** Car photo or a branded placeholder. */
export function CarPhoto({ car, className = 'px-car-photo', iconSize = 30 }) {
  const url = assetUrl(car?.photoUrl)
  if (url) return <img src={url} alt={`${car.carModel || 'Vehicle'} driven by ${car.driverName}`} className={className} loading="lazy" />
  // No photo yet: the type's picture (🛺 / 🚗 / 🚌).
  const emoji = LOCAL_VEHICLE_TYPES.find((t) => t.value === car?.vehicleType)?.emoji
  return (
    <span className={className} role="img" aria-label="No photo">
      {emoji ? <span style={{ fontSize: iconSize }}>{emoji}</span> : <CarFront size={iconSize} strokeWidth={1.6} />}
    </span>
  )
}

/**
 * Local driver card (Local Vehicle list).
 * `showDetails` adds a Details button next to Call Driver.
 */
export function LocalCarCard({ car, showDetails = false, showCar = false, className = '' }) {
  const { user } = useAuth()
  const tel = `tel:+91${String(car.phone || '').replace(/\D/g, '').slice(-10)}`
  // A call is the ride GO-GO Ride later asks the passenger to rate.
  const noteCall = () => {
    if (user && user.id !== car.ownerId) myRideService.note({ localVehicleId: car.id }).catch(() => {})
  }
  return (
    <article className={`px-car ${className}`}>
      <div className="px-car-top">
        <Link to={`/local-cars/${car.id}`} tabIndex={-1} aria-hidden="true" className="px-car-pic">
          <CarPhoto car={car} />
          {car.photos?.length > 1 && (
            <span className="px-car-pics">
              <Camera size={10} /> {car.photos.length}
            </span>
          )}
        </Link>
        <div className="px-car-info">
          <div className="row-between" style={{ gap: 6, alignItems: 'flex-start' }}>
            <div className="px-car-name">
              <span>
                <Link to={`/local-cars/${car.id}`}>{car.driverName}</Link>
              </span>
              {car.verified && (
                <span className="px-verified" title="Verified driver" aria-label="Verified driver">
                  <BadgeCheck size={16} />
                </span>
              )}
            </div>
            <span className="px-car-rating" aria-label={car.ratingCount ? `Rated ${car.ratingAvg} from ${car.ratingCount} reviews` : 'Not rated yet'}>
              <Star size={14} color="var(--accent)" fill="var(--accent)" />
              {ratingText(car.ratingAvg, car.ratingCount)}
              {showCar && car.ratingCount > 0 && <span className="text-xs text-muted fw-500">({car.ratingCount})</span>}
            </span>
          </div>
          <div className="px-car-line">
            <MapPin size={13} />
            <span>{car.area}</span>
          </div>
          {servesText(car) && (
            <div className="px-car-line">
              <MapPinned size={13} />
              <span>Serves: {servesText(car)}</span>
            </div>
          )}
          {car.pinCodes?.length > 0 && (
            <div className="px-car-line">
              <Hash size={13} />
              <span>PIN {car.pinCodes.join(', ')}</span>
            </div>
          )}
          {showCar && (
            <div className="px-car-line">
              <CarFront size={13} />
              <span>{[label('localVehicleType', car.vehicleType || 'CAR'), car.carModel, car.carNumber].filter(Boolean).join(' · ')}</span>
            </div>
          )}
          <div className="px-car-line">
            <Phone size={13} />
            <span>{formatPhone(car.phone)}</span>
          </div>
          {car.availabilityLabel && (
            <div className="px-car-line">
              <Clock size={13} />
              <span>{car.availabilityLabel}</span>
            </div>
          )}
        </div>
      </div>
      <div className="px-car-actions">
        <Button href={tel} onClick={noteCall} icon={<Phone size={16} />} aria-label={`Call ${car.driverName}`}>
          Call Driver
        </Button>
        {showDetails && (
          <Button variant="outline" to={`/local-cars/${car.id}`}>
            Details
          </Button>
        )}
      </div>
    </article>
  )
}

export default LocalCarCard
