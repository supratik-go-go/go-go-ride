import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Button, ConfirmDialog, PageHeader, useToast } from '../../../components/ui'
import { GameTable } from '../../../components/games/GameTable'
import { MemoryMatch } from '../../../components/games/MemoryMatch'
import { TicTacToe } from '../../../components/games/TicTacToe'
import { BOARD_GAMES } from '../../../games/gameList'
import { botMove, rulesFor, savedGame, saveGame } from '../../../games/offlineRules'
import '../../../components/games/games.css'
import '../passenger.css'

const ME = 0
const SMALL_GAMES = { memory: { title: 'Memory Match', Board: MemoryMatch }, tictactoe: { title: 'Tic-Tac-Toe', Board: TicTacToe } }

// Short names: the card tables have little room for one.
const playersFor = (seats) =>
  Array.from({ length: seats }, (_, seat) => ({ seat, name: seat === ME ? 'You' : seats === 2 ? 'Computer' : `Bot ${seat}`, avatarUrl: null }))

/** Time to see what just happened before the computer plays: a carrom shot rolling, a trick being won. */
function pauseBefore(game, state) {
  if (game === 'carrom') return state.last ? Math.min(3000, Math.max(500, state.last.steps * 6)) + 400 : 600
  if (state.trick && !state.trick.length && state.last) return 1600
  return game === 'chess' ? 300 : 800
}

function OfflineTable({ game, title }) {
  const navigate = useNavigate()
  const toast = useToast()
  const rules = rulesFor(game)
  const [{ state, result }, setPlayed] = useState(() => ({ state: savedGame(game) ?? rules.start(), result: null }))
  const [asking, setAsking] = useState(false)
  const turn = result ? null : rules.turn(state)

  const play = (seat, input) => {
    try {
      const moved = rules.move(state, seat, input)
      setPlayed({ state: moved.state, result: moved.result ?? null })
      saveGame(game, moved.result ? null : moved.state)
    } catch (err) {
      toast.error(err)
    }
  }

  useEffect(() => {
    if (turn === null || turn === ME) return undefined
    let gone = false
    const timer = setTimeout(async () => {
      const input = await botMove(game, rules, state, turn)
      if (!gone) play(turn, input)
    }, pauseBefore(game, state))
    return () => {
      gone = true
      clearTimeout(timer)
    }
    // Every move makes a new state, and only that may start the next one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state])

  const restart = () => {
    saveGame(game, null)
    setPlayed({ state: rules.start(), result: null })
  }

  // The same shape the server sends for an online game.
  const room = useMemo(
    () => ({ game, offline: true, seat: ME, seats: rules.seats, turn, status: result ? 'FINISHED' : 'PLAYING', players: playersFor(rules.seats), view: rules.view(state, ME), result }),
    [game, rules, state, turn, result],
  )

  return (
    <div className="px-page game-room">
      <PageHeader title={title} subtitle="Offline · Against the computer" onBack={() => navigate('/game')} />
      <GameTable
        room={room}
        onMove={(input) => play(ME, input)}
        action={
          <Button variant="ghost" size="sm" onClick={() => setAsking(true)}>
            New game
          </Button>
        }
      >
        <Button onClick={restart}>Play again</Button>
        <Button variant="outline" to="/game">
          Back to games
        </Button>
      </GameTable>
      {!result && <p className="game-note">Your game is kept if you leave. Games against the computer earn no points.</p>}
      <ConfirmDialog open={asking} onClose={() => setAsking(false)} onConfirm={restart} title="Start a new game?" message="The game you are playing now will be lost." confirmLabel="New game" />
    </div>
  )
}

/** Games that need no internet and no sign-in: the five board games against the computer, and two small ones. */
export default function OfflineGame() {
  const { game } = useParams()
  const navigate = useNavigate()
  const board = BOARD_GAMES.find((g) => g.id === game)
  if (board) return <OfflineTable key={game} game={game} title={board.name} />

  if (!Object.hasOwn(SMALL_GAMES, game)) return <Navigate to="/game" replace />
  const { title, Board } = SMALL_GAMES[game]
  return (
    <div className="px-page">
      <PageHeader title={title} onBack={() => navigate('/game')} />
      <div className="card px-card-pad px-game">
        <Board />
      </div>
    </div>
  )
}
