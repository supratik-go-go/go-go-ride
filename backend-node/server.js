// GO-GO Ride API - entry point (Hostinger Node.js app "entry file").
import express from 'express'
import { app } from './src/app.js'
import { config } from './src/config.js'
import { connect, ensureSchema } from './src/db.js'
import { startScheduler } from './src/jobs/alarmScheduler.js'
import { securityHeaders } from './src/middleware/securityHeaders.js'
import { checkMailbox, mailStatus } from './src/services/mail.js'
import { linkSmsPhone, smsStatus } from './src/services/sms.js'

// Last resort for errors outside a request (Express handles those inside one): log them so they
// show in the Hostinger logs. A rejected promise is logged and the API keeps serving; a thrown
// exception leaves the process in an unknown state, so it exits and Hostinger starts it again.
process.on('unhandledRejection', (err) => console.error('[unhandled rejection]', err))
process.on('uncaughtException', (err) => {
  console.error('[uncaught exception]', err)
  process.exit(1)
})

// Hostinger starts the app on the first visit and gives up when the port does not open quickly, so
// the server listens at once and connects to MySQL right after. Hostinger also stops the app when
// nobody uses it, so the first call of the morning wakes it: calls that arrive while the database is
// still connecting wait for it (up to WAIT_MS) instead of failing, because a failed "who is signed
// in" made the app show people as signed out. If the database can't be reached, calls get 503
// "starting", and /api/health says what the database is doing (no secrets), so a wrong setting
// shows up there instead of as a site that never starts. It never starts empty.
// `sms` says whether the phone that receives number-check SMS is linked (off | connecting | ok | error);
// `mail` whether the mailbox for forgot-password codes works (off | ok | error).
let database = 'starting'
const WAIT_MS = 30_000
let waiting = []
/** Resolves true once the database is ready, false after WAIT_MS or when it fails. */
const databaseReady = () =>
  database === 'ok'
    ? Promise.resolve(true)
    : database !== 'starting'
      ? Promise.resolve(false)
      : new Promise((resolve) => {
          const timer = setTimeout(() => resolve(false), WAIT_MS)
          waiting.push((ready) => {
            clearTimeout(timer)
            resolve(ready)
          })
        })
const wakeWaiting = (ready) => {
  for (const done of waiting) done(ready)
  waiting = []
}
const server = express()
server.disable('x-powered-by')
server.use(securityHeaders)
server.get(`${config.apiPrefix}/health`, (req, res) => {
  const ok = database === 'ok'
  // Answered here, before the app's own CORS: Settings > Server in the app reads it to test an address.
  res.set('Access-Control-Allow-Origin', '*')
  res.status(ok ? 200 : 503).json({ success: ok, status: ok ? 'ok' : 'starting', database, sms: smsStatus(), mail: mailStatus(), uptime: process.uptime(), timestamp: new Date().toISOString() })
})
server.use(async (req, res, next) =>
  (await databaseReady()) ? next() : res.status(503).json({ success: false, message: 'The server is starting. Try again in a moment.', code: 'STARTING' }),
)
server.use(app)
server.listen(config.port, () => {
  console.log(`GO-GO Ride API listening on port ${config.port}${config.apiPrefix} (${config.environment})`)
  console.log(`  uploads:  ${config.uploadDir}`)
})

async function startDatabase() {
  try {
    if (config.problem) throw new Error(config.problem)
    if (!config.mysql.user || !config.mysql.database) throw new Error('MYSQL_USER or MYSQL_DATABASE is not set (hPanel > Environment variables)')
    const host = await connect()
    await ensureSchema()
    database = 'ok'
    wakeWaiting(true)
    startScheduler()
    linkSmsPhone()
    checkMailbox()
    console.log(`  database: MySQL ${config.mysql.database} on ${host}:${config.mysql.port}`)
  } catch (err) {
    database = `error: ${err.tried || err.code || err.message}`.slice(0, 200)
    wakeWaiting(false)
    console.error('[db] could not reach the database; trying again in a minute:', err)
    setTimeout(startDatabase, 60_000)
  }
}
startDatabase()
