import { useState } from 'react'
import { Ban, Flag } from 'lucide-react'
import { Button } from '../ui/Button'
import { Textarea } from '../ui/Input'
import { Modal } from '../ui/Modal'
import { useToast } from '../../context/ToastContext'
import { communityService } from '../../services'
import { useRequireLogin } from './helpers'
import './passenger-ui.css'

export const REPORT_REASONS = [
  { value: 'SPAM', label: 'Fake or spam' },
  { value: 'OFFENSIVE', label: 'Rude, hateful or sexual' },
  { value: 'PRIVATE', label: "Shows someone's private details" },
  { value: 'UNSAFE', label: 'Unsafe or against the law' },
  { value: 'OTHER', label: 'Something else' },
]

/**
 * Report a review (kind REVIEW) or a local vehicle listing (VEHICLE) to the admins. With `onBlock`
 * the writer can also be blocked, which hides their reviews on this phone and needs no sign-in.
 */
export function ReportModal({ kind, id, title, name, onClose, onReported, onBlock }) {
  const toast = useToast()
  const requireLogin = useRequireLogin()
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!reason) {
      setError('Choose what is wrong')
      return
    }
    if (!requireLogin()) return
    setBusy(true)
    try {
      await communityService.report({ kind, id, reason, details: details.trim() || undefined })
      toast.success('Thank you. Our team will check it.')
      onReported?.()
      onClose()
    } catch (err) {
      toast.error(err)
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      subtitle="Only our team sees your report."
      size="sm"
      footer={
        <>
          {onBlock && (
            <Button variant="outline" icon={<Ban size={16} />} onClick={onBlock}>
              Block {name}
            </Button>
          )}
          <Button type="submit" form="px-report-form" icon={<Flag size={16} />} loading={busy}>
            Send report
          </Button>
        </>
      }
    >
      <form id="px-report-form" className="px-report-form" onSubmit={submit} noValidate>
        <fieldset>
          <legend className="field-label">What is wrong?</legend>
          {REPORT_REASONS.map((r) => (
            <label key={r.value} className="checkbox">
              <input
                type="radio"
                name="reason"
                value={r.value}
                checked={reason === r.value}
                onChange={() => {
                  setReason(r.value)
                  setError('')
                }}
              />
              {r.label}
            </label>
          ))}
          {error && <span className="field-error">{error}</span>}
        </fieldset>
        <Textarea label="Tell us more (optional)" value={details} onChange={(e) => setDetails(e.target.value)} maxLength={500} />
      </form>
    </Modal>
  )
}
