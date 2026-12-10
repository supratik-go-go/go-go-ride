import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Share2 } from 'lucide-react'
import { morningQuotes } from '../../native/morningQuotes'
import { morningQuoteService } from '../../services'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'

const APP_LINK = 'https://go-goride.com'

/**
 * Tapping the 5 AM notification opens Home with ?quote=<date>: show that morning's quote, with
 * a WhatsApp share (people forward good-morning messages, and the link brings them to the app).
 */
export function MorningQuoteModal() {
  const [params, setParams] = useSearchParams()
  const date = params.get('quote')
  const [quote, setQuote] = useState(null)

  useEffect(() => {
    if (!date) return undefined
    let live = true
    const local = morningQuotes.savedFor(date)
    if (local) setQuote(local)
    else {
      morningQuoteService
        .next(1)
        .then((list) => live && setQuote(list?.find((q) => q.date === date) || list?.[0] || null))
        .catch(() => {})
    }
    return () => {
      live = false
    }
  }, [date])

  if (!date || !quote) return null

  const close = () => {
    const next = new URLSearchParams(params)
    next.delete('quote')
    setParams(next, { replace: true })
    setQuote(null)
  }
  const line = quote.author ? `${quote.text}\n— ${quote.author}` : quote.text
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${quote.title}\n\n${line}\n\nGO-GO Ride: ${APP_LINK}`)}`

  return (
    <Modal
      open
      onClose={close}
      title={quote.title}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={close}>
            Close
          </Button>
          <Button href={whatsapp} target="_blank" rel="noopener noreferrer" variant="success" icon={<Share2 size={16} />}>
            Share on WhatsApp
          </Button>
        </>
      }
    >
      <figure className="px-mq">
        <blockquote className="px-mq-text">{quote.text}</blockquote>
        {quote.author && <figcaption className="px-mq-author">— {quote.author}</figcaption>}
      </figure>
    </Modal>
  )
}
