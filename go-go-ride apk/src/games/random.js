// Stands in for node:crypto in the app (alias in vite.config.js). The game rules in
// backend-node/src/games ask it for one thing only.

/** A whole number from `min` up to, not including, `max`; one argument means from 0. */
export function randomInt(min, max) {
  const [low, high] = max === undefined ? [0, min] : [min, max]
  return low + Math.floor(Math.random() * (high - low))
}
