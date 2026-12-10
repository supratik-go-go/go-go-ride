import { useEffect, useMemo, useState } from 'react'
import { Camera, CarFront, Clock, Hash, Landmark, MapPin, MapPinned, Phone, UserRound, X } from 'lucide-react'
import { assetUrl } from '../../api/client'
import { localCarService, stopService } from '../../services'
import { useAuth } from '../../context/AuthContext'
import { LOCAL_VEHICLE_TYPES, WB_DISTRICTS } from '../passenger/helpers'
import { Button, Input, Modal, useToast } from '../ui'
import { isValidPhone } from '../../utils/format'
import { IMAGE_ACCEPT, cleanMessage, serverFieldErrors, validateUpload } from './ownerUtils'
import { TagInput } from './TagInput'
import '../../pages/owner/owner.css'

const MAX_PHOTOS = 4
const PIN_CODE = /^[1-9]\d{5}$/

// Where each type works (owner, 2026-12-11): Toto/Auto by places and PIN codes, Car by localities,
// bus stops or districts (PIN codes too if they like), Tourist Bus by district.
const AREAS = {
  TOTO_AUTO: { main: 'Main stand or area', mainHint: 'e.g. Ghatal Bus Stand', places: 'Places you serve', pins: true },
  CAR: { main: 'Main area', mainHint: 'e.g. Howrah Station', places: 'Localities or bus stops you serve', districts: true, pins: true },
  TOURIST_BUS: { main: 'Office or pickup point', mainHint: 'e.g. Esplanade', districts: true },
}

const blank = (user, vehicleType, forSomeoneElse) => ({
  driverName: forSomeoneElse ? '' : user?.name || '',
  phone: forSomeoneElse ? '' : user?.phone || '',
  area: '',
  places: [],
  districts: [],
  pinCodes: [],
  vehicleType: vehicleType || 'CAR',
  carModel: '',
  carNumber: '',
  availableFrom: '06:00',
  availableTo: '22:00',
  status: 'ACTIVE',
})

// Bus stop names that contain what was typed (the stop search also matches a stop's area).
const stopNames = (text) =>
  stopService.search(text, 10).then((stops) => stops.map((s) => s.name).filter((n) => n.toLowerCase().includes(text.toLowerCase())))

/** A photo picked on the phone, shown until it is uploaded. */
function NewPhoto({ file }) {
  const url = useMemo(() => URL.createObjectURL(file), [file])
  useEffect(() => () => URL.revokeObjectURL(url), [url])
  return <img src={url} alt="New vehicle photo" />
}

/**
 * Add / edit a local vehicle listing: where the driver works (by type) and up to 4 photos, uploaded
 * after saving. `vehicleType` picks the type of a new listing (Local Vehicle's "Book my ..." card);
 * `forSomeoneElse` (admin Add Driver) leaves the name and number empty.
 */
