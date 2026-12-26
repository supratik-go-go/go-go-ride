// Offline games run the server's own rules and computer players on the phone, so both ways of
// playing always follow the same rules. '@games' is backend-node/src/games (vite.config.js).
import { botMove } from '@games/bots.js'
import { callbreak } from '@games/callbreak.js'
import { carrom } from '@games/carrom.js'
import { chess } from '@games/chess.js'
import { ludo } from '@games/ludo.js'
import { twentynine } from '@games/twentynine.js'

const RULES = { chess, ludo, callbreak, twentynine, carrom }

export const rulesFor = (game) => (Object.hasOwn(RULES, game) ? RULES[game] : null)
export { botMove }

const keyOf = (game) => `gogo.offline.${game}`

/** The unfinished game on this phone, or null. */
export function savedGame(game) {
  try {
    const saved = JSON.parse(localStorage.getItem(keyOf(game)))
    // Asking the rules whose turn it is also proves the saved game is readable.
    return saved && Number.isInteger(rulesFor(game).turn(saved)) ? saved : null
  } catch {
    return null
  }
}

/** Remember the game so far; null forgets it. */
export function saveGame(game, state) {
  try {
    if (state) localStorage.setItem(keyOf(game), JSON.stringify(state))
    else localStorage.removeItem(keyOf(game))
  } catch {
    /* storage is full or blocked: the game still works, it just can't be resumed */
  }
}
