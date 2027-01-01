import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { buildSeed, DEMO_MEMBER_ID, gstOf, PT_FEE, type SeedState } from './seed'
import { addDays, addMonths, today, fmtDate, daysFromToday } from './date'
import { fill, inr, uid } from './format'
import { GYM, gym } from './gym'
import { activeOffer, offerLine, priceFor } from './selectors'
import type {
  CampRegistration, Channel, EquipIssue, FeeStatus, Goal, Lang, Lead, LeadInterest, LeadSource, LeadStage, Member, Message, Offer, Payment, PayMode, Toast, WorkoutSet,
} from './types'

// DEVELOPMENT ONLY — NOT SECURE FOR PRODUCTION.
// All demo data lives in the visitor's browser (localStorage). No backend, no auth,
// no real messages are sent. Production moves this behind an API with per-gym (tenant)
// authorization on every query, encrypted storage and secrets in a secrets manager.

export const STORE_KEY = `${gym.id}-demo-v1`

type OfferDraft = Omit<Offer, 'id' | 'gymId' | 'createdAt' | 'sentTo' | 'slotsTaken'> & { id?: string }

interface Actions {
  resetDemo: () => void
  toast: (t: Omit<Toast, 'id'>) => void
  dismissToast: (id: string) => void
  preview: Message | null
  closePreview: () => void

  sendMessage: (m: { toId?: string; toName: string; phone: string; body: string; channel?: Channel; automationId?: string; silent?: boolean }) => Message
  sendTemplate: (automationId: string, member: Member, vars?: Record<string, string | number>) => Message | null

  addLead: (l: { name: string; phone: string; goal: Goal; source: LeadSource; interest: LeadInterest; line?: 1 | 2; trialDate?: string; trialTime?: string; note?: string }) => Lead
  setLeadStage: (id: string, stage: LeadStage) => void
  followUpLead: (id: string) => void
  convertLead: (id: string, planId: string, mode: PayMode) => Member | null

  renewMember: (memberId: string, planId: string, mode: PayMode) => Payment | null
  freezeMember: (memberId: string, days: number, reason: string) => void
  extendMember: (memberId: string, days: number, reason: string) => void
  checkIn: (memberId: string, via?: 'QR' | 'Biometric' | 'Desk') => void
  setTrainer: (memberId: string, trainerId: string | undefined) => void
  addPTPayment: (memberId: string, mode: PayMode) => void

  toggleAutomation: (id: string) => void

  saveOffer: (o: OfferDraft) => Offer
  setOfferEnabled: (offerId: string, enabled: boolean) => void
  deleteOffer: (offerId: string) => void
  broadcastOffer: (offerId: string) => number

  setTimetable: (dow: number, batchId: string, classId: string) => void
  setCapacity: (batchId: string, n: number) => void
  bookClass: (memberId: string, classId: string, batchId: string, date: string) => 'ok' | 'full' | 'dup'
  cancelBooking: (id: string) => void
  setAttended: (id: string, attended: boolean) => void

  addCampRegistration: (r: { parentName: string; phone: string; childName: string; childAge: number; source: CampRegistration['source']; note?: string }) => CampRegistration
  setCampFee: (id: string, status: FeeStatus, mode: PayMode) => void

  reportIssue: (equipmentId: string, note: string, by: string) => void
  resolveIssue: (equipmentId: string, issueId: string) => void
  markServiced: (equipmentId: string) => void

  markAttendance: (staffId: string, date: string, v: 'P' | 'A' | 'L') => void
  addPTSession: (trainerId: string, memberId: string, date: string, time: string) => void
  completePT: (id: string) => void

  logWorkout: (day: string, sets: WorkoutSet[]) => void
  logWeight: (memberId: string, kg: number) => void
}

export type Store = SeedState & Actions & { toasts: Toast[] }

const first = (n: string) => n.split(' ')[0]!

