import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  BellRing,
  CalendarDays,
  CalendarX,
  ChevronRight,
  CircleCheck,
  Clock,
  Gauge,
  Landmark,
  Navigation,
  Phone,
  Share2,
  ShieldAlert,
  Snowflake,
  Star,
} from 'lucide-react'
import { Button, ErrorState, Modal, PageHeader, Skeleton, Spinner, StarRating, useToast } from '../../components/ui'
import {
  FavoriteButton,
  ReviewForm,
  ReviewList,
  RouteTimeline,
  openPicker,
  ratingText,
  safeDate,
  shareLink,
  timelineFromTimetable,
  useRequireLogin,
  withBusPosition,
} from '../../components/passenger'
import { busService, trackingService } from '../../services'
import { assetUrl } from '../../api/client'
import { useAsync } from '../../hooks/useAsync'
import { useNow } from '../../hooks/useInterval'
import { useAuth } from '../../context/AuthContext'
import { LABELS, busBadge, formatContact, formatDate, formatDateLong, label, relativeDayLabel, splitDays, to12h, todayISO } from '../../utils/format'
import busSideImg from '../../assets/brand/bus-side.jpg'
import './passenger.css'

const ALL_DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']

function routeNameOf(bus) {
  if (bus?.route?.name) return bus.route.name
  const tt = bus?.timetable ?? []
  if (tt.length > 1) return `${tt[0].stop?.name} - ${tt[tt.length - 1].stop?.name}`
  return bus?.busName || 'Bus route'
}

