import { useEffect, useRef } from 'react'
import { Avatar } from '../ui'
import { CallbreakBoard } from './CallbreakBoard'
import { CarromBoard } from './CarromBoard'
import { ChessBoard } from './ChessBoard'
import { LudoBoard } from './LudoBoard'
import { TwentynineBoard } from './TwentynineBoard'
import './games.css'

const BOARDS = { chess: ChessBoard, ludo: LudoBoard, callbreak: CallbreakBoard, twentynine: TwentynineBoard, carrom: CarromBoard }

function PlayerTag({ player, active }) {
  if (!player) return <div className="game-player">Waiting…</div>
  return (
    <div className={`game-player ${active ? 'turn' : ''}`}>
      <Avatar src={player.avatarUrl} name={player.name} size={28} />
      <span>{player.name}</span>
    </div>
  )
}

/** Everyone at a four-seat table, in play order starting from you. */
function SeatStrip({ room, teams }) {
  const finished = room.status === 'FINISHED'
  // A finished table can have an empty seat: a super admin's delete removes that player's row.
  const inOrder = Array.from({ length: room.seats }, (_, i) => room.players.find((p) => p.seat === (room.seat + i) % room.seats))
  return (
    <div className="game-seats">
      {inOrder.map(
        (player, i) =>
          player && (
            <div className={`game-seat ${room.turn === player.seat ? 'turn' : ''}`} key={player.seat}>
              <Avatar src={player.avatarUrl} name={player.name} size={28} />
              <span>{i === 0 ? 'You' : player.name}</span>
              {finished && player.pointsEarned != null ? <small>+{player.pointsEarned}</small> : teams && i === 2 && <small>Partner</small>}
            </div>
          ),
      )}
    </div>
  )
}

/** Who won, in words. `earned` is null in an offline game, which pays no points. */
function outcomeText(room, teams) {
  const { result, seat, players } = room
  const earned = players.find((p) => p.seat === seat)?.pointsEarned ?? null
  const won = result.winners.includes(seat)
  const lost = teams ? 'Your team lost' : 'You lost'
  let heading = lost
  if (seat !== result.forfeited) {
    if (result.winners.length === 0) heading = result.forfeited == null ? "It's a draw" : 'Game ended early'
    else if (won && teams) heading = 'Your team won!'
    else if (won) heading = result.winners.length > 1 ? 'You shared the win!' : 'You won!'
  }
  const names = result.winners.map((s) => players.find((p) => p.seat === s)?.name)
  // With one rival "You lost" says who won. At a bigger table it does not.
  const winners = room.seats > 2 && !won && names.length ? `${names.join(' and ')} won` : null
  return { heading, winners, reason: result.reason, earned }
}

/**
 * The players, the board and the result of a game being played or just finished. An offline game
 * passes the same shape of `room` as the server sends, plus `offline`. `clock` and `action` sit beside the board,
 * `children` are the buttons under the result.
 */
export function GameTable({ room, disabled, onMove, clock, action, children }) {
  const Board = BOARDS[room.game]
  const teams = room.game === 'twentynine'
  const table = room.seats > 2
  const finished = room.status === 'FINISHED'
  const myTurn = !finished && room.turn === room.seat
  const me = room.players.find((p) => p.seat === room.seat)
  const rival = room.players.find((p) => p.seat !== room.seat)
  const current = room.players.find((p) => p.seat === room.turn)
  const done = finished && outcomeText(room, teams)

  // The result is below the board, off the screen on most phones. Carrom shows its last shot first.
  const resultCard = useRef(null)
  useEffect(() => {
    if (!finished) return undefined
    const timer = setTimeout(() => resultCard.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }), room.game === 'carrom' ? 3200 : 500)
    return () => clearTimeout(timer)
  }, [finished, room.game])

  return (
    <>
      {table ? (
        <SeatStrip room={room} teams={teams} />
      ) : (
        <div className="game-players">
          <PlayerTag player={rival} active={!finished && !myTurn} />
          {clock}
        </div>
      )}
      <Board view={room.view} seat={room.seat} flipped={room.seat === 1} myTurn={myTurn} disabled={!myTurn || disabled} finished={finished} players={room.players} onMove={onMove} />
      <div className="game-players">
        {table ? clock : <PlayerTag player={me} active={myTurn} />}
        {!finished && action}
      </div>
      {!finished && <p className="game-status">{myTurn ? 'Your turn' : room.offline ? `${current?.name} is playing…` : `Waiting for ${current?.name}…`}</p>}
      {done && (
        <div className="card game-result" role="status" ref={resultCard}>
          <h2>{done.heading}</h2>
          {done.winners && <p>{done.winners}</p>}
          <p>
            {done.reason}
            {done.earned != null && ` · +${done.earned} points`}
          </p>
          {children}
        </div>
      )}
    </>
  )
}
