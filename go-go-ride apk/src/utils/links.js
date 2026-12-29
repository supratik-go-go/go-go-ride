/**
 * The address if it is safe to open, otherwise undefined: web pages, calls, SMS, email and this app's
 * own pages. Anything else (such as "javascript:") could run code inside the app.
 */
export function safeLink(url) {
  const text = String(url ?? '').trim()
  return /^(https?:\/\/|tel:|sms:|mailto:|\/(?!\/))/i.test(text) ? text : undefined
}
