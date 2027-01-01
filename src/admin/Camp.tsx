import { useMemo, useState, type FormEvent } from 'react'
import { MessageCircle, Plus } from 'lucide-react'
import { useStore } from '../lib/store'
import { fmtDate, timeAgo } from '../lib/date'
import { inr, maskPhone } from '../lib/format'
import { gym } from '../lib/gym'
import type { FeeStatus, PayMode } from '../lib/types'
import { Button, Field, Input, Panel, Segmented, Select, Tag, cx } from '../components/ui'
import { Chip } from './manage/shared'
import { PageHead } from './AdminLayout'

const TONE: Record<FeeStatus, 'go' | 'warn' | 'crest'> = { paid: 'go', partial: 'warn', pending: 'crest' }

export default function Camp() {
  const s = useStore()
  const k = gym.kidsCamp
  const [filter, setFilter] = useState<'all' | FeeStatus>('all')
  const [adding, setAdding] = useState(false)
  const list = useMemo(() => s.camp.filter((c) => filter === 'all' || c.feeStatus === filter), [s.camp, filter])
  const collected = s.camp.reduce((a, c) => a + c.amountPaid, 0)
  const due = s.camp.length * k.fee - collected
  const ages = s.camp.reduce<Record<string, number>>((a, c) => { const b = c.childAge <= 8 ? '6–8' : c.childAge <= 11 ? '9–11' : '12–14'; a[b] = (a[b] ?? 0) + 1; return a }, {})

  const remind = () => {
    const pending = s.camp.filter((c) => c.feeStatus !== 'paid')
    pending.forEach((c, i) => s.sendMessage({ toId: c.id, toName: c.parentName, phone: c.phone, silent: i !== 0, automationId: 'a_renew7', body: `Namaskara ${c.parentName.split(' ')[0]}! ${c.childName}'s ${k.title} fee of ${inr(k.fee - c.amountPaid)} is pending. Pay by UPI: ${gym.brand.payLink} — Team ${gym.shortName}` }))
    s.toast({ title: `Fee reminder sent to ${pending.length} parents`, tone: 'ok' })
  }

  return (
    <div>
      <PageHead title="Kids camp" sub={`${k.title} · ${fmtDate(k.start)} – ${fmtDate(k.end, true)} · led by ${gym.coaches.find((c) => c.id === k.coachId)?.name}. Website enquiries land here.`} actions={<Button onClick={() => setAdding(!adding)}><Plus size={16} /> Add registration</Button>} />

      <div className="grid grid-cols-2 lg:grid-cols-4 border border-line bg-panel rounded-[4px] overflow-hidden mb-4">
        <Fig label="Registered" value={String(s.camp.length)} sub={Object.entries(ages).map(([a, n]) => `${a} yrs: ${n}`).join(' · ')} />
        <Fig label="Fees collected" value={inr(collected)} sub={`Fee ${inr(k.fee)} per child (sample)`} className="border-l border-line" />
        <Fig label="Still due" value={inr(due)} tone="crest" sub={`${s.camp.filter((c) => c.feeStatus !== 'paid').length} parents`} className="border-t lg:border-t-0 lg:border-l border-line" />
        <Fig label="From website" value={String(s.camp.filter((c) => c.source === 'Website').length)} sub="enquiry form on the homepage" className="border-l border-t lg:border-t-0 border-line" />
      </div>

      {adding && <AddForm onDone={() => setAdding(false)} />}

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-line">
          <div className="flex gap-2 overflow-x-auto">
            {(['all', 'pending', 'partial', 'paid'] as const).map((f) => <Chip key={f} active={filter === f} onClick={() => setFilter(f)} count={f === 'all' ? s.camp.length : s.camp.filter((c) => c.feeStatus === f).length}>{f === 'all' ? 'All' : f[0]!.toUpperCase() + f.slice(1)}</Chip>)}
          </div>
          <Button variant="primary" size="sm" onClick={remind}><MessageCircle size={15} /> Remind pending</Button>
        </div>
        <ul className="divide-y divide-line">
          {list.map((c) => <Row key={c.id} id={c.id} />)}
          {list.length === 0 && <li className="px-5 py-10 text-center text-mute">No registrations here.</li>}
        </ul>
      </Panel>
    </div>
  )
}

