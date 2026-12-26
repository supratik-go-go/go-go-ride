import { appliedTheme } from '../../utils/theme'

const TEXT = {
  en: {
    title: 'Share market today',
    market: 'Market',
    shares: 'Shares',
    loading: 'Loading prices. They need an internet connection.',
    note: 'Prices come from TradingView and can be late or from the last closing. This is only information, not advice to buy or sell.',
    names: { sensex: 'Sensex', gold: 'Gold ($ an ounce)', dollar: '1 US dollar in rupees', oil: 'Crude oil ($ a barrel)', sbi: 'State Bank of India' },
  },
  bn: {
    title: 'আজকের শেয়ার বাজার',
    market: 'বাজার',
    shares: 'শেয়ার',
    loading: 'দাম লোড হচ্ছে। এর জন্য ইন্টারনেট লাগবে।',
    note: 'দাম TradingView থেকে নেওয়া। দেরিতে আসতে পারে বা আগের দিনের শেষ দাম হতে পারে। এটি শুধু তথ্য, কেনাবেচার পরামর্শ নয়।',
    names: { sensex: 'সেনসেক্স', gold: 'সোনা (১ আউন্স, $)', dollar: '১ মার্কিন ডলার, টাকায়', oil: 'খনিজ তেল (১ ব্যারেল, $)', sbi: 'স্টেট ব্যাঙ্ক' },
  },
}

/**
 * Sensex, gold, the dollar and well-known shares, in TradingView's free widget. It is loaded as a
 * frame, not as their script, so it cannot read anything of the app. The Nifty is missing because
 * NSE does not allow its prices in free widgets.
 */
export function MarketPrices({ lang }) {
  const text = TEXT[lang] ?? TEXT.en
  const { names } = text
  const settings = {
    colorTheme: appliedTheme(),
    isTransparent: false, // covers the loading text once the prices are drawn; the widget doesn't tell when
    dateRange: '1D',
    showChart: false,
    showSymbolLogo: true,
    showFloatingTooltip: false,
    locale: 'en',
    largeChartUrl: '',
    width: '100%',
    height: '100%',
    tabs: [
      {
        title: text.market,
        symbols: [
          { s: 'BSE:SENSEX', d: names.sensex },
          { s: 'OANDA:XAUUSD', d: names.gold },
          { s: 'FX_IDC:USDINR', d: names.dollar },
          { s: 'TVC:UKOIL', d: names.oil },
        ],
      },
      {
        title: text.shares,
        symbols: [
          { s: 'BSE:RELIANCE', d: 'Reliance' },
          { s: 'BSE:TCS', d: 'TCS' },
          { s: 'BSE:HDFCBANK', d: 'HDFC Bank' },
          { s: 'BSE:SBIN', d: names.sbi },
          { s: 'BSE:ITC', d: 'ITC' },
          { s: 'BSE:COALINDIA', d: 'Coal India' },
        ],
      },
    ],
  }

  return (
    <section className="card px-market" aria-label={text.title} lang={lang}>
      <h2>{text.title}</h2>
      <div className="px-market-frame">
        <span>{text.loading}</span>
        <iframe
          key={lang}
          title={text.title}
          src={`https://www.tradingview-widget.com/embed-widget/market-overview/?locale=en#${encodeURIComponent(JSON.stringify(settings))}`}
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        />
      </div>
      <p>{text.note}</p>
    </section>
  )
}
