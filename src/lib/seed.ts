import { GYM, OPEN_HOUR, CLOSE_HOUR, GST_RATE, gym } from './gym'
import { addDays, addMonths, today, parseDate } from './date'
import type {
  Automation, CampRegistration, CheckIn, ClassBooking, Equipment, Goal, Lead, LeadInterest, LeadSource, LeadStage, Member, Message,
  Offer, Payment, PayMode, Plan, PTSession, Staff, TimetableSlot, WorkoutLog, Lang,
} from './types'

// All people below are FICTIONAL sample data. Only the gym's own public business details are real.

/** Deterministic PRNG so the demo looks the same on every machine. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const G = GYM.id
const S = gym.shortName

export const PLANS: Plan[] = gym.plans.map((p) => ({ id: p.id, gymId: G, name: p.name, months: p.months, price: p.price }))
export const PT_FEE = 5000
export const gstOf = (amount: number) => Math.round(amount * GST_RATE)

const FIRST_M = ['Karthik', 'Rahul', 'Abhishek', 'Pradeep', 'Naveen', 'Suhas', 'Varun', 'Rohit', 'Manoj', 'Kiran', 'Darshan', 'Yashas', 'Imran', 'Arjun', 'Nikhil', 'Sandeep', 'Harsha', 'Vinay', 'Gagan', 'Akash', 'Tejas', 'Sameer', 'Adarsh', 'Chetan', 'Pavan', 'Shreyas', 'Rakesh', 'Lohith', 'Mithun', 'Prajwal', 'Sharath', 'Vikram', 'Anand', 'Deepak', 'Girish', 'Hemanth', 'Srinivas', 'Raghav']
const FIRST_F = ['Ananya', 'Priya', 'Meghana', 'Sneha', 'Kavya', 'Divya', 'Pooja', 'Shruthi', 'Bhavana', 'Nandini', 'Ramya', 'Keerthi', 'Apoorva', 'Spoorthi', 'Harini', 'Tanvi', 'Deepika', 'Lakshmi', 'Sahana', 'Varsha', 'Chaitra', 'Pallavi']
const LAST = ['Gowda', 'Rao', 'Shetty', 'Kumar', 'Hegde', 'Naik', 'Prasad', 'Murthy', 'Iyer', 'Bhat', 'Jain', 'Raj', 'Patil', 'Swamy', 'Kulkarni', 'Sharma', 'Acharya', 'Shastry', 'Joshi', 'Desai']

export const TEMPLATES = ['Push', 'Pull', 'Legs'] as const
export const EXERCISES: Record<(typeof TEMPLATES)[number], string[]> = {
  Push: ['Flat bench press', 'Incline dumbbell press', 'Seated lateral raise', 'Cable fly', 'Rope pushdown'],
  Pull: ['Lat pulldown', 'Seated cable row', 'Dumbbell row', 'Face pull', 'Preacher curl'],
  Legs: ['Back squat', 'Leg press', 'Romanian deadlift', 'Leg extension', 'Standing calf raise'],
}

const tpl = (en: string, kn: string, hi: string): Record<Lang, string> => ({ en, kn, hi })

export const AUTOMATIONS: Automation[] = [
  {
    id: 'a_renew7', gymId: G, name: 'Renewal reminder', when: '7 days before membership ends', channel: 'WhatsApp', enabled: true, sent30d: 38,
    outcome: 'Most renewals come in before the expiry date',
    templates: tpl(
      `Hi {name}, your ${S} membership ends on {date}. Renew now and keep going 💪 Pay by UPI: {link}`,
      `ನಮಸ್ಕಾರ {name}, ನಿಮ್ಮ ${S} ಸದಸ್ಯತ್ವ {date} ರಂದು ಮುಗಿಯುತ್ತದೆ. ಈಗಲೇ ನವೀಕರಿಸಿ 💪 UPI: {link}`,
      `नमस्ते {name}, आपकी ${S} मेंबरशिप {date} को खत्म हो रही है। अभी रिन्यू करें 💪 UPI: {link}`,
    ),
  },
  {
    id: 'a_renew1', gymId: G, name: 'Last-day nudge', when: '1 day before + on expiry day', channel: 'WhatsApp', enabled: true, sent30d: 16,
    outcome: 'Catches the people who ignored the first reminder',
    templates: tpl(`{name}, your membership ends tomorrow. Renew in 30 seconds: {link} — Team ${S}`, `{name}, ನಿಮ್ಮ ಸದಸ್ಯತ್ವ ನಾಳೆ ಮುಗಿಯುತ್ತದೆ. ನವೀಕರಿಸಿ: {link} — ಟೀಮ್ ${S}`, `{name}, आपकी मेंबरशिप कल खत्म हो रही है। रिन्यू करें: {link} — टीम ${S}`),
  },
  {
    id: 'a_winback', gymId: G, name: 'Win-back offer', when: '10 days after membership lapsed', channel: 'WhatsApp', enabled: true, sent30d: 12,
    outcome: 'Brings lapsed members back with the current offer',
    templates: tpl(`Hey {name}, we miss you at ${S}! This month: {offer}. Reply YES and we'll hold a slot for you.`, `ಹಾಯ್ {name}, ${S} ನಲ್ಲಿ ನಿಮ್ಮನ್ನು ಮಿಸ್ ಮಾಡ್ತಿದ್ದೀವಿ! ಈ ತಿಂಗಳ ಆಫರ್: {offer}. YES ಎಂದು ಉತ್ತರಿಸಿ.`, `हे {name}, ${S} में हम आपको मिस कर रहे हैं! इस महीने: {offer}. YES लिखें।`),
  },
  {
    id: 'a_missed', gymId: G, name: 'Missed you', when: 'No visit for 10 days (active members)', channel: 'WhatsApp', enabled: true, sent30d: 21,
    outcome: 'Reaches members before they quietly quit',
    templates: tpl(`Hi {name}, haven't seen you for {days} days. All okay? Your spot in the {batch} batch is waiting.`, `ಹಾಯ್ {name}, {days} ದಿನಗಳಿಂದ ನೀವು ಬಂದಿಲ್ಲ. ಎಲ್ಲಾ ಸರಿನಾ? {batch} ಬ್ಯಾಚ್‌ನಲ್ಲಿ ನಿಮ್ಮ ಜಾಗ ಕಾಯ್ತಿದೆ.`, `हाय {name}, {days} दिनों से आप नहीं आए। सब ठीक? {batch} बैच में आपकी जगह इंतज़ार कर रही है।`),
  },
  {
    id: 'a_trial', gymId: G, name: 'Trial follow-up', when: '2 hours after a free trial visit', channel: 'WhatsApp', enabled: true, sent30d: 13,
    outcome: 'Turns trial visitors into members while they are still keen',
    templates: tpl(`Thanks for training with us today, {name}! Join this week at the {offer} price. Free BMI analysis included.`, `ಇಂದು ನಮ್ಮೊಂದಿಗೆ ತರಬೇತಿ ಪಡೆದಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದ {name}! ಈ ವಾರ ಸೇರಿ: {offer}.`, `आज हमारे साथ ट्रेनिंग के लिए धन्यवाद {name}! इस हफ्ते जॉइन करें: {offer}.`),
  },
  {
    id: 'a_class', gymId: G, name: 'Class reminder', when: '1 hour before a booked group class', channel: 'WhatsApp', enabled: true, sent30d: 64,
    outcome: 'Fewer empty spots in full batches',
    templates: tpl(`{name}, {class} starts at {time} today. See you in the studio! Can't make it? Reply CANCEL to free your spot.`, `{name}, ಇಂದು {time} ಕ್ಕೆ {class}. ಸ್ಟುಡಿಯೋದಲ್ಲಿ ಸಿಗೋಣ! ಬರಲಾಗದಿದ್ದರೆ CANCEL ಎಂದು ಉತ್ತರಿಸಿ.`, `{name}, आज {time} बजे {class} है। नहीं आ पा रहे? CANCEL लिखें।`),
  },
  {
    id: 'a_offer', gymId: G, name: 'Offer broadcast', when: 'When you publish an offer', channel: 'WhatsApp', enabled: true, sent30d: 72,
    outcome: 'Your poster reaches members and enquiries, not just followers',
    templates: tpl(`🔥 {offer} at ${S}, {name}! Reply YES to lock it. 📞 ${GYM.phone}`, `🔥 ${S} ನಲ್ಲಿ {offer}, {name}! YES ಎಂದು ಉತ್ತರಿಸಿ. 📞 ${GYM.phone}`, `🔥 ${S} में {offer}, {name}! YES लिखें। 📞 ${GYM.phone}`),
  },
  {
    id: 'a_receipt', gymId: G, name: 'Payment receipt + GST invoice', when: 'Right after every payment', channel: 'WhatsApp', enabled: true, sent30d: 41,
    outcome: 'No paper receipts, no "did I pay?" arguments',
    templates: tpl(`Payment received: {amount} for {plan}. Valid till {date}. Invoice {invoice}. Thank you, {name}! — ${gym.name}`, `ಪಾವತಿ ಸ್ವೀಕರಿಸಲಾಗಿದೆ: {plan} ಗೆ {amount}. {date} ವರೆಗೆ. ಇನ್‌ವಾಯ್ಸ್ {invoice}. ಧನ್ಯವಾದ {name}!`, `पेमेंट मिला: {plan} के लिए {amount}. {date} तक। इनवॉइस {invoice}. धन्यवाद {name}!`),
  },
  {
    id: 'a_bday', gymId: G, name: 'Birthday wish', when: "On the member's birthday, 8 AM", channel: 'WhatsApp', enabled: true, sent30d: 10,
    outcome: 'Small touch members talk about',
    templates: tpl(`Happy birthday {name}! 🎂 Stronger, fitter, healthier this year. — Team ${S}`, `ಜನ್ಮದಿನದ ಶುಭಾಶಯಗಳು {name}! 🎂 — ಟೀಮ್ ${S}`, `जन्मदिन मुबारक {name}! 🎂 — टीम ${S}`),
  },
  {
    id: 'a_festival', gymId: G, name: 'Festival greeting', when: 'Ugadi, Ram Navami, Diwali, Christmas', channel: 'WhatsApp', enabled: true, sent30d: 0,
    outcome: 'The same festival posts you make, sent to every member personally',
    templates: tpl(`Happy {festival}, {name}! From all of us at ${S}, Basavanagudi.`, `{name}, ${S} ಕಡೆಯಿಂದ {festival} ಹಬ್ಬದ ಶುಭಾಶಯಗಳು!`, `{name}, ${S} की ओर से {festival} की शुभकामनाएं!`),
  },
  {
    id: 'a_equip', gymId: G, name: 'Broken machine alert (to owner)', when: 'When a trainer reports a machine', channel: 'SMS', enabled: true, sent30d: 3,
    outcome: 'You hear about it before a member does',
    templates: tpl(`${S} alert: {machine} reported by {by}: "{note}"`, `${S} ಎಚ್ಚರಿಕೆ: {machine}, {by} ವರದಿ: "{note}"`, `${S} अलर्ट: {machine}, {by}: "{note}"`),
  },
]

export const DEMO_MEMBER_ID = 'm_demo'

export interface SeedState {
  seededOn: string
  plans: Plan[]
  members: Member[]
  payments: Payment[]
  leads: Lead[]
  staff: Staff[]
  pt: PTSession[]
  equipment: Equipment[]
  checkins: CheckIn[]
  messages: Message[]
  automations: Automation[]
  offers: Offer[]
  timetable: TimetableSlot[]
  capacity: Record<string, number> // batchId -> spots
  bookings: ClassBooking[]
  camp: CampRegistration[]
  workouts: WorkoutLog[]
}

/** Default weekly timetable (CONFIRM with the gym): Mon–Sat, two batches a day. */
function buildTimetable(): TimetableSlot[] {
  const am = ['c_zumba', 'c_yoga', 'c_aero', 'c_pilates', 'c_bolly', 'c_snc']
  const pm = ['c_bolly', 'c_snc', 'c_zumba', 'c_aero', 'c_yoga', 'c_pilates']
  const out: TimetableSlot[] = []
  for (let dow = 1; dow <= 6; dow++) {
    out.push({ dow, batchId: 'b_am', classId: am[dow - 1]! })
    out.push({ dow, batchId: 'b_pm', classId: pm[dow - 1]! })
  }
  return out
}

