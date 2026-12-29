// Safety headers on every answer (pages, API, photos): browsers then stay on https, never guess a
// file's type, and don't show the site inside somebody else's page. The app itself doesn't need them.
import { config } from '../config.js'

const HALF_A_YEAR = 180 * 24 * 60 * 60

export function securityHeaders(req, res, next) {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  })
  if (config.isProd) res.set('Strict-Transport-Security', `max-age=${HALF_A_YEAR}`)
  next()
}

/** For the web pages: only their own scripts, styles and pictures, nothing from other sites. */
export const PAGE_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')
