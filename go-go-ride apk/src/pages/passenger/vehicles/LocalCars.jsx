import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CarFront, Check, Landmark, MapPin, Mic, PencilLine, Search } from 'lucide-react'
import { Button, EmptyState, ErrorState, PageHeader, Pagination, Skeleton, Spinner, useToast } from '../../../components/ui'
import { LOCAL_VEHICLE_TYPES, LocalCarCard, LocalVehicleTypes, RateRideCard, WB_DISTRICTS } from '../../../components/passenger'
import { localCarService, stopService } from '../../../services'
import { usePagedQuery } from '../../../hooks/usePagedQuery'
import { useAuth } from '../../../context/AuthContext'
import { listenOnce } from '../../../native/device'
import { label } from '../../../utils/format'
import '../passenger.css'

const BOOK_TITLE = { TOTO_AUTO: 'Book my TOTO', CAR: 'Book my CAR', TOURIST_BUS: 'Book my TOURIST BUS' }
// What drivers of each type list (CarFormModal): Toto/Auto places and PIN codes, Car localities,
// bus stops or districts, Tourist Bus districts.
const SEARCH_HINT = {
  TOTO_AUTO: 'Enter Area Name or Driver Name',
  CAR: 'Enter Locality, Bus Stop or District',
  TOURIST_BUS: 'Enter Place or Driver Name',
}

// Voice uses the language picked at the microphone on Home (remembered on the phone).
const VOICE_KEY = 'gogo.voiceLang'
const VOICE_PROMPT = {
  'en-IN': 'Say an area, driver name or PIN code',
  'hi-IN': 'इलाका, ड्राइवर का नाम या पिन कोड बोलिए',
  'bn-IN': 'এলাকা, ড্রাইভারের নাম বা পিন কোড বলুন',
}

