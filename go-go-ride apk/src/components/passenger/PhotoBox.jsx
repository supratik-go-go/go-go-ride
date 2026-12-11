import { useEffect, useMemo, useRef } from 'react'
import { Camera, Image as ImageIcon, X } from 'lucide-react'
import { Button } from '../ui/Button'
import { useToast } from '../ui'
import { shrinkPhoto } from '../../utils/shrinkPhoto'
import './passenger-ui.css'

/**
 * One photo to send (a bus ticket or the bus itself): camera or gallery, a preview, and a way to
 * take it out again. The photo is shrunk on the phone before it is handed to onPhoto.
 * `bare` drops the card look, for use inside another card (the Add Bus form).
 */
export function PhotoBox({ icon, title, what, hint, emptyIcon, fileName, photo, onPhoto, bare = false }) {
  const toast = useToast()
  const cameraRef = useRef(null)
  const galleryRef = useRef(null)
  const preview = useMemo(() => (photo ? URL.createObjectURL(photo) : ''), [photo])

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.warning(`Choose a photo of the ${what}.`)
      return
    }
    onPhoto(await shrinkPhoto(file, { name: fileName }))
  }

  return (
    <section className={bare ? 'px-ticket-box is-bare' : 'card px-ticket-box'}>
      <div className="row-between">
        <h3 className="px-ticket-title">
          {icon} {title}
        </h3>
        {photo && (
          <button type="button" className="link-btn text-sm" onClick={() => onPhoto(null)}>
            <X size={14} /> Remove
          </button>
        )}
      </div>
      <div className="px-ticket-photo">
        {preview ? (
          <img src={preview} alt={`Your ${what} photo`} />
        ) : (
          <span className="px-ticket-empty">
            {emptyIcon}
            <span className="text-sm text-muted">{hint}</span>
          </span>
        )}
      </div>
      <div className="px-ticket-actions">
        <Button variant="success" size="sm" icon={<Camera size={17} />} onClick={() => cameraRef.current?.click()}>
          {photo ? 'Take again' : 'Take a Photo'}
        </Button>
        <Button variant="accent" size="sm" icon={<ImageIcon size={17} />} onClick={() => galleryRef.current?.click()}>
          From Gallery
        </Button>
      </div>
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={pick} />
      <input ref={galleryRef} type="file" accept="image/*" hidden onChange={pick} />
    </section>
  )
}

export default PhotoBox
