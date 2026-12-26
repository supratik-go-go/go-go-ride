// ONE-TIME step (2026-12-26), to be removed once the 23 buses that were left out of the new list are
// in: the live MySQL can't be reached from outside, so the server itself adds them. Only the exact
// files prepared on the owner's PC are accepted, by their SHA-256. They only add rows, in one transaction.
import crypto from 'node:crypto'
import express, { Router } from 'express'
import { pool } from '../db.js'
import { ApiError } from '../errors.js'
import { ok } from '../http.js'

const router = Router()

const FILES = {
  '384788330ba5cac967c5b88a62e43d1eb30ac45a3d3205f890c69e4cb60667c7': 'extra',
  'ed777a85b552131a180844cedcc1e45a24ddc5cd6c4113d794e189ef33acca85': 'extra-undo',
}
const ANSWER_MS = 80_000

/** What ran last: { step, state: 'running' | 'done' | 'failed', statement, of, seconds, result, error }. */
let job = null

async function runFile(step, sql) {
  const statements = sql
    .split(/;\r?\n/)
    .map((s) => s.replace(/^(\s*--[^\n]*\n|\s+)+/, '').trim())
    .filter((s) => s && !s.startsWith('--'))
  const started = Date.now()
  job = { step, state: 'running', statement: 0, of: statements.length, seconds: 0 }
  const conn = await pool.getConnection()
  try {
    let rows = null
    for (const statement of statements) {
      job.statement += 1
      // The tables' own collation, whatever the server's default for utf8mb4 is.
      ;[rows] = await conn.query(statement.startsWith('SET NAMES') ? 'SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci' : statement)
    }
    job = { ...job, state: 'done', result: rows }
  } catch (err) {
    await conn.query('ROLLBACK').catch(() => {})
    console.error(`[bus update] ${step} stopped at statement ${job.statement}:`, err.message)
    job = { ...job, state: 'failed', error: String(err.message).slice(0, 200) }
  } finally {
    job.seconds = Math.round((Date.now() - started) / 1000)
    conn.destroy() // its settings must not reach the next request
  }
}

router.get('/one-time/bus-update', (req, res) => ok(res, job))

router.post('/one-time/bus-update', express.raw({ type: 'application/octet-stream', limit: '2mb' }), async (req, res) => {
  const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0)
  const step = FILES[crypto.createHash('sha256').update(body).digest('hex')]
  if (!step) throw ApiError.forbidden()
  if (job?.state === 'running') throw ApiError.conflict('Still running')
  const work = runFile(step, body.toString('utf8'))
  // A request may take 120 seconds at most here; the work goes on and GET says how far it is.
  await Promise.race([work, new Promise((resolve) => setTimeout(resolve, ANSWER_MS))])
  ok(res, job)
})

export default router