/** "Ghatal 7 2 1 2 1 2" / "ঘাটাল ৭২১২১২" -> { words: 'Ghatal' / 'ঘাটাল', pin: '721212' } */
function splitHeard(text) {
  const t = String(text)
    .replace(/[\u09E6-\u09EF]/g, (d) => String(d.charCodeAt(0) - 0x09e6))
    .replace(/[\u0966-\u096F]/g, (d) => String(d.charCodeAt(0) - 0x0966))
  const digits = t.replace(/\D/g, '')
  const pin = /^[1-9]\d{2,}$/.test(digits) ? digits.slice(0, 6) : ''
  const words = t
    .replace(/\d/g, ' ')
    .replace(/\b(pin ?code|pin|code)\b/gi, ' ')
    .replace(/পিন ?কোড|पिन ?कोड/gu, ' ')
    .replace(/[।.,!?]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return { words, pin }
}

/** The sign-up card for drivers of the open type (owner's design, 2026-12-11). */
function BookMyVehicle({ type, signedIn }) {
  const kind = LOCAL_VEHICLE_TYPES.find((t) => t.value === type)
  const add = `/driver/cars?add=${type}`
  // Someone new signs up as a driver first; either way they land on the form with this type picked.
  const to = signedIn ? add : `/register?role=DRIVER&next=${encodeURIComponent(add)}`
  return (
    <section className="px-lvb" aria-label={BOOK_TITLE[type]}>
      <div className="px-lvb-row">
        <span className="px-lvb-pic" aria-hidden="true">
          {kind?.emoji}
        </span>
        <div className="px-lvb-text">
          <div className="px-lvb-head">
            <h2 className="px-lvb-title">{BOOK_TITLE[type]}</h2>
            <span className="px-lvb-free">
              <Check size={10} strokeWidth={3.5} /> Free Service
            </span>
          </div>
          <p className="px-lvb-line" lang="bn">
            অচেনা যাত্রীরাও ফোন করে বুকিং করবে সরাসরি
          </p>
        </div>
      </div>
      <Button to={to} block className="px-lvb-btn" icon={<PencilLine size={15} />}>
        REGISTER NOW
      </Button>
    </section>
  )
}

export default function LocalCars() {
  const { user } = useAuth()
  const toast = useToast()
  const [params] = useSearchParams()
  const asked = params.get('type')
  const type = LOCAL_VEHICLE_TYPES.some((t) => t.value === asked) ? asked : 'TOTO_AUTO'
  const typeName = label('localVehicleType', type)
  const isBus = type === 'TOURIST_BUS'
  const list = usePagedQuery(localCarService.list, { limit: 12, initialFilters: { vehicleType: type, pinCode: '', district: '' } })
  const { setFilter } = list
  const shownType = list.filters.vehicleType
  const [words, setWords] = useState('')
  const [pin, setPin] = useState('')
  const [district, setDistrict] = useState('')
  const [listening, setListening] = useState(false)
  const filtered = Boolean(list.search || list.filters.pinCode || list.filters.district)
  const total = list.meta?.total
  const nearby = list.meta?.pinNearby

  // The category lives in the URL (?type=), so the back button works. Tourist Bus is searched by
  // district, the others by PIN code.
  useEffect(() => {
    if (shownType === type) return
    setFilter('vehicleType', type)
    setFilter('pinCode', type === 'TOURIST_BUS' ? '' : pin)
    setFilter('district', type === 'TOURIST_BUS' ? district : '')
  }, [type, shownType, setFilter, pin, district])

  const runSearch = (w, p, d = district) => {
    list.setSearch(w.trim())
    setFilter('pinCode', isBus ? '' : p)
    setFilter('district', isBus ? d : '')
  }

  const search = (e) => {
    e.preventDefault()
    runSearch(words, pin)
  }

  // Voice fills the area and PIN boxes and searches. Bengali or Hindi place names are matched to a
  // stop's English name by the server (the same matcher as voice search on Home).
  const listen = async () => {
    if (listening) return
    setListening(true)
    try {
      const saved = localStorage.getItem(VOICE_KEY)
      const lang = VOICE_PROMPT[saved] ? saved : 'en-IN'
      const heard = await listenOnce(lang, VOICE_PROMPT[lang])
      if (!heard.length) {
        toast.info("Didn't catch that. Tap the microphone and say an area, a driver's name or a PIN code.")
        return
      }
      const { words: said, pin: saidPin } = splitHeard(heard[0])
      let area = said
      // Hindi (Devanagari) or Bengali letters
      if (/[\u0900-\u09FF]/u.test(said)) {
        const r = await stopService.voiceTrip(heard.map((h) => splitHeard(h).words).filter(Boolean))
        if (r.to) area = r.to.name
        else if (!saidPin) {
          setWords(said)
          toast.info(`Heard "${said}", but no area matched. Try again in English or type it.`)
          return
        }
      }
      setWords(area)
      setPin(saidPin)
      runSearch(area, saidPin)
    } catch (err) {
      toast.error(err)
    } finally {
      setListening(false)
    }
  }

  const clearSearch = () => {
    setWords('')
    setPin('')
    setDistrict('')
    list.setSearch('')
    setFilter('pinCode', '')
    setFilter('district', '')
  }

  return (
    <div className="px-page px-wide">
      <PageHeader title="Local Vehicle" subtitle="Call local drivers directly" />

      <div className="px-lv-page-types">
        <LocalVehicleTypes active={type} replace />
      </div>

      <RateRideCard kind="LOCAL_VEHICLE" style={{ marginBottom: 8 }} />

      <BookMyVehicle type={type} signedIn={Boolean(user)} />

      <form className="card px-lc-find" onSubmit={search} role="search">
        <div className="input-wrap has-icon has-suffix">
          <span className="input-icon">
            <Search size={16} />
          </span>
          <input
            className="input"
            type="search"
            value={words}
            onChange={(e) => setWords(e.target.value)}
            placeholder={SEARCH_HINT[type]}
            aria-label="Area name or driver name"
            enterKeyHint="search"
          />
          <span className="input-suffix">
            <button
              type="button"
              className={`px-lc-mic ${listening ? 'is-listening' : ''}`}
              onClick={listen}
              aria-label={listening ? 'Listening' : 'Search by voice'}
            >
              {listening ? <Spinner size={15} /> : <Mic size={16} />}
            </button>
          </span>
        </div>
        <div className="px-lc-find-row">
          {isBus ? (
            <div className="input-wrap has-icon">
              <span className="input-icon">
                <Landmark size={16} />
              </span>
              <select
                className="input select"
                value={district}
                onChange={(e) => {
                  setDistrict(e.target.value)
                  runSearch(words, '', e.target.value)
                }}
                aria-label="District"
              >
                <option value="">All districts</option>
                {WB_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="input-wrap has-icon">
              <span className="input-icon">
                <MapPin size={16} />
              </span>
              <input
                className="input"
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter PIN Code"
                aria-label="PIN code"
                enterKeyHint="search"
              />
            </div>
          )}
          <Button type="submit" variant="danger" className="px-lc-go" icon={<Search size={16} />}>
            Search
          </Button>
        </div>
      </form>

      {nearby && list.rows.length > 0 && (
        <p className="px-lc-nearby" role="status">
          No {typeName} in PIN {list.filters.pinCode} yet. Showing drivers in nearby PIN codes ({nearby}…).
        </p>
      )}

      {total != null && list.rows.length > 0 && (
        <p className="text-sm text-muted" style={{ margin: '0 2px 10px' }}>
          {total} {typeName} driver{total === 1 ? '' : 's'} {filtered ? (total === 1 ? 'matches your search' : 'match your search') : 'available'}
        </p>
      )}

      {list.loading && !list.rows.length ? (
        <div className="px-lc-grid" aria-busy="true">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} height={176} radius={14} />
          ))}
        </div>
      ) : list.error && !list.rows.length ? (
        <ErrorState error={list.error} onRetry={list.reload} />
      ) : !list.rows.length ? (
        <EmptyState
          icon={<CarFront size={26} />}
          title={filtered ? 'No drivers match your search' : `No ${typeName} listed yet`}
          message={filtered ? 'Try a nearby area or another PIN code.' : 'Local drivers will appear here once they list their vehicles.'}
          action={
            filtered ? (
              <Button variant="outline" size="sm" onClick={clearSearch}>
                Clear search
              </Button>
            ) : null
          }
        />
      ) : (
        <>
          <div className={`px-lc-grid ${list.loading ? 'is-refreshing' : ''}`}>
            {list.rows.map((car) => (
              <LocalCarCard key={car.id} car={car} showDetails showCar />
            ))}
          </div>
          <Pagination
            meta={list.meta}
            onChange={(p) => {
              list.setPage(p)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            noun="drivers"
          />
        </>
      )}
    </div>
  )
}
