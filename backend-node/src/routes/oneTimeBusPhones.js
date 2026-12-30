// ONE-TIME step (2026-12-31), to be removed as soon as it has run: puts the owner's bus phone numbers
// back, which the new bus list of 2026-12-26 came without. The live MySQL can't be reached from
// outside, so the server does it. Only the exact file made on the owner's PC is accepted, by its
// SHA-256; the numbers themselves are not in git. ?undo=1 with the same file takes them out again.
import crypto from 'node:crypto'
import express, { Router } from 'express'
import { run, tx } from '../db.js'
import { ApiError } from '../utils/errors.js'
import { ok } from '../utils/http.js'

const FILE = 'cee759c8e422e89a3f62307b86beb94d8f551b0ab52a6e02f7d568b88420a3f3'

const router = Router()

router.post('/one-time/bus-phones', express.raw({ type: 'application/octet-stream', limit: '20kb' }), async (req, res) => {
  const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0)
  if (crypto.createHash('sha256').update(body).digest('hex') !== FILE) throw ApiError.forbidden()
  const undo = req.query.undo === '1'
  const rows = JSON.parse(body.toString('utf8'))
  const skipped = []
  await tx(async () => {
    for (const [id, name, phone] of rows) {
      // Never writes over a number that somebody entered in the meantime.
      const { changes } = undo
        ? await run('UPDATE buses SET contact_number = NULL WHERE id = ? AND contact_number = ?', id, phone)
        : await run("UPDATE buses SET contact_number = ? WHERE id = ? AND bus_name = ? AND COALESCE(contact_number, '') = ''", phone, id, name)
      if (!changes) skipped.push(id)
    }
  })
  ok(res, { undo, changed: rows.length - skipped.length, skipped })
})

export default router
