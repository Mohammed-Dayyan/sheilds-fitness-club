import { useMemo, useState } from 'react'
import { Check, X } from 'lucide-react'
import { useStore } from '../lib/store'
import { addDays, fmtDate, fmtDow, parseDate, today } from '../lib/date'
import { gym, fmtHour } from '../lib/gym'
import { cx } from '../components/ui'
import { Block, ME, nowHour } from './parts/shared'

/** Book a group class slot. Spots are shared with the owner app and the website. */
export default function MClasses() {
  const s = useStore()
  const T = today()
  const days = useMemo(() => Array.from({ length: 8 }, (_, i) => addDays(T, i)).filter((d) => parseDate(d).getDay() !== 0).slice(0, 6), [T])
  const [day, setDay] = useState(days[0]!)
  const dow = parseDate(day).getDay()
  const mine = useMemo(() => s.bookings.filter((b) => b.memberId === ME && b.date >= T).sort((a, b) => a.date.localeCompare(b.date)), [s.bookings, T])

  const book = (classId: string, batchId: string) => {
    const r = s.bookClass(ME, classId, batchId, day)
    const c = gym.classes.find((x) => x.id === classId)!
    const b = gym.batches.find((x) => x.id === batchId)!
    if (r === 'ok') s.toast({ title: `${c.name} booked`, body: `${day === T ? 'Today' : `${fmtDow(day)} ${fmtDate(day)}`}, ${fmtHour(b.start)}. Reminder 1 hour before on WhatsApp.`, tone: 'ok' })
    else if (r === 'full') s.toast({ title: 'Batch is full', body: 'Try the other batch, or check back: spots free up when people cancel.', tone: 'warn' })
  }

  return (
    <div>
      <h1 className="display text-[42px] mt-2">Classes</h1>
      <p className="text-sm text-mute mt-1">Book your spot. Batches have {gym.batches[0]!.capacity} spots.</p>

      <div role="radiogroup" aria-label="Day" className="flex gap-1.5 overflow-x-auto -mx-5 px-5 pb-1 mt-5">
        {days.map((d) => (
          <button key={d} role="radio" aria-checked={day === d} onClick={() => setDay(d)} className={cx('shrink-0 w-[56px] h-16 rounded-[2px] border flex flex-col items-center justify-center', day === d ? 'bg-ink border-ink text-base' : 'border-line text-mute')}>
            <span className="label !text-[10px]">{d === T ? 'Today' : fmtDow(d)}</span>
            <span className="num text-xl leading-none mt-1">{Number(d.slice(8))}</span>
          </button>
        ))}
      </div>

      <ul className="mt-4 grid gap-3">
        {gym.batches.map((b) => {
          const slot = s.timetable.find((t) => t.dow === dow && t.batchId === b.id)
          const c = gym.classes.find((x) => x.id === slot?.classId)
          if (!c) return null
          const cap = s.capacity[b.id] ?? b.capacity
          const taken = s.bookings.filter((x) => x.date === day && x.batchId === b.id).length
          const left = Math.max(0, cap - taken)
          const mineHere = s.bookings.find((x) => x.memberId === ME && x.date === day && x.batchId === b.id)
          const gone = day === T && b.start <= nowHour()
          return (
            <li key={b.id} className={cx('border p-4 rounded-[2px]', mineHere ? 'border-crest bg-crest/10' : 'border-line bg-panel')}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="label !text-[10px] text-mute">{b.label} · {fmtHour(b.start)} – {fmtHour(b.end)}</p>
                  <p className="display text-[30px] mt-1">{c.name}</p>
                  <p className="text-sm text-mute mt-1">{c.blurb}</p>
                </div>
                <span className="text-right shrink-0"><span className={cx('num text-[28px] leading-none block', left <= 3 ? 'text-crest-hi' : '')}>{left}</span><span className="text-[11px] text-mute">spots left</span></span>
              </div>
              <div className="mt-3 h-1 bg-raised rounded-full overflow-hidden" aria-hidden="true"><div className={cx('h-full', left === 0 ? 'bg-crest' : 'bg-steel')} style={{ width: `${(taken / cap) * 100}%` }} /></div>
              <div className="mt-3">
                {mineHere ? (
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-go font-semibold text-sm"><Check size={17} /> You&rsquo;re in</span>
                    {!gone && <button onClick={() => { s.cancelBooking(mineHere.id); s.toast({ title: 'Spot released', tone: 'info' }) }} className="inline-flex items-center gap-1 h-10 text-sm text-mute"><X size={15} /> Cancel</button>}
                  </div>
                ) : (
                  <button disabled={gone || left === 0} onClick={() => book(c.id, b.id)} className="w-full h-12 rounded-[2px] bg-crest text-white font-bold disabled:opacity-40 active:scale-[0.98] transition-transform duration-150">
                    {gone ? 'Started' : left === 0 ? 'Full' : 'Book my spot'}
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>

      <Block title="My bookings" aside={`${mine.length} upcoming`}>
        <ul className="divide-y divide-line border-y border-line">
          {mine.map((b) => (
            <li key={b.id} className="flex justify-between py-3 text-sm">
              <span className="font-semibold">{gym.classes.find((c) => c.id === b.classId)?.name}</span>
              <span className="text-mute">{b.date === T ? 'Today' : `${fmtDow(b.date)} ${fmtDate(b.date)}`} · {fmtHour(gym.batches.find((x) => x.id === b.batchId)!.start)}</span>
            </li>
          ))}
          {mine.length === 0 && <li className="py-4 text-sm text-mute">Nothing booked yet.</li>}
        </ul>
      </Block>
    </div>
  )
}
