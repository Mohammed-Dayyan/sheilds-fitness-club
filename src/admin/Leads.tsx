import { useMemo, useState } from 'react'
import { MessageCircle, ArrowRight, UserCheck, X, Phone } from 'lucide-react'
import { useStore } from '../lib/store'
import { activeOffer, priceFor } from '../lib/selectors'
import { fmtDate, relDays, timeAgo, today } from '../lib/date'
import { inr, maskPhone } from '../lib/format'
import type { Lead, LeadStage, PayMode } from '../lib/types'
import { Button, Segmented, Select, Tag, cx } from '../components/ui'
import { PageHead } from './AdminLayout'
import { Chip } from './manage/shared'
import { gym } from '../lib/gym'
import type { LeadInterest } from '../lib/types'

const COLS: { stage: LeadStage; title: string; hint: string }[] = [
  { stage: 'new', title: 'New', hint: 'Reply today' },
  { stage: 'trial', title: 'Trial booked', hint: 'Coming in' },
  { stage: 'visited', title: 'Visited', hint: 'Close the deal' },
  { stage: 'joined', title: 'Joined', hint: 'Now members' },
]
const NEXT: Partial<Record<LeadStage, LeadStage>> = { new: 'trial', trial: 'visited' }

export default function Leads() {
  const s = useStore()
  const [showLost, setShowLost] = useState(false)
  const [joining, setJoining] = useState<string | null>(null)
  const [mStage, setMStage] = useState<LeadStage>('new')
  const [logging, setLogging] = useState(false)

  const by = useMemo(() => {
    const m = new Map<LeadStage, Lead[]>()
    for (const l of [...s.leads].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) m.set(l.stage, [...(m.get(l.stage) ?? []), l])
    return m
  }, [s.leads])

  const total = s.leads.length
  const joined = by.get('joined')?.length ?? 0
  const sources = useMemo(() => {
    const c = new Map<string, number>()
    for (const l of s.leads) c.set(l.source, (c.get(l.source) ?? 0) + 1)
    return [...c.entries()].sort((a, b) => b[1] - a[1])
  }, [s.leads])

  return (
    <div>
      <PageHead
        title="Leads"
        sub="Website trial bookings, calls on both membership numbers, Instagram DMs and walk-ins, from first message to paid member."
        actions={<>
          <Button size="sm" variant="primary" onClick={() => setLogging((v) => !v)}><Phone size={15} /> Log a call</Button>
          <Button size="sm" variant="quiet" onClick={() => setShowLost((v) => !v)}>{showLost ? 'Hide' : 'Show'} lost ({by.get('lost')?.length ?? 0})</Button>
        </>}
      />
      {logging && <LogCall onDone={() => setLogging(false)} />}

      <div className="flex flex-wrap gap-x-10 gap-y-4 mb-5 rounded-[4px] border border-line bg-panel px-5 py-4">
        <div><p className="text-sm text-mute">Enquiries, last 14 days</p><p className="num text-[32px] leading-none mt-1">{total}</p></div>
        <div><p className="text-sm text-mute">Became members</p><p className="num text-[32px] leading-none mt-1">{joined} <span className="text-mute text-lg">· {Math.round((joined / Math.max(1, total)) * 100)}%</span></p></div>
        <div className="flex-1 min-w-[240px]">
          <p className="text-sm text-mute">Where they come from</p>
          <div className="flex h-3 rounded-full overflow-hidden mt-2.5">
            {sources.map(([src, n], i) => <span key={src} title={`${src}: ${n}`} className={['bg-steel', 'bg-ink', 'bg-mute', 'bg-warn', 'bg-go'][i]} style={{ width: `${(n / total) * 100}%` }} />)}
          </div>
          <p className="text-xs text-mute mt-1.5">{sources.map(([src, n]) => `${src} ${n}`).join(' · ')}</p>
        </div>
      </div>

      <div className="md:hidden flex gap-2 overflow-x-auto pb-3 -mx-4 px-4">
        {[...COLS, ...(showLost ? [{ stage: 'lost' as LeadStage, title: 'Lost', hint: '' }] : [])].map((c) => (
          <Chip key={c.stage} active={mStage === c.stage} onClick={() => setMStage(c.stage)} count={by.get(c.stage)?.length ?? 0}>{c.title}</Chip>
        ))}
      </div>
      <div className="md:-mx-0 md:overflow-x-auto pb-2">
        <div className={cx('grid gap-3 md:min-w-[960px]', showLost ? 'md:grid-cols-5' : 'md:grid-cols-4')}>
          {[...COLS, ...(showLost ? [{ stage: 'lost' as LeadStage, title: 'Lost', hint: 'Win-back list' }] : [])].map((c) => {
            const list = by.get(c.stage) ?? []
            return (
              <section key={c.stage} aria-label={c.title} className={cx('rounded-[4px] bg-panel border border-line flex-col min-h-[300px]', mStage === c.stage ? 'flex' : 'hidden md:flex')}>
                <header className="flex items-baseline justify-between px-3.5 pt-3 pb-2">
                  <h2 className="font-semibold">{c.title} <span className="num text-mute ml-1">{list.length}</span></h2>
                  <span className="text-xs text-mute">{c.hint}</span>
                </header>
                <ul className="flex-1 grid content-start gap-2 px-2 pb-2">
                  {list.map((l) => (
                    <li key={l.id} className={cx('rounded border bg-base p-3', l.fresh ? 'border-steel shadow-[0_0_0_3px_rgba(210,28,42,.2)]' : 'border-line')}>
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold leading-tight">{l.name}</p>
                        <Tag tone={l.source === 'Website' ? 'steel' : 'mute'}>{l.source}</Tag>
                      </div>
                      <p className="text-sm text-mute mt-1">{l.interest}{l.source === 'Phone' && l.line ? ` · line ${l.line}` : ''} · {l.fresh ? <span className="text-steel font-semibold">just now</span> : timeAgo(l.createdAt)}</p>
                      {l.trialDate && <p className="text-sm mt-1.5">{l.stage === 'visited' ? 'Visited' : 'Trial'} {l.trialDate === today() ? 'today' : relDays(l.trialDate)}{l.trialTime ? `, ${l.trialTime}` : ''}</p>}
                      {l.note && <p className="text-sm text-mute mt-1.5 italic">“{l.note}”</p>}
                      <p className="text-xs text-mute mt-1.5 flex items-center gap-1.5"><Phone size={12} /> {maskPhone(l.phone)}{l.followUps > 0 && ` · ${l.followUps} follow-up${l.followUps > 1 ? 's' : ''}`}</p>

                      {c.stage !== 'joined' && c.stage !== 'lost' && (
                        <div className="flex flex-wrap gap-1.5 mt-3">
                          <Button size="sm" onClick={() => s.followUpLead(l.id)} className="h-8 px-2.5"><MessageCircle size={14} className="text-steel" /> WhatsApp</Button>
                          {NEXT[c.stage] && <Button size="sm" onClick={() => s.setLeadStage(l.id, NEXT[c.stage]!)} className="h-8 px-2.5">{c.stage === 'new' ? 'Trial booked' : 'Visited'} <ArrowRight size={14} /></Button>}
                          {c.stage !== 'new' && <Button size="sm" onClick={() => setJoining(joining === l.id ? null : l.id)} className="h-8 px-2.5"><UserCheck size={14} /> Joined</Button>}
                          <Button size="sm" variant="quiet" aria-label={`Mark ${l.name} lost`} onClick={() => s.setLeadStage(l.id, 'lost')} className="h-8 px-2"><X size={14} /></Button>
                        </div>
                      )}
                      {joining === l.id && <JoinForm lead={l} onDone={() => setJoining(null)} />}
                      {c.stage === 'joined' && <p className="text-xs text-go mt-2">Member since {fmtDate(l.trialDate ?? today())}</p>}
                    </li>
                  ))}
                  {list.length === 0 && <li className="text-sm text-mute px-2 py-6 text-center">Nothing here</li>}
                </ul>
              </section>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function JoinForm({ lead, onDone }: { lead: Lead; onDone: () => void }) {
  const s = useStore()
  const offer = activeOffer(s.offers)
  const [planId, setPlanId] = useState('p_12m')
  const [mode, setMode] = useState<PayMode>('UPI')
  const amount = priceFor(planId, s.plans, offer)
  return (
    <div className="mt-3 rounded-[2px] border border-line bg-panel p-2.5 grid gap-2">
      <Select aria-label="Plan" value={planId} onChange={(e) => setPlanId(e.target.value)} className="h-9 text-sm">
        {s.plans.map((p) => <option key={p.id} value={p.id}>{p.name} · {inr(offer?.prices[p.id] ?? p.price)}</option>)}
      </Select>
      <Segmented<PayMode> label="Payment mode" value={mode} onChange={setMode} options={[{ value: 'UPI', label: 'UPI' }, { value: 'Cash', label: 'Cash' }, { value: 'Card', label: 'Card' }]} />
      <Button size="sm" variant="primary" onClick={() => { const m = s.convertLead(lead.id, planId, mode); if (m) s.toast({ title: `${lead.name} is now a member`, body: `${inr(amount)} recorded. Receipt + GST invoice sent.`, tone: 'ok' }); onDone() }}>
        Collect {inr(amount)} & add member
      </Button>
    </div>
  )
}

function LogCall({ onDone }: { onDone: () => void }) {
  const add = useStore((s) => s.addLead)
  const toast = useStore((s) => s.toast)
  const [f, setF] = useState({ name: '', phone: '', line: 1 as 1 | 2, interest: 'Membership' as LeadInterest, note: '' })
  const ok = f.name.trim().length > 1 && /^[6-9]\d{9}$/.test(f.phone)
  const save = () => {
    if (!ok) return
    add({ name: f.name, phone: f.phone, line: f.line, interest: f.interest, source: 'Phone', goal: f.interest === 'Group classes' ? 'classes' : 'strength', note: f.note })
    toast({ title: `Call from ${f.name.split(' ')[0]} logged`, body: 'They got a WhatsApp thank-you with the address.', tone: 'ok' })
    onDone()
  }
  return (
    <div className="mb-5 rounded-[4px] border border-line bg-panel p-4 grid sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto_1fr_auto] gap-3 items-end">
      <label className="block"><span className="block text-sm font-semibold mb-1.5">Caller name</span><input className="w-full h-11 rounded-[2px] bg-raised border border-line px-3" value={f.name} maxLength={60} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label className="block"><span className="block text-sm font-semibold mb-1.5">Mobile</span><input inputMode="tel" className="w-full h-11 rounded-[2px] bg-raised border border-line px-3" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} /></label>
      <div><span className="block text-sm font-semibold mb-1.5">Called on</span><Segmented label="Line" value={String(f.line) as '1' | '2'} onChange={(v) => setF({ ...f, line: Number(v) as 1 | 2 })} options={gym.phones.map((p, i) => ({ value: String(i + 1) as '1' | '2', label: `…${p.raw.slice(-5)}` }))} /></div>
      <label className="block"><span className="block text-sm font-semibold mb-1.5">Asked about</span><Select value={f.interest} onChange={(e) => setF({ ...f, interest: e.target.value as LeadInterest })}>{(['Membership', 'Group classes', 'Personal training', 'Kids camp'] as const).map((x) => <option key={x}>{x}</option>)}</Select></label>
      <Button variant="primary" onClick={save} disabled={!ok}>Save lead</Button>
    </div>
  )
}
