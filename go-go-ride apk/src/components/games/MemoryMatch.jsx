import { useEffect, useState } from 'react'
import { Bike, BusFront, CarFront, CarTaxiFront, MapPin, RotateCcw, Ship, TrainFront, TramFront } from 'lucide-react'
import { Button } from '../ui'

const PICTURES = [BusFront, CarFront, CarTaxiFront, Bike, TrainFront, TramFront, Ship, MapPin]

function newDeck() {
  const deck = [...PICTURES.keys(), ...PICTURES.keys()].map((picture, id) => ({ id, picture }))
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}

export function MemoryMatch() {
  const [deck, setDeck] = useState(newDeck)
  const [open, setOpen] = useState([])
  const [matched, setMatched] = useState([])
  const [moves, setMoves] = useState(0)

  useEffect(() => {
    if (open.length !== 2) return undefined
    const timer = setTimeout(() => setOpen([]), 700)
    return () => clearTimeout(timer)
  }, [open])

  const flip = (card) => {
    if (open.length === 2 || open.includes(card.id) || matched.includes(card.picture)) return
    const next = [...open, card.id]
    setOpen(next)
    if (next.length === 2) {
      setMoves((m) => m + 1)
      const first = deck.find((c) => c.id === next[0])
      if (first.picture === card.picture) {
        setMatched((m) => [...m, card.picture])
        setOpen([])
      }
    }
  }

  const restart = () => {
    setDeck(newDeck())
    setOpen([])
    setMatched([])
    setMoves(0)
  }

  const won = matched.length === PICTURES.length

  return (
    <>
      <p className="px-game-status" role="status">
        {won ? `You found every pair in ${moves} moves!` : `Moves: ${moves} · Pairs: ${matched.length} of ${PICTURES.length}`}
      </p>
      <div className="px-memory-grid">
        {deck.map((card) => {
          const Picture = PICTURES[card.picture]
          const shown = open.includes(card.id) || matched.includes(card.picture)
          return (
            <button key={card.id} type="button" className={`px-memory-card ${shown ? 'shown' : ''}`} onClick={() => flip(card)} aria-label={shown ? 'Open card' : 'Hidden card'}>
              {shown && <Picture size={26} />}
            </button>
          )
        })}
      </div>
      <Button variant="soft" block icon={<RotateCcw size={17} />} onClick={restart}>
        New game
      </Button>
    </>
  )
}