export function buildSeed(): SeedState {
  const r = mulberry32(2027)
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(r() * a.length)]!
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1))
  const T = today()
  const phone = () => `9${int(100000000, 999999999)}`

  // ---------- staff (fictional except coaches named on the gym's posters) ----------
  const staff: Staff[] = [
    { id: 's_bharathi', gymId: G, name: 'Bharathi BL', role: 'Head coach', phone: phone(), shift: 'Split', shiftHours: '6–10 AM · 5–9 PM', salary: 35000, ptFee: PT_FEE, commissionPct: 40, real: true, attendance: {} },
    { id: 's_prakash', gymId: G, name: 'Prakash N.', role: 'Trainer', phone: phone(), shift: 'Morning', shiftHours: '6 AM–2 PM', salary: 22000, ptFee: PT_FEE, commissionPct: 35, real: false, attendance: {} },
    { id: 's_sunil', gymId: G, name: 'Sunil K.', role: 'Trainer', phone: phone(), shift: 'Evening', shiftHours: '2–10 PM', salary: 22000, ptFee: PT_FEE, commissionPct: 35, real: false, attendance: {} },
    { id: 's_divya', gymId: G, name: 'Divya S.', role: 'Class coach', phone: phone(), shift: 'Split', shiftHours: '6:30–9 AM · 6:30–8:30 PM', salary: 18000, ptFee: 0, commissionPct: 0, real: false, attendance: {} },
    { id: 's_shwetha', gymId: G, name: 'Shwetha R.', role: 'Class coach', phone: phone(), shift: 'Split', shiftHours: '6:30–9 AM · 6:30–8:30 PM', salary: 18000, ptFee: 0, commissionPct: 0, real: false, attendance: {} },
    { id: 's_asha', gymId: G, name: 'Asha M.', role: 'Front desk', phone: phone(), shift: 'Split', shiftHours: '6–11 AM · 5–10 PM', salary: 15000, ptFee: 0, commissionPct: 0, real: false, attendance: {} },
    { id: 's_manju', gymId: G, name: 'Manjunath', role: 'Housekeeping', phone: phone(), shift: 'Morning', shiftHours: '5:30 AM–1:30 PM', salary: 12000, ptFee: 0, commissionPct: 0, real: false, attendance: {} },
  ]
  for (const s of staff) {
    for (let i = 29; i >= 0; i--) {
      const d = addDays(T, -i)
      if (parseDate(d).getDay() === 0 && s.role !== 'Front desk' && s.role !== 'Housekeeping' && r() < 0.6) { s.attendance[d] = 'L'; continue }
      if (i === 0) { s.attendance[d] = s.id === 's_sunil' ? 'A' : 'P'; continue }
      const v = r()
      s.attendance[d] = v < 0.05 ? 'L' : v < 0.08 ? 'A' : 'P'
    }
  }
  const trainers = staff.filter((s) => s.role === 'Head coach' || s.role === 'Trainer')

  // ---------- members ----------
  const members: Member[] = []
  const payments: Payment[] = []
  let inv = 1040
  const invoice = () => `${gym.brand.invoicePrefix}/26-27/${inv++}`
  const sources: LeadSource[] = ['Instagram', 'Instagram', 'Walk-in', 'Walk-in', 'Google', 'Referral', 'Referral', 'Phone', 'Fitpass']
  const modes: PayMode[] = ['UPI', 'UPI', 'UPI', 'UPI', 'Cash', 'Cash', 'Card']
  const N = 164
  for (let i = 0; i < N; i++) {
    const female = r() < 0.42
    const name = `${female ? pick(FIRST_F) : pick(FIRST_M)} ${pick(LAST)}`
    const pv = r()
    const plan = pv < 0.3 ? PLANS[0]! : pv < 0.52 ? PLANS[1]! : pv < 0.7 ? PLANS[2]! : PLANS[3]!
    const bucket = r()
    let endOffset: number
    if (bucket < 0.18) endOffset = -int(1, 90)
    else if (bucket < 0.27) endOffset = int(0, 7)
    else endOffset = int(8, plan.months * 30)
    // a few members renewed this morning, so "collected today" isn't empty
    const renewedToday = i % 37 === 4
    if (renewedToday) endOffset = 1
    const endDate = renewedToday ? addMonths(T, plan.months) : addDays(T, endOffset)
    const startDate = renewedToday ? T : addMonths(endDate, -plan.months)
    const goal: Goal = pick(female ? (['loss', 'loss', 'classes', 'classes', 'strength'] as const) : (['loss', 'gain', 'gain', 'strength', 'classes'] as const))
    const heightCm = female ? int(150, 170) : int(162, 186)
    const baseKg = goal === 'loss' ? (female ? int(62, 84) : int(78, 102)) : female ? int(48, 62) : int(58, 76)
    const weights = []
    for (let w = 8; w >= 0; w--) {
      const drift = goal === 'loss' ? w * 0.6 : goal === 'gain' ? -w * 0.35 : w * 0.1
      weights.push({ date: addDays(T, -w * 7 - int(0, 2)), kg: Math.round((baseKg + drift + (r() - 0.5)) * 10) / 10 })
    }
    const active = endOffset >= 0
    const lastVisitGap = !active ? -endOffset + int(0, 6) : r() < 0.12 ? int(10, 24) : int(0, 4)
    const pt = active && goal !== 'classes' && r() < 0.15
    const lang: Lang = r() < 0.38 ? 'kn' : r() < 0.1 ? 'hi' : 'en'
    const m: Member = {
      id: `m_${i}`, gymId: G, name, phone: phone(), gender: female ? 'F' : 'M', age: int(17, 58),
      planId: plan.id, startDate, endDate, goal, trainerId: pt ? pick(trainers).id : undefined, pt,
      lastVisit: addDays(T, -lastVisitGap), heightCm, weights,
      birthday: `${String(int(1, 12)).padStart(2, '0')}-${String(int(1, 28)).padStart(2, '0')}`,
      joinedVia: pick(sources), lang, classes: goal === 'classes' || r() < 0.3, freezes: [],
    }
    members.push(m)
    let s = startDate
    for (let c = 0; c < 3 && Math.abs(parseDate(T).getTime() - parseDate(s).getTime()) / 864e5 < 200; c++) {
      if (s > T) break
      payments.push({ id: `pay_${i}_${c}`, gymId: G, memberId: m.id, payerName: m.name, planId: plan.id, amount: plan.price, gst: gstOf(plan.price), mode: pick(modes), date: s, invoice: invoice(), kind: 'membership' })
      if (pt && c === 0) payments.push({ id: `ptp_${i}`, gymId: G, memberId: m.id, payerName: m.name, planId: plan.id, amount: PT_FEE, gst: gstOf(PT_FEE), mode: 'UPI', date: addDays(s, 1), invoice: invoice(), kind: 'pt' })
      s = addMonths(s, -plan.months)
    }
  }
  // a couple of frozen members (travel / medical) for the freeze demo
  members[11]!.freezes = [{ from: addDays(T, -6), to: addDays(T, 9), reason: 'Travelling for work' }]
  members[23]!.freezes = [{ from: addDays(T, -40), to: addDays(T, -26), reason: 'Knee recovery' }]
  // birthday today for one member
  const bd = parseDate(T)
  members[7]!.birthday = `${String(bd.getMonth() + 1).padStart(2, '0')}-${String(bd.getDate()).padStart(2, '0')}`

  // Sample member for the /member app (fictional)
  const demo: Member = {
    id: DEMO_MEMBER_ID, gymId: G, name: 'Ananya Rao', phone: '9845012345', gender: 'F', age: 28,
    planId: 'p_12m', startDate: addDays(T, -96), endDate: addDays(T, 269), goal: 'loss', trainerId: 's_prakash', pt: false,
    lastVisit: addDays(T, -1), heightCm: 162,
    weights: Array.from({ length: 13 }, (_, w) => ({ date: addDays(T, -(12 - w) * 7), kg: Math.round((71.8 - w * 0.45 + (w % 3 === 1 ? 0.3 : 0)) * 10) / 10 })),
    birthday: '08-14', joinedVia: 'Instagram', lang: 'en', classes: true, freezes: [],
  }
  members.unshift(demo)
  payments.push({ id: 'pay_demo', gymId: G, memberId: demo.id, payerName: demo.name, planId: 'p_12m', amount: 10999, gst: gstOf(10999), mode: 'UPI', date: demo.startDate, invoice: invoice(), kind: 'membership' })

  // ---------- check-ins (last 28 days) ----------
  const checkins: CheckIn[] = []
  const now = new Date()
  const hourWeights = (h: number) => (h < 6.5 ? 1.6 : h < 9 ? 3.3 : h < 11 ? 1.4 : h < 16 ? 0.35 : h < 17 ? 0.9 : h < 20.5 ? 3.4 : 1.0)
  const sampleHour = () => {
    for (;;) {
      const h = OPEN_HOUR + r() * (CLOSE_HOUR - OPEN_HOUR - 0.5)
      if (r() * 3.4 < hourWeights(h)) return h
    }
  }
  const openAt = (d: Date, h: number) => {
    const x = gym.hours[d.getDay() as 0]
    return x.open !== null && x.close !== null && h >= x.open && h < x.close - 0.3
  }
  let ci = 0
  for (const m of members) {
    const active = m.endDate >= T
    const freq = m.id === DEMO_MEMBER_ID ? 0.8 : active ? 0.25 + r() * 0.5 : 0.08
    const habitual = sampleHour()
    const lastGap = m.lastVisit ? Math.max(0, Math.round((parseDate(T).getTime() - parseDate(m.lastVisit).getTime()) / 86400000)) : 99
    for (let d = 27; d >= 0; d--) {
      if (d < lastGap) continue
      if (d !== lastGap && r() > freq) continue
      const day = parseDate(addDays(T, -d))
      let h = Math.min(CLOSE_HOUR - 0.6, Math.max(OPEN_HOUR, habitual + (r() - 0.5) * 1.5))
      if (day.getDay() === 0) { if (r() < 0.55) continue; h = 7 + r() * 5 }
      if (!openAt(day, h)) continue
      day.setHours(Math.floor(h), Math.floor((h % 1) * 60), int(0, 59))
      if (day > now) continue
      checkins.push({ id: `ci_${ci++}`, gymId: G, memberId: m.id, ts: day.toISOString(), via: pick(['QR', 'QR', 'Biometric', 'Desk'] as const) })
    }
  }
  const hNow = now.getHours() + now.getMinutes() / 60
  if (openAt(now, hNow)) {
    const k = Math.round(hourWeights(hNow) * 6 + 3)
    const act = members.filter((m) => m.endDate >= T)
    for (let i = 0; i < k; i++) {
      const m = act[int(0, act.length - 1)]!
      const ts = new Date(now.getTime() - int(3, 70) * 60000)
      if (checkins.some((c) => c.memberId === m.id && c.ts.slice(0, 10) === ts.toISOString().slice(0, 10))) continue
      checkins.push({ id: `ci_${ci++}`, gymId: G, memberId: m.id, ts: ts.toISOString(), via: 'QR' })
      m.lastVisit = T
    }
  }
  checkins.sort((a, b) => a.ts.localeCompare(b.ts))

  // ---------- leads ----------
  const leadNames = ['Suraj P.', 'Bhavya S.', 'Rehan A.', 'Tarun G.', 'Nisha K.', 'Vivek H.', 'Chandan R.', 'Pallavi M.', 'Sagar N.', 'Lavanya B.', 'Madhu G.', 'Rithvik S.', 'Prateek J.', 'Sowmya D.', 'Ganesh V.', 'Archana T.', 'Vinod L.', 'Rekha P.']
  const stages: LeadStage[] = ['new', 'new', 'new', 'new', 'new', 'trial', 'trial', 'trial', 'visited', 'visited', 'visited', 'joined', 'joined', 'joined', 'lost', 'lost', 'new', 'trial']
  const leadSrc: LeadSource[] = ['Instagram', 'Instagram', 'Phone', 'Phone', 'Phone', 'Google', 'Walk-in', 'Fitpass', 'Referral']
  const interests: LeadInterest[] = ['Membership', 'Membership', 'Group classes', 'Group classes', 'Personal training', 'Kids camp']
  const leadNotes = ['Wants evening Zumba', 'Asked about personal training', 'College student, asked about 3 months', 'Back pain, wants a trainer', 'Coming with a friend', 'Saw the year-end post', 'Asked if Sunday is open', 'Wants ladies-only batch?', '']
  const leads: Lead[] = leadNames.map((name, i) => {
    const stage = stages[i]!
    const created = new Date(now.getTime() - int(1, 14 * 24) * 3600000)
    const source = pick(leadSrc)
    return {
      id: `l_${i}`, gymId: G, name, phone: phone(), source, line: source === 'Phone' ? (r() < 0.55 ? 1 : 2) : undefined, interest: pick(interests),
      goal: pick(['loss', 'gain', 'strength', 'classes'] as const), stage, createdAt: created.toISOString(),
      trialDate: stage === 'trial' ? addDays(T, int(0, 3)) : stage === 'visited' ? addDays(T, -int(0, 3)) : undefined,
      trialTime: stage === 'trial' || stage === 'visited' ? pick(['7:00 AM', '7:30 AM', '6:30 PM', '7:00 PM']) : undefined,
      note: pick(leadNotes) || undefined, followUps: stage === 'new' ? 0 : int(1, 3),
    }
  })

  // ---------- PT sessions ----------
  const pt: PTSession[] = []
  let pti = 0
  for (const m of members.filter((x) => x.pt && x.trainerId)) {
    for (let d = 13; d >= -2; d--) {
      if ((d + m.name.length) % 2) continue
      pt.push({ id: `pt_${pti++}`, gymId: G, trainerId: m.trainerId!, memberId: m.id, date: addDays(T, -d), time: pick(['6:00 AM', '7:00 AM', '8:00 AM', '6:00 PM', '7:00 PM', '8:00 PM']), done: d > 0 })
    }
  }

  // ---------- group classes ----------
  const timetable = buildTimetable()
  const capacity: Record<string, number> = Object.fromEntries(gym.batches.map((b) => [b.id, b.capacity]))
  const bookings: ClassBooking[] = []
  const classMembers = members.filter((m) => m.classes && m.endDate >= T && m.id !== DEMO_MEMBER_ID)
  let bi = 0
  for (let d = -14; d <= 6; d++) {
    const date = addDays(T, d)
    const dow = parseDate(date).getDay()
    for (const slot of timetable.filter((s) => s.dow === dow)) {
      const cap = capacity[slot.batchId] ?? 20
      const fill = d < 0 ? int(9, cap) : d === 0 ? int(13, cap - 1) : Math.max(2, int(cap - 14 - d * 2, cap - 4))
      const pool = [...classMembers].sort(() => r() - 0.5).slice(0, fill)
      for (const m of pool) bookings.push({ id: `bk_${bi++}`, gymId: G, memberId: m.id, classId: slot.classId, batchId: slot.batchId, date, attended: d < 0 ? r() < 0.86 : undefined })
    }
  }
  // demo member: two past classes and one upcoming
  for (const d of [-5, -2, 1]) {
    const date = addDays(T, d)
    const slot = timetable.find((s) => s.dow === parseDate(date).getDay() && s.batchId === 'b_pm')
    if (slot) bookings.push({ id: `bk_demo_${d}`, gymId: G, memberId: DEMO_MEMBER_ID, classId: slot.classId, batchId: 'b_pm', date, attended: d < 0 ? true : undefined })
  }

  // ---------- kids camp registrations (early registrations for next summer) ----------
  const kids = ['Aarav', 'Diya', 'Vihaan', 'Siri', 'Advik', 'Ira', 'Kabir', 'Prisha', 'Rudra', 'Anika', 'Ishaan', 'Navya', 'Dhruv', 'Saanvi']
  const parents = ['Ramesh', 'Shilpa', 'Venkatesh', 'Geetha', 'Mahesh', 'Rashmi', 'Suresh', 'Vidya', 'Naresh', 'Kavitha', 'Ravi', 'Sunitha', 'Manjula', 'Prakash']
  const camp: CampRegistration[] = kids.map((k, i) => {
    const st = r()
    const feeStatus = st < 0.5 ? 'paid' : st < 0.68 ? 'partial' : 'pending'
    return {
      id: `kc_${i}`, gymId: G, parentName: `${parents[i]} ${pick(LAST)}`, phone: phone(), childName: k, childAge: int(6, 14),
      feeStatus, amountPaid: feeStatus === 'paid' ? gym.kidsCamp.fee : feeStatus === 'partial' ? Math.round(gym.kidsCamp.fee / 2) : 0,
      source: pick(['Website', 'Walk-in', 'Phone', 'Instagram'] as const), createdAt: new Date(now.getTime() - int(1, 40) * 86400000).toISOString(),
    }
  })
  for (const c of camp.filter((x) => x.amountPaid > 0)) {
    payments.push({ id: `pay_${c.id}`, gymId: G, payerName: c.parentName, amount: c.amountPaid, gst: gstOf(c.amountPaid), mode: pick(modes), date: c.createdAt.slice(0, 10) <= T ? toLocalDate(c.createdAt) : T, invoice: invoice(), kind: 'camp', note: `Kids camp: ${c.childName}` })
  }

  // ---------- equipment ----------
  const eq = (id: string, name: string, zone: Equipment['zone'], qty: number, boughtAgo: number, lastAgo: number, every: number, extra: Partial<Equipment> = {}): Equipment => ({
    id, gymId: G, name, zone, qty, bought: addDays(T, -boughtAgo), lastService: addDays(T, -lastAgo), serviceEveryDays: every, issues: [], ...extra,
  })
  const equipment: Equipment[] = [
    eq('e_tread', 'Treadmill', 'Cardio', 4, 1000, 52, 60, { amcUntil: addDays(T, 18), vendor: 'FitServe Bengaluru', issues: [{ id: 'i1', date: addDays(T, -1), note: 'Treadmill 2 belt slipping above 10 km/h', by: 'Prakash N.' }] }),
    eq('e_spin', 'Spin bike', 'Cardio', 4, 900, 40, 90),
    eq('e_ellip', 'Cross trainer', 'Cardio', 2, 1000, 95, 90),
    eq('e_smith', 'Smith machine', 'Strength', 1, 1000, 70, 90),
    eq('e_cable', 'Cable crossover', 'Strength', 1, 1000, 88, 90, { issues: [{ id: 'i2', date: addDays(T, -3), note: 'Left pulley cable fraying near the handle', by: 'Bharathi BL' }] }),
    eq('e_lat', 'Lat pulldown / low row', 'Strength', 2, 1000, 35, 90),
    eq('e_legpress', 'Leg press 45°', 'Strength', 1, 1000, 60, 90),
    eq('e_legext', 'Leg extension / curl', 'Strength', 1, 1000, 98, 90),
    eq('e_pec', 'Pec deck', 'Strength', 1, 1000, 20, 90),
    eq('e_rack', 'Power rack', 'Free weights', 2, 1000, 150, 180),
    eq('e_bench', 'Flat / incline benches', 'Free weights', 8, 1000, 150, 180),
    eq('e_db', 'Dumbbells 2.5–40 kg', 'Free weights', 1, 1000, 120, 180),
    eq('e_bar', 'Olympic barbells + plates', 'Free weights', 5, 1000, 120, 180),
    eq('e_kb', 'Kettlebells + sled', 'Studio', 1, 400, 60, 180),
    eq('e_audio', 'Studio sound system', 'Studio', 1, 1000, 170, 180),
    eq('e_mats', 'Yoga & Pilates mats', 'Studio', 24, 300, 30, 60),
    eq('e_shower', 'Showers + geysers', 'Facility', 3, 1000, 45, 60),
    eq('e_lockers', 'Lockers', 'Facility', 40, 1000, 90, 180),
    eq('e_ac', 'Air conditioners', 'Facility', 4, 1000, 80, 90, { amcUntil: addDays(T, 62), vendor: 'CoolCare' }),
    eq('e_bmi', 'Body composition analyser', 'Facility', 1, 700, 29, 30),
  ]

  // ---------- messages (recent log) ----------
  const messages: Message[] = []
  const sample = members.slice(1, 30)
  const bodies = [
    (n: string) => `Hi ${n}, your ${S} membership ends on ${fmtShort(addDays(T, 5))}. Renew now and keep going 💪 Pay by UPI: ${gym.brand.payLink}`,
    (n: string) => `Payment received: ₹5,999 for 3 Months. Thank you, ${n}! — ${gym.name}`,
    (n: string) => `Hi ${n}, haven't seen you for 11 days. All okay? Your spot in the Evening batch is waiting.`,
    (n: string) => `${n}, Zumba starts at 7 PM today. See you in the studio! Can't make it? Reply CANCEL to free your spot.`,
  ]
  const autoIds = ['a_renew7', 'a_receipt', 'a_missed', 'a_class']
  for (let i = 0; i < 22; i++) {
    const m = sample[i % sample.length]!
    const k = i % 4
    messages.push({
      id: `msg_${i}`, gymId: G, toId: m.id, toName: m.name, phone: m.phone, channel: 'WhatsApp', automationId: autoIds[k], body: bodies[k]!(m.name.split(' ')[0]!),
      ts: new Date(now.getTime() - (i * 97 + 20) * 60000).toISOString(), status: pick(['delivered', 'read', 'read', 'replied'] as const),
    })
  }

  // ---------- offers: from their real posters, dated around "today" ----------
  const preset = (key: string) => gym.offerPresets.find((p) => p.key === key)!
  const mk = (key: string, startsOn: string, endsOn: string, enabled: boolean, slotsTotal: number, slotsTaken: number, sentTo: number): Offer => {
    const p = preset(key)
    return { id: `o_${key}`, gymId: G, key, title: p.title, line: p.line, prices: { ...p.prices }, bonusMonths: { ...(p.bonusMonths ?? {}) }, perks: [...p.perks], startsOn, endsOn, enabled, slotsTotal, slotsTaken, sentTo, createdAt: addDays(startsOn, -2) }
  }
  const offers: Offer[] = [
    mk(gym.defaultOfferKey, addDays(T, -16), addDays(T, 15), true, 40, 27, 148),
    mk('diwali', addDays(T, -80), addDays(T, -45), true, 50, 50, 212),
    mk('anniversary', addDays(T, -150), addDays(T, -136), true, 30, 30, 160),
    mk('summer', addDays(T, -270), addDays(T, -210), true, 0, 41, 180),
  ]

  // ---------- workouts for demo member ----------
  const workouts: WorkoutLog[] = []
  const base: Record<string, number> = { 'Flat bench press': 25, 'Incline dumbbell press': 8, 'Seated lateral raise': 4, 'Cable fly': 7.5, 'Rope pushdown': 12.5, 'Lat pulldown': 30, 'Seated cable row': 27.5, 'Dumbbell row': 10, 'Face pull': 10, 'Preacher curl': 7.5, 'Back squat': 35, 'Leg press': 80, 'Romanian deadlift': 30, 'Leg extension': 20, 'Standing calf raise': 30 }
  let wi = 0
  for (let d = 41; d >= 1; d--) {
    const day = parseDate(addDays(T, -d)).getDay()
    if (day === 0 || d % 7 === 3) continue
    const t = TEMPLATES[wi % 3]!
    const prog = Math.floor((41 - d) / 7) * 1.25
    const sets = EXERCISES[t].slice(0, 4).flatMap((ex) => [0, 1, 2].map((s) => ({ exercise: ex, kg: Math.round((base[ex]! + prog * (base[ex]! > 25 ? 2 : 0.5)) * 2) / 2, reps: 12 - s * 2 })))
    workouts.push({ id: `w_${wi}`, date: addDays(T, -d), day: t, sets })
    wi++
  }

  return { seededOn: T, plans: PLANS, members, payments, leads, staff, pt, equipment, checkins, messages, automations: AUTOMATIONS, offers, timetable, capacity, bookings, camp, workouts }
}

function toLocalDate(iso: string) {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
function fmtShort(s: string) {
  const d = parseDate(s)
  return `${d.getDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]}`
}
