import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, ConfirmDialog, ErrorState, LoadingSpinner, PageHeader, Spinner, useToast } from '../../../components/ui'
import { GameTable } from '../../../components/games/GameTable'
import { BOARD_GAMES } from '../../../games/gameList'
import { gameService } from '../../../services'
import '../../../components/games/games.css'
import '../passenger.css'

const POLL_MS = 2500

export default function OnlineRoom() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [room, setRoom] = useState(null)
  const [error, setError] = useState(null)
  const [sending, setSending] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [seconds, setSeconds] = useState(null)
  const version = useRef(null)
  const deadline = useRef(null)

  const apply = useCallback((next) => {
    // On a slow network a poll sent before a move can answer after it.
    if (next.version < version.current) return
    version.current = next.version
    deadline.current = next.secondsLeft == null ? null : Date.now() + next.secondsLeft * 1000
    setRoom(next)
  }, [])

  useEffect(() => {
    const poll = async () => {
      if (document.hidden) return
      try {
        const next = await gameService.room(id, version.current)
        if (!next.unchanged) apply(next)
        setError(null)
      } catch (err) {
        if (version.current == null) setError(err)
      }
    }
    poll()
    const timer = setInterval(poll, POLL_MS)
    return () => clearInterval(timer)
  }, [id, apply])

  useEffect(() => {
    const tick = () => setSeconds(deadline.current == null ? null : Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000)))
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [room])

  const move = async (input) => {
    setSending(true)
    try {
      apply(await gameService.move(id, input))
    } catch (err) {
      toast.error(err)
    } finally {
      setSending(false)
    }
  }

  const leave = async () => {
    try {
      await gameService.leave(id)
      navigate('/game', { replace: true })
    } catch (err) {
      toast.error(err)
    }
  }

  if (error) return <ErrorState error={error} />
  if (!room) return <LoadingSpinner />

  const meta = BOARD_GAMES.find((g) => g.id === room.game)
  if (!meta) {
    return (
      <div className="px-page game-room">
        <PageHeader title="Game" onBack={() => navigate('/game')} />
        <div className="card game-result">
          <h2>Update the app</h2>
          <p>This game needs a newer version of GO-GO Ride.</p>
          <Button to="/game">Back to games</Button>
        </div>
      </div>
    )
  }

  const teams = room.game === 'twentynine'
  const table = room.seats > 2
  const live = room.status === 'PLAYING'
  const clock = seconds != null && <span className={`game-clock ${seconds <= 10 ? 'low' : ''}`}>{seconds}s</span>
  const leaveCost = teams ? 'Your team will lose and you will earn no points.' : table ? 'The game will end for everyone and you will earn no points.' : 'You will lose the game and earn no points.'

  return (
    <div className="px-page game-room">
      <PageHeader title={meta.name} onBack={() => navigate('/game')} />

      {room.status === 'CANCELLED' && (
        <div className="card game-result">
          <h2>Game closed</h2>
          <p>{table ? 'Not enough players joined in time.' : 'Nobody joined in time.'}</p>
          <Button to="/game">Back to games</Button>
        </div>
      )}

      {room.status === 'WAITING' && (
        <div className="card game-result">
          <h2>{room.code ? `Share this code with your ${table ? 'friends' : 'friend'}` : `Looking for ${table ? 'players' : 'a player'}…`}</h2>
          {room.code ? <div className="game-code">{room.code}</div> : <Spinner size={28} className="game-spinner" />}
          {table && (
            <p className="game-joined">
              {room.players.length} of {room.seats} players joined
            </p>
          )}
          <p>{table ? 'The game starts when every seat is filled.' : 'The game starts as soon as someone joins.'}</p>
          <Button variant="outline" onClick={leave}>
            Cancel
          </Button>
        </div>
      )}

      {(live || room.status === 'FINISHED') && (
        <GameTable
          room={room}
          disabled={sending}
          onMove={move}
          clock={clock}
          action={
            <Button variant="ghost" size="sm" onClick={() => setLeaving(true)}>
              Leave
            </Button>
          }
        >
          <Button to="/game">Back to games</Button>
        </GameTable>
      )}

      <ConfirmDialog open={leaving} onClose={() => setLeaving(false)} onConfirm={leave} title="Leave this game?" message={leaveCost} confirmLabel="Leave game" />
    </div>
  )
}
