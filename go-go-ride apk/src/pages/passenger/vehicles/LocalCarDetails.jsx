import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { BadgeCheck, CalendarCheck, CarFront, CircleCheck, Clock, Flag, Hash, Landmark, MapPin, MapPinned, MessageSquareText, Phone, ShieldAlert } from 'lucide-react'
import { Button, ErrorState, InfoItem, PageHeader, Skeleton, StarRating, useToast } from '../../../components/ui'
import { BookingModal, CarPhoto, FavoriteButton, ReportModal, ReviewForm, ReviewList, ratingText, toMinutes, useRequireLogin } from '../../../components/passenger'
import { localCarService, myRideService } from '../../../services'
import { assetUrl } from '../../../api/client'
import { useAsync } from '../../../hooks/useAsync'
import { useAuth } from '../../../context/AuthContext'
import { formatPhone, label } from '../../../utils/format'
import '../passenger.css'

/** Is "now" inside the driver's HH:mm window (handles overnight shifts)? */
function availableNow(from, to) {
  const a = toMinutes(from)
  const b = toMinutes(to)
  if (a == null || b == null) return null
  const d = new Date()
  const now = d.getHours() * 60 + d.getMinutes()
  return a <= b ? now >= a && now <= b : now >= a || now <= b
}

/** Up to 4 photos, swiped sideways, with "2 / 4" in the corner. */
function Gallery({ car }) {
  const [at, setAt] = useState(0)
  const photos = car.photos
  return (
    <div className="px-lcd-gallery">
      <div className="px-lcd-strip" onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {photos.map((p, i) => (
          <img key={p.id} src={assetUrl(p.url)} alt={`${car.carModel || 'Vehicle'} photo ${i + 1} of ${photos.length}`} className="px-lcd-photo" loading={i ? 'lazy' : undefined} />
        ))}
      </div>
      <span className="px-lcd-count" aria-hidden="true">
        {at + 1} / {photos.length}
      </span>
    </div>
  )
}

