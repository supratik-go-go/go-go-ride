import { useState } from 'react'
import { BusFront, Camera, CheckCircle2, Send, Ticket } from 'lucide-react'
import { Button, PageHeader, Textarea, useToast } from '../../components/ui'
import { PhotoBox } from '../../components/passenger'
import { communityService } from '../../services'
import './passenger.css'
import './extras.css'

/**
 * Upload a photo of the bus ticket and/or of the bus itself (owner, v1.16), with an optional
 * note, for the team to read and add the bus. Each photo goes up on its own (kind TICKET or BUS).
 */
export default function AddBusTicket() {
  const toast = useToast()
  const [ticket, setTicket] = useState(null)
  const [bus, setBus] = useState(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(0)

  const submit = async () => {
    if (!ticket && !bus) {
      toast.warning('Add a photo of the ticket or of the bus first.')
      return
    }
    setBusy(true)
    let count = 0
    try {
      // One at a time; a photo that went up is cleared so a retry doesn't send it twice.
      if (ticket) {
        await communityService.sendTicketPhoto(ticket, note.trim(), 'TICKET')
        setTicket(null)
        count += 1
      }
      if (bus) {
        await communityService.sendTicketPhoto(bus, note.trim(), 'BUS')
        setBus(null)
        count += 1
      }
      setSent(count)
    } catch (err) {
      toast.error(err)
    } finally {
      setBusy(false)
    }
  }

  const again = () => {
    setSent(0)
    setNote('')
  }

  if (sent) {
    return (
      <div className="px-page px-narrow">
        <PageHeader title="Add Bus Information" />
        <div className="card px-ticket-done">
          <CheckCircle2 size={44} className="text-success" />
          <h2>Thank you!</h2>
          <p className="text-2">
            Our team will look at your {sent > 1 ? 'photos' : 'photo'} and add the bus. You&apos;ll get a notification when it helps.
          </p>
          <div className="stack" style={{ '--gap': '10px', width: '100%' }}>
            <Button block onClick={again} icon={<Camera size={18} />}>
              Send more photos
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
      <PageHeader title="Add Bus Information" subtitle="Send a ticket photo, a bus photo, or both" />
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
        <PhotoBox
          icon={<BusFront size={19} className="text-primary" />}
          title="Bus Photo"
          what="bus"
          hint="The front or side of the bus, with its name, number and route boards."
          emptyIcon={<BusFront size={34} />}
          fileName="bus.jpg"
          photo={bus}
          onPhoto={setBus}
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
          {ticket && bus ? 'Send Both Photos' : 'Send Photo'}
        </Button>
      </div>
    </div>
  )
}
