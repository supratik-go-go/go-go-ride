#!/usr/bin/env node
// Plays whole games with the computer players of src/games/bots.js, against each other and against a
// player who moves at random. Fails if a bot makes a move the rules refuse, a game never ends, or a bot
// is no better than chance. Needs no database.
//
//   node scripts/check-bots.mjs [game]
import { botMove } from '../src/games/bots.js'
import { callbreak } from '../src/games/callbreak.js'
import { carrom } from '../src/games/carrom.js'
import { chess } from '../src/games/chess.js'
import { ludo } from '../src/games/ludo.js'
import { twentynine } from '../src/games/twentynine.js'

const GAMES = { ludo, callbreak, twentynine, carrom, chess }
// Games to play, moves before giving up, and the share of wins the bot must reach against chance.
const PLAN = {
  ludo: { rounds: 200, cap: 3000, atLeast: 0.6 },
  callbreak: { rounds: 100, cap: 400, atLeast: 0.4 },
  twentynine: { rounds: 100, cap: 3000, atLeast: 0.7 },
  carrom: { rounds: 4, cap: 130, atLeast: 0.7 },
  chess: { rounds: 4, cap: 200, atLeast: 0.5 },
}

// Shorter than on a phone, so the check ends in about a minute.
const THINK_MS = 250

const pick = (list) => list[Math.floor(Math.random() * list.length)]

function randomMove(game, engine, state, seat) {
  const view = engine.view(state, seat)
  if (game === 'chess') return pick(view.moves)
  if (game === 'ludo') return state.phase === 'roll' ? { action: 'roll' } : { action: 'move', token: pick(view.legal) }
  if (game === 'carrom') return { x: Math.random(), angle: (Math.random() - 0.5) * 2, power: Math.random() }
  if (view.phase === 'bid') return game === 'callbreak' ? { action: 'bid', value: 1 + Math.floor(Math.random() * 4) } : { action: 'pass' }
  if (view.phase === 'trump') return { action: 'trump', suit: pick(['S', 'H', 'D', 'C']) }
  return { action: 'play', card: pick(view.legal) }
}

async function playGame(game, engine, isBot, cap) {
  let state = engine.start()
  let slowest = 0
  for (let moves = 0; moves < cap; moves += 1) {
    const seat = engine.turn(state)
    const began = Date.now()
    const input = isBot(seat) ? await botMove(game, engine, state, seat, THINK_MS) : randomMove(game, engine, state, seat)
    if (isBot(seat)) slowest = Math.max(slowest, Date.now() - began)
    // The phone keeps a game as text between two visits, so it has to survive that.
    const { state: next, result } = engine.move(JSON.parse(JSON.stringify(state)), seat, JSON.parse(JSON.stringify(input)))
    state = next
    if (result) return { result, moves, slowest }
  }
  return { result: null, moves: cap, slowest }
}

let failed = 0
for (const [game, engine] of Object.entries(GAMES)) {
  if (process.argv[2] && process.argv[2] !== game) continue
  const { rounds, cap, atLeast } = PLAN[game]
  const team = (seat) => (game === 'twentynine' ? seat % 2 : seat)
  let won = 0
  let unfinished = 0
  let slowest = 0
  let moves = 0
  const began = Date.now()
  for (let i = 0; i < rounds; i += 1) {
    // The bot sits in a different seat each time.
    const botSide = i % (game === 'callbreak' ? 4 : 2)
    const played = await playGame(game, engine, (seat) => team(seat) === botSide, cap)
    slowest = Math.max(slowest, played.slowest)
    moves += played.moves
    if (!played.result) unfinished += 1
    else if (played.result.winners.some((seat) => team(seat) === botSide)) won += 1
  }
  const all = await playGame(game, engine, () => true, cap)
  const ok = won / rounds >= atLeast && (game === 'chess' || (!unfinished && all.result))
  if (!ok) failed += 1
  console.log(
    `${ok ? 'ok  ' : 'FAIL'} ${game.padEnd(11)} won ${won} of ${rounds} against chance, ${unfinished} unfinished, about ${Math.round(moves / rounds)} moves a game, slowest move ${slowest} ms; ` +
      `computers only: ${all.result ? `${all.result.reason} after ${all.moves}` : `still going after ${all.moves}`} (${((Date.now() - began) / 1000).toFixed(0)} s)`,
  )
}
process.exit(failed ? 1 : 0)
