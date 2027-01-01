import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Plus } from 'lucide-react'
import { useStore } from '../lib/store'
import { addDays, fmtDate, fmtDow, today } from '../lib/date'
import { inr, maskPhone } from '../lib/format'
import { Avatar, Button, DemoNote, Empty, Field, Input, Panel, Select, Tag, cx } from '../components/ui'
import { PageHead } from './AdminLayout'
import { Figure, FigureRow } from './manage/shared'

const MARKS = [
  { v: 'P' as const, label: 'Present', on: 'bg-go text-base' },
  { v: 'L' as const, label: 'Leave', on: 'bg-warn text-base' },
  { v: 'A' as const, label: 'Absent', on: 'bg-crest text-white' },
]
const SLOTS = ['6:00 am', '7:00 am', '8:00 am', '9:00 am', '5:00 pm', '6:00 pm', '7:00 pm', '8:00 pm']

export default function StaffPage() {
  const staff = useStore((s) => s.staff)
  const members = useStore((s) => s.members)
  const pt = useStore((s) => s.pt)
  const { markAttendance, completePT, addPTSession, toast } = useStore.getState()
  const T = today()
  const monthKey = T.slice(0, 7)
  const byId = useMemo(() => new Map(members.map((m) => [m.id, m])), [members])
  const trainers = staff.filter((s) => s.role === 'Head coach' || s.role === 'Trainer')

  const [tId, setTId] = useState(trainers[0]?.id ?? '')
  const ptClients = members.filter((m) => m.pt && m.trainerId === tId)
  const [mId, setMId] = useState('')
  const [date, setDate] = useState(addDays(T, 1))
  const [time, setTime] = useState('7:00 am')

  const stats = trainers.map((t) => {
    const clients = members.filter((m) => m.pt && m.trainerId === t.id && m.endDate >= T).length
    const sessions = pt.filter((p) => p.trainerId === t.id && p.date.startsWith(monthKey) && p.done).length
    return { t, clients, sessions, commission: clients * t.ptFee * (t.commissionPct / 100) }
  })
  const present = staff.filter((s) => s.attendance[T] === 'P').length
  const totalCommission = stats.reduce((a, s) => a + s.commission, 0)
  const upcoming = pt.filter((p) => p.date >= T && !p.done).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 12)
  const staffName = (id: string) => staff.find((s) => s.id === id)?.name ?? '—'

  const att30 = (s: (typeof staff)[number]) => {
    const vals = Object.entries(s.attendance).filter(([d]) => d > addDays(T, -30))
    return vals.length ? Math.round((vals.filter(([, v]) => v === 'P').length / vals.length) * 100) : 0
  }

  const addSession = () => {
    if (!tId || !mId) return
    addPTSession(tId, mId, date, time)
    toast({ title: 'PT session booked', body: `${byId.get(mId)?.name} with ${staffName(tId)}, ${fmtDow(date)} ${fmtDate(date)} at ${time}.`, tone: 'ok' })
    setMId('')
  }

  return (
    <>
      <PageHead title="Trainers & staff" sub={<>Attendance, shifts and personal training in one place. PT commission is worked out for you every month. <DemoNote>Only Coach Bharathi BL is a real name (from the gym’s posters); others are samples.</DemoNote></>} />

      <FigureRow>
        <Figure label="On the floor today" value={`${present}/${staff.length}`} tone={present < staff.length ? 'warn' : 'go'} />
        <Figure label="Active PT clients" value={stats.reduce((a, s) => a + s.clients, 0)} />
        <Figure label="PT sessions this month" value={stats.reduce((a, s) => a + s.sessions, 0)} />
        <Figure label="Commission due this month" value={inr(totalCommission)} tone="steel" />
      </FigureRow>

      <Panel title="Today’s attendance" sub={`${fmtDow(T)}, ${fmtDate(T, true)}`}>
        <ul className="divide-y divide-line">
          {staff.map((s) => (
            <li key={s.id} className="grid grid-cols-[minmax(0,1fr)] sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1.2fr)_auto_auto] gap-x-4 gap-y-2 items-center px-4 sm:px-5 py-3">
              <span className="flex items-center gap-3 min-w-0">
                <Avatar name={s.name} tone={s.real ? 'steel' : 'mute'} />
                <span className="min-w-0">
                  <span className="flex items-center gap-2 font-semibold">{s.name} {s.real ? <Tag tone="steel">Named in Google reviews</Tag> : <span className="text-xs text-mute font-normal">sample name</span>}</span>
                  <span className="block text-xs text-mute">{s.role} · {maskPhone(s.phone)}</span>
                </span>
              </span>
              <span className="text-sm text-mute pl-12 sm:pl-0">{s.shift} · {s.shiftHours}</span>
              <span className="text-sm pl-12 sm:pl-0"><span className="num text-lg">{att30(s)}%</span> <span className="text-mute">30-day</span></span>
              <div role="radiogroup" aria-label={`${s.name} attendance`} className="inline-flex rounded-[2px] border border-line p-0.5 w-fit ml-12 sm:ml-0">
                {MARKS.map((mk) => (
                  <button
                    key={mk.v}
                    role="radio"
                    aria-checked={s.attendance[T] === mk.v}
                    onClick={() => markAttendance(s.id, T, mk.v)}
                    className={cx('h-9 px-3 rounded-[3px] text-sm font-semibold transition-colors duration-150', s.attendance[T] === mk.v ? mk.on : 'text-mute hover:text-ink')}
                  >
                    {mk.label}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </Panel>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] mt-5">
        <Panel title="Personal training" sub="Commission = active clients × PT fee × trainer’s share">
          <ul className="divide-y divide-line">
            {stats.map(({ t, clients, sessions, commission }) => (
              <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 items-center px-4 sm:px-5 py-3">
                <span>
                  <span className="block font-semibold">{t.name}</span>
                  <span className="block text-xs text-mute">{clients} clients × {inr(t.ptFee)} × {t.commissionPct}% · {sessions} sessions done this month</span>
                </span>
                <span className="num text-[22px] text-right">{inr(commission)}</span>
              </li>
            ))}
          </ul>
          <div className="border-t border-line px-4 sm:px-5 py-4">
            <p className="font-semibold mb-2">Upcoming sessions</p>
            {upcoming.length === 0 ? <p className="text-sm text-mute">Nothing booked.</p> : (
              <ul className="grid gap-1">
                {upcoming.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 min-h-[44px]">
                    <span className="num text-sm text-mute w-[96px] shrink-0">{p.date === T ? 'Today' : `${fmtDow(p.date)} ${fmtDate(p.date)}`}</span>
                    <span className="num text-sm w-[60px] shrink-0">{p.time}</span>
                    <span className="flex-1 min-w-0 truncate">
                      <Link to={`/admin/members/${p.memberId}`} className="font-semibold hover:text-steel">{byId.get(p.memberId)?.name ?? 'Member'}</Link>
                      <span className="text-mute text-sm"> · {staffName(p.trainerId)}</span>
                    </span>
                    <Button size="sm" variant="quiet" onClick={() => { completePT(p.id); toast({ title: 'Session marked done', tone: 'ok' }) }}><Check size={16} strokeWidth={1.75} /> Done</Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Panel>

        <Panel title="Book a PT session">
          <div className="px-5 pb-5 grid gap-3">
            <Field label="Trainer" htmlFor="pt-trainer">
              <Select id="pt-trainer" value={tId} onChange={(e) => { setTId(e.target.value); setMId('') }}>
                {trainers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            </Field>
            <Field label="Client" htmlFor="pt-member" hint={ptClients.length === 0 ? 'This trainer has no PT clients yet. Assign one from a member’s page.' : undefined}>
              <Select id="pt-member" value={mId} onChange={(e) => setMId(e.target.value)} disabled={ptClients.length === 0}>
                <option value="">Pick a client</option>
                {ptClients.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date" htmlFor="pt-date">
                <Input id="pt-date" type="date" value={date} min={T} onChange={(e) => setDate(e.target.value)} />
              </Field>
              <Field label="Time" htmlFor="pt-time">
                <Select id="pt-time" value={time} onChange={(e) => setTime(e.target.value)}>
                  {SLOTS.map((s) => <option key={s}>{s}</option>)}
                </Select>
              </Field>
            </div>
            <Button variant="brand" onClick={addSession} disabled={!mId}><Plus size={16} strokeWidth={1.75} /> Book session</Button>
            {trainers.length === 0 && <Empty title="No trainers" />}
          </div>
        </Panel>
      </div>
    </>
  )
}
