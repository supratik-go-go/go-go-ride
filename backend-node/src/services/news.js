// Headlines for the app's Daily News tab, read from publishers' public RSS feeds.
// Only the headline, picture, source, time and link are shown; the story opens on the publisher's site.
// Few Bengali papers have a share market feed, so its stories are picked out of their business pages.
const SHARES = new RegExp(
  String.raw`শেয়ার|সেনসেক্স|নিফটি|স্টক|আইপিও|মিউচুয়াল|মাল্টিব্যাগার|ডিভিডেন্ড|দালাল স্ট্রিট|সেবি|\b(shares?|stocks?|sensex|nifty|ipo|mutual funds?|sip|sebi|multibagger|dividend|dalal|bse|nse)\b`.normalize('NFC'),
  'i',
)

const FEEDS = {
  en: {
    local: [
      { source: 'Times of India', url: 'https://timesofindia.indiatimes.com/rssfeeds/-2128830821.cms' },
      { source: 'The Hindu', url: 'https://www.thehindu.com/news/national/west-bengal/feeder/default.rss' },
    ],
    national: [
      { source: 'Times of India', url: 'https://timesofindia.indiatimes.com/rssfeeds/-2128936835.cms' },
      { source: 'The Hindu', url: 'https://www.thehindu.com/news/national/feeder/default.rss' },
    ],
    international: [
      { source: 'BBC News', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
      { source: 'The Hindu', url: 'https://www.thehindu.com/news/international/feeder/default.rss' },
    ],
    market: [
      { source: 'Economic Times', url: 'https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms' },
      { source: 'Mint', url: 'https://www.livemint.com/rss/markets' },
      { source: 'BusinessLine', url: 'https://www.thehindubusinessline.com/markets/feeder/default.rss' },
    ],
  },
  bn: {
    local: [
      { source: 'ABP Ananda', url: 'https://bengali.abplive.com/news/kolkata/feed' },
      { source: 'Sangbad Pratidin', url: 'https://www.sangbadpratidin.in/category/bengal/feed/', fromPage: true },
    ],
    national: [
      { source: 'ABP Ananda', url: 'https://bengali.abplive.com/news/india/feed' },
      { source: 'Sangbad Pratidin', url: 'https://www.sangbadpratidin.in/category/india/feed/', fromPage: true },
      { source: 'TV9 Bangla', url: 'https://tv9bangla.com/india/feed' },
    ],
    international: [
      { source: 'ABP Ananda', url: 'https://bengali.abplive.com/news/world/feed' },
      { source: 'Sangbad Pratidin', url: 'https://www.sangbadpratidin.in/category/world/feed/', fromPage: true },
      { source: 'BBC Bangla', url: 'https://feeds.bbci.co.uk/bengali/rss.xml' },
    ],
    market: [
      { source: 'Sangbad Pratidin', url: 'https://www.sangbadpratidin.in/tag/share-market/feed/', fromPage: true },
      { source: 'News18 Bangla', url: 'https://bengali.news18.com/commonfeeds/v1/ben/rss/business.xml', only: SHARES },
      { source: 'ABP Ananda', url: 'https://bengali.abplive.com/business/feed', only: SHARES },
      { source: 'TV9 Bangla', url: 'https://tv9bangla.com/business/feed', only: SHARES },
      { source: 'Asianet News', url: 'https://bangla.asianetnews.com/rss/business', only: SHARES },
    ],
  },
}
const CACHE_MS = 30 * 60 * 1000
const TIMEOUT_MS = 8000
const LIMIT = 40
const PER_FEED = 20
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000 // the share market tag goes back many months

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

function clean(raw) {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (all, name) => ENTITIES[name.toLowerCase()] ?? all)
    .replace(/\s+/g, ' ')
    .trim()
}

function tag(item, name) {
  const match = item.match(new RegExp(String.raw`<${name}(?:\s[^>]*)?>([\s\S]*?)</${name}>`, 'i'))
  return match ? clean(match[1]) : ''
}

