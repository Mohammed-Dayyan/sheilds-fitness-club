import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, MessageCircle, ScanLine, RefreshCcw, Phone, Snowflake, CalendarPlus } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useStore } from '../lib/store'
import { GST_RATE, gym } from '../lib/gym'
import { activeOffer, priceFor, isFrozen, memberStatus, STATUS_LABEL, daysSinceVisit, streak, type MemberStatus } from '../lib/selectors'
import { addDays, fmtDate, fmtDow, relDays, today, toISODate } from '../lib/date'
import { bmi, bmiBand, inr, maskPhone } from '../lib/format'
import { Button, DemoNote, Empty, Field, Input, Panel, Segmented, Select, Tag, cx } from '../components/ui'
import { Bubble } from '../components/Overlays'
import { PageHead } from './AdminLayout'
import { AXIS, ChartTip, GRID, usePlanName } from './manage/shared'
import type { PayMode } from '../lib/types'

const TONE: Record<MemberStatus, 'go' | 'warn' | 'crest' | 'steel' | 'mute'> = { active: 'go', expiring: 'warn', expired: 'crest', 'at-risk': 'steel', frozen: 'mute' }
const GOAL = { loss: 'Weight loss', gain: 'Weight gain', strength: 'Strength', classes: 'Group classes' } as const

