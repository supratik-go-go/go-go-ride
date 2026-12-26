import callbreak from '../assets/games/callbreak.svg'
import carrom from '../assets/games/carrom.svg'
import chess from '../assets/games/chess.svg'
import ludo from '../assets/games/ludo.svg'
import twentynine from '../assets/games/twentynine.svg'

/** The five games that can be played offline, online or in a room. */
export const BOARD_GAMES = [
  { id: 'chess', name: 'Chess', players: '2 players', art: chess },
  { id: 'ludo', name: 'Ludo', players: '2 players', art: ludo },
  { id: 'callbreak', name: 'Call Break', players: '4 players', art: callbreak },
  { id: 'twentynine', name: '29', players: '4 players in 2 teams', art: twentynine },
  { id: 'carrom', name: 'Carrom', players: '2 players', art: carrom },
]
