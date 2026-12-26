// Computer players for offline games (owner, 2026-12-26). The phone runs these together with the same
// rules as the server, so an offline game follows exactly the online rules. They live here, beside the
// rules, so scripts/check-bots.mjs can play them against each other in Node.
// Each one returns an input for the game's move(). In card games a bot is given only what a player in
// that seat would see; it never looks at the other hands or at a secret trump.
import { Chess } from 'chess.js'

const pick = (list) => list[Math.floor(Math.random() * list.length)]
const best = (list, score) => {
  let top = null
  let high = -Infinity
  for (const item of list) {
    const s = score(item)
    if (s > high) [top, high] = [item, s]
  }
  return top
}
const lowest = (list, score) => best(list, (item) => -score(item))
/** Lets the screen draw between two pieces of thinking. */
const breathe = () => new Promise((resolve) => setTimeout(resolve, 0))

// ---------------------------------------------------------------- chess

const PIECE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }
const MATE = 100000
const CHESS_DEPTH = 3
const CHESS_MS = 900

/** Pieces are worth more towards the middle, pawns more the further they get; the king stays home. */
function placeValue(type, file, rank) {
  const middle = 3.5 - Math.max(Math.abs(file - 3.5), Math.abs(rank - 3.5))
  if (type === 'p') return rank * 6 + (file > 1 && file < 6 ? middle * 5 : 0)
  if (type === 'k') return rank === 0 ? 20 : -rank * 12
  if (type === 'n') return middle * 14
  if (type === 'q') return middle * 3
  return middle * 7
}

/** From the side to move; reads chess.js's own board (128 squares, 16 to a row) as making FENs is slow. */
function chessValue(game) {
  let total = 0
  for (let sq = 0; sq < 128; sq += 1) {
    if (sq & 0x88) {
      sq += 7
      continue
    }
    const piece = game._board[sq]
    if (!piece) continue
    const row = sq >> 4
    const value = PIECE[piece.type] + placeValue(piece.type, sq & 15, piece.color === 'w' ? 7 - row : row)
    total += piece.color === game.turn() ? value : -value
  }
  return total
}

const byCapture = (a, b) => (b.captured ? PIECE[b.captured] * 10 - PIECE[b.piece] : 0) - (a.captured ? PIECE[a.captured] * 10 - PIECE[a.piece] : 0)

/** Plays on through captures only, so a piece about to be taken back is not counted as won. */
function chessCaptures(game, alpha, beta, depth) {
  const standing = chessValue(game)
  if (standing >= beta || depth === 0) return standing
  let low = Math.max(alpha, standing)
  for (const move of game._moves().filter((m) => m.captured).sort(byCapture)) {
    game._makeMove(move)
    const score = -chessCaptures(game, -beta, -low, depth - 1)
    game._undoMove()
    if (score >= beta) return score
    if (score > low) low = score
  }
  return low
}

function chessSearch(game, depth, alpha, beta, ply, ends) {
  const moves = game._moves()
  if (!moves.length) return game.inCheck() ? ply - MATE : 0
  if (depth === 0) return chessCaptures(game, alpha, beta, 4)
  let low = alpha
  for (const move of moves.sort(byCapture)) {
    if (Date.now() > ends) throw ends
    game._makeMove(move)
    let score
    try {
      score = -chessSearch(game, depth - 1, -beta, -low, ply + 1, ends)
    } finally {
      game._undoMove()
    }
    if (score >= beta) return score
    if (score > low) low = score
  }
  return low
}

const squareName = (sq) => 'abcdefgh'[sq & 15] + (8 - (sq >> 4))

async function chessMove(state, ms = CHESS_MS) {
  const game = new Chess(state.fen)
  const ends = Date.now() + ms
  // Shuffled first, so equally good moves don't always give the same game.
  let moves = game
    ._moves()
    .map((move) => ({ move, r: Math.random() }))
    .sort((a, b) => a.r - b.r)
    .map(({ move }) => move)
    .sort(byCapture)
  let chosen = moves[0]
  for (let depth = 1; depth <= CHESS_DEPTH; depth += 1) {
    let low = -Infinity
    let top = null
    try {
      for (const move of moves) {
        await breathe()
        game._makeMove(move)
        let score
        try {
          score = -chessSearch(game, depth - 1, -Infinity, -low, 1, ends)
        } finally {
          game._undoMove()
        }
        if (score > low) [low, top] = [score, move]
      }
    } catch (stopped) {
      if (stopped !== ends) throw stopped
      break // out of time: keep the best move of the last full depth
    }
    chosen = top
    moves = [top, ...moves.filter((m) => m !== top)]
  }
  return { from: squareName(chosen.from), to: squareName(chosen.to), promotion: chosen.promotion }
}