export const useStore = create<Store>()(
  persist(
    (set, get) => {
      const nextInvoice = () => `${gym.brand.invoicePrefix}/26-27/${2000 + get().payments.length}`
      const pay = (p: Omit<Payment, 'id' | 'gymId' | 'gst' | 'invoice' | 'date'>): Payment => {
        const row: Payment = { ...p, id: uid('pay'), gymId: GYM.id, gst: gstOf(p.amount), invoice: nextInvoice(), date: today() }
        set((s) => ({ payments: [...s.payments, row] }))
        return row
      }
      return {
        ...buildSeed(),
        toasts: [],
        preview: null,

        resetDemo: () => set({ ...buildSeed(), toasts: [], preview: null }),

        toast: (t) => {
          const id = uid('t')
          set((s) => ({ toasts: [...s.toasts, { ...t, id }] }))
          setTimeout(() => get().dismissToast(id), 4200)
        },
        dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
        closePreview: () => set({ preview: null }),

        sendMessage: ({ toId, toName, phone, body, channel = 'WhatsApp', automationId, silent }) => {
          const msg: Message = { id: uid('msg'), gymId: GYM.id, toId, toName, phone, channel, automationId, body, ts: new Date().toISOString(), status: 'sent' }
          set((s) => ({ messages: [msg, ...s.messages], preview: silent ? s.preview : msg }))
          setTimeout(() => set((s) => ({ messages: s.messages.map((m) => (m.id === msg.id ? { ...m, status: 'delivered' } : m)) })), 1200)
          setTimeout(() => set((s) => ({ messages: s.messages.map((m) => (m.id === msg.id ? { ...m, status: 'read' } : m)) })), 4000)
          if (automationId) set((s) => ({ automations: s.automations.map((a) => (a.id === automationId ? { ...a, sent30d: a.sent30d + 1 } : a)) }))
          return msg
        },

        sendTemplate: (automationId, member, vars = {}) => {
          const a = get().automations.find((x) => x.id === automationId)
          if (!a) return null
          const plan = get().plans.find((p) => p.id === member.planId)
          const offer = activeOffer(get().offers)
          const t = a.templates[member.lang as Lang] ?? a.templates.en
          const body = fill(t, {
            name: first(member.name), date: fmtDate(member.endDate), link: gym.brand.payLink, plan: plan?.name ?? '',
            days: member.lastVisit ? -daysFromToday(member.lastVisit) : 10, batch: 'Evening',
            offer: offer ? `${offer.title}: ${offerLine(offer, get().plans)}` : `12 months ${inr(gym.plans.at(-1)!.price)}`,
            festival: 'the festival', ...vars,
          })
          return get().sendMessage({ toId: member.id, toName: member.name, phone: member.phone, body, channel: a.channel, automationId, silent: vars.silent === 1 })
        },

        addLead: (l) => {
          const lead: Lead = {
            id: uid('lead'), gymId: GYM.id, name: l.name.trim().slice(0, 60), phone: l.phone.replace(/\D/g, '').slice(-10), source: l.source, line: l.line, interest: l.interest, goal: l.goal,
            stage: l.trialDate ? 'trial' : 'new', createdAt: new Date().toISOString(), trialDate: l.trialDate, trialTime: l.trialTime,
            note: l.note?.trim().slice(0, 200) || undefined, followUps: 0, fresh: true,
          }
          set((s) => ({ leads: [lead, ...s.leads] }))
          get().sendMessage({
            toId: lead.id, toName: lead.name, phone: lead.phone, silent: true, automationId: 'a_trial',
            body: `Namaskara ${first(lead.name)}! Thanks for contacting ${gym.name}.${lead.trialDate ? ` Your free trial is on ${fmtDate(lead.trialDate)}, ${lead.trialTime}.` : ' We will call you shortly.'} 📍 ${gym.address.landmark}. Bring a towel & water. — Team ${gym.shortName}`,
          })
          return lead
        },

        setLeadStage: (id, stage) => set((s) => ({ leads: s.leads.map((l) => (l.id === id ? { ...l, stage, fresh: false } : l)) })),

        followUpLead: (id) => {
          const l = get().leads.find((x) => x.id === id)
          if (!l) return
          const offer = activeOffer(get().offers)
          get().sendMessage({
            toId: l.id, toName: l.name, phone: l.phone, automationId: 'a_trial',
            body:
              l.stage === 'new'
                ? `Hi ${first(l.name)}, thanks for reaching out to ${gym.name}! Want to try a free session this week? We're open ${gym.hoursText[0]!.time} (${gym.hoursText[0]!.days}). Reply with a time 🙂`
                : `Hi ${first(l.name)}, great having you at ${gym.shortName}! ${offer ? `The ${offer.title} (${offerLine(offer, get().plans)}) ends ${fmtDate(offer.endsOn)}.` : ''} Shall we lock yours?`,
          })
          set((s) => ({ leads: s.leads.map((x) => (x.id === id ? { ...x, followUps: x.followUps + 1, fresh: false } : x)) }))
        },

        convertLead: (id, planId, mode) => {
          const l = get().leads.find((x) => x.id === id)
          const plan = get().plans.find((p) => p.id === planId)
          if (!l || !plan) return null
          const T = today()
          const offer = activeOffer(get().offers)
          const bonus = offer?.bonusMonths[planId] ?? 0
          const m: Member = {
            id: uid('m'), gymId: GYM.id, name: l.name, phone: l.phone, gender: 'M', age: 27, planId, startDate: T, endDate: addMonths(T, plan.months + bonus),
            goal: l.goal, pt: false, lastVisit: T, heightCm: 170, weights: [], birthday: '01-01', joinedVia: l.source, lang: 'en', classes: l.interest === 'Group classes', freezes: [],
          }
          const amount = priceFor(planId, get().plans, offer)
          set((s) => ({ members: [m, ...s.members], leads: s.leads.map((x) => (x.id === id ? { ...x, stage: 'joined', fresh: false } : x)) }))
          const p = pay({ memberId: m.id, payerName: m.name, planId, amount, mode, kind: 'membership' })
          get().sendTemplate('a_receipt', m, { amount: inr(amount + p.gst), invoice: p.invoice, date: fmtDate(m.endDate, true) })
          if (offer && offer.slotsTotal) set((s) => ({ offers: s.offers.map((o) => (o.id === offer.id ? { ...o, slotsTaken: Math.min(o.slotsTotal, o.slotsTaken + 1) } : o)) }))
          return m
        },

        renewMember: (memberId, planId, mode) => {
          const plan = get().plans.find((p) => p.id === planId)
          const m = get().members.find((x) => x.id === memberId)
          if (!plan || !m) return null
          const T = today()
          const offer = activeOffer(get().offers)
          const from = m.endDate >= T ? m.endDate : T
          const endDate = addMonths(from, plan.months + (offer?.bonusMonths[planId] ?? 0))
          const amount = priceFor(planId, get().plans, offer)
          set((s) => ({ members: s.members.map((x) => (x.id === memberId ? { ...x, planId, endDate, startDate: from } : x)) }))
          const p = pay({ memberId, payerName: m.name, planId, amount, mode, kind: 'membership' })
          const updated = get().members.find((x) => x.id === memberId)!
          get().sendTemplate('a_receipt', updated, { amount: inr(amount + p.gst), invoice: p.invoice, date: fmtDate(endDate, true) })
          return p
        },

        freezeMember: (memberId, days, reason) => {
          const T = today()
          set((s) => ({ members: s.members.map((m) => (m.id === memberId ? { ...m, endDate: addDays(m.endDate, days), freezes: [...m.freezes, { from: T, to: addDays(T, days), reason: reason.slice(0, 80) }] } : m)) }))
        },
        extendMember: (memberId, days, reason) => {
          const T = today()
          set((s) => ({ members: s.members.map((m) => (m.id === memberId ? { ...m, endDate: addDays(m.endDate, days), freezes: [...m.freezes, { from: T, to: T, reason: `Extended ${days} days: ${reason.slice(0, 60)}` }] } : m)) }))
        },

        checkIn: (memberId, via = 'QR') => {
          const T = today()
          set((s) => ({
            checkins: [...s.checkins, { id: uid('ci'), gymId: GYM.id, memberId, ts: new Date().toISOString(), via }],
            members: s.members.map((m) => (m.id === memberId ? { ...m, lastVisit: T } : m)),
          }))
        },

        setTrainer: (memberId, trainerId) => set((s) => ({ members: s.members.map((m) => (m.id === memberId ? { ...m, trainerId, pt: !!trainerId } : m)) })),
        addPTPayment: (memberId, mode) => {
          const m = get().members.find((x) => x.id === memberId)
          if (m) pay({ memberId, payerName: m.name, planId: m.planId, amount: PT_FEE, mode, kind: 'pt' })
        },

        toggleAutomation: (id) => set((s) => ({ automations: s.automations.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)) })),

        saveOffer: (o) => {
          const existing = o.id ? get().offers.find((x) => x.id === o.id) : undefined
          const offer: Offer = existing ? { ...existing, ...o, id: existing.id } : { ...o, id: uid('offer'), gymId: GYM.id, createdAt: today(), sentTo: 0, slotsTaken: 0 }
          set((s) => ({ offers: [offer, ...s.offers.filter((x) => x.id !== offer.id)] }))
          return offer
        },
        setOfferEnabled: (offerId, enabled) => set((s) => ({ offers: s.offers.map((x) => (x.id === offerId ? { ...x, enabled } : x)) })),
        deleteOffer: (offerId) => set((s) => ({ offers: s.offers.filter((x) => x.id !== offerId) })),

        broadcastOffer: (offerId) => {
          const o = get().offers.find((x) => x.id === offerId)
          if (!o) return 0
          const T = today()
          const ms = get().members.filter((m) => m.endDate >= T || daysFromToday(m.endDate) > -120)
          const ls = get().leads.filter((l) => l.stage !== 'joined' && l.stage !== 'lost')
          const all = [...ms.map((m) => ({ id: m.id, name: m.name, phone: m.phone })), ...ls.map((l) => ({ id: l.id, name: l.name, phone: l.phone }))]
          const line = offerLine(o, get().plans)
          all.forEach((p, i) => get().sendMessage({
            toId: p.id, toName: p.name, phone: p.phone, automationId: 'a_offer', silent: i !== 0,
            body: `🔥 ${o.title.toUpperCase()} at ${gym.name}, ${first(p.name)}!\n${line}\n${o.line}\nValid till ${fmtDate(o.endsOn)}${o.slotsTotal ? `, only ${Math.max(0, o.slotsTotal - o.slotsTaken)} slots left` : ''}. Reply YES to lock yours. 📞 ${GYM.phone}`,
          }))
          set((s) => ({ offers: s.offers.map((x) => (x.id === offerId ? { ...x, sentTo: x.sentTo + all.length } : x)) }))
          return all.length
        },

        setTimetable: (dow, batchId, classId) =>
          set((s) => ({ timetable: [...s.timetable.filter((t) => !(t.dow === dow && t.batchId === batchId)), ...(classId ? [{ dow, batchId, classId }] : [])] })),
        setCapacity: (batchId, n) => set((s) => ({ capacity: { ...s.capacity, [batchId]: Math.max(1, Math.min(60, n)) } })),
        bookClass: (memberId, classId, batchId, date) => {
          const b = get().bookings
          if (b.some((x) => x.memberId === memberId && x.batchId === batchId && x.date === date)) return 'dup'
          if (b.filter((x) => x.batchId === batchId && x.date === date).length >= (get().capacity[batchId] ?? 20)) return 'full'
          set((s) => ({ bookings: [...s.bookings, { id: uid('bk'), gymId: GYM.id, memberId, classId, batchId, date }] }))
          return 'ok'
        },
        cancelBooking: (id) => set((s) => ({ bookings: s.bookings.filter((b) => b.id !== id) })),
        setAttended: (id, attended) => set((s) => ({ bookings: s.bookings.map((b) => (b.id === id ? { ...b, attended } : b)) })),

        addCampRegistration: (r) => {
          const reg: CampRegistration = {
            id: uid('kc'), gymId: GYM.id, parentName: r.parentName.trim().slice(0, 60), phone: r.phone.replace(/\D/g, '').slice(-10), childName: r.childName.trim().slice(0, 40),
            childAge: Math.max(3, Math.min(17, Math.round(r.childAge))), feeStatus: 'pending', amountPaid: 0, source: r.source, createdAt: new Date().toISOString(), note: r.note?.trim().slice(0, 200) || undefined, fresh: true,
          }
          set((s) => ({ camp: [reg, ...s.camp] }))
          get().sendMessage({
            toId: reg.id, toName: reg.parentName, phone: reg.phone, silent: true, automationId: 'a_trial',
            body: `Namaskara ${first(reg.parentName)}! ${reg.childName}'s spot request for the ${gym.kidsCamp.title} is in. We'll call you to confirm the batch. — Team ${gym.shortName}`,
          })
          return reg
        },
        setCampFee: (id, status, mode) => {
          const reg = get().camp.find((c) => c.id === id)
          if (!reg) return
          const target = status === 'paid' ? gym.kidsCamp.fee : status === 'partial' ? Math.round(gym.kidsCamp.fee / 2) : 0
          const delta = target - reg.amountPaid
          if (delta > 0) pay({ payerName: reg.parentName, amount: delta, mode, kind: 'camp', note: `Kids camp: ${reg.childName}` })
          set((s) => ({ camp: s.camp.map((c) => (c.id === id ? { ...c, feeStatus: status, amountPaid: Math.max(c.amountPaid, target), fresh: false } : c)) }))
        },

        reportIssue: (equipmentId, note, by) => {
          const issue: EquipIssue = { id: uid('iss'), date: today(), note: note.slice(0, 200), by }
          set((s) => ({ equipment: s.equipment.map((e) => (e.id === equipmentId ? { ...e, issues: [issue, ...e.issues] } : e)) }))
          const e = get().equipment.find((x) => x.id === equipmentId)
          get().sendMessage({ toName: 'Owner', phone: GYM.phoneRaw, channel: 'SMS', automationId: 'a_equip', body: `${gym.shortName} alert: ${e?.name} reported by ${by}: "${note}"` })
        },
        resolveIssue: (equipmentId, issueId) =>
          set((s) => ({ equipment: s.equipment.map((e) => (e.id === equipmentId ? { ...e, issues: e.issues.map((i) => (i.id === issueId ? { ...i, resolved: today() } : i)) } : e)) })),
        markServiced: (equipmentId) => set((s) => ({ equipment: s.equipment.map((e) => (e.id === equipmentId ? { ...e, lastService: today() } : e)) })),

        markAttendance: (staffId, date, v) => set((s) => ({ staff: s.staff.map((x) => (x.id === staffId ? { ...x, attendance: { ...x.attendance, [date]: v } } : x)) })),
        addPTSession: (trainerId, memberId, date, time) => set((s) => ({ pt: [...s.pt, { id: uid('pt'), gymId: GYM.id, trainerId, memberId, date, time, done: false }] })),
        completePT: (id) => set((s) => ({ pt: s.pt.map((p) => (p.id === id ? { ...p, done: true } : p)) })),

        logWorkout: (day, sets) => set((s) => ({ workouts: [...s.workouts, { id: uid('w'), date: today(), day, sets }] })),
        logWeight: (memberId, kg) =>
          set((s) => ({ members: s.members.map((m) => (m.id === memberId ? { ...m, weights: [...m.weights.filter((w) => w.date !== today()), { date: today(), kg }] } : m)) })),
      }
    },
    {
      name: STORE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => {
        const { toasts: _t, preview: _p, ...rest } = s
        void _t; void _p
        return rest
      },
      // A demo opened on a later day reseeds so dates always look current.
      onRehydrateStorage: () => (state) => {
        if (state && state.seededOn !== today()) state.resetDemo()
      },
    },
  ),
)

export { DEMO_MEMBER_ID, addDays }
