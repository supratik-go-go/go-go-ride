import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bot, Globe, Users } from 'lucide-react'
import { Button, Spinner, useToast } from '../ui'
import { useAuth } from '../../context/AuthContext'
import { BOARD_GAMES } from '../../games/gameList'
import { gameService } from '../../services'
import memory from '../../assets/games/memory.svg'
import pingball from '../../assets/games/pingball.svg'
import tictactoe from '../../assets/games/tictactoe.svg'
import './games.css'

const MORE_GAMES = [
  { to: '/game/pingball', name: 'Ping Ball', about: '1 player · Up to 5 points a run', art: pingball },
  { to: '/game/offline/memory', name: 'Memory Match', about: '1 player · Offline', art: memory },
  { to: '/game/offline/tictactoe', name: 'Tic-Tac-Toe', about: 'Against the computer · Offline', art: tictactoe },
]

/** Every game, each with its ways to play: the computer, any player online, or friends in a room. */
export function PlayZone() {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [busy, setBusy] = useState('')
  const [code, setCode] = useState('')

  const enter = async (kind, action) => {
    if (!isAuthenticated) {
      navigate('/login?next=/game')
      return
    }
    setBusy(kind)
    try {
      const room = await action()
      navigate(`/game/room/${room.id}`)
    } catch (err) {
      toast.error(err)
    } finally {
      setBusy('')
    }
  }

  const join = (e) => {
    e.preventDefault()
    if (code.trim()) enter('join', () => gameService.join(code))
  }

  return (
    <div className="game-list">
      <form className="card game-card game-join-card" onSubmit={join}>
        <label className="game-join-label" htmlFor="room-code">
          Join a friend&apos;s room
        </label>
        <div className="game-join">
          <input id="room-code" className="input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Room code" maxLength={6} autoComplete="off" />
          <Button type="submit" variant="soft" loading={busy === 'join'} disabled={Boolean(busy)}>
            Join
          </Button>
        </div>
      </form>

      {BOARD_GAMES.map(({ id, name, players, art }) => (
        <section className="card game-card" key={id} aria-label={name}>
          <div className="game-card-head">
            <img className="game-art" src={art} alt="" width="54" height="54" />
            <div>
              <h2>{name}</h2>
              <p>{players}</p>
            </div>
          </div>
          <div className="game-modes">
            <Link className="game-mode" to={`/game/offline/${id}`}>
              <Bot size={22} />
              <b>Play</b>
              <small>vs computer</small>
            </Link>
            <button type="button" className="game-mode" onClick={() => enter(`${id}-online`, () => gameService.quickMatch(id))} disabled={Boolean(busy)}>
              {busy === `${id}-online` ? <Spinner size={22} /> : <Globe size={22} />}
              <b>Play Online</b>
              <small>With Other Online Players</small>
            </button>
            <button type="button" className="game-mode" onClick={() => enter(`${id}-room`, () => gameService.privateRoom(id))} disabled={Boolean(busy)}>
              {busy === `${id}-room` ? <Spinner size={22} /> : <Users size={22} />}
              <b>Create room</b>
              <small>With friends</small>
            </button>
          </div>
        </section>
      ))}

      <p className="game-note">Online and room games allow 60 seconds a turn and earn points. Games against the computer earn no points.</p>

      <h2 className="game-more">More games</h2>
      {MORE_GAMES.map(({ to, name, about, art }) => (
        <section className="card game-card game-card-row" key={to} aria-label={name}>
          <div className="game-card-head">
            <img className="game-art" src={art} alt="" width="54" height="54" />
            <div>
              <h2>{name}</h2>
              <p>{about}</p>
            </div>
          </div>
          <Button size="sm" to={to} aria-label={`Play ${name}`}>
            Play
          </Button>
        </section>
      ))}
    </div>
  )
}
