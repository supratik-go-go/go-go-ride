// The public pages of go-goride.com: the download page, About, Contact, Terms, Privacy and Delete account.
// Contact details and the facts for search engines and AI tools (JSON-LD) are written into the page
// here, because those readers don't run the page's scripts.
import { Router } from 'express'
import { readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { config } from '../config.js'
import { PAGE_POLICY } from '../middleware/securityHeaders.js'
import { loadSettings } from '../serialize.js'

const SITE = 'https://go-goride.com'
const router = Router()
const page = (name) => readFileSync(join(config.publicDir, name), 'utf8')
// With the day each page's text last changed, for the sitemap.
const PAGES = {
  '/': [page('index.html'), '2026-12-27'],
  '/about': [page('about.html'), '2026-12-29'],
  '/contact': [page('contact.html'), '2026-12-27'],
  '/terms': [page('terms.html'), '2026-12-29'],
  '/privacy': [page('privacy.html'), '2026-12-29'],
  // Google Play asks for a page about deleting the account that works without the app.
  '/delete-account': [page('delete-account.html'), '2026-12-29'],
}
const HOME_MARKDOWN = page('index.md')

// The values the server started with. They are nobody's real contact, so they are never published.
const SAMPLES = ['support@gogoride.com', '+91 98300 00000', '+91 12345 43210', '123, Transport Office Road, Kolkata, West Bengal - 700001']
const real = (value) => (value && !SAMPLES.includes(value.trim()) ? value.trim() : null)

/** What the owner filled in under Admin > Settings. The pages still open when the database doesn't answer. */
async function contactDetails() {
  const row = await loadSettings().catch(() => null)
  return { email: real(row?.supportEmail), phone: real(row?.contactNumber), address: real(row?.address) }
}

const escapeHtml = (text) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const dialable = (phone) => phone.replace(/[^+\d]/g, '')

function contactHtml({ email, phone, address }) {
  const parts = []
  if (phone) parts.push(`Call <a href="tel:${dialable(phone)}">${escapeHtml(phone)}</a>`)
  if (email) parts.push(`Email <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>`)
  if (address) parts.push(escapeHtml(address))
  parts.push('In the app: Profile → Help &amp; Support')
  return parts.join(' · ')
}

/** The app version on offer: { version, builtAt, ... } */
const appInfo = () => readFile(join(config.downloadDir, 'app-info.json'), 'utf8').then(JSON.parse, () => null)

async function facts({ email, phone, address }) {
  const app = await appInfo()
  const area = { '@type': 'State', name: 'West Bengal', containedInPlace: { '@type': 'Country', name: 'India' } }
  const graph = [
    {
      '@type': 'Organization',
      '@id': `${SITE}/#organization`,
      name: 'GO-GO Ride',
      url: `${SITE}/`,
      logo: `${SITE}/assets/logo.png`,
      image: `${SITE}/assets/hero.jpg`,
      slogan: 'Your Journey, Our Responsibility',
      description: 'GO-GO Ride makes a free Android app for local transport in West Bengal, India.',
      areaServed: area,
      ...(email && { email }),
      ...(phone && { telephone: dialable(phone) }),
      ...(address && { address: { '@type': 'PostalAddress', streetAddress: address, addressCountry: 'IN' } }),
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        url: `${SITE}/contact`,
        areaServed: 'IN',
        ...(email && { email }),
        ...(phone && { telephone: dialable(phone) }),
      },
    },
    { '@type': 'WebSite', '@id': `${SITE}/#website`, name: 'GO-GO Ride', url: `${SITE}/`, inLanguage: 'en', publisher: { '@id': `${SITE}/#organization` } },
    {
      '@type': 'MobileApplication',
      '@id': `${SITE}/#app`,
      name: 'GO-GO Ride',
      operatingSystem: 'Android 7.0 or newer',
      applicationCategory: 'TravelApplication',
      description: 'Bus search and timetables for West Bengal, arrival alarms, local vehicles, news and games.',
      url: `${SITE}/`,
      downloadUrl: `${SITE}/download/GO-GO-Ride.apk`,
      image: `${SITE}/assets/icon-192.png`,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
      areaServed: area,
      publisher: { '@id': `${SITE}/#organization` },
      ...(app?.version && { softwareVersion: app.version }),
    },
  ]
  // "<" would let a setting close the script element.
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`
}

for (const [path, [html]] of Object.entries(PAGES)) {
  router.get(path, async (req, res) => {
    // Hostinger's cache keeps one copy per address, so it could hand the Markdown copy to a browser.
    res.set('Cache-Control', 'private, no-cache')
    res.set('Content-Security-Policy', PAGE_POLICY)
    if (path === '/') {
      res.set('Link', '</llms.txt>; rel="describedby"; type="text/plain", </index.md>; rel="alternate"; type="text/markdown"')
      res.vary('Accept')
      if (req.accepts(['text/html', 'text/markdown']) === 'text/markdown') return res.type('text/markdown').send(HOME_MARKDOWN)
    }
    const contact = await contactDetails()
    // Functions, so a "$" in a setting is not read as a pattern.
    const line = contactHtml(contact)
    const data = await facts(contact)
    res.type('html').send(html.replaceAll('<!--contact-->', () => line).replace('<!--facts-->', () => data))
  })
}
router.get('/index.html', (req, res) => res.redirect(301, '/'))

router.get('/sitemap.xml', async (req, res) => {
  const built = (await appInfo())?.builtAt?.slice(0, 10) ?? ''
  const urls = Object.entries(PAGES).map(([path, [, changed]]) => {
    // The download page also changes with every app version.
    const day = path === '/' && built > changed ? built : changed
    return `  <url><loc>${SITE}${path}</loc><lastmod>${day}</lastmod></url>\n`
  })
  res.set('Cache-Control', 'public, max-age=3600')
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('')}</urlset>\n`)
})

export default router