// ---------------------------------------------------------------- ludo

const LUDO_HOME = 56
const LUDO_RING_END = 50
const LUDO_SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47])
const onRing = (seat, pos) => (pos >= 0 && pos <= LUDO_RING_END ? (seat * 26 + pos) % 52 : null)

function ludoMove(state, seat, engine) {
  if (state.phase === 'roll') return { action: 'roll' }
  const rival = 1 - seat
  const score = (token) => {
    const { state: next } = engine.move(state, seat, { action: 'move', token })
    let total = { won: 1000, capture: 60, home: 45 }[next.last.kind] ?? 0
    if (state.pos[seat][token] < 0) total += 30
    next.pos[seat].forEach((pos) => {
      total += pos / 4
      const square = onRing(seat, pos)
      if (pos > LUDO_RING_END && pos < LUDO_HOME) total += 8
      if (square === null || LUDO_SAFE.has(square)) return
      // How many rival tokens could land here with one roll; the further it has come, the more it hurts.
      const hunters = next.pos[rival].filter((p) => {
        const from = onRing(rival, p)
        const gap = from === null ? 0 : (square - from + 52) % 52
        return gap >= 1 && gap <= 6 && p + gap <= LUDO_RING_END
      }).length
      total -= hunters * (6 + pos / 3)
    })
    return total
  }
  return { action: 'move', token: best(engine.view(state, seat).legal, score) }
}

// ---------------------------------------------------------------- call break

const CB_RANKS = '23456789TJQKA'
const cbRank = (card) => CB_RANKS.indexOf(card[0])
const cbBeats = (card, top) => (card[1] === top[1] ? cbRank(card) > cbRank(top) : card[1] === 'S')

function callbreakBid(hand) {
  const suits = { S: [], H: [], C: [], D: [] }
  for (const card of hand) suits[card[1]].push(card[0])
  let tricks = 0
  for (const [suit, ranks] of Object.entries(suits)) {
    const has = (r) => ranks.includes(r)
    if (suit === 'S') {
      tricks += (has('A') ? 1 : 0) + (has('K') ? 0.9 : 0) + (has('Q') && ranks.length > 2 ? 0.7 : 0) + Math.max(0, ranks.length - 3) * 0.6
    } else {
      if (has('A')) tricks += ranks.length > 5 ? 0.6 : 0.95
      if (has('K') && ranks.length > 1) tricks += ranks.length > 5 ? 0.35 : 0.7
      if (has('Q') && ranks.length > 2 && ranks.length < 5) tricks += 0.25
      // A short suit lets a small spade win early.
      if (ranks.length < 2 && suits.S.length > 2) tricks += ranks.length ? 0.35 : 0.7
    }
  }
  return Math.min(8, Math.max(1, Math.round(tricks - 0.25)))
}

function callbreakMove(view, seat) {
  if (view.phase === 'bid') return { action: 'bid', value: callbreakBid(view.hand) }
  const { legal, trick } = view
  const play = (card) => ({ action: 'play', card })
  const low = (cards) => lowest(cards, (c) => cbRank(c) + (c[1] === 'S' ? 20 : 0))
  if (!trick.length) {
    const wants = view.won[seat] < view.bids[seat]
    const sure = legal.filter((c) => c[1] !== 'S' && c[0] === 'A')
    if (wants && sure.length) return play(pick(sure))
    const trumps = legal.filter((c) => c[1] === 'S')
    if (wants && trumps.some((c) => c[0] === 'A') && trumps.length > 3) return play(trumps.find((c) => c[0] === 'A'))
    // Otherwise a small card from a short suit, to be able to trump that suit later.
    const count = (suit) => legal.filter((c) => c[1] === suit).length
    return play(lowest(legal, (c) => cbRank(c) * 2 + count(c[1]) + (c[1] === 'S' ? 40 : 0)))
  }
  const top = trick.map((p) => p.card).reduce((a, b) => (cbBeats(b, a) ? b : a))
  const winning = legal.filter((c) => cbBeats(c, top))
  if (!winning.length) return play(low(legal))
  if (trick.length === 3) return play(low(winning))
  // Others still play: an ace or king of the suit led is worth spending, else win as cheaply as possible.
  const led = trick[0].card[1]
  return play(winning.find((c) => c[1] === led && c[0] === 'A') ?? winning.find((c) => c[1] === led && c[0] === 'K') ?? low(winning))
}

