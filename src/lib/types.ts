// Every record carries gymId so the same app can later serve many gyms
// with strict per-tenant isolation (filter every query by gymId server-side,
// backed by row-level security in the database).

export type ID = string
export type ISODate = string // YYYY-MM-DD, local
export type ISOTime = string // full ISO timestamp

export type Goal = 'loss' | 'gain' | 'strength' | 'classes'
export type PayMode = 'UPI' | 'Cash' | 'Card'
export type Channel = 'WhatsApp' | 'SMS'
export type Lang = 'en' | 'kn' | 'hi'

export interface Plan {
  id: ID
  gymId: ID
  name: string
  months: number
  price: number // before GST
}

export interface WeightEntry { date: ISODate; kg: number }
export interface Freeze { from: ISODate; to: ISODate; reason: string }

export interface Member {
  id: ID
  gymId: ID
  name: string
  phone: string
  gender: 'M' | 'F'
  age: number
  planId: ID
  startDate: ISODate
  endDate: ISODate
  goal: Goal
  trainerId?: ID
  pt: boolean
  lastVisit?: ISODate
  heightCm: number
  weights: WeightEntry[]
  birthday: string // MM-DD
  joinedVia: LeadSource
  lang: Lang
  classes: boolean // has group class access
  freezes: Freeze[]
}

export type PaymentKind = 'membership' | 'pt' | 'camp'

export interface Payment {
  id: ID
  gymId: ID
  memberId?: ID
  payerName: string
  planId?: ID
  amount: number // before GST
  gst: number
  mode: PayMode
  date: ISODate
  invoice: string
  kind: PaymentKind
  note?: string
}

export type LeadSource = 'Instagram' | 'Google' | 'Walk-in' | 'Website' | 'Referral' | 'Phone' | 'Fitpass'
export type LeadStage = 'new' | 'trial' | 'visited' | 'joined' | 'lost'
export type LeadInterest = 'Membership' | 'Group classes' | 'Personal training' | 'Kids camp'

export interface Lead {
  id: ID
  gymId: ID
  name: string
  phone: string
  source: LeadSource
  line?: 1 | 2 // which membership number they called
  interest: LeadInterest
  goal: Goal
  stage: LeadStage
  createdAt: ISOTime
  trialDate?: ISODate
  trialTime?: string
  note?: string
  followUps: number
  fresh?: boolean
}

export type StaffRole = 'Head coach' | 'Trainer' | 'Class coach' | 'Front desk' | 'Housekeeping'

export interface Staff {
  id: ID
  gymId: ID
  name: string
  role: StaffRole
  phone: string
  shift: 'Morning' | 'Evening' | 'Split'
  shiftHours: string
  salary: number
  ptFee: number
  commissionPct: number
  real: boolean // true = named on the gym's own posters
  attendance: Record<ISODate, 'P' | 'A' | 'L'>
}

export interface PTSession {
  id: ID
  gymId: ID
  trainerId: ID
  memberId: ID
  date: ISODate
  time: string
  done: boolean
}

export interface EquipIssue {
  id: ID
  date: ISODate
  note: string
  by: string
  resolved?: ISODate
}

export interface Equipment {
  id: ID
  gymId: ID
  name: string
  zone: 'Cardio' | 'Strength' | 'Free weights' | 'Studio' | 'Facility'
  qty: number
  bought: ISODate
  lastService: ISODate
  serviceEveryDays: number
  amcUntil?: ISODate
  vendor?: string
  issues: EquipIssue[]
}

export interface CheckIn {
  id: ID
  gymId: ID
  memberId: ID
  ts: ISOTime
  via: 'QR' | 'Biometric' | 'Desk'
}

export interface Message {
  id: ID
  gymId: ID
  toId?: ID
  toName: string
  phone: string
  channel: Channel
  automationId?: ID
  body: string
  ts: ISOTime
  status: 'sent' | 'delivered' | 'read' | 'replied'
}

export interface Automation {
  id: ID
  gymId: ID
  name: string
  when: string
  channel: Channel
  enabled: boolean
  sent30d: number
  templates: Record<Lang, string>
  outcome: string
}

export interface Offer {
  id: ID
  gymId: ID
  key?: string
  title: string
  line: string
  prices: Record<ID, number> // per plan, before GST
  bonusMonths: Record<ID, number>
  perks: string[]
  startsOn: ISODate
  endsOn: ISODate
  enabled: boolean
  slotsTotal: number // 0 = no slot limit
  slotsTaken: number
  sentTo: number
  createdAt: ISODate
}

/** One weekly slot: weekday (0 Sun..6 Sat) + batch → class */
export interface TimetableSlot { dow: number; batchId: ID; classId: ID }

export interface ClassBooking {
  id: ID
  gymId: ID
  memberId: ID
  classId: ID
  batchId: ID
  date: ISODate
  attended?: boolean
}

export type FeeStatus = 'paid' | 'partial' | 'pending'

export interface CampRegistration {
  id: ID
  gymId: ID
  parentName: string
  phone: string
  childName: string
  childAge: number
  feeStatus: FeeStatus
  amountPaid: number
  source: 'Website' | 'Walk-in' | 'Phone' | 'Instagram'
  createdAt: ISOTime
  note?: string
  fresh?: boolean
}

export interface WorkoutSet { exercise: string; kg: number; reps: number }
export interface WorkoutLog { id: ID; date: ISODate; day: string; sets: WorkoutSet[] }

export interface Toast { id: ID; title: string; body?: string; tone: 'ok' | 'info' | 'warn' }
