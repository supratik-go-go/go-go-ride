// Passwords, one-time codes and sign-in tokens (JWT).
//
// bcrypt and HS256 match the old Python service, so password hashes made there keep working.
import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import { ApiError } from '../utils/errors.js'

export const hashPassword = (plain) => bcrypt.hashSync(plain, 10)
export function verifyPassword(plain, hashed) {
  if (!hashed) return false
  try {
    return bcrypt.compareSync(plain, hashed)
  } catch {
    return false
  }
}
export const hashCode = (code) => bcrypt.hashSync(code, 8)
export const verifyCode = (code, hashed) => {
  try {
    return bcrypt.compareSync(code, hashed)
  } catch {
    return false
  }
}

export function createAccessToken(userId, role, phone) {
  return jwt.sign({ sub: userId, role, phone }, config.jwtAccessSecret, {
    algorithm: 'HS256',
    expiresIn: config.accessTokenMinutes * 60,
  })
}

/** -> { token, expiresAt (ms) }. A random jti keeps two tokens issued in the same second distinct. */
export function createRefreshToken(userId) {
  const expiresAt = Date.now() + config.refreshTokenDays * 86400000
  const token = jwt.sign({ sub: userId, jti: crypto.randomBytes(8).toString('hex') }, config.jwtRefreshSecret, {
    algorithm: 'HS256',
    expiresIn: config.refreshTokenDays * 86400,
  })
  return { token, expiresAt }
}

export function decodeAccessToken(token) {
  try {
    return jwt.verify(token, config.jwtAccessSecret, { algorithms: ['HS256'] })
  } catch {
    throw ApiError.unauthorized('Invalid or expired token')
  }
}

export function decodeRefreshToken(token) {
  try {
    return jwt.verify(token, config.jwtRefreshSecret, { algorithms: ['HS256'] })
  } catch {
    throw ApiError.unauthorized('Invalid or expired refresh token')
  }
}

/** Refresh tokens are stored hashed so a database leak cannot replay them. */
export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex')