// ---------------------------------------------------------------- 29

const TN_RANKS = ['J', '9', 'A', 'T', 'K', 'Q', '8', '7']
const TN_WORTH = { J: 3, 9: 2, A: 1, T: 1 }
const tnRank = (card) => TN_RANKS.indexOf(card[0])
const tnWorth = (card) => TN_WORTH[card[0]] ?? 0

/** How good a suit would be as trump: how many cards, and whether the jack and nine are there. */
const tnSuitValue = (hand, suit) => {
  const cards = hand.filter((c) => c[1] === suit)
  return cards.length * 1.3 + cards.reduce((sum, c) => sum + tnWorth(c), 0)
}
const tnBestSuit = (hand) => best(['S', 'H', 'D', 'C'], (suit) => tnSuitValue(hand, suit))

function twentynineBid(view, seat) {
  const { hand } = view
  const suit = tnBestSuit(hand)
  const otherJacks = hand.filter((c) => c[0] === 'J' && c[1] !== suit).length
  const strength = tnSuitValue(hand, suit) + otherJacks * 1.6
  let limit = strength >= 10 ? 20 : strength >= 8.5 ? 19 : strength >= 7 ? 18 : strength >= 6 ? 17 : strength >= 5 ? 16 : 0
  // The partner already has the bid: only a really good hand goes over it.
  if (view.bidder === (seat + 2) % 4) limit = strength >= 10 ? limit : 0
  return view.minBid <= limit && view.minBid <= view.maxBid ? { action: 'bid', value: view.minBid } : { action: 'pass' }
}

function twentynineMove(view, seat) {
  if (view.phase === 'bid') return twentynineBid(view, seat)
  if (view.phase === 'trump') return { action: 'trump', suit: tnBestSuit(view.hand) }
  const { legal, trick } = view
  const play = (card) => ({ action: 'play', card })
  const cheap = (cards) => lowest(cards, (c) => tnWorth(c) * 10 - tnRank(c) + (view.trump === c[1] ? 6 : 0))
  if (!trick.length) {
    const jacks = legal.filter((c) => c[0] === 'J')
    if (jacks.length) return play(jacks.find((c) => c[1] !== view.trump) ?? jacks[0])
    return play(cheap(legal))
  }
  const led = trick[0].card[1]
  const trumpOut = view.revealed ? view.trump : null
  const beats = (a, b) => (a[1] === b[1] ? tnRank(a) < tnRank(b) : a[1] === trumpOut)
  const top = trick.filter((p) => p.card[1] === led || p.card[1] === trumpOut).reduce((a, b) => (beats(b.card, a.card) ? b : a))
  const points = trick.reduce((sum, p) => sum + tnWorth(p.card), 0)
  const last = trick.length === 3
  const partnerWins = top.seat === (seat + 2) % 4
  const partnerSafe = partnerWins && (last || top.card[0] === 'J' || top.card[1] === trumpOut)

  if (view.canReveal && !partnerWins && points > 0) return { action: 'reveal' }
  if (partnerSafe) return play(best(legal, (c) => tnWorth(c) * 10 + tnRank(c) - (c[1] === trumpOut ? 15 : 0) - (c[0] === 'J' && !last ? 25 : 0)))
  const winning = legal.filter((c) => beats(c, top.card))
  if (winning.length && !partnerWins) {
    if (last) return play(best(winning, (c) => tnWorth(c)))
    // The jack can't be beaten in its suit; with trumps, the smallest that wins.
    const jack = winning.find((c) => c[0] === 'J')
    if (jack) return play(jack)
    if (points > 0 || winning.some((c) => tnWorth(c) === 0)) return play(cheap(winning))
  }
  return play(cheap(legal))
}

