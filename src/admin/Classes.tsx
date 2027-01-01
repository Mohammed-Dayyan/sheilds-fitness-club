import { useMemo, useState } from 'react'
import { Check, Minus, Plus, X } from 'lucide-react'
import { useStore } from '../lib/store'
import { addDays, fmtDate, fmtDow, parseDate, today } from '../lib/date'
import { gym, fmtHour } from '../lib/gym'
import { Avatar, Button, Panel, Select, cx } from '../components/ui'
import { PageHead } from './AdminLayout'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const cname = (id?: string) => gym.classes.find((c) => c.id === id)?.name ?? '—'

export default function ClassesAdmin() {
  const s = useStore()
  const T = today()
  const [date, setDate] = useState(() => (parseDate(T).getDay() === 0 ? addDays(T, 1) : T))
  const [batchId, setBatchId] = useState(gym.batches[gym.batches.length - 1]!.id)
  const [editing, setEditing] = useState(false)
  const dow = parseDate(date).getDay()
  const slot = s.timetable.find((t) => t.dow === dow && t.batchId === batchId)
  const cap = s.capacity[batchId] ?? 20
  const roster = useMemo(() => s.bookings.filter((b) => b.date === date && b.batchId === batchId), [s.bookings, date, batchId])
  const name = (id: string) => s.members.find((m) => m.id === id)?.name ?? 'Member'
  const past = date < T
  const attended = roster.filter((r) => r.attended).length
  const days = Array.from({ length: 10 }, (_, i) => addDays(T, i - 3)).filter((d) => parseDate(d).getDay() !== 0)

  // last 4 weeks: average attendance by class
  const stats = useMemo(() => {
    const from = addDays(T, -28)
    return gym.classes.map((c) => {
      const rows = s.bookings.filter((b) => b.classId === c.id && b.date >= from && b.date < T)
      const sessions = new Set(rows.map((r) => `${r.date}-${r.batchId}`)).size || 1
      return { c, avg: Math.round(rows.filter((r) => r.attended).length / sessions), show: rows.length ? Math.round((rows.filter((r) => r.attended).length / rows.length) * 100) : 0 }
    }).sort((a, b) => b.avg - a.avg)
  }, [s.bookings, T])

  return (
    <div>
      <PageHead title="Group class batches" sub="Morning and evening batches, who's booked, and who actually came. Members book from the app; the website shows spots left." actions={<Button onClick={() => setEditing(!editing)}>{editing ? 'Done editing' : 'Edit timetable'}</Button>} />

      {/* weekly timetable */}
      <Panel title="Weekly timetable" sub={editing ? 'Pick a class for each slot. The website updates instantly.' : undefined}>
        <div className="overflow-x-auto px-4 sm:px-5 pb-5">
          <table className="w-full min-w-[640px] text-left">
            <thead><tr><th className="w-36" />{DAYS.slice(1).map((d) => <th key={d} className="label !text-[11px] text-mute pb-2 px-1.5">{d}</th>)}</tr></thead>
            <tbody>
              {gym.batches.map((b) => (
                <tr key={b.id} className="border-t border-line">
                  <th scope="row" className="py-3 pr-3 align-top">
                    <span className="block font-semibold">{b.label}</span>
                    <span className="block text-xs text-mute">{fmtHour(b.start)} – {fmtHour(b.end)}</span>
                    <span className="mt-2 inline-flex items-center gap-1">
                      <button aria-label={`Fewer spots in ${b.label}`} onClick={() => s.setCapacity(b.id, (s.capacity[b.id] ?? b.capacity) - 1)} className="grid place-items-center size-7 border border-line rounded-[2px] hover:bg-raised"><Minus size={13} /></button>
                      <span className="num text-base w-8 text-center">{s.capacity[b.id] ?? b.capacity}</span>
                      <button aria-label={`More spots in ${b.label}`} onClick={() => s.setCapacity(b.id, (s.capacity[b.id] ?? b.capacity) + 1)} className="grid place-items-center size-7 border border-line rounded-[2px] hover:bg-raised"><Plus size={13} /></button>
                      <span className="text-xs text-mute ml-1">spots</span>
                    </span>
                  </th>
                  {DAYS.slice(1).map((_, i) => {
                    const sl = s.timetable.find((t) => t.dow === i + 1 && t.batchId === b.id)
                    return (
                      <td key={i} className="py-3 px-1.5 align-top">
                        {editing ? (
                          <Select aria-label={`${DAYS[i + 1]} ${b.label}`} value={sl?.classId ?? ''} onChange={(e) => s.setTimetable(i + 1, b.id, e.target.value)} className="!h-9 text-sm px-2">
                            <option value="">No class</option>
                            {gym.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                          </Select>
                        ) : (
                          <span className="font-semibold text-[15px]">{cname(sl?.classId)}</span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid xl:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] gap-4 mt-4">
        <Panel title="Batch roster & attendance">
          <div className="px-4 sm:px-5 pb-3 grid gap-3">
            <div className="flex gap-1 overflow-x-auto pb-1 -mx-1 px-1" role="tablist" aria-label="Date">
              {days.map((d) => (
                <button key={d} role="tab" aria-selected={d === date} onClick={() => setDate(d)} className={cx('shrink-0 w-14 h-14 rounded-[2px] border text-center leading-tight', d === date ? 'bg-ink text-base border-ink' : 'border-line text-mute hover:text-ink')}>
                  <span className="block label !text-[10px]">{d === T ? 'Today' : fmtDow(d)}</span>
                  <span className="block num text-lg">{parseDate(d).getDate()}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {gym.batches.map((b) => {
                const sl = s.timetable.find((t) => t.dow === dow && t.batchId === b.id)
                const n = s.bookings.filter((x) => x.date === date && x.batchId === b.id).length
                return (
                  <button key={b.id} onClick={() => setBatchId(b.id)} aria-pressed={batchId === b.id} className={cx('flex-1 min-w-[150px] text-left p-3 rounded-[2px] border', batchId === b.id ? 'border-crest bg-crest/10' : 'border-line hover:border-mute')}>
                    <span className="block label !text-[10px] text-mute">{b.label} · {fmtHour(b.start)}</span>
                    <span className="block font-semibold mt-1">{cname(sl?.classId)}</span>
                    <span className="block num text-lg">{n}<span className="text-mute text-sm">/{s.capacity[b.id] ?? b.capacity} booked</span></span>
                  </button>
                )
              })}
            </div>
            <p className="text-sm text-mute">{fmtDate(date, true)} · {cname(slot?.classId)} · {past ? `${attended} of ${roster.length} came` : `${roster.length} of ${cap} spots booked`}</p>
          </div>
          <ul className="divide-y divide-line border-t border-line">
            {roster.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-4 sm:px-5 py-2.5">
                <Avatar name={name(r.memberId)} size={32} />
                <span className="flex-1 truncate">{name(r.memberId)}</span>
                {date <= T ? (
                  <span className="flex gap-1">
                    <button aria-label={`Mark ${name(r.memberId)} present`} aria-pressed={r.attended === true} onClick={() => s.setAttended(r.id, true)} className={cx('grid place-items-center size-10 rounded-[2px] border', r.attended === true ? 'bg-go/15 border-go/40 text-go' : 'border-line text-mute')}><Check size={17} /></button>
                    <button aria-label={`Mark ${name(r.memberId)} absent`} aria-pressed={r.attended === false} onClick={() => s.setAttended(r.id, false)} className={cx('grid place-items-center size-10 rounded-[2px] border', r.attended === false ? 'bg-crest/15 border-crest/40 text-crest-hi' : 'border-line text-mute')}><X size={17} /></button>
                  </span>
                ) : (
                  <button onClick={() => s.cancelBooking(r.id)} className="text-sm text-mute hover:text-crest-hi">Cancel</button>
                )}
              </li>
            ))}
            {roster.length === 0 && <li className="px-5 py-8 text-mute text-center">No bookings for this batch.</li>}
          </ul>
        </Panel>

        <Panel title="Last 4 weeks" sub="Average who came, per session">
          <ul className="px-4 sm:px-5 pb-5 grid gap-3">
            {stats.map((x) => (
              <li key={x.c.id}>
                <div className="flex justify-between text-sm"><span className="font-semibold">{x.c.name}</span><span className="text-mute"><b className="num text-ink text-base">{x.avg}</b> avg · {x.show}% show-up</span></div>
                <div className="h-1.5 bg-raised rounded-full overflow-hidden mt-1.5"><div className="h-full bg-steel" style={{ width: `${Math.min(100, (x.avg / 20) * 100)}%` }} /></div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  )
}
