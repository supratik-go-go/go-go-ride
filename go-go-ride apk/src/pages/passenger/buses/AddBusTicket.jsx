import { useState } from 'react'
import { Camera, CheckCircle2, Send, Ticket } from 'lucide-react'
import { Button, PageHeader, Textarea, useToast } from '../../../components/ui'
import { PhotoBox } from '../../../components/passenger'
import { communityService } from '../../../services'
import '../passenger.css'
import '../extras.css'

/**
 * Upload a photo of the bus ticket, with an optional note, for the team to read and add the bus.
 * Bus photos are sent from the bus form instead (owner's design).
 */
export default function AddBusTicket() {
  const toast = useToast()
  const [ticket, setTicket] = useState(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  const submit = async () => {
    if (!ticket) {
      toast.warning('Add a photo of the ticket first.')
      return
    }
    setBusy(true)
    try {
      await communityService.sendTicketPhoto(ticket, note.trim(), 'TICKET')
      setTicket(null)
      setSent(true)
    } catch (err) {
      toast.error(err)
    } finally {
      setBusy(false)
    }
  }

  const again = () => {
    setSent(false)
    setNote('')
  }

  if (sent) {
    return (
      <div className="px-page px-narrow">
        <PageHeader title="Upload Ticket Photo" />
        <div className="card px-ticket-done">
          <CheckCircle2 size={44} className="text-success" />
          <h2>Thank you!</h2>
          <p className="text-2">
            Our team will look at your ticket photo and add the bus. You&apos;ll get a notification when it helps.
          </p>
          <div className="stack" style={{ '--gap': '10px', width: '100%' }}>
            <Button block onClick={again} icon={<Camera size={18} />}>
              Send another ticket
            </Button>
            <Button block variant="soft" to="/home">
              Back to Home
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="px-page px-narrow">
      <PageHeader title="Upload Ticket Photo" subtitle="Our team will add the bus" />
      <div className="stack" style={{ '--gap': '12px' }}>
        <PhotoBox
          icon={<Ticket size={19} className="text-accent" />}
          title="Bus Ticket"
          what="ticket"
          hint="Bus no., from, to, date, time and fare on the ticket help most."
          emptyIcon={<Ticket size={34} />}
          fileName="ticket.jpg"
          photo={ticket}
          onPhoto={setTicket}
        />

        <Textarea
          label="Note"
          placeholder="আপনার মতামত জানাতে পারেন (anything to add, e.g. the bus name)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={1000}
          rows={3}
        />

        <Button variant="success" size="lg" block loading={busy} icon={<Send size={18} />} onClick={submit}>
          Send Photo
        </Button>
      </div>
    </div>
  )
}