export default function BusDetails() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const requireLogin = useRequireLogin()
  const [reviewsOpen, setReviewsOpen] = useState(false)
  const [viaOpen, setViaOpen] = useState(false)

  const date = safeDate(params.get('date'))
  const fromId = params.get('from') || ''
  const toId = params.get('to') || ''

  const q = useAsync(() => busService.get(id, date, { from: fromId, to: toId }), [id, date, fromId, toId])
  const bus = q.data
  // Moves the "where is the bus" marks along while the page is open.
  const now = useNow(30_000)

  const trip = useMemo(() => {
    const p = new URLSearchParams({ date })
    if (fromId) p.set('from', fromId)
    if (toId) p.set('to', toId)
    return p.toString()
  }, [date, fromId, toId])

  const setDate = (iso) => {
    const next = new URLSearchParams(params)
    next.set('date', safeDate(iso))
    setParams(next, { replace: true })
  }

  const share = async () => {
    try {
      const result = await shareLink({
        title: `${busBadge(bus)} · ${routeNameOf(bus)} | GO-GO Ride`,
        text: `Bus ${busBadge(bus)} (${routeNameOf(bus)}) - timings, fare and stops on GO-GO Ride`,
        url: window.location.href,
      })
      if (result === 'copied') toast.success('Link copied - paste it anywhere to share.')
    } catch (err) {
      toast.error(err)
    }
  }

  const goAlarm = () => {
    if (!requireLogin()) return
    navigate(`/bus/${id}/alarm?${trip}`)
  }

  if (q.loading && !bus) return <BusDetailsSkeleton />
  if (q.error && !bus) {
    return (
      <div className="px-page px-narrow">
        <PageHeader title="Bus Details" />
        <ErrorState error={q.error} title={q.error.status === 404 ? 'Bus not found' : undefined} onRetry={q.error.status === 404 ? undefined : () => q.reload()} />
        {q.error.status === 404 && (
          <div className="center">
            <Button to="/search" variant="outline">
              Search buses
            </Button>
          </div>
        )}
      </div>
    )
  }

  const timetable = bus.timetable ?? []
  const first = timetable[0]
  const last = timetable[timetable.length - 1]
  const untimed = Boolean(first) && !first.departureTime
  const boarding = timetable.find((t) => (t.stop?.id ?? t.stopId) === fromId)
  const dropping = timetable.find((t) => (t.stop?.id ?? t.stopId) === toId)
  const availability = bus.availability ?? { isRunning: true }
  const running = availability.isRunning !== false
  // Where the bus should be now, from the timetable (no GPS); only for today's date.
  const live = date === todayISO() ? trackingService.estimate(bus, { now, isRunning: running }) : null
  const items = withBusPosition(timelineFromTimetable(timetable, fromId, toId), live)
  const days = splitDays(bus.serviceDays)
  const daily = ALL_DAYS.every((d) => days.includes(d))
  const upcoming = (bus.exceptions ?? []).filter((e) => String(e.date).slice(0, 10) >= todayISO())
  const photo = assetUrl(bus.imageUrl) || busSideImg
  const contactDigits = String(bus.contactNumber || '').replace(/\D/g, '')

  const via = timetable.slice(1, -1).map((t) => t.stop?.name).filter(Boolean)

  return (
    <div className="px-page px-bus px-wide">
      <PageHeader
        title="Bus Details"
        actions={
          <div className="row" style={{ '--gap': '0px' }}>
            <FavoriteButton itemType="BUS" itemId={bus.id} />
            <button type="button" className="icon-btn" onClick={share} aria-label="Share this bus" title="Share">
              <Share2 size={21} />
            </button>
          </div>
        }
      />

      {bus.status && bus.status !== 'APPROVED' && (
        <div className="alert alert-warning" role="note" style={{ marginBottom: 14 }}>
          <ShieldAlert size={18} />
          <span>
            This bus is <strong>{label('busStatus', bus.status)}</strong>. Passengers will see it once an admin approves it.
            {bus.rejectionReason ? ` Reason: ${bus.rejectionReason}` : ''}
          </span>
        </div>
      )}

      <div className="px-bus-layout">
        <div className="px-bus-col">
          {/* hero */}
          <section className="px-bus-hero px-o1">
            <div className="px-bus-hero-text">
              <span className="px-bus-badge">{bus.busName || busBadge(bus)}</span>
              <h1>{routeNameOf(bus)}</h1>
              {/* The registration number like a number plate; nothing when the bus has none (owner, 2026-12-06). */}
              {bus.busNumber && bus.busNumber !== bus.busName && <span className="px-bus-plate">{bus.busNumber}</span>}
            </div>
            <img src={photo} alt={`${busBadge(bus)} bus`} className="px-bus-hero-img" />
            <div className="px-chip-row px-bus-chips">
              <span className="px-type-chip">
                <Snowflake size={16} /> {label('busType', bus.type)}
              </span>
              <span className="px-type-chip accent">
                <Gauge size={16} /> {label('busCategory', bus.category)}
              </span>
              {bus.operator && (
                <span className="px-type-chip green">
                  <Landmark size={16} /> {bus.operator}
                </span>
              )}
            </div>
          </section>

          {/* contact + alarm */}
          <section className="card px-cr px-o3">
            <div className="px-cr-cell">
              {/* The icon calls too, not only the number. */}
              {bus.contactNumber ? (
                <a href={`tel:${contactDigits}`} className="px-cr-icon" aria-label={`Call ${formatContact(bus.contactNumber)}`}>
                  <Phone size={24} />
                </a>
              ) : (
                <span className="px-cr-icon">
                  <Phone size={24} />
                </span>
              )}
              <div className="px-cr-text">
                <span className="text-sm text-muted">Contact for Booking</span>
                {bus.contactNumber ? (
                  <a href={`tel:${contactDigits}`} className="px-cr-phone">
                    {formatContact(bus.contactNumber)}
                  </a>
                ) : (
                  <span className="fw-600 text-muted">Not provided</span>
                )}
                {(bus.contactStart || bus.contactEnd) && (
                  <span className="text-sm text-muted">
                    {to12h(bus.contactStart)} - {to12h(bus.contactEnd)}
                  </span>
                )}
              </div>
            </div>
            <button type="button" className="px-cr-cell px-cr-rating px-cr-alarm" onClick={goAlarm} aria-label="Add an alarm for this bus">
              <span className="px-cr-icon px-alarm-bell">
                <BellRing size={24} />
              </span>
              <div className="px-cr-text">
                <span className="px-cr-value">+ Add Alarm</span>
                <span className="text-sm text-muted" lang="bn">
                  এখন যাত্রা হবে নিশ্চিন্তে 😀
                </span>
              </div>
              <ChevronRight size={22} className="px-cr-chev" />
            </button>
          </section>

          {/* timeline */}
          <section className="card px-card-pad px-o5" aria-labelledby="px-tt-title">
            <div className="px-section-head" style={{ marginBottom: 6 }}>
              <h2 id="px-tt-title" className="px-section-title">
                Stops &amp; Timings
              </h2>
              <span className="text-xs text-muted">{timetable.length} stops</span>
            </div>
            {untimed && (
              <div className="alert alert-warning" role="note" style={{ marginBottom: 12 }}>
                <Clock size={18} />
                <span>The times of this bus are not known yet. Please ask at the bus stop before you travel.</span>
              </div>
            )}
            {first && last && !untimed && (
              <p className="px-journey">
                <span>
                  {first.departureTime12h} <ArrowRight size={14} /> {last.arrivalTime12h}
                </span>
                {bus.journey?.durationLabel && <span>· {bus.journey.durationLabel}</span>}
                {bus.journey?.totalDistanceKm != null && <span>· {Number(bus.journey.totalDistanceKm).toFixed(1)} km</span>}
              </p>
            )}
            {boarding && dropping && (boarding.sequence ?? 0) < (dropping.sequence ?? 0) && (
              <div className="px-mytrip">
                <span className="text-xs fw-600 text-accent">YOUR TRIP</span>
                <span className="fw-600 text-sm">
                  {boarding.stop?.name} {!untimed && boarding.departureTime12h} <ArrowRight size={13} /> {dropping.stop?.name} {!untimed && dropping.arrivalTime12h}
                </span>
              </div>
            )}
            {live && <BusNow est={live} />}
            {items.length ? (
              <RouteTimeline items={items} label={`Stops for ${busBadge(bus)}`} />
            ) : (
              <p className="text-sm text-muted">The timetable for this bus has not been published yet.</p>
            )}
          </section>

          {/* every stop on the way, in one line like the board on the bus */}
          {via.length > 0 && (
            <section className="card px-via px-o6" aria-label="Via">
              <p className={viaOpen ? '' : 'px-via-clamp'}>
                <span className="px-via-label" lang="bn">
                  ভায়া :-
                </span>{' '}
                {via.join(', ')}
              </p>
              {/* About 4 lines on a phone; shorter lists show whole, without the button. */}
              {via.join(', ').length > 170 && (
                <button type="button" className="link-btn px-via-more" onClick={() => setViaOpen((o) => !o)}>
                  {viaOpen ? 'Show less' : 'Show all'}
                </button>
              )}
            </section>
          )}

          <section className="card px-cr px-o7">
            <button type="button" className="px-cr-cell px-cr-rating" onClick={() => setReviewsOpen(true)} aria-label={`User rating ${ratingText(bus.ratingAvg, bus.ratingCount)}, view reviews`}>
              <span className="px-cr-icon">
                <Star size={24} fill="currentColor" />
              </span>
              <div className="px-cr-text">
                <span className="text-sm text-muted">User Rating</span>
                <span className="px-cr-value">{ratingText(bus.ratingAvg, bus.ratingCount)}</span>
                <StarRating value={bus.ratingAvg || 0} size={15} />
                <span className="text-xs text-muted">({bus.ratingCount || 0} Reviews)</span>
              </div>
              <ChevronRight size={22} className="px-cr-chev" />
            </button>
          </section>
        </div>

        <aside className="px-bus-col px-bus-aside">
          {/* availability */}
          <section className={`px-avail ${running ? 'is-ok' : 'is-off'} px-o4 px-d1`} aria-live="polite">
            <span className="px-avail-icon">{running ? <CircleCheck size={22} /> : <CalendarX size={22} />}</span>
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="fw-600">
                {running ? 'Running' : 'Not running'} on {formatDateLong(date)}
                {q.loading && <Spinner size={13} className="px-inline-spin" />}
              </div>
              {!running && availability.reason && <div className="text-sm">{availability.reason}</div>}
              <div className="text-xs px-avail-days">
                {daily ? 'Runs every day' : days.length ? `Runs on ${days.map((d) => LABELS.day[d] || d).join(' · ')}` : 'Service days not published'}
              </div>
            </div>
            <label className="px-date-chip">
              <CalendarDays size={16} />
              <span>{relativeDayLabel(date)}</span>
              <input
                type="date"
                className="px-overlay-input"
                min={todayISO()}
                value={date}
                onChange={(e) => e.target.value && setDate(e.target.value)}
                onClick={(e) => openPicker(e.currentTarget)}
                aria-label="Change date"
              />
            </label>
          </section>
          {upcoming.length > 0 && (
            <div className="alert alert-warning px-o4 px-d1" role="note">
              <CalendarX size={18} />
              <div>
                <div className="fw-600">Upcoming non-operating dates</div>
                <ul className="px-exc-list">
                  {upcoming.slice(0, 5).map((e) => (
                    <li key={e.id}>
                      Not running on {formatDate(e.date)}
                      {e.reason ? ` – ${e.reason}` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* primary action (sticky bar on phones). Seat booking is off for now (owner, 2026-11-28). */}
          <div className="px-bus-actions px-bus-actions-one px-o8 px-d2">
            <Button icon={<Navigation size={18} />} onClick={() => navigate(`/bus/${id}/track?${trip}`)}>
              Track Live
            </Button>
          </div>

        </aside>
      </div>

      <ReviewsModal open={reviewsOpen} onClose={() => setReviewsOpen(false)} bus={bus} onRated={() => q.reload({ silent: true })} />
    </div>
  )
}

/** One line over the stops: green while the bus is on the road, red when it isn't (owner, 2026-12-10). */
function BusNow({ est }) {
  if (est.status === 'NO_DATA') return null
  const onRoad = est.status === 'AT_STOP' || est.status === 'MOVING'
  const next = est.nextIndex != null ? est.stops[est.nextIndex] : null
  const title = onRoad
    ? 'Bus is on the road now'
    : est.status === 'NOT_STARTED'
      ? 'Not started yet'
      : est.status === 'COMPLETED'
        ? "Today's trip has finished"
        : 'Not running today'
  let sub = est.status === 'NOT_RUNNING' ? '' : est.label
  if (est.status === 'MOVING' && next && est.minutesToNext != null) sub += ` · ${next.name} in ${est.minutesToNext} min`
  return (
    <div className={`px-busnow ${onRoad ? 'is-on' : 'is-off'}`} role="status">
      <span className="px-busnow-dot" aria-hidden="true" />
      <div style={{ minWidth: 0 }}>
        <div className="fw-600">{title}</div>
        <div className="text-xs">{sub ? `${sub} · ` : ''}Estimated from the timetable</div>
      </div>
    </div>
  )
}

function ReviewsModal({ open, onClose, bus, onRated }) {
  const { user } = useAuth()
  const toast = useToast()
  const [state, setState] = useState({ items: [], meta: null, loading: false, error: null })

  const load = useCallback(
    async (page) => {
      setState((s) => ({ ...s, loading: true, error: null }))
      try {
        const { data, meta } = await busService.reviews(bus.id, { page, limit: 10 })
        setState((s) => ({ items: page === 1 ? data : [...s.items, ...data], meta, loading: false, error: null }))
      } catch (error) {
        setState((s) => ({ ...s, loading: false, error }))
      }
    },
    [bus?.id],
  )

  useEffect(() => {
    if (open) load(1)
  }, [open, load])

  const meta = state.meta
  const mine = meta?.myReview ?? (user ? state.items.find((r) => r.user?.id === user.id) : null)
  // Ratings come after a ride: an alarm or Track Live for this bus (the server says when).
  const canRate = !user || Boolean(mine) || Boolean(meta?.canRate)
  const hasMore = meta && meta.page < meta.totalPages

  const submit = async (rating, comment) => {
    try {
      await busService.review(bus.id, rating, comment)
      toast.success(mine ? 'Your review has been updated.' : 'Thanks for rating this bus!')
      load(1)
      onRated?.()
    } catch (err) {
      toast.error(err)
      throw err
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Ratings & Reviews" subtitle={`${busBadge(bus)} · ${routeNameOf(bus)}`} size="md">
      <div className="stack" style={{ '--gap': '16px' }}>
        <div className="px-rating-summary">
          <span className="px-rating-big">{ratingText(bus.ratingAvg, bus.ratingCount)}</span>
          <div className="stack" style={{ '--gap': '2px' }}>
            <StarRating value={bus.ratingAvg || 0} size={18} />
            <span className="text-sm text-muted">Based on {bus.ratingCount || 0} ratings</span>
          </div>
        </div>
        {canRate ? (
          <ReviewForm
            key={mine?.id || 'new'}
            initialRating={mine?.rating || 0}
            initialComment={mine?.comment || ''}
            isUpdate={Boolean(mine)}
            title="Rate this bus"
            onSubmit={submit}
          />
        ) : (
          meta && (
            <div className="soft-panel text-sm text-2">
              You can rate this bus after your ride. Set an alarm or open Track Live for your trip, and GO-GO Ride will ask you when you arrive.
            </div>
          )
        )}
        <div className="divider" />
        <div>
          <div className="px-section-head">
            <h4>What passengers say</h4>
            {meta?.total > 0 && <span className="text-xs text-muted">{meta.total} reviews · best rated first</span>}
          </div>
          {state.loading && !state.items.length ? (
            <div className="stack" style={{ marginTop: 12 }}>
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} height={64} radius={10} />
              ))}
            </div>
          ) : state.error && !state.items.length ? (
            <ErrorState compact error={state.error} onRetry={() => load(1)} />
          ) : (
            <ReviewList reviews={state.items} emptyMessage="No written reviews yet. Be the first to share your experience." />
          )}
          {hasMore && (
            <div className="center" style={{ marginTop: 8 }}>
              <Button variant="outline" size="sm" loading={state.loading} onClick={() => load(meta.page + 1)}>
                Load more reviews
              </Button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}

function BusDetailsSkeleton() {
  return (
    <div className="px-page px-wide" aria-busy="true" aria-label="Loading bus details">
      <PageHeader title="Bus Details" />
      <div className="px-bus-layout">
        <div className="stack" style={{ '--gap': '16px' }}>
          <div className="row-between" style={{ alignItems: 'flex-start' }}>
            <div className="stack" style={{ '--gap': '10px', flex: 1 }}>
              <Skeleton width={96} height={52} radius={12} />
              <Skeleton width="70%" height={26} />
              <div className="row">
                <Skeleton width={80} height={28} radius={8} />
                <Skeleton width={80} height={28} radius={8} />
                <Skeleton width={70} height={28} radius={8} />
              </div>
            </div>
            <Skeleton width="38%" height={110} radius={14} />
          </div>
          <Skeleton height={150} radius={14} />
          <Skeleton height={120} radius={14} />
          <Skeleton height={280} radius={14} />
        </div>
        <div className="stack hide-mobile" style={{ '--gap': '16px' }}>
          <Skeleton height={90} radius={14} />
          <Skeleton height={60} radius={14} />
          <Skeleton height={70} radius={14} />
        </div>
      </div>
    </div>
  )
}

