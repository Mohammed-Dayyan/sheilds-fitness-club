import { addDays, daysFromToday, monthLabel, parseDate, today, toISODate } from './date'
import { OPEN_HOUR, CLOSE_HOUR, hoursOn, gym } from './gym'
import { inr } from './format'
import type { CheckIn, Equipment, Member, Offer, Payment, Plan } from './types'

export type MemberStatus = 'active' | 'expiring' | 'expired' | 'at-risk' | 'frozen'

export function isFrozen(m: Member, on = today()): boolean {
  return m.freezes.some((f) => f.from <= on && f.to >= on && f.from !== f.to)
}

export function memberStatus(m: Member): MemberStatus {
  const d = daysFromToday(m.endDate)
  if (d < 0) return 'expired'
  if (isFrozen(m)) return 'frozen'
  if (d <= 7) return 'expiring'
  if (m.lastVisit && -daysFromToday(m.lastVisit) >= 10) return 'at-risk'
  return 'active'
}

export const STATUS_LABEL: Record<MemberStatus, string> = {
  active: 'Active',
  expiring: 'Ends this week',
  expired: 'Lapsed',
  'at-risk': 'Not seen 10+ days',
  frozen: 'Frozen',
}

export function daysSinceVisit(m: Member): number {
  return m.lastVisit ? -daysFromToday(m.lastVisit) : 99
}

/** Members checked in within the last 75 minutes. */
export function inGymNow(checkins: CheckIn[], now = Date.now()): CheckIn[] {
  const cut = now - 75 * 60000
  const seen = new Set<string>()
  const out: CheckIn[] = []
  for (let i = checkins.length - 1; i >= 0; i--) {
    const c = checkins[i]!
    const t = new Date(c.ts).getTime()
    if (t < cut) break
    if (t > now || seen.has(c.memberId)) continue
    seen.add(c.memberId)
    out.push(c)
  }
  return out
}

/** Average check-ins per hour for a weekday (0=Sun) over the last 4 weeks. */
export function busyByHour(checkins: CheckIn[], weekday?: number): { hour: number; label: string; avg: number }[] {
  const counts = new Map<number, number>()
  const days = new Set<string>()
  const T = today()
  for (const c of checkins) {
    const d = new Date(c.ts)
    const iso = toISODate(d)
    if (iso === T) continue
    if (weekday !== undefined && d.getDay() !== weekday) continue
    days.add(iso)
    counts.set(d.getHours(), (counts.get(d.getHours()) ?? 0) + 1)
  }
  const n = Math.max(1, days.size)
  const out = []
  const wh = weekday !== undefined ? gym.hours[weekday as 0] : { open: OPEN_HOUR, close: CLOSE_HOUR }
  if (wh.open === null || wh.close === null) return []
  for (let h = Math.floor(wh.open); h < wh.close; h++) {
    out.push({ hour: h, label: hourLabel(h), avg: Math.round(((counts.get(h) ?? 0) / n) * 10) / 10 })
  }
  return out
}

export function hourLabel(h: number): string {
  const ap = h >= 12 ? 'pm' : 'am'
  return `${h % 12 || 12}${ap}`
}

export function crowdLevel(n: number): { label: string; tone: 'go' | 'warn' | 'crest'; pct: number } {
  const cap = 45
  const pct = Math.min(1, n / cap)
  if (pct < 0.35) return { label: 'Quiet. Every rack is free.', tone: 'go', pct }
  if (pct < 0.7) return { label: 'Steady. Short waits on benches.', tone: 'warn', pct }
  return { label: 'Peak hour. Expect to share.', tone: 'crest', pct }
}

export function isOpenNow(d = new Date()): boolean {
  const h = d.getHours() + d.getMinutes() / 60
  const x = hoursOn(d)
  return x.open !== null && x.close !== null && h >= x.open && h < x.close
}

// ---------- offers ----------
/** The offer shown on the website: switched on and in its date window. Latest start wins. */
export function activeOffer(offers: Offer[], on = today()): Offer | undefined {
  return offers.filter((o) => o.enabled && o.startsOn <= on && o.endsOn >= on).sort((a, b) => b.startsOn.localeCompare(a.startsOn))[0]
}

export function offerState(o: Offer, on = today()): 'live' | 'scheduled' | 'ended' | 'off' {
  if (!o.enabled) return 'off'
  if (o.endsOn < on) return 'ended'
  if (o.startsOn > on) return 'scheduled'
  return 'live'
}

export function priceFor(planId: string, plans: Plan[], offer?: Offer): number {
  return offer?.prices[planId] ?? plans.find((p) => p.id === planId)?.price ?? 0
}

/** "6 Months ₹7,999 + 3 months free · 12 Months ₹9,999" */
export function offerLine(o: Offer, plans: Plan[]): string {
  return plans
    .filter((p) => o.prices[p.id] !== undefined)
    .map((p) => `${p.name} ${inr(o.prices[p.id]!)}${o.bonusMonths[p.id] ? ` + ${o.bonusMonths[p.id]} month${o.bonusMonths[p.id]! > 1 ? 's' : ''} free` : ''}`)
    .join(' · ')
}

export function revenueByMonth(payments: Payment[], months = 6): { month: string; membership: number; pt: number; total: number }[] {
  const T = parseDate(today())
  const out = []
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(T.getFullYear(), T.getMonth() - i, 1)
    const key = toISODate(d).slice(0, 7)
    const ps = payments.filter((p) => p.date.startsWith(key))
    const membership = ps.filter((p) => p.kind === 'membership').reduce((a, p) => a + p.amount, 0)
    const pt = ps.filter((p) => p.kind === 'pt').reduce((a, p) => a + p.amount, 0)
    out.push({ month: monthLabel(toISODate(d)), membership, pt, total: membership + pt })
  }
  return out
}

export function collectedOn(payments: Payment[], date: string) {
  const ps = payments.filter((p) => p.date === date)
  return {
    total: ps.reduce((a, p) => a + p.amount, 0),
    count: ps.length,
    byMode: (['UPI', 'Cash', 'Card'] as const).map((mode) => ({ mode, amount: ps.filter((p) => p.mode === mode).reduce((a, p) => a + p.amount, 0) })),
  }
}

export function equipStatus(e: Equipment): 'ok' | 'due' | 'broken' {
  if (e.issues.some((i) => !i.resolved)) return 'broken'
  const next = addDays(e.lastService, e.serviceEveryDays)
  if (daysFromToday(next) <= 7) return 'due'
  return 'ok'
}

export function nextService(e: Equipment): string {
  return addDays(e.lastService, e.serviceEveryDays)
}

export function streak(checkins: CheckIn[], memberId: string): number {
  const days = new Set(checkins.filter((c) => c.memberId === memberId).map((c) => toISODate(new Date(c.ts))))
  let n = 0
  let d = today()
  if (!days.has(d)) d = addDays(d, -1)
  // Sundays don't break a streak
  for (let i = 0; i < 120; i++) {
    if (days.has(d)) n++
    else if (parseDate(d).getDay() !== 0) break
    d = addDays(d, -1)
  }
  return n
}

/** Money at stake: members whose plan ends in the next 7 days or lapsed in the last 30. */
export function renewalsAtStake(members: Member[], planPrice: (id: string) => number) {
  const due = members.filter((m) => {
    const d = daysFromToday(m.endDate)
    return d >= -30 && d <= 7
  })
  return { count: due.length, amount: due.reduce((a, m) => a + planPrice(m.planId), 0), members: due }
}
