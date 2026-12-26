import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button } from '../ui'

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

const EMPTY_BOARD = Array(9).fill(null)

const winnerOf = (board) => LINES.find(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c]) ?? null

/** Win if possible, otherwise block the player, otherwise take the best free square. */
function computerMove(board) {
  for (const mark of ['O', 'X']) {
    for (const line of LINES) {
      const free = line.filter((i) => !board[i])
      if (free.length === 1 && line.filter((i) => board[i] === mark).length === 2) return free[0]
    }
  }
  const preferred = [4, 0, 2, 6, 8, 1, 3, 5, 7]
  return preferred.find((i) => !board[i])
}

export function TicTacToe() {
  const [board, setBoard] = useState(EMPTY_BOARD)
  const line = winnerOf(board)
  const full = board.every(Boolean)
  const over = Boolean(line) || full

  const play = (i) => {
    if (board[i] || over) return
    const next = [...board]
    next[i] = 'X'
    if (!winnerOf(next) && !next.every(Boolean)) next[computerMove(next)] = 'O'
    setBoard(next)
  }

  const status = line ? (board[line[0]] === 'X' ? 'You win!' : 'The computer wins.') : full ? "It's a draw." : 'You are X. Tap a square.'

  return (
    <>
      <p className="px-game-status" role="status">
        {status}
      </p>
      <div className="px-ttt-grid">
        {board.map((mark, i) => (
          <button
            key={i}
            type="button"
            className={`px-ttt-cell ${mark === 'O' ? 'o' : ''} ${line?.includes(i) ? 'win' : ''}`}
            onClick={() => play(i)}
            aria-label={`Square ${i + 1}${mark ? `, ${mark}` : ''}`}
          >
            {mark}
          </button>
        ))}
      </div>
      <Button variant="soft" block icon={<RotateCcw size={17} />} onClick={() => setBoard(EMPTY_BOARD)}>
        New game
      </Button>
    </>
  )
}
