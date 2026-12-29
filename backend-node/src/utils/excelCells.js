// Reading cells of the owner's Excel sheets.

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']

export const text = (v) => (v === null || v === undefined ? '' : String(v).trim())

export function readDays(raw) {
  const value = text(raw).toUpperCase().replace(/\s+/g, '')
  if (!value || value === 'DAILY' || value === 'EVERYDAY') return DAYS
  const days = []
  for (const part of value.split(/[,/]+/).filter(Boolean)) {
    const [from, to] = part.split('-').map((d) => DAYS.indexOf(d.slice(0, 3)))
    if (from < 0 || (part.includes('-') && to < 0)) return null
    if (!part.includes('-')) days.push(DAYS[from])
    else for (let i = from; ; i = (i + 1) % 7) {
      days.push(DAYS[i])
      if (i === to) break
    }
  }
  return [...new Set(days)]
}
