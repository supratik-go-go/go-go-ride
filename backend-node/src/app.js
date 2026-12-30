// Express application: middleware, web pages, files, API routes, errors.
import cors from 'cors'
import express from 'express'
import { config } from './config.js'
import { useRateLimits } from './middleware/rateLimits.js'
import { API_ROUTES } from './routes/index.js'
import oneTimeBusPhones from './routes/oneTimeBusPhones.js'
import site from './routes/site.js'
import { errorHandler, notFoundHandler } from './utils/errors.js'

export const app = express()

// Behind Hostinger's proxy: use X-Forwarded-For for the client IP.
app.set('trust proxy', 1)
app.disable('x-powered-by')

const localhost = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/
app.use(
  cors({
    origin(origin, cb) {
      // No Origin header = native app / server-to-server / same-origin.
      if (!origin || config.corsOrigins.includes(origin) || localhost.test(origin)) return cb(null, true)
      return cb(null, false)
    },
    credentials: true,
  }),
)

app.use(express.json({ limit: '1mb' }))
useRateLimits(app)

// Uploaded documents / photos.
app.use('/uploads', express.static(config.uploadDir, { fallthrough: false, maxAge: '7d' }))

// The APK offered by the download page, always sent as a file download.
app.use(
  '/download',
  express.static(config.downloadDir, {
    fallthrough: false,
    setHeaders(res, file) {
      res.setHeader('Cache-Control', 'no-cache')
      if (file.endsWith('.apk')) {
        res.setHeader('Content-Type', 'application/vnd.android.package-archive')
        res.setHeader('Content-Disposition', 'attachment; filename="GO-GO-Ride.apk"')
      }
    },
  }),
)

// go-goride.com itself: the "Download the app" page with About, Contact, Terms and Privacy (the last
// is required by the App Store and Google Play). robots.txt and llms.txt are plain files.
app.use(site)
app.use(express.static(config.publicDir, { index: false, maxAge: '1h' }))

app.get(config.apiPrefix, (req, res) =>
  res.json({ name: 'GO-GO Ride API', tagline: 'Smart local transport for West Bengal', version: '1.0.0' }),
)
for (const { router } of API_ROUTES) app.use(config.apiPrefix, router)
app.use(config.apiPrefix, oneTimeBusPhones)

app.use(notFoundHandler)
app.use(errorHandler)
