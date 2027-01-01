import { useMemo, useState } from 'react'
import { Printer, Search, X } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useStore } from '../lib/store'
import { fmtDate, today, monthLabel } from '../lib/date'
import { inr, inrShort, pct } from '../lib/format'
import { gym, GST_RATE } from '../lib/gym'
import { revenueByMonth } from '../lib/selectors'
import type { Payment, PayMode } from '../lib/types'
import { Input, Panel, cx } from '../components/ui'
import { tok } from '../theme/tokens'
import { AXIS, ChartTip, Chip, GRID } from './manage/shared'
import { PageHead } from './AdminLayout'

const KIND = { membership: 'Membership', pt: 'Personal training', camp: 'Kids camp' } as const

export default function Payments() {
  const s = useStore()
  const [q, setQ] = useState('')
  const [mode, setMode] = useState<'all' | PayMode>('all')
  const [open, setOpen] = useState<Payment | null>(null)
  const T = today()
  const month = T.slice(0, 7)
  const thisMonth = s.payments.filter((p) => p.date.startsWith(month))
  const total = thisMonth.reduce((a, p) => a + p.amount, 0)
  const gst = thisMonth.reduce((a, p) => a + p.gst, 0)
  const byMode = (['UPI', 'Cash', 'Card'] as const).map((m) => ({ m, v: thisMonth.filter((p) => p.mode === m).reduce((a, p) => a + p.amount, 0) }))
  const rev = useMemo(() => revenueByMonth(s.payments, 6), [s.payments])
  const camp = useMemo(() => {
    const out: Record<string, number> = {}
    for (const p of s.payments.filter((x) => x.kind === 'camp')) out[monthLabel(p.date)] = (out[monthLabel(p.date)] ?? 0) + p.amount
    return out
  }, [s.payments])
  const chart = rev.map((r) => ({ ...r, camp: camp[r.month] ?? 0 }))

  const list = useMemo(() => {
    const qq = q.trim().toLowerCase()
    return [...s.payments].filter((p) => (mode === 'all' || p.mode === mode) && (!qq || p.payerName.toLowerCase().includes(qq) || p.invoice.toLowerCase().includes(qq))).sort((a, b) => b.date.localeCompare(a.date) || b.invoice.localeCompare(a.invoice)).slice(0, 60)
  }, [s.payments, q, mode])
  const planName = (id?: string) => s.plans.find((p) => p.id === id)?.name ?? ''

  return (
    <div>
      <PageHead title="Payments & GST" sub="Every rupee in, by UPI, cash or card. Each payment gets a numbered GST invoice that goes to the member on WhatsApp." />

      <div className="grid grid-cols-2 lg:grid-cols-4 border border-line bg-panel rounded-[4px] overflow-hidden">
        <F label="This month" value={inr(total)} sub={`${thisMonth.length} payments`} />
        <F label={`GST collected (${pct(GST_RATE)})`} value={inr(gst)} sub="CGST + SGST, for your filing" className="border-l border-line" />
        {byMode.slice(0, 2).map((x, i) => <F key={x.m} label={x.m} value={inr(x.v)} sub={`${total ? Math.round((x.v / total) * 100) : 0}% of this month`} className={cx('border-t lg:border-t-0 border-line', 'lg:border-l', i === 1 && 'border-l')} />)}
      </div>

      <div className="grid xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-4 mt-4">
        <Panel title="Last 6 months" sub="Before GST">
          <div className="h-[240px] px-2 pb-4">
            <ResponsiveContainer>
              <BarChart data={chart} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid {...GRID} />
                <XAxis dataKey="month" {...AXIS} />
                <YAxis {...AXIS} width={44} tickFormatter={(v: number) => inrShort(v)} />
                <Tooltip cursor={{ fill: 'rgba(255,255,255,.04)' }} content={<ChartTip fmt={inr} />} />
                <Bar dataKey="membership" name="Membership" stackId="a" fill={tok('crest')} />
                <Bar dataKey="pt" name="Personal training" stackId="a" fill={tok('steel')} />
                <Bar dataKey="camp" name="Kids camp" stackId="a" fill={tok('ember')} radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="This month by mode">
          <ul className="px-4 sm:px-5 pb-5 grid gap-3">
            {byMode.map((x) => (
              <li key={x.m}>
                <div className="flex justify-between"><span className="font-semibold">{x.m}</span><span className="num text-lg">{inr(x.v)}</span></div>
                <div className="h-2 bg-raised rounded-full overflow-hidden mt-1"><div className={cx('h-full', x.m === 'Cash' ? 'bg-warn' : x.m === 'UPI' ? 'bg-go' : 'bg-steel')} style={{ width: `${total ? (x.v / total) * 100 : 0}%` }} /></div>
              </li>
            ))}
            <li className="text-sm text-mute">Cash is the hardest to track. In the live version, cash entries need the front-desk staff member's PIN and show in your daily summary.</li>
          </ul>
        </Panel>
      </div>

      <Panel className="mt-4">
        <div className="flex flex-wrap items-center gap-3 px-4 sm:px-5 py-3 border-b border-line">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
            <Input aria-label="Search payments" placeholder="Name or invoice number" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
          </div>
          <div className="flex gap-2 overflow-x-auto">{(['all', 'UPI', 'Cash', 'Card'] as const).map((m) => <Chip key={m} active={mode === m} onClick={() => setMode(m)}>{m === 'all' ? 'All' : m}</Chip>)}</div>
        </div>
        <ul className="divide-y divide-line">
          {list.map((p) => (
            <li key={p.id}>
              <button onClick={() => setOpen(p)} className="w-full text-left grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[110px_minmax(0,1.4fr)_minmax(0,1fr)_70px_auto] gap-x-4 gap-y-0.5 items-center px-4 sm:px-5 py-3 hover:bg-raised/50">
                <span className="text-sm text-mute hidden sm:block">{fmtDate(p.date)}</span>
                <span className="min-w-0"><span className="block font-semibold truncate">{p.payerName}</span><span className="block text-xs text-mute sm:hidden">{fmtDate(p.date)} · {p.mode} · {p.invoice}</span></span>
                <span className="text-sm text-mute truncate hidden sm:block">{KIND[p.kind]}{p.planId && p.kind === 'membership' ? ` · ${planName(p.planId)}` : ''}</span>
                <span className="text-sm hidden sm:block">{p.mode}</span>
                <span className="num text-lg text-right">{inr(p.amount + p.gst)}</span>
              </button>
            </li>
          ))}
        </ul>
      </Panel>

      {open && <Invoice p={open} onClose={() => setOpen(null)} planName={planName(open.planId)} />}
    </div>
  )
}

