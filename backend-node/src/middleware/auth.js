// Who may use an address: requireUser, optionalUser, requireAdmin, requireSuperAdmin, requireOwner.
import { byId } from '../db.js'
import { decodeAccessToken } from '../services/credentials.js'
import { ApiError } from '../utils/errors.js'
import { ADMIN_ROLES } from '../validation/enums.js'

function bearer(req) {
  const h = req.headers.authorization || ''
  const m = /^Bearer\s+(\S.*)$/i.exec(h)
  return m ? m[1].trim() : null
}

async function loadUser(token) {
  const payload = decodeAccessToken(token)
  const user = await byId('users', payload.sub)
  if (!user) throw ApiError.unauthorized('Account no longer exists')
  if (user.status !== 'ACTIVE') throw ApiError.forbidden(`Account is ${String(user.status).toLowerCase()}`)
  return user
}

/** Requires a valid token; sets req.user (raw User row). */
export async function requireUser(req, res, next) {
  const token = bearer(req)
  if (!token) return next(ApiError.unauthorized())
  try {
    req.user = await loadUser(token)
    next()
  } catch (err) {
    next(err)
  }
}

/** Attaches req.user when a valid token is present; never rejects. */
export async function optionalUser(req, res, next) {
  const token = bearer(req)
  req.user = null
  if (token) {
    try {
      req.user = await loadUser(token)
    } catch {
      req.user = null
    }
  }
  next()
}

export const isAdmin = (user) => Boolean(user && ADMIN_ROLES.includes(user.role))

/** requireRoles('ADMIN','SUPER_ADMIN') - includes requireUser. */
export function requireRoles(...roles) {
  return [
    requireUser,
    (req, res, next) => (roles.includes(req.user.role) ? next() : next(ApiError.forbidden())),
  ]
}

export const requireAdmin = requireRoles('ADMIN', 'SUPER_ADMIN')
export const requireSuperAdmin = requireRoles('SUPER_ADMIN')
export const requireOwner = requireRoles('BUS_OWNER', 'ADMIN', 'SUPER_ADMIN')

/** Device and IP recorded on the login activity trail. */
export const clientContext = (req) => ({
  device: req.headers['user-agent'] || null,
  // IPv4 clients arrive as "::ffff:1.2.3.4" on a dual-stack socket; store the plain address.
  ip: req.ip ? req.ip.replace(/^::ffff:/, '') : null,
})
