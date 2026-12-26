import { Link } from 'react-router-dom'
import { BusFront, CalendarDays, ChevronRight, Clock, Clock3, IndianRupee, Info, Route as RouteIcon, Star, Timer, CircleX } from 'lucide-react'
import { Button } from '../ui/Button'
import { busTitle, formatDateLong, formatMinutes } from '../../utils/format'
import { ratingText } from './helpers'
import './passenger-ui.css'

/** URL of the bus details page for a search result, carrying the stop pair and date. */
export function busDetailsUrl(bus, date) {
  const q = new URLSearchParams()
  if (date) q.set('date', date)
  if (bus?.from?.id) q.set('from', bus.from.id)
  if (bus?.to?.id) q.set('to', bus.to.id)
  const s = q.toString()
  return `/bus/${bus.id}${s ? `?${s}` : ''}`
}

/**
 * One bus on the Search Results screen (design 05): name, its route, the three
 * times and View Details. Not-running buses are greyed with the reason
 * and Change Date / View Other Buses actions. `showNumber` adds the bus number, for a search by number.
 */
export function BusResultCard({ bus, date, showNumber = false, onChangeDate, onViewOthers }) {
  const running = bus.isRunning !== false
  const url = busDetailsUrl(bus, date)
  const count = bus.rating?.count ?? 0
  const avg = bus.rating?.average ?? 0
  // Some buses are listed before anyone knows their times (owner, 2026-12-26).
  const untimed = bus.departureTime == null

  return (
    <article className={`card px-result ${running ? '' : 'is-off'}`} aria-label={`${busTitle(bus)} ${bus.routeName || ''}`}>
      <div className="px-result-top">
        <span className="px-result-icon" aria-hidden="true">
          <BusFront size={18} />
        </span>
        <Link to={url} className="px-result-title">
          <span className="px-result-badge">{busTitle(bus)}</span>
          {showNumber && bus.busNumber && bus.busName && <span className="px-result-number">{bus.busNumber}</span>}
          {/* No "Your trip" chip here (owner, 2026-12-11: too tall on a phone); the search above already shows it. */}
          {bus.routeName && (
            <span className="px-result-route" title="Bus route">
              <RouteIcon size={12} aria-hidden="true" />
              <span>{bus.routeName}</span>
            </span>
          )}
        </Link>
        {running ? (
          <div className="px-result-rating" aria-label={count ? `Rated ${avg.toFixed(1)} from ${count} reviews` : 'No ratings yet'}>
            <span className="px-result-rating-value">
              <Star size={13} color="#f59e0b" fill="#f59e0b" /> {ratingText(avg, count)}
            </span>
            {count > 0 && <span className="px-result-rating-count">({count})</span>}
            {/* Here, not beside the times: that line holds three times and View Details on a phone. */}
            {bus.fare != null && (
              <span className="px-result-fare" aria-label={`Fare ${bus.fare} rupees`}>
                <IndianRupee size={13} /> {Number(bus.fare).toLocaleString('en-IN')}
              </span>
            )}
          </div>
        ) : (
          <div className="px-off-flag">
            <span className="px-pill-danger">
              <CircleX size={14} /> Not Running
            </span>
            <span className="text-xs text-muted">No service on this date</span>
          </div>
        )}
      </div>

      {/* The three times and View Details on one line (owner, 2026-12-11: no "Next" chip). */}
      <div className="px-result-row">
        {untimed ? (
          <div className="px-result-untimed">
            <Clock size={14} aria-hidden="true" /> Time not known
          </div>
        ) : (
        <div className="px-result-stats">
          <div className="px-stat">
            <span className="px-stat-value">
              <Clock size={13} color="var(--primary)" /> {bus.departureTime12h}
            </span>
            <span className="px-stat-label">Approx. Departure</span>
          </div>
          <div className="px-stat">
            <span className="px-stat-value">
              <Clock3 size={13} color="var(--accent)" /> {bus.arrivalTime12h}
            </span>
            <span className="px-stat-label">Approx. Arrival</span>
          </div>
          <div className="px-stat">
            <span className="px-stat-value">
              <Timer size={13} color="var(--success)" /> {bus.durationLabel || formatMinutes(bus.durationMinutes)}
            </span>
            <span className="px-stat-label">Approx. Duration</span>
          </div>
        </div>
        )}
        {running && (
          <Button to={url} size="sm" className="px-result-go" iconRight={<ChevronRight size={14} />}>
            View Details
          </Button>
        )}
      </div>

      {!running && (
        <>
          <div className="alert alert-danger" role="note">
            <Info size={18} />
            <div>
              This bus is not running on {formatDateLong(date)}.{' '}
              {bus.notRunningReason ? `${bus.notRunningReason}.`.replace(/\.\.$/, '.') : 'Please select another date or choose a different bus.'}
            </div>
          </div>
          <div className="px-off-actions">
            <Button variant="outline" icon={<CalendarDays size={17} />} onClick={onChangeDate}>
              Change Date
            </Button>
            <Button variant="outline" icon={<BusFront size={17} />} onClick={onViewOthers} style={{ borderColor: 'var(--primary-500)' }}>
              View Other Buses
            </Button>
          </div>
        </>
      )}
    </article>
  )
}

export default BusResultCard
