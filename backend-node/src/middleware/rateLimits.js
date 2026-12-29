// How often one internet address may call, on the live server only (429 "slow down" beyond it).
import rateLimit from 'express-rate-limit'
import { config } from '../config.js'

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE

const limited = (windowMs, limit) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => !config.isProd,
    handler: (req, res) =>
      res.status(429).json({ success: false, message: 'Too many requests, please slow down', code: 'TOO_MANY_REQUESTS' }),
  })

export function useRateLimits(app) {
  // Signing in and getting codes.
  app.use(['/api/auth/login', '/api/auth/register', '/api/auth/otp', '/api/auth/password', '/api/auth/phone-check/start', '/api/auth/google'], limited(15 * MINUTE, 20))

  // Where a signed-in person types the password or a code again.
  const passwordLimit = limited(15 * MINUTE, 20)
  app.post(['/api/auth/change-password', '/api/users/me/email/code', '/api/users/me/email/confirm'], passwordLimit)
  app.delete('/api/users/me', passwordLimit)

  // Photos and documents: each keeps up to 5 MB on the disk.
  app.post(
    ['/api/users/me/avatar', '/api/local-cars/:id/photo', '/api/local-cars/:id/photos', '/api/buses/:busId/documents', '/api/ticket-photos'],
    limited(HOUR, 30),
  )

  // Forms that work without signing in.
  app.post(['/api/support/tickets', '/api/rides/notify-me'], limited(HOUR, 20))

  // Compares what was heard with every stop name.
  app.post('/api/stops/voice-trip', limited(MINUTE, 60))

  // Each score adds a row.
  app.use('/api/games/pingball/score', limited(MINUTE, 30))

  app.use('/api', limited(MINUTE, 300))
}