export default function LocalCarDetails() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const requireLogin = useRequireLogin()
  const q = useAsync(() => localCarService.get(id), [id])
  const car = q.data
  const [bookOpen, setBookOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)

  if (q.loading && !car) {
    return (
      <div className="px-page px-wide" aria-busy="true">
        <PageHeader title="Driver Details" />
        <div className="px-lcd-layout">
          <Skeleton height={460} radius={20} />
          <Skeleton height={300} radius={16} />
        </div>
      </div>
    )
  }
  if (q.error && !car) {
    return (
      <div className="px-page px-wide">
        <PageHeader title="Driver Details" />
        <ErrorState error={q.error} title={q.error.status === 404 ? 'Driver not found' : undefined} onRetry={q.error.status === 404 ? undefined : () => q.reload()} />
        <div className="center">
          <Button to="/local-cars" variant="outline">
            All local cars
          </Button>
        </div>
      </div>
    )
  }

  const digits = String(car.phone || '').replace(/\D/g, '').slice(-10)
  const smsBody = encodeURIComponent(`Hi ${car.driverName}, I found you on GO-GO Ride. Are you available for a trip?`)
  const isNow = availableNow(car.availableFrom, car.availableTo)
  const reviews = car.reviews ?? []
  const mine = car.myReview ?? (user ? reviews.find((r) => r.user?.id === user.id) : null)
  const isOwner = user && car.ownerId && user.id === car.ownerId
  // A call is the ride GO-GO Ride later asks the passenger to rate (ratings come after a ride).
  const noteCall = () => {
    if (user && !isOwner) myRideService.note({ localVehicleId: car.id }).catch(() => {})
  }

  const submitReview = async (rating, comment) => {
    try {
      await localCarService.review(car.id, rating, comment)
      toast.success(`Thanks for rating ${car.driverName}!`)
      q.reload({ silent: true })
    } catch (err) {
      toast.error(err)
      throw err
    }
  }

  return (
    <div className="px-page px-wide">
      <PageHeader title="Driver Details" actions={<FavoriteButton itemType="LOCAL_CAR" itemId={car.id} />} />

      <div className="px-lcd-layout">
        <section className="card px-lcd-hero">
          {car.photos?.length > 1 ? <Gallery car={car} /> : <CarPhoto car={car} className="px-lcd-photo" iconSize={64} />}
          <div className="px-lcd-body">
            <div className="px-lcd-name">
              <h1>{car.driverName}</h1>
              {car.verified ? (
                <span className="badge badge-success">
                  <BadgeCheck size={14} /> Verified
                </span>
              ) : (
                <span className="badge badge-neutral">Not verified</span>
              )}
            </div>
            <div className="px-lcd-rating">
              <StarRating value={car.ratingAvg || 0} size={18} />
              <strong>{ratingText(car.ratingAvg, car.ratingCount)}</strong>
              <span className="text-muted">({car.ratingCount || 0} reviews)</span>
              {isNow != null && (
                <span className={`px-avail-now ${isNow ? 'on' : 'off'}`}>
                  {isNow ? <CircleCheck size={13} /> : <Clock size={13} />} {isNow ? 'Available now' : 'Off duty now'}
                </span>
              )}
            </div>

            <div className="px-lcd-facts">
              <InfoItem icon={<MapPin size={18} />} label={car.vehicleType === 'TOURIST_BUS' ? 'Office / pickup' : 'Main area'} value={car.area} />
              {car.places?.length > 0 && <InfoItem icon={<MapPinned size={18} />} label="Places served" value={car.places.join(', ')} wrap />}
              {car.districts?.length > 0 && <InfoItem icon={<Landmark size={18} />} label="Districts served" value={car.districts.join(', ')} wrap />}
              {car.pinCodes?.length > 0 && <InfoItem icon={<Hash size={18} />} label="PIN codes" value={car.pinCodes.join(', ')} wrap />}
              <InfoItem icon={<Clock size={18} />} label="Available" value={car.availabilityLabel} />
              <InfoItem icon={<CarFront size={18} />} label="Vehicle" value={[label('localVehicleType', car.vehicleType || 'CAR'), car.carModel].filter(Boolean).join(' · ')} />
              <InfoItem icon={<Hash size={18} />} label="Vehicle number" value={car.carNumber || '—'} />
              <InfoItem icon={<Phone size={18} />} label="Phone" value={formatPhone(car.phone)} />
            </div>

            {!car.verified && (
              <div className="alert alert-warning">
                <ShieldAlert size={18} />
                <span>GO-GO Ride hasn&apos;t verified this driver yet. Check the car number before you get in.</span>
              </div>
            )}

            <div className="px-lcd-actions">
              <Button href={`tel:+91${digits}`} onClick={noteCall} icon={<Phone size={18} />} aria-label={`Call ${car.driverName}`}>
                Call
              </Button>
              <Button href={`sms:+91${digits}?body=${smsBody}`} variant="outline" icon={<MessageSquareText size={18} />} aria-label={`Send SMS to ${car.driverName}`}>
                SMS
              </Button>
              {!isOwner && (
                <Button
                  variant="accent"
                  icon={<CalendarCheck size={18} />}
                  className="px-lcd-book"
                  onClick={() => {
                    if (requireLogin()) setBookOpen(true)
                  }}
                >
                  Request booking
                </Button>
              )}
            </div>
            <p className="text-xs text-muted">Fares are agreed directly with the driver. Calls and SMS go straight to their phone.</p>
            {!isOwner && (
              <button type="button" className="px-review-report" onClick={() => setReportOpen(true)}>
                <Flag size={13} aria-hidden="true" /> Report this listing
              </button>
            )}
          </div>
        </section>

        <section className="card px-card-pad stack" style={{ '--gap': '14px' }} aria-labelledby="px-lcd-reviews">
          <div className="px-section-head">
            <h2 id="px-lcd-reviews" className="px-section-title">
              Reviews
            </h2>
            {reviews.length > 0 && <span className="text-xs text-muted">Best rated first</span>}
          </div>
          {isOwner ? (
            <div className="soft-panel text-sm text-2">This is your listing — passengers&apos; reviews will appear below.</div>
          ) : mine ? (
            <>
              <div className="soft-panel px-reviewed">
                <CircleCheck size={20} className="text-success" />
                <span className="text-sm text-2">You rated this driver {mine.rating}/5. Thanks for helping other passengers!</span>
              </div>
              <ReviewForm key={mine.id} isUpdate initialRating={mine.rating} initialComment={mine.comment || ''} onSubmit={submitReview} />
            </>
          ) : car.canRate || !user ? (
            <ReviewForm title="Rate this driver" submitLabel="Submit rating" onSubmit={submitReview} />
          ) : (
            <div className="soft-panel text-sm text-2">Call this driver from GO-GO Ride for a ride, and you can rate them after your trip. The app will ask you.</div>
          )}
          <div className="divider" />
          <ReviewList reviews={reviews} emptyMessage="No one has reviewed this driver yet." />
        </section>
      </div>

      <BookingModal open={bookOpen} onClose={() => setBookOpen(false)} type="LOCAL_CAR" car={car} />
      {reportOpen && <ReportModal kind="VEHICLE" id={car.id} title="Report this listing" onClose={() => setReportOpen(false)} />}
    </div>
  )
}