function Invoice({ p, onClose, planName }: { p: Payment; onClose: () => void; planName: string }) {
  const half = p.gst / 2
  return (
    <div className="fixed inset-0 z-50 grid place-items-end sm:place-items-center" role="dialog" aria-modal="true" aria-label={`Invoice ${p.invoice}`}>
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/70" />
      <div className="relative w-full sm:w-[440px] max-h-[92dvh] overflow-y-auto bg-[#F4F1EB] text-[#0A0909] p-6 rounded-t-[10px] sm:rounded-[4px] animate-[slideup_240ms_var(--ease-snap)]">
        <div className="flex items-start justify-between">
          <div>
            <p className="display text-[26px]">{gym.legalName}</p>
            <p className="text-xs leading-snug mt-1">{gym.address.line1}, {gym.address.line2}<br />{gym.address.locality}, {gym.address.city} {gym.address.pin}<br />GSTIN printed here on live invoices</p>
          </div>
          <button onClick={onClose} aria-label="Close invoice" className="grid place-items-center size-9 -m-1"><X size={18} /></button>
        </div>
        <div className="mt-5 flex justify-between text-sm border-y border-black/15 py-2">
          <span>Tax invoice <b>{p.invoice}</b></span><span>{fmtDate(p.date, true)}</span>
        </div>
        <p className="text-sm mt-3">Billed to <b>{p.payerName}</b></p>
        <table className="w-full text-sm mt-4">
          <tbody>
            <tr><td className="py-1">{KIND[p.kind]}{planName && p.kind === 'membership' ? `: ${planName}` : ''}{p.note ? ` (${p.note})` : ''}<br /><span className="text-xs text-black/60">SAC 999723</span></td><td className="text-right align-top">{inr(p.amount)}</td></tr>
            <tr><td className="py-1">CGST @ {pct(GST_RATE / 2, 1)}</td><td className="text-right">{inr(half)}</td></tr>
            <tr><td className="py-1">SGST @ {pct(GST_RATE / 2, 1)}</td><td className="text-right">{inr(p.gst - half)}</td></tr>
            <tr className="border-t border-black/20 font-bold"><td className="pt-2">Total ({p.mode})</td><td className="text-right pt-2 num text-xl">{inr(p.amount + p.gst)}</td></tr>
          </tbody>
        </table>
        <p className="text-[11px] text-black/60 mt-4">Demo invoice. GST rate and SAC code to be confirmed by the gym&rsquo;s accountant.</p>
        <button onClick={() => window.print()} className="mt-4 inline-flex items-center gap-2 h-10 px-3 border border-black/25 rounded-[2px] text-sm font-semibold"><Printer size={15} /> Print</button>
      </div>
    </div>
  )
}

function F({ label, value, sub, className }: { label: string; value: string; sub: string; className?: string }) {
  return (
    <div className={cx('p-4 sm:p-5', className)}>
      <p className="label !text-[11px] text-mute">{label}</p>
      <p className="num text-[28px] sm:text-[36px] leading-none mt-2">{value}</p>
      <p className="text-xs text-mute mt-2">{sub}</p>
    </div>
  )
}