export function CarFormModal({ open, car, vehicleType, forSomeoneElse = false, onClose, onSaved }) {
  const { user } = useAuth()
  const toast = useToast()
  const editing = Boolean(car)
  const [form, setForm] = useState(blank(user, vehicleType, forSomeoneElse))
  const [kept, setKept] = useState([]) // photos already saved: { id, url }
  const [added, setAdded] = useState([]) // File[] waiting to upload
  const [photoError, setPhotoError] = useState(null)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [inputKey, setInputKey] = useState(0)

  useEffect(() => {
    if (!open) return
    setForm(
      car
        ? {
            driverName: car.driverName || '',
            phone: car.phone || '',
            area: car.area || '',
            places: car.places || [],
            districts: car.districts || [],
            pinCodes: car.pinCodes || [],
            vehicleType: car.vehicleType || 'CAR',
            carModel: car.carModel || '',
            carNumber: car.carNumber || '',
            availableFrom: car.availableFrom || '06:00',
            availableTo: car.availableTo || '22:00',
            status: car.status || 'ACTIVE',
          }
        : blank(user, vehicleType, forSomeoneElse),
    )
    setKept(car?.photos || (car?.photoUrl ? [{ id: null, url: car.photoUrl }] : []))
    setAdded([])
    setPhotoError(null)
    setErrors({})
    setInputKey((k) => k + 1)
  }, [open, car, user, vehicleType, forSomeoneElse])

  const set = (name, value) => {
    setForm((f) => ({ ...f, [name]: value }))
    setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e))
  }

  const areas = AREAS[form.vehicleType] || AREAS.CAR
  const photoCount = kept.length + added.length

  const validate = () => {
    const e = {}
    const name = form.driverName.trim()
    if (name.length < 2) e.driverName = 'Enter the driver’s name'
    else if (name.length > 80) e.driverName = 'Keep the name under 80 characters'
    if (!isValidPhone(form.phone)) e.phone = 'Enter a valid 10-digit mobile number'
    if (form.area.trim().length < 2) e.area = 'Enter where you usually wait for passengers'
    if (form.vehicleType === 'TOTO_AUTO' && !form.pinCodes.length) e.pinCodes = 'Add at least one PIN code, so passengers can find you'
    if (form.vehicleType === 'CAR' && !form.places.length && !form.districts.length) e.places = 'Add at least one locality, bus stop or district'
    if (form.vehicleType === 'TOURIST_BUS' && !form.districts.length) e.districts = 'Add at least one district'
    if (form.carModel.trim().length > 80) e.carModel = 'Keep the model under 80 characters'
    if (form.carNumber.trim().length > 20) e.carNumber = 'Vehicle number is too long'
    if (!form.availableFrom) e.availableFrom = 'Required'
    if (!form.availableTo) e.availableTo = 'Required'
    if (form.availableFrom && form.availableFrom === form.availableTo) e.availableTo = 'Must differ from the start time'
    return e
  }

  const pickPhotos = (e) => {
    const files = [...(e.target.files || [])]
    setInputKey((k) => k + 1)
    const room = MAX_PHOTOS - photoCount
    const good = []
    let problem = null
    for (const f of files) {
      const p = validateUpload(f, { imageOnly: true })
      if (p) problem = `${f.name}: ${p}`
      else good.push(f)
    }
    if (good.length > room) problem = `You can add up to ${MAX_PHOTOS} photos. The first ${room} were added.`
    setPhotoError(problem)
    setAdded((a) => [...a, ...good.slice(0, Math.max(0, room))])
  }

  const submit = async (e) => {
    e.preventDefault()
    const v = validate()
    setErrors(v)
    if (Object.keys(v).length) {
      toast.warning('Please check the highlighted fields.')
      return
    }
    const body = {
      driverName: form.driverName.trim(),
      phone: form.phone.replace(/\D/g, '').slice(-10),
      area: form.area.trim(),
      // Kinds this type doesn't use are emptied, so a changed type leaves nothing hidden behind.
      places: areas.places ? form.places : [],
      districts: areas.districts ? form.districts : [],
      pinCodes: areas.pins ? form.pinCodes : [],
      vehicleType: form.vehicleType,
      carModel: form.carModel.trim() || (editing ? null : undefined),
      carNumber: form.carNumber.trim().toUpperCase() || (editing ? null : undefined),
      availableFrom: form.availableFrom,
      availableTo: form.availableTo,
      status: form.status,
    }
    setBusy(true)
    let saved
    try {
      saved = editing ? await localCarService.update(car.id, body) : await localCarService.create(body)
    } catch (err) {
      const fe = serverFieldErrors(err)
      if (Object.keys(fe).length) setErrors(fe)
      toast.error(err)
      setBusy(false)
      return
    }
    // Photos: removed ones first (to make room), then the new ones, one at a time.
    const failed = []
    for (const old of car?.photos || []) {
      if (kept.some((k) => k.id === old.id)) continue
      try {
        saved = await localCarService.removePhoto(saved.id, old.id)
      } catch (err) {
        failed.push(cleanMessage(err.message))
      }
    }
    for (const file of added) {
      try {
        saved = await localCarService.addPhoto(saved.id, file)
      } catch (err) {
        failed.push(cleanMessage(err.message))
      }
    }
    setBusy(false)
    if (failed.length) toast.error(`Listing saved, but ${failed.length === 1 ? 'a photo' : 'some photos'} didn't upload: ${failed[0]}`)
    toast.success(editing ? 'Listing updated' : saved.verified ? 'Vehicle listed' : 'Vehicle listed — our team will verify your details')
    onSaved?.(saved, { created: !editing })
    onClose?.()
  }

  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onClose}
      dismissible={!busy}
      title={editing ? 'Edit vehicle listing' : forSomeoneElse ? 'Add a driver' : 'List your vehicle'}
      subtitle={editing ? car?.carNumber || car?.carModel : forSomeoneElse ? 'Shown as verified - passengers call the driver directly' : 'Passengers nearby can call you directly'}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="own-car-form" loading={busy}>
            {editing ? 'Save changes' : forSomeoneElse ? 'Add driver' : 'List vehicle'}
          </Button>
        </>
      }
    >
      <form id="own-car-form" className="stack" style={{ '--gap': '14px' }} onSubmit={submit} noValidate>
        <div className="field">
          <span className="field-label">Vehicle type</span>
          <div className="segmented" role="radiogroup" aria-label="Vehicle type">
            {LOCAL_VEHICLE_TYPES.map((t) => (
              <button key={t.value} type="button" role="radio" aria-checked={form.vehicleType === t.value} className={form.vehicleType === t.value ? 'active' : ''} onClick={() => set('vehicleType', t.value)}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="field-label">
            Vehicle photos <span className="text-muted fw-500">({photoCount}/{MAX_PHOTOS})</span>
          </span>
          <div className="own-photos">
            {kept.map((p) => (
              <div key={p.id || p.url} className="own-photo-tile">
                <img src={assetUrl(p.url)} alt="Vehicle" />
                {p.id && (
                  <button type="button" className="own-photo-x" aria-label="Remove this photo" onClick={() => setKept((k) => k.filter((x) => x !== p))}>
                    <X size={14} />
                  </button>
                )}
              </div>
            ))}
            {added.map((f, i) => (
              <div key={`${f.name}-${i}`} className="own-photo-tile is-new">
                <NewPhoto file={f} />
                <button type="button" className="own-photo-x" aria-label="Remove this photo" onClick={() => setAdded((a) => a.filter((x) => x !== f))}>
                  <X size={14} />
                </button>
              </div>
            ))}
            {photoCount < MAX_PHOTOS && (
              <label className="own-photo-tile own-photo-add">
                <Camera size={22} />
                <span>Add photo</span>
                <input key={inputKey} type="file" accept={IMAGE_ACCEPT} multiple className="own-sr-only" onChange={pickPhotos} />
              </label>
            )}
          </div>
          {photoError ? (
            <span className="field-error">{photoError}</span>
          ) : (
            <span className="field-hint">Up to {MAX_PHOTOS} clear photos of your {LOCAL_VEHICLE_TYPES.find((t) => t.value === form.vehicleType)?.label.toLowerCase() || 'vehicle'}, front and side. The first one shows in the list.</span>
          )}
        </div>

        <div className="own-grid">
          <Input label="Driver name" required icon={<UserRound size={17} />} value={form.driverName} onChange={(e) => set('driverName', e.target.value)} error={errors.driverName} maxLength={80} />
          <Input
            label="Mobile number"
            required
            type="tel"
            inputMode="tel"
            icon={<Phone size={17} />}
            value={form.phone}
            onChange={(e) => set('phone', e.target.value)}
            error={errors.phone}
            hint={forSomeoneElse ? "The driver's own number, shown publicly so passengers can call" : "Shown publicly so passengers can call you"}
            maxLength={16}
          />
        </div>

        <fieldset className="own-areas">
          <legend>Where you give service</legend>
          <Input
            label={areas.main}
            required
            icon={<MapPin size={17} />}
            placeholder={areas.mainHint}
            value={form.area}
            onChange={(e) => set('area', e.target.value)}
            error={errors.area}
            maxLength={80}
          />
          {areas.places && (
            <TagInput
              label={areas.places}
              values={form.places}
              onChange={(v) => set('places', v)}
              max={10}
              icon={<MapPinned size={16} />}
              placeholder="Type a place, e.g. Daspur"
              hint="Passengers searching these names find you."
              suggest={stopNames}
              check={(v) => (v.length < 2 ? 'Too short' : v.length > 80 ? 'Too long' : null)}
              error={errors.places}
            />
          )}
          {areas.districts && (
            <TagInput
              label="Districts you serve"
              required={form.vehicleType === 'TOURIST_BUS'}
              values={form.districts}
              onChange={(v) => set('districts', v)}
              max={WB_DISTRICTS.length}
              icon={<Landmark size={16} />}
              placeholder="Type a district, e.g. Howrah"
              options={WB_DISTRICTS}
              strict
              error={errors.districts}
            />
          )}
          {areas.pins && (
            <TagInput
              label="PIN codes you serve"
              required={form.vehicleType === 'TOTO_AUTO'}
              values={form.pinCodes}
              onChange={(v) => set('pinCodes', v)}
              max={5}
              icon={<Hash size={16} />}
              placeholder="e.g. 721212"
              inputMode="numeric"
              normalize={(t) => t.replace(/\D/g, '')}
              check={(v) => (PIN_CODE.test(v) ? null : 'A PIN code has 6 digits and doesn’t start with 0')}
              error={errors.pinCodes}
            />
          )}
        </fieldset>

        <div className="own-grid">
          <Input label="Vehicle model" icon={<CarFront size={17} />} placeholder="e.g. Maruti Dzire" value={form.carModel} onChange={(e) => set('carModel', e.target.value)} error={errors.carModel} maxLength={80} />
          <Input
            label="Vehicle number"
            icon={<Hash size={17} />}
            placeholder="WB 22 AB 1122"
            value={form.carNumber}
            onChange={(e) => set('carNumber', e.target.value.toUpperCase())}
            error={errors.carNumber}
            maxLength={20}
          />
          <div className="field">
            <span className="field-label">Listing status</span>
            <div className="segmented" role="radiogroup" aria-label="Listing status">
              {[
                ['ACTIVE', 'Active'],
                ['INACTIVE', 'Inactive'],
              ].map(([v, l]) => (
                <button key={v} type="button" role="radio" aria-checked={form.status === v} className={form.status === v ? 'active' : ''} onClick={() => set('status', v)}>
                  {l}
                </button>
              ))}
            </div>
            <span className="field-hint">{form.status === 'ACTIVE' ? 'Visible in Local Vehicle' : 'Hidden from the Local Vehicle list'}</span>
          </div>
          <Input label="Available from" type="time" required icon={<Clock size={17} />} value={form.availableFrom} onChange={(e) => set('availableFrom', e.target.value)} error={errors.availableFrom} />
          <Input label="Available until" type="time" required icon={<Clock size={17} />} value={form.availableTo} onChange={(e) => set('availableTo', e.target.value)} error={errors.availableTo} />
        </div>
      </form>
    </Modal>
  )
}