export default function MemberDetail() {
  const { id } = useParams()
  const m = useStore((s) => s.members.find((x) => x.id === id))
  const plans = useStore((s) => s.plans)
  const staff = useStore((s) => s.staff)
  const payments = useStore((s) => s.payments)
  const checkins = useStore((s) => s.checkins)
  const messages = useStore((s) => s.messages)
  const offers = useStore((s) => s.offers)
  const offer = activeOffer(offers)
  const { renewMember, checkIn, sendTemplate, setTrainer, freezeMember, extendMember, toast } = useStore.getState()
  const planName = usePlanName()

  const [planId, setPlanId] = useState(m?.planId ?? 'p_12m')
  const [mode, setMode] = useState<PayMode>('UPI')
  const [hold, setHold] = useState<'freeze' | 'extend'>('freeze')
  const [holdDays, setHoldDays] = useState('15')
  const [holdWhy, setHoldWhy] = useState('')

  const visits = useMemo(() => new Set(checkins.filter((c) => c.memberId === id).map((c) => toISODate(new Date(c.ts)))), [checkins, id])
  const myPays = useMemo(() => payments.filter((p) => p.memberId === id).sort((a, b) => b.date.localeCompare(a.date)), [payments, id])
  const myMsgs = useMemo(() => messages.filter((x) => x.toId === id).slice(0, 6), [messages, id])

  if (!m) {
    return (
      <>
        <Link to="/admin/members" className="inline-flex items-center gap-1 text-sm text-mute hover:text-ink mb-4"><ArrowLeft size={16} /> Members</Link>
        <Empty title="Member not found" body="They may have been removed when the demo was reset." />
      </>
    )
  }

  const st = memberStatus(m)
  const lastKg = m.weights.at(-1)?.kg
  const firstKg = m.weights[0]?.kg
  const b = lastKg ? bmi(lastKg, m.heightCm) : undefined
  const band = b ? bmiBand(b) : undefined
  const trainers = staff.filter((s) => s.role === 'Head coach' || s.role === 'Trainer')
  const price = priceFor(planId, plans, offer)
  const frozen = isFrozen(m)
  const T = today()
  const days = Array.from({ length: 28 }, (_, i) => addDays(T, -27 + i))
  const visits28 = days.filter((d) => visits.has(d)).length

  const doRenew = () => {
    renewMember(m.id, planId, mode)
    toast({ title: `${m.name.split(' ')[0]} renewed`, body: `${planName(planId)} · ${inr(price)} by ${mode}. Receipt sent on WhatsApp.`, tone: 'ok' })
  }

  return (
    <>
      <Link to="/admin/members" className="inline-flex items-center gap-1 h-9 text-sm text-mute hover:text-ink mb-2"><ArrowLeft size={16} strokeWidth={1.75} /> Members</Link>
      <PageHead
        title={m.name}
        sub={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Tag tone={TONE[st]}>{STATUS_LABEL[st]}</Tag>
            <span>{planName(m.planId)} · valid till {fmtDate(m.endDate, true)} ({relDays(m.endDate)})</span>
            <a href={`tel:+91${m.phone}`} className="inline-flex items-center gap-1 hover:text-ink"><Phone size={14} strokeWidth={1.75} /> {maskPhone(m.phone)}</a>
          </span>
        }
        actions={
          <>
            <Button size="sm" onClick={() => { checkIn(m.id, 'Desk'); toast({ title: `${m.name.split(' ')[0]} checked in`, tone: 'ok' }) }}><ScanLine size={16} strokeWidth={1.75} /> Check in now</Button>
            <Button size="sm" onClick={() => sendTemplate('a_renew7', m)}><MessageCircle size={16} strokeWidth={1.75} /> Send renewal reminder</Button>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="grid gap-5 content-start">
          <Panel title="Weight" sub={`${GOAL[m.goal]} goal · ${m.heightCm} cm · age ${m.age}`}>
            {m.weights.length > 1 ? (
              <>
                <div className="flex flex-wrap gap-x-8 gap-y-2 px-5 pb-2">
                  <p><span className="num text-[30px]">{lastKg}</span> <span className="text-mute text-sm">kg now</span></p>
                  {firstKg !== undefined && lastKg !== undefined && (
                    <p><span className={cx('num text-[30px]', (m.goal === 'loss' ? lastKg < firstKg : lastKg > firstKg) ? 'text-go' : 'text-ink')}>{lastKg - firstKg > 0 ? '+' : ''}{(lastKg - firstKg).toFixed(1)}</span> <span className="text-mute text-sm">kg since {fmtDate(m.weights[0]!.date)}</span></p>
                  )}
                  {b && band && <p><span className="num text-[30px]">{b}</span> <span className="text-sm text-mute">BMI · </span><Tag tone={band.tone}>{band.label}</Tag></p>}
                </div>
                <div className="h-[200px] px-2 pb-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={m.weights.map((w) => ({ d: fmtDate(w.date), kg: w.kg }))} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
                      <CartesianGrid {...GRID} />
                      <XAxis dataKey="d" {...AXIS} interval="preserveStartEnd" />
                      <YAxis {...AXIS} domain={['dataMin - 1', 'dataMax + 1']} width={44} axisLine={false} />
                      <Tooltip content={<ChartTip fmt={(v) => `${v} kg`} />} cursor={{ stroke: 'var(--color-line)' }} />
                      <Line type="monotone" dataKey="kg" name="Weight" stroke="var(--color-crest)" strokeWidth={2.5} dot={{ r: 3, fill: 'var(--color-crest)' }} activeDot={{ r: 5 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </>
            ) : (
              <Empty title="No weigh-ins yet" body="Weight is logged by the trainer or by the member in the app." />
            )}
          </Panel>

          <Panel title="Attendance, last 28 days" sub={`${visits28} visits · ${streak(checkins, m.id)}-day streak · last seen ${daysSinceVisit(m) === 0 ? 'today' : `${daysSinceVisit(m)} days ago`}`}>
            <div className="px-5 pb-5">
              <div className="grid grid-cols-7 gap-1.5 max-w-[360px]">
                {days.slice(0, 7).map((d) => <span key={'h' + d} className="text-[11px] text-mute text-center">{fmtDow(d).slice(0, 2)}</span>)}
                {days.map((d) => (
                  <span
                    key={d}
                    title={`${fmtDate(d)}${visits.has(d) ? ' · visited' : ''}`}
                    className={cx('aspect-square rounded-[3px] grid place-items-center text-[11px]', visits.has(d) ? 'bg-steel text-base font-semibold' : 'bg-raised text-mute/60', d === T && 'ring-1 ring-ink')}
                  >
                    {Number(d.slice(8))}
                  </span>
                ))}
              </div>
            </div>
          </Panel>

          <Panel title="Payments" sub={`Plan price + ${GST_RATE * 100}% GST`}>
            {myPays.length === 0 ? <Empty title="No payments recorded" /> : (
              <ul className="px-5 pb-3">
                {myPays.map((p) => {
                  return (
                    <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 py-2.5 border-t border-line first:border-0">
                      <span>
                        <span className="block font-semibold">{p.kind === 'pt' ? 'Personal training' : planName(p.planId ?? '')}</span>
                        <span className="block text-xs text-mute">{fmtDate(p.date, true)} · {p.mode} · {p.invoice}</span>
                      </span>
                      <span className="text-right">
                        <span className="block num text-lg">{inr(p.amount + p.gst)}</span>
                        <span className="block text-xs text-mute">{inr(p.amount)} + GST {inr(p.gst)}</span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </Panel>
        </div>

        <div className="grid gap-5 content-start">
          <Panel title="Renew membership" sub={offer ? `${offer.title} prices apply automatically` : undefined}>
            <div className="px-5 pb-5 grid gap-3">
              <Field label="Plan" htmlFor="md-plan">
                <Select id="md-plan" value={planId} onChange={(e) => setPlanId(e.target.value)}>
                  {plans.map((p) => <option key={p.id} value={p.id}>{p.name} · {inr(priceFor(p.id, plans, offer))}{offer?.bonusMonths[p.id] ? ` + ${offer.bonusMonths[p.id]} mo free` : ''}</option>)}
                </Select>
              </Field>
              <Field label="Paid by" htmlFor="md-mode">
                <Select id="md-mode" value={mode} onChange={(e) => setMode(e.target.value as PayMode)}>
                  <option>UPI</option><option>Cash</option><option>Card</option>
                </Select>
              </Field>
              <Button variant="primary" onClick={doRenew}><RefreshCcw size={16} strokeWidth={1.75} /> Record {inr(price)} + GST and renew</Button>
              <p className="text-xs text-mute">Extends from {fmtDate(m.endDate >= T ? m.endDate : T)}. A GST invoice goes to the member on WhatsApp.</p>
            </div>
          </Panel>

          <Panel title="Freeze or extend" sub={frozen ? 'Membership is frozen right now. End date already pushed.' : 'Travel, illness, exams. The end date moves, nothing is lost.'}>
            <div className="px-5 pb-5 grid gap-3">
              <Segmented label="Action" value={hold} onChange={setHold} options={[{ value: 'freeze', label: 'Freeze' }, { value: 'extend', label: 'Extend (goodwill)' }]} />
              <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-3">
                <Field label="Days" htmlFor="md-days"><Input id="md-days" inputMode="numeric" className="num text-lg" value={holdDays} onChange={(e) => setHoldDays(e.target.value.replace(/\D/g, '').slice(0, 3))} /></Field>
                <Field label="Reason" htmlFor="md-why"><Input id="md-why" value={holdWhy} maxLength={60} placeholder={hold === 'freeze' ? 'Travelling, exams…' : 'Gym closed for repairs…'} onChange={(e) => setHoldWhy(e.target.value)} /></Field>
              </div>
              <Button disabled={!(Number(holdDays) > 0 && Number(holdDays) <= 90)} onClick={() => {
                const n = Number(holdDays)
                if (hold === 'freeze') freezeMember(m.id, n, holdWhy || 'Requested by member'); else extendMember(m.id, n, holdWhy || 'Goodwill')
                toast({ title: hold === 'freeze' ? `Frozen for ${n} days` : `Extended by ${n} days`, body: `New end date ${fmtDate(addDays(m.endDate, n), true)}.`, tone: 'ok' })
                setHoldWhy('')
              }}>{hold === 'freeze' ? <Snowflake size={16} /> : <CalendarPlus size={16} />} {hold === 'freeze' ? 'Freeze' : 'Extend'} {holdDays || 0} days</Button>
              {m.freezes.length > 0 && (
                <ul className="text-sm text-mute border-t border-line pt-3 grid gap-1">
                  {m.freezes.slice().reverse().map((f, i) => <li key={i}>{f.from === f.to ? fmtDate(f.from) : `${fmtDate(f.from)} – ${fmtDate(f.to)}`} · {f.reason}</li>)}
                </ul>
              )}
            </div>
          </Panel>

          <Panel title="Trainer & classes">
            <div className="px-5 pb-5 grid gap-3">
              <Field label="Personal trainer" htmlFor="md-trainer">
                <Select id="md-trainer" value={m.trainerId ?? ''} onChange={(e) => { setTrainer(m.id, e.target.value || undefined); toast({ title: e.target.value ? 'Trainer assigned' : 'PT removed', tone: 'ok' }) }}>
                  <option value="">No personal training</option>
                  {trainers.map((t) => <option key={t.id} value={t.id}>{t.name}{t.real ? '' : ' (sample)'}</option>)}
                </Select>
              </Field>
              <p className="text-sm text-mute">{m.classes ? `Books group classes (${gym.classes.slice(0, 3).map((c) => c.name).join(', ')}…) from the member app.` : 'Gym floor only. No group class bookings yet.'}</p>
            </div>
          </Panel>

          <Panel title="WhatsApp history" sub={<DemoNote>Messages are simulated</DemoNote>}>
            {myMsgs.length === 0 ? (
              <Empty title="No messages yet" body="Send a reminder to see it here." />
            ) : (
              <div className="mx-4 mb-4 rounded-md bg-[#0b141a] p-3 grid gap-2">
                {myMsgs.slice().reverse().map((x) => <Bubble key={x.id} m={x} />)}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </>
  )
}
