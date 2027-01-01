import { useState, type FormEvent } from 'react'
import { CalendarDays, Check, Clock, Users } from 'lucide-react'
import { gym, fmtHour } from '../lib/gym'
import { useStore } from '../lib/store'
import { parseDate, today } from '../lib/date'
import { cx } from '../components/ui'
import { Head, Section, clean, validPhone } from './shared'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const className = (id: string) => gym.classes.find((c) => c.id === id)?.name ?? ''

export function Classes() {
  const timetable = useStore((s) => s.timetable)
  const bookings = useStore((s) => s.bookings)
  const capacity = useStore((s) => s.capacity)
  const T = today()
  const todayDow = parseDate(T).getDay()
  const [day, setDay] = useState(todayDow === 0 ? 1 : todayDow)
  const slot = (dow: number, batchId: string) => timetable.find((t) => t.dow === dow && t.batchId === batchId)
  const spotsLeft = (batchId: string) => (capacity[batchId] ?? 20) - bookings.filter((b) => b.date === T && b.batchId === batchId).length

  return (
    <Section id="classes" labelledBy="classes-title" className="bg-panel">
      <Head label="Group classes" id="classes-title" title="Six formats. Two batches. Every day but Sunday." sub="Morning batch before work, evening batch after. Show up, the coach does the rest." />

      {/* today strip, live from the owner app */}
      {todayDow !== 0 && (
        <div className="mt-10 flex flex-wrap gap-x-10 gap-y-3 border-y border-line py-4">
          <p className="label text-crest-hi self-center">Today</p>
          {gym.batches.map((b) => {
            const s = slot(todayDow, b.id)
            const left = spotsLeft(b.id)
            return s ? (
              <p key={b.id} className="flex items-baseline gap-2 text-[15px]">
                <span className="font-bold">{className(s.classId)}</span>
                <span className="text-mute">{fmtHour(b.start)}</span>
                <span className={cx('num text-lg', left <= 4 ? 'text-crest-hi' : 'text-ink')}>{Math.max(0, left)}</span>
                <span className="text-mute text-sm">spots left</span>
              </p>
            ) : null
          })}
        </div>
      )}

      {/* desktop timetable */}
      <div className="hidden md:block mt-8 overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">Weekly group class timetable</caption>
          <thead>
            <tr>
              <th scope="col" className="w-[150px]" />
              {DAYS.slice(1).map((d, i) => (
                <th key={d} scope="col" className={cx('label pb-3 px-3', i + 1 === todayDow ? 'text-crest-hi' : 'text-mute')}>{d}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {gym.batches.map((b) => (
              <tr key={b.id} className="border-t border-line">
                <th scope="row" className="py-5 pr-4 align-top">
                  <span className="block font-bold">{b.label}</span>
                  <span className="block text-sm text-mute">{fmtHour(b.start)} – {fmtHour(b.end)}</span>
                </th>
                {DAYS.slice(1).map((_, i) => {
                  const s = slot(i + 1, b.id)
                  return (
                    <td key={i} className={cx('py-5 px-3 align-top', i + 1 === todayDow && 'bg-raised')}>
                      <span className="display text-[22px] leading-none">{s ? className(s.classId) : '—'}</span>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* mobile: pick a day */}
      <div className="md:hidden mt-8">
        <div role="tablist" aria-label="Day" className="grid grid-cols-6 gap-1">
          {DAYS.slice(1).map((d, i) => (
            <button key={d} role="tab" aria-selected={day === i + 1} onClick={() => setDay(i + 1)} className={cx('h-11 label rounded-[2px]', day === i + 1 ? 'bg-ink text-base' : 'text-mute border border-line')}>{d}</button>
          ))}
        </div>
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {gym.batches.map((b) => {
            const s = slot(day, b.id)
            return (
              <li key={b.id} className="flex items-center justify-between py-4">
                <span><span className="block font-bold">{b.label}</span><span className="text-sm text-mute">{fmtHour(b.start)} – {fmtHour(b.end)}</span></span>
                <span className="display text-[26px]">{s ? className(s.classId) : '—'}</span>
              </li>
            )
          })}
        </ul>
      </div>
      <p className="text-xs text-mute mt-3">The class on each day can change around festivals. Call the desk to check today&rsquo;s class.</p>

      <ul className="mt-14 grid md:grid-cols-2 gap-x-12">
        {gym.classes.map((c) => (
          <li key={c.id} className="flex gap-5 py-5 border-t border-line">
            <span role="img" className="flex gap-1 pt-2 shrink-0" aria-label={`Intensity ${c.intensity} of 3`}>
              {[1, 2, 3].map((i) => <span key={i} className={cx('w-1.5 h-5', i <= c.intensity ? 'bg-crest' : 'bg-line')} />)}
            </span>
            <span>
              <span className="display block text-[30px] leading-none">{c.name}</span>
              <span className="block text-mute mt-2">{c.blurb}</span>
            </span>
          </li>
        ))}
      </ul>
    </Section>
  )
}

export function KidsCamp() {
  const k = gym.kidsCamp
  const coach = gym.coaches.find((c) => c.id === k.coachId)
  const add = useStore((s) => s.addCampRegistration)
  const [f, setF] = useState({ parent: '', phone: '', child: '', age: '' })
  const [err, setErr] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const age = Number(f.age)
    if (clean(f.parent).length < 2) return setErr('Please enter the parent’s name.')
    if (!validPhone(f.phone)) return setErr('Please enter a 10-digit mobile number.')
    if (clean(f.child).length < 2) return setErr('Please enter the child’s name.')
    if (!(age >= 4 && age <= 16)) return setErr('Age should be between 4 and 16.')
    setErr(null)
    add({ parentName: clean(f.parent, 60), phone: f.phone, childName: clean(f.child, 40), childAge: age, source: 'Website' })
    setDone(clean(f.child, 40))
    setF({ parent: '', phone: '', child: '', age: '' })
  }
  const input = 'w-full h-12 rounded-[2px] bg-base border border-line px-3 text-ink placeholder:text-mute/70 focus:border-ember focus:outline-none'

  return (
    <section id="kids-camp" aria-labelledby="camp-title" className="band py-20 sm:py-28 relative overflow-hidden">
      <div aria-hidden="true" className="absolute inset-y-0 right-0 w-[38%] bg-ember/[0.07] hidden lg:block" />
      <div className="wrap relative grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-12">
        <div>
          <Head label="Summer 2027 · for kids" tone="ember" id="camp-title" title={<>Kids Summer<br />Fitness Camp</>} sub={k.slogan} />
          <dl className="mt-9 grid sm:grid-cols-3 gap-6 border-t border-line pt-6">
            <div><dt className="label text-mute flex items-center gap-2"><CalendarDays size={14} /> Next camp</dt><dd className="mt-1.5 font-bold text-[17px]">April – May 2027</dd></div>
            <div><dt className="label text-mute flex items-center gap-2"><Clock size={14} /> Last summer</dt><dd className="mt-1.5 font-bold text-[17px]">6 Apr – 29 May 2026</dd></div>
            <div><dt className="label text-mute flex items-center gap-2"><Users size={14} /> Spots</dt><dd className="mt-1.5 font-bold text-[17px]">Limited, enquire early</dd></div>
          </dl>
          <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
            {k.points.map((p) => <li key={p} className="display text-[34px] text-ink">{p}</li>)}
          </ul>
          {coach && (
            <div className="mt-10 flex items-center gap-4 border-l-[3px] border-ember pl-4">
              <div>
                <p className="font-bold text-[18px]">Led by {coach.name}</p>
                <p className="text-mute">{coach.role}</p>
              </div>
            </div>
          )}
        </div>

        <div className="lg:pt-4">
          {done ? (
            <div className="border border-ember/50 bg-panel p-6" role="status">
              <Check size={28} className="text-ember" />
              <p className="display text-[36px] mt-3">Request sent</p>
              <p className="text-mute mt-2">We&rsquo;ll call you to confirm {done}&rsquo;s batch and fee. You&rsquo;ll also get a WhatsApp message.</p>
              <button onClick={() => setDone(null)} className="mt-5 label text-ember hover:underline">Register another child</button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="bg-panel border border-line p-5 sm:p-6 grid gap-4" aria-labelledby="camp-form-title">
              <p id="camp-form-title" className="display text-[30px]">Hold a spot</p>
              <label className="block"><span className="block text-sm font-bold mb-1.5">Parent&rsquo;s name</span><input className={input} autoComplete="name" value={f.parent} maxLength={60} onChange={(e) => setF({ ...f, parent: e.target.value })} /></label>
              <label className="block"><span className="block text-sm font-bold mb-1.5">Mobile number</span><input className={input} inputMode="tel" autoComplete="tel" value={f.phone} maxLength={14} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
              <div className="grid grid-cols-[minmax(0,1fr)_96px] gap-3">
                <label className="block"><span className="block text-sm font-bold mb-1.5">Child&rsquo;s name</span><input className={input} value={f.child} maxLength={40} onChange={(e) => setF({ ...f, child: e.target.value })} /></label>
                <label className="block"><span className="block text-sm font-bold mb-1.5">Age</span><input className={input} inputMode="numeric" value={f.age} maxLength={2} onChange={(e) => setF({ ...f, age: e.target.value.replace(/\D/g, '') })} /></label>
              </div>
              {err && <p className="text-sm text-crest-hi" role="alert">{err}</p>}
              <button className="h-13 rounded-[2px] bg-ember text-base font-bold hover:brightness-110 active:scale-[0.98] transition duration-150">Send enquiry</button>
              <p className="text-xs text-mute">Fee shared on call. No payment online.</p>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
