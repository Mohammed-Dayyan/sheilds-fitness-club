import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Send } from 'lucide-react'
import { useStore } from '../lib/store'
import { activeOffer, priceFor } from '../lib/selectors'
import { daysFromToday, fmtDate, relDays, today, addDays } from '../lib/date'
import { inr, maskPhone } from '../lib/format'
import type { Member, PayMode } from '../lib/types'
import { Avatar, Button, Panel, Segmented, Select, Tag, cx } from '../components/ui'
import { PageHead } from './AdminLayout'

type Tab = 'week' | 'month' | 'lapsed'

export default function Renewals() {
  const s = useStore()
  const [tab, setTab] = useState<Tab>('week')
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [open, setOpen] = useState<string | null>(null)
  const price = (id: string) => s.plans.find((p) => p.id === id)?.price ?? 0
  const planName = (id: string) => s.plans.find((p) => p.id === id)?.name ?? ''

  const lists = useMemo(() => {
    const by = (lo: number, hi: number) => s.members.filter((m) => { const d = daysFromToday(m.endDate); return d >= lo && d <= hi }).sort((a, b) => a.endDate.localeCompare(b.endDate))
    return { week: by(0, 7), month: by(8, 30), lapsed: by(-60, -1).reverse() }
  }, [s.members])

  const lastReminder = (m: Member) => s.messages.find((x) => x.toId === m.id && (x.automationId === 'a_renew7' || x.automationId === 'a_renew1'))
  const list = lists[tab]
  const total = list.reduce((a, m) => a + price(m.planId), 0)

  // money that came back this month from people who were renewing (not first-time joins)
  const monthKey = today().slice(0, 7)
  const renewedThisMonth = s.payments.filter((p) => p.kind === 'membership' && p.date.startsWith(monthKey) && s.payments.some((q) => q.memberId === p.memberId && q.date < p.date && q.kind === 'membership'))
  const recovered = renewedThisMonth.reduce((a, p) => a + p.amount, 0)

  const toggle = (id: string) => setSel((x) => { const n = new Set(x); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const allSel = list.length > 0 && list.every((m) => sel.has(m.id))
  const chosen = list.filter((m) => sel.has(m.id))

  const send = () => {
    const targets = chosen.length ? chosen : list
    const tpl = tab === 'lapsed' ? 'a_winback' : 'a_renew7'
    targets.forEach((m, i) => s.sendTemplate(tpl, m, { silent: i === 0 ? 0 : 1 }))
    s.toast({ title: `WhatsApp sent to ${targets.length} member${targets.length > 1 ? 's' : ''}`, body: tab === 'lapsed' ? 'Win-back message with the current offer.' : 'Reminder with a UPI link, in each member’s language.', tone: 'ok' })
    setSel(new Set())
  }

  return (
    <div>
      <PageHead
        title="Renewals & fees"
        sub="Every membership that is ending or has lapsed, with the money attached. Reminders go out automatically; this screen is for chasing the rest in one tap."
      />

      <div className="grid lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] gap-4">
        <div className="rounded-[4px] border border-line bg-panel p-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-mute">{tab === 'week' ? 'Ending in the next 7 days' : tab === 'month' ? 'Ending in 8–30 days' : 'Lapsed in the last 60 days'}</p>
            <p className={cx('num text-[48px] leading-none mt-1', tab !== 'month' && 'text-crest-hi')}>{inr(total)}</p>
            <p className="text-sm text-mute mt-1">{list.length} members</p>
          </div>
          <Segmented<Tab> label="Range" value={tab} onChange={(v) => { setTab(v); setSel(new Set()) }} options={[{ value: 'week', label: `This week · ${lists.week.length}` }, { value: 'month', label: `This month · ${lists.month.length}` }, { value: 'lapsed', label: `Lapsed · ${lists.lapsed.length}` }]} />
        </div>
        <div className="rounded-[4px] border border-line p-5">
          <p className="text-sm text-mute">Renewed this month</p>
          <p className="num text-[48px] leading-none mt-1 text-go">{inr(recovered)}</p>
          <p className="text-sm text-mute mt-1">{renewedThisMonth.length} members paid again, most after an automatic reminder.</p>
        </div>
      </div>

      <Panel className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-line">
          <label className="inline-flex items-center gap-2.5 text-sm cursor-pointer">
            <input type="checkbox" checked={allSel} onChange={() => setSel(allSel ? new Set() : new Set(list.map((m) => m.id)))} className="size-4 accent-crest" />
            {chosen.length ? `${chosen.length} selected` : 'Select all'}
          </label>
          <Button variant="primary" size="sm" onClick={send} disabled={!list.length}>
            <Send size={15} /> {tab === 'lapsed' ? 'Send win-back offer' : 'Send WhatsApp reminder'} to {chosen.length || list.length}
          </Button>
        </div>
        <ul className="divide-y divide-line">
          {list.map((m) => {
            const d = daysFromToday(m.endDate)
            const rem = lastReminder(m)
            return (
              <li key={m.id}>
                <div className="flex items-center gap-3 px-4 sm:px-5 py-3">
                  <input type="checkbox" aria-label={`Select ${m.name}`} checked={sel.has(m.id)} onChange={() => toggle(m.id)} className="size-4 accent-crest shrink-0" />
                  <Avatar name={m.name} />
                  <div className="flex-1 min-w-0 grid sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] gap-x-4 gap-y-0.5 items-center">
                    <div className="min-w-0">
                      <Link to={`/admin/members/${m.id}`} className="font-semibold hover:text-steel truncate block">{m.name}</Link>
                      <p className="text-sm text-mute">{planName(m.planId)} · {inr(price(m.planId))}</p>
                    </div>
                    <p className="text-sm">
                      <span className={cx(d < 0 ? 'text-crest-hi' : d <= 2 ? 'text-warn' : 'text-ink')}>{d < 0 ? `Lapsed ${relDays(m.endDate)}` : `Ends ${relDays(m.endDate)}`}</span>
                      <span className="text-mute"> · {fmtDate(m.endDate)}</span>
                    </p>
                    <p className="text-sm text-mute truncate">{rem ? <>Reminded {fmtDate(rem.ts.slice(0, 10))} <Tag tone={rem.status === 'read' || rem.status === 'replied' ? 'go' : 'mute'}>{rem.status}</Tag></> : 'Not reminded yet'}</p>
                  </div>
                  <Button size="sm" variant={open === m.id ? 'brand' : 'ghost'} onClick={() => setOpen(open === m.id ? null : m.id)} className="shrink-0">Collect</Button>
                </div>
                {open === m.id && <Collect m={m} onDone={() => setOpen(null)} />}
              </li>
            )
          })}
          {list.length === 0 && <li className="px-5 py-10 text-center text-mute">Nobody in this range. Nice.</li>}
        </ul>
      </Panel>
    </div>
  )
}

function Collect({ m, onDone }: { m: Member; onDone: () => void }) {
  const s = useStore()
  const [planId, setPlanId] = useState(m.planId)
  const [mode, setMode] = useState<PayMode>('UPI')
  const offer = activeOffer(s.offers)
  const plan = s.plans.find((p) => p.id === planId)!
  const amount = priceFor(planId, s.plans, offer)
  const from = m.endDate >= today() ? m.endDate : today()
  const pay = () => {
    s.renewMember(m.id, planId, mode)
    s.toast({ title: `${inr(amount)} collected from ${m.name.split(' ')[0]}`, body: 'Receipt and GST invoice sent on WhatsApp.', tone: 'ok' })
    onDone()
  }
  return (
    <div className="mx-4 sm:mx-5 mb-4 rounded-[2px] border border-line bg-base p-4 grid md:grid-cols-[minmax(0,1fr)_auto_auto] gap-4 items-end">
      <label htmlFor={`plan-${m.id}`} className="block">
        <span className="text-sm text-mute">Plan</span>
        <Select id={`plan-${m.id}`} value={planId} onChange={(e) => setPlanId(e.target.value)} className="mt-1">
          {s.plans.map((p) => <option key={p.id} value={p.id}>{p.name} · {inr(offer?.prices[p.id] ?? p.price)}</option>)}
        </Select>
        <span className="block text-xs text-mute mt-1">New validity: {fmtDate(from)} → {fmtDate(addDays(from, plan.months * 30), true)} · {maskPhone(m.phone)}</span>
      </label>
      <Segmented<PayMode> label="Payment mode" value={mode} onChange={setMode} options={[{ value: 'UPI', label: 'UPI' }, { value: 'Cash', label: 'Cash' }, { value: 'Card', label: 'Card' }]} />
      <Button variant="brand" onClick={pay}><Check size={16} /> Mark {inr(amount)} paid</Button>
    </div>
  )
}