/** The publishers' own small copies: the full pictures are up to 2 MB, too much for mobile data. */
const SMALLER = [
  [/^(https:\/\/\w+-i\.thgim\.com\/.+\/alternates\/)LANDSCAPE_\d+\//, '$1LANDSCAPE_320/'],
  [/^https:\/\/(?:static\.toiimg|timesofindia\.indiatimes)\.com\/photo\/(?:msid-)?(\d+).*$/, 'https://static.toiimg.com/thumb/msid-$1,width-320,resizemode-4/$1.jpg'],
  [/^https:\/\/img\.etimg\.com\/photo\/msid-(\d+).*$/, 'https://img.etimg.com/thumb/msid-$1,width-320,resizemode-4/$1.jpg'],
  [/^(https:\/\/feeds\.abplive\.com\/[^?]+)$/, '$1?impolicy=abp_cdn&imwidth=320'],
  [/^(https:\/\/images\.news18\.com\/[^?]+)$/, '$1?im=Resize,width=320'],
  [/^(https:\/\/static\.asianetnews\.com\/images\/)w-\d+,h-\d+/, '$1w-320,h-180'],
  [/^(https:\/\/images\.tv9bangla\.com\/[^?]+)$/, '$1?w=320'],
  [/^(https:\/\/www\.livemint\.com\/lm-img\/.+\/)1600x900\/logo\//, '$1382x214/'],
]

/** `html` is where the picture was found: WordPress sites list its small copy there, with a height we can't guess. */
function smallCopy(url, html) {
  const rule = SMALLER.find(([pattern]) => pattern.test(url))
  if (rule) return url.replace(...rule)
  const [, name, ending] = url.match(/^(.+\/wp-content\/uploads\/.+?)(?:-\d+x\d+)?(\.\w+)$/) ?? []
  const at = name ? html.indexOf(`${name}-300x`) : -1
  const size = at < 0 ? null : html.slice(at + name.length).match(/^-300x\d+/)?.[0]
  return size ? name + size + ending : url
}

function picture(item) {
  const found = [
    ...item.matchAll(/<media:(?:content|thumbnail)\b[^>]*>/gi),
    ...item.matchAll(/<enclosure\b[^>]*>/gi),
    ...item.matchAll(/<img\b[^>]*>/gi),
  ]
  for (const [element] of found) {
    const url = clean(element.match(/\s(?:url|src)="([^"]+)"/i)?.[1] ?? '')
    if (!/^https:\/\//i.test(url) || /medium="(?:video|audio)"|\.(?:mp3|mp4|m3u8)\b/i.test(element)) continue
    return smallCopy(url, item)
  }
  return null
}

export function parseFeed(xml, source) {
  const items = []
  for (const [, item] of xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)) {
    const title = tag(item, 'title')
    const url = tag(item, 'link')
    const time = Date.parse(tag(item, 'pubDate'))
    if (!title || !/^https:\/\//i.test(url)) continue
    items.push({ title, url, image: picture(item), source, publishedAt: Number.isNaN(time) ? null : new Date(time).toISOString() })
  }
  return items
}

const PAGE_TIMEOUT_MS = 4000
const pagePictures = new Map()

/** The picture a paper shows when its story is shared, for a paper whose feed has almost none. */
async function pagePicture(url) {
  if (pagePictures.has(url)) return pagePictures.get(url)
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(PAGE_TIMEOUT_MS), headers: { 'User-Agent': 'Mozilla/5.0 GO-GO-Ride' } })
    if (!response.ok) return null
    const html = await response.text()
    const found = clean(html.match(/<meta\b[^>]{0,300}?property="og:image"[^>]{0,300}?content="([^"]+)"/i)?.[1] ?? '')
    const image = /^https:\/\//i.test(found) ? smallCopy(found, html) : null
    if (pagePictures.size > 500) pagePictures.clear()
    pagePictures.set(url, image)
    return image
  } catch {
    return null
  }
}

async function readFeed({ source, url, only, fromPage }) {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'User-Agent': 'Mozilla/5.0 GO-GO-Ride' } })
  if (!response.ok) throw new Error(`${source}: HTTP ${response.status}`)
  const oldest = new Date(Date.now() - MAX_AGE_MS).toISOString()
  const items = parseFeed(await response.text(), source)
    .filter((item) => (!only || only.test(item.title.normalize('NFC'))) && (!item.publishedAt || item.publishedAt > oldest))
    .slice(0, PER_FEED)
  if (!fromPage) return items
  const { hostname } = new URL(url)
  return Promise.all(
    items.map(async (item) => (item.image || new URL(item.url).hostname !== hostname ? item : { ...item, image: await pagePicture(item.url) })),
  )
}

/** A picture on more than one story is a paper's general one, not a photo of that news (owner: only related photos). */
function onlyOwnPictures(items) {
  const uses = new Map()
  for (const { image } of items) uses.set(image, (uses.get(image) ?? 0) + 1)
  return items.map((item) => (uses.get(item.image) > 1 ? { ...item, image: null } : item))
}

const cache = new Map()

/** Newest first across the chosen feeds. A feed that is down never empties the list. */
export async function latestNews(lang, category) {
  const feeds = FEEDS[lang]?.[category] ?? FEEDS.en.local
  const saved = cache.get(feeds)
  if (saved && Date.now() - saved.at < CACHE_MS) return saved.items
  const results = await Promise.allSettled(feeds.map(readFeed))
  const unique = new Map(results.flatMap((r) => (r.status === 'fulfilled' ? r.value : [])).map((item) => [item.url, item]))
  const items = onlyOwnPictures([...unique.values()]).sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || '')).slice(0, LIMIT)
  if (items.length) cache.set(feeds, { items, at: Date.now() })
  return items.length ? items : (saved?.items ?? [])
}
