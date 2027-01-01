import { gym } from '../config/gym.config'
import type { Weekday } from '../config/types'

/** Thin adapter over the gym config, so the engine never hard-codes a gym. */
export const GYM = {
  id: gym.id,
  name: gym.name,
  short: gym.shortName,
  phone: gym.phones[0]!.display,
  phoneRaw: gym.phones[0]!.raw,
  address: `${gym.address.line1}, ${gym.address.line2}, ${gym.address.locality}, ${gym.address.city} ${gym.address.pin}`,
  shortAddress: `${gym.address.landmark}, ${gym.address.locality}`,
  instagram: gym.instagram.handle,
} as const

export const GST_RATE = gym.gstRate
export { gym }

export function hoursOn(d = new Date()) {
  return gym.hours[d.getDay() as Weekday]
}

/** Earliest open / latest close across the week (for charts). */
export const OPEN_HOUR = Math.min(...Object.values(gym.hours).map((h) => h.open ?? 24))
export const CLOSE_HOUR = Math.max(...Object.values(gym.hours).map((h) => h.close ?? 0))

export function fmtHour(h: number): string {
  const hh = Math.floor(h)
  const mm = Math.round((h - hh) * 60)
  const ap = hh >= 12 ? 'PM' : 'AM'
  return `${hh % 12 || 12}${mm ? `:${String(mm).padStart(2, '0')}` : ''} ${ap}`
}

/** Next opening time as text, e.g. "6 AM" or "7 AM Sunday". */
export function nextOpenText(d = new Date()): string {
  const h = d.getHours() + d.getMinutes() / 60
  const today = hoursOn(d)
  if (today.open !== null && h < today.open) return fmtHour(today.open)
  const n = new Date(d)
  for (let i = 1; i <= 7; i++) {
    n.setDate(d.getDate() + i)
    const x = hoursOn(n)
    if (x.open !== null) return `${fmtHour(x.open)}${i === 1 ? ' tomorrow' : ` ${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][n.getDay()]}`}`
  }
  return ''
}

export const telHref = (raw: string) => `tel:+${raw}`
export const waHref = (text = `Hi ${gym.shortName}, I'd like to know about memberships.`) => `https://wa.me/${gym.whatsapp}?text=${encodeURIComponent(text)}`
export const igHref = `https://www.instagram.com/${gym.instagram.handle}/`
