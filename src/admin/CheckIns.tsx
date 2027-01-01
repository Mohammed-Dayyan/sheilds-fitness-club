import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, ScanLine, Fingerprint, MonitorSmartphone } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { useStore } from '../lib/store'
import { busyByHour, crowdLevel, inGymNow, isOpenNow, memberStatus } from '../lib/selectors'
import { fmtTime, timeAgo, today, toISODate } from '../lib/date'
import { nextOpenText } from '../lib/gym'
import { Avatar, Button, DemoNote, Empty, Input, Panel, Segmented, Tag, cx } from '../components/ui'
import { PageHead } from './AdminLayout'
import { AXIS, ChartTip, GRID } from './manage/shared'

const VIA = { QR: ScanLine, Biometric: Fingerprint, Desk: MonitorSmartphone } as const
type Via = keyof typeof VIA
const TXT = { go: 'text-go', warn: 'text-warn', crest: 'text-crest-hi' } as const
const BG = { go: 'bg-go', warn: 'bg-warn', crest: 'bg-crest' } as const
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function CheckIns() {
  const checkins = useStore((s) => s.checkins)
  const members = useStore((s) => s.members)
  const { checkIn, toast } = useStore.getState()
  const [q, setQ] = useState('')
  const [via, setVia] = useState<Via>('QR')
  const [wd, setWd] = useState<string>(String(new Date().getDay()))

  const byId = useMemo(() => new Map(members.map((m) => [m.id, m])), [members])
  const now = inGymNow(checkins)
  const level = crowdLevel(now.length)
  const open = isOpenNow()
  const T = today()
  const todays = useMemo(() => checkins.filter((c) => toISODate(new Date(c.ts)) === T).slice().reverse(), [checkins, T])
  const hours = useMemo(() => busyByHour(checkins, wd === 'all' ? undefined : Number(wd)), [checkins, wd])
  const peak = Math.max(...hours.map((h) => h.avg))
  const currentHour = new Date().getHours()

  const matches = useMemo(() => {
    const n = q.trim().toLowerCase()
    if (n.length < 2) return []
    const digits = q.replace(/\D/g, '')
    return members.filter((m) => m.name.toLowerCase().includes(n) || (digits.length >= 3 && m.phone.includes(digits))).slice(0, 6)
  }, [q, members])

  const doCheckIn = (id: string) => {
    const m = byId.get(id)
    if (!m) return
    const st = memberStatus(m)
    checkIn(id, via)
    setQ('')
    toast(
      st === 'expired'
        ? { title: `${m.name.split(' ')[0]} checked in, but the plan has lapsed`, body: 'Front desk is told to collect the renewal.', tone: 'warn' }
        : { title: `${m.name.split(' ')[0]} checked in`, body: `By ${via === 'Desk' ? 'front desk' : via}.`, tone: 'ok' },
    )
  }

  return (
    <>
      <PageHead
        title="Check-ins"
        sub={<>Members scan a QR code at the door (or use the fingerprint scanner). The same numbers drive the “How busy is it right now?” meter on the website. <DemoNote /></>}
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Panel>
          <div className="p-5">
            <p className="text-sm text-mute">In the gym now</p>
            <p className={cx('num text-[72px] leading-none mt-1', open ? TXT[level.tone] : 'text-mute')}>{open ? now.length : 0}</p>
            <p className="mt-2 font-semibold">{open ? level.label : `Closed. Opens ${nextOpenText()}.`}</p>
            <div className="mt-3 h-2 rounded-full bg-raised overflow-hidden" aria-hidden="true">
              <div className={cx('h-full rounded-full', BG[level.tone])} style={{ width: `${open ? Math.max(4, level.pct * 100) : 0}%` }} />
            </div>
            <p className="text-xs text-mute mt-1.5">Counted as anyone who checked in within the last 75 minutes. Floor comfortably fits about 40.</p>
          </div>
          <div className="border-t border-line px-5 py-4">
            <p className="font-semibold mb-2">Check someone in</p>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <Segmented label="Method" value={via} onChange={setVia} options={[{ value: 'QR', label: 'QR' }, { value: 'Biometric', label: 'Fingerprint' }, { value: 'Desk', label: 'Front desk' }]} />
            </div>
            <label htmlFor="ci-search" className="relative block">
              <span className="sr-only">Find member</span>
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
              <Input id="ci-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a name or phone" className="pl-10" autoComplete="off" />
            </label>
            {matches.length > 0 && (
              <ul className="mt-2 rounded-md border border-line divide-y divide-line">
                {matches.map((m) => {
                  const st = memberStatus(m)
                  return (
                    <li key={m.id} className="flex items-center gap-3 px-3 py-2">
                      <Avatar name={m.name} size={32} />
                      <span className="flex-1 min-w-0">
                        <span className="block font-semibold truncate">{m.name}</span>
                        {st === 'expired' && <Tag tone="crest">Plan lapsed</Tag>}
                      </span>
                      <Button size="sm" variant="brand" onClick={() => doCheckIn(m.id)}>Check in</Button>
                    </li>
                  )
                })}
              </ul>
            )}
            {q.trim().length >= 2 && matches.length === 0 && <p className="text-sm text-mute mt-2">No member found.</p>}
          </div>
        </Panel>

        <Panel
          title="Busiest hours"
          sub="Average check-ins per hour, last 4 weeks. Use it to plan trainer shifts and to tell members when it’s quiet."
        >
          <div className="px-5 pb-2">
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {[{ v: 'all', l: 'All days' }, ...DAYS.map((d, i) => ({ v: String(i), l: d }))].map((o) => (
                <button key={o.v} onClick={() => setWd(o.v)} aria-pressed={wd === o.v} className={cx('h-9 px-2.5 rounded-[2px] text-sm font-semibold shrink-0 transition-colors duration-150', wd === o.v ? 'bg-ink text-base' : 'text-mute hover:text-ink hover:bg-raised')}>{o.l}</button>
              ))}
            </div>
          </div>
          <div className="h-[260px] px-2 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hours} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid {...GRID} />
                <XAxis dataKey="label" {...AXIS} interval={1} />
                <YAxis {...AXIS} axisLine={false} width={36} />
                <Tooltip content={<ChartTip fmt={(v) => `${v} people`} />} cursor={{ fill: 'rgba(255,255,255,.04)' }} />
                <Bar dataKey="avg" name="Avg check-ins" radius={[3, 3, 0, 0]}>
                  {hours.map((h) => (
                    <Cell key={h.hour} fill={h.avg === peak ? 'var(--color-crest)' : h.hour === currentHour && wd === String(new Date().getDay()) ? 'var(--color-ink)' : 'var(--color-steel-deep)'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="px-5 pb-5 text-sm text-mute">
            Peak: <span className="text-ink font-semibold">{hours.find((h) => h.avg === peak)?.label}</span>. Quietest evening hour:{' '}
            <span className="text-ink font-semibold">{hours.filter((h) => h.hour >= 16).sort((a, b) => a.avg - b.avg)[0]?.label}</span>.
          </p>
        </Panel>
      </div>

      <Panel className="mt-5" title="Today’s log" sub={`${todays.length} check-ins so far`}>
        {todays.length === 0 ? <Empty title="No check-ins yet today" /> : (
          <ul className="divide-y divide-line">
            {todays.slice(0, 40).map((c) => {
              const m = byId.get(c.memberId)
              const Icon = VIA[c.via]
              return (
                <li key={c.id} className="flex items-center gap-3 px-4 sm:px-5 py-2.5">
                  <span className="num w-[68px] text-mute text-sm">{fmtTime(c.ts)}</span>
                  <Avatar name={m?.name ?? '?'} size={30} />
                  <Link to={`/admin/members/${c.memberId}`} className="flex-1 min-w-0 truncate font-semibold hover:text-steel">{m?.name ?? 'Unknown'}</Link>
                  <span className="hidden sm:inline-flex items-center gap-1 text-xs text-mute"><Icon size={14} strokeWidth={1.75} /> {c.via === 'Desk' ? 'Front desk' : c.via}</span>
                  <span className="text-xs text-mute w-[70px] text-right">{timeAgo(c.ts)}</span>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>
    </>
  )
}