function Row({ id }: { id: string }) {
  const s = useStore()
  const c = s.camp.find((x) => x.id === id)!
  const [mode, setMode] = useState<PayMode>('UPI')
  return (
    <li className={cx('px-4 sm:px-5 py-3.5 grid sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] gap-3 items-center', c.fresh && 'bg-ember/[0.07]')}>
      <div>
        <p className="font-semibold">{c.childName}, {c.childAge} {c.fresh && <Tag tone="steel" className="ml-1">New from website</Tag>}</p>
        <p className="text-sm text-mute">Parent: {c.parentName} · {maskPhone(c.phone)} · {c.source} · {timeAgo(c.createdAt)}</p>
      </div>
      <p className="text-sm"><Tag tone={TONE[c.feeStatus]}>{c.feeStatus}</Tag> <span className="text-mute ml-1">{inr(c.amountPaid)} of {inr(gym.kidsCamp.fee)}</span></p>
      <div className="flex flex-wrap items-center gap-2">
        {c.feeStatus !== 'paid' && (
          <>
            <Select aria-label="Payment mode" value={mode} onChange={(e) => setMode(e.target.value as PayMode)} className="!h-9 !w-24 text-sm"><option>UPI</option><option>Cash</option><option>Card</option></Select>
            {c.feeStatus === 'pending' && <Button size="sm" onClick={() => { s.setCampFee(c.id, 'partial', mode); s.toast({ title: `Half fee recorded for ${c.childName}`, tone: 'ok' }) }}>Half paid</Button>}
            <Button size="sm" variant="brand" onClick={() => { s.setCampFee(c.id, 'paid', mode); s.toast({ title: `${c.childName}: fee paid in full`, body: 'Receipt sent to the parent on WhatsApp.', tone: 'ok' }) }}>Paid</Button>
          </>
        )}
      </div>
    </li>
  )
}

function AddForm({ onDone }: { onDone: () => void }) {
  const add = useStore((s) => s.addCampRegistration)
  const toast = useStore((s) => s.toast)
  const [f, setF] = useState({ parent: '', phone: '', child: '', age: '', source: 'Walk-in' as 'Walk-in' | 'Phone' | 'Instagram' })
  const ok = f.parent.trim().length > 1 && /^[6-9]\d{9}$/.test(f.phone) && f.child.trim().length > 1 && Number(f.age) >= 4 && Number(f.age) <= 16
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!ok) return
    add({ parentName: f.parent, phone: f.phone, childName: f.child, childAge: Number(f.age), source: f.source })
    toast({ title: `${f.child} registered`, tone: 'ok' })
    onDone()
  }
  return (
    <Panel title="Add a registration" className="mb-4">
      <form onSubmit={submit} className="px-4 sm:px-5 pb-5 grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <Field label="Parent" htmlFor="c-p"><Input id="c-p" value={f.parent} maxLength={60} onChange={(e) => setF({ ...f, parent: e.target.value })} /></Field>
        <Field label="Mobile" htmlFor="c-ph"><Input id="c-ph" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} /></Field>
        <Field label="Child" htmlFor="c-c"><Input id="c-c" value={f.child} maxLength={40} onChange={(e) => setF({ ...f, child: e.target.value })} /></Field>
        <Field label="Age" htmlFor="c-a"><Input id="c-a" inputMode="numeric" value={f.age} onChange={(e) => setF({ ...f, age: e.target.value.replace(/\D/g, '').slice(0, 2) })} /></Field>
        <div className="grid gap-2">
          <Segmented label="Source" value={f.source} onChange={(v) => setF({ ...f, source: v })} options={[{ value: 'Walk-in', label: 'Walk-in' }, { value: 'Phone', label: 'Phone' }]} />
          <Button variant="primary" disabled={!ok}>Add</Button>
        </div>
      </form>
    </Panel>
  )
}

function Fig({ label, value, sub, tone, className }: { label: string; value: string; sub: string; tone?: 'crest'; className?: string }) {
  return (
    <div className={cx('p-4 sm:p-5', className)}>
      <p className="label !text-[11px] text-mute">{label}</p>
      <p className={cx('num text-[30px] sm:text-[38px] leading-none mt-2', tone === 'crest' && 'text-crest-hi')}>{value}</p>
      <p className="text-xs text-mute mt-2 line-clamp-1">{sub}</p>
    </div>
  )
}