// ---------------------------------------------------------------- carrom

const CARROM_MS = 1500
const CARROM_POWERS = [0.4, 0.6, 0.85]
// Radians. The computer is off by up to half of this, or it would hardly ever miss: with 0.18 it
// pockets a coin on about one shot in four.
const CARROM_WOBBLE = 0.18

/** Tries likely shots with the game's own physics and takes the one that turns out best. */
async function carromMove(state, seat, engine, ms = CARROM_MS) {
  const view = engine.view(state, seat)
  const { size, coin, striker, pocket, base, lineFrom, lineTo } = view
  const own = (c) => (seat === 1 ? [size - c[0], size - c[1]] : c)
  const mine = (i) => (i < 18 ? Math.floor(i / 9) === seat : view.covered === null)
  const targets = state.coins.map((c, i) => (c && mine(i) ? own(c) : null)).filter(Boolean)
  const pockets = [pocket, size - pocket].flatMap((px) => [pocket, size - pocket].map((py) => [px, py]))

  const shots = []
  for (const [cx, cy] of targets) {
    for (const [px, py] of pockets) {
      const far = Math.hypot(px - cx, py - cy) || 1
      const u = [(px - cx) / far, (py - cy) / far]
      // Where the striker has to be when it touches the coin to send it into this pocket.
      const [gx, gy] = [cx - u[0] * (coin + striker), cy - u[1] * (coin + striker)]
      for (let x = 0; x <= 1.001; x += 0.1) {
        const [dx, dy] = [gx - (lineFrom + x * (lineTo - lineFrom)), gy - base]
        const way = Math.hypot(dx, dy) || 1
        const straight = (dx * u[0] + dy * u[1]) / way
        if (straight < 0.3) continue
        shots.push({ x: Math.min(1, x), angle: Math.atan2(dx, -dy), promise: straight * 2 - (way + far) / size })
      }
    }
  }
  shots.sort((a, b) => b.promise - a.promise)

  const inNow = view.score[seat]
  const theirsNow = view.score[1 - seat]
  const ends = Date.now() + ms
  const middle = Math.atan2(size / 2 - (lineFrom + lineTo) / 2, base - size / 2)
  let choice = { x: 0.5, angle: middle, power: state.shots < 2 ? 1 : 0.6 }
  let high = -Infinity
  for (const shot of shots.slice(0, 30)) {
    for (const power of CARROM_POWERS) {
      if (Date.now() > ends) break
      const input = { x: shot.x, angle: shot.angle, power }
      const { state: next, result } = engine.move(state, seat, input)
      const after = engine.view(next, seat)
      let score = (after.score[seat] - inNow) * 10 - (after.score[1 - seat] - theirsNow) * 7
      if (next.turn === seat) score += 6
      if (next.pending) score += 4
      if (next.last.note.startsWith('Foul')) score -= 12
      if (result) score += result.winners.includes(seat) ? 100 : -100
      if (score > high) [high, choice] = [score, input]
    }
    if (high >= 100 || Date.now() > ends) break
    await breathe()
  }
  return { ...choice, angle: choice.angle + (Math.random() - 0.5) * CARROM_WOBBLE }
}

// ---------------------------------------------------------------- all games

/**
 * The computer's move for `seat`. `engine` is that game's rules, `state` the full game.
 * `ms` limits the thinking in chess and carrom.
 */
export async function botMove(game, engine, state, seat, ms) {
  switch (game) {
    case 'chess':
      return chessMove(state, ms)
    case 'ludo':
      return ludoMove(state, seat, engine)
    case 'callbreak':
      return callbreakMove(engine.view(state, seat), seat)
    case 'twentynine':
      return twentynineMove(engine.view(state, seat), seat)
    case 'carrom':
      return carromMove(state, seat, engine, ms)
    default:
      throw new Error(`No computer player for ${game}`)
  }
}
