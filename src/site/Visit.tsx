import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Check, MapPin, Navigation, Phone } from 'lucide-react'
import { gym, telHref, waHref, igHref, nextOpenText, OPEN_HOUR, CLOSE_HOUR, } from '../lib/gym'
import { useStore } from '../lib/store'
import { busyByHour, crowdLevel, hourLabel, inGymNow, isOpenNow } from '../lib/selectors'
import { addDays, fmtDate, today } from '../lib/date'
import type { LeadInterest } from '../lib/types'
import { Logo } from '../components/Logo'
import { cx } from '../components/ui'
import { InstagramIcon, WhatsAppIcon } from './icons'
import { Head, Section, clean, validPhone } from './shared'

const ORDER = [1, 2, 3, 4, 5, 6, 0]
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** "When is it quiet?" Heatmap of the last 4 weeks of check-ins + the live count. */
export function Quiet() {
  const checkins = useStore((s) => s.checkins)
  const [, tick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 60000)
    return () => clearInterval(t)
  }, [])
  const now = new Date()
  const open = isOpenNow(now)
  const here = open ? inGymNow(checkins).length : 0
  const level = crowdLevel(here)
  const hours = useMemo(() => Array.from({ length: Math.ceil(CLOSE_HOUR - Math.floor(OPEN_HOUR)) }, (_, i) => Math.floor(OPEN_HOUR) + i), [])
  const grid = useMemo(() => {
    const out: Record<number, Record<number, number | null>> = {}
    for (const d of ORDER) {
      const rows = busyByHour(checkins, d)
      out[d] = Object.fromEntries(hours.map((h) => [h, rows.find((r) => r.hour === h)?.avg ?? null]))
    }
    return out
  }, [checkins, hours])
  const max = Math.max(1, ...ORDER.flatMap((d) => hours.map((h) => grid[d]![h] ?? 0)))
  const dow = now.getDay()
  const quiet = useMemo(() => {
    const rows = hours.filter((h) => grid[dow]![h] !== null && h >= now.getHours()).map((h) => ({ h, v: grid[dow]![h]! }))
    if (rows.length < 2) return null
    let best = { h: rows[0]!.h, v: Infinity }
    for (let i = 0; i < rows.length - 1; i++) {
      const v = rows[i]!.v + rows[i + 1]!.v
      if (v < best.v && rows[i + 1]!.h === rows[i]!.h + 1) best = { h: rows[i]!.h, v }
    }
    return best.v === Infinity ? null : `${hourLabel(best.h)} – ${hourLabel(best.h + 2)}`
  }, [grid, hours, dow, now])

  return (
    <Section id="quiet" labelledBy="quiet-title" className="bg-panel">
      <div className="grid lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] gap-12">
        <div>
          <Head label="Plan your visit" id="quiet-title" title="When is it quiet?" />
          <div className="mt-9">
            <p className="flex items-center gap-2 label text-mute">
              <span className={cx('size-2 rounded-full', open ? 'bg-go' : 'bg-mute')} aria-hidden="true" />
              {open ? 'Live from the front desk' : `Closed now · opens ${nextOpenText(now)}`}
            </p>
            {open && (
              <>
                <p className="mt-3 flex items-baseline gap-3"><span className="num text-[96px] leading-[0.8]">{here}</span><span className="text-mute">people training now</span></p>
                <p className="mt-4 font-bold text-[17px]">{level.label}</p>
              </>
            )}
            {quiet && <p className="text-mute mt-2">Quietest later today: <b className="text-ink">{quiet}</b></p>}
          </div>
        </div>

        <div className="lg:pt-2">
          <div className="relative overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[460px] table-fixed border-separate border-spacing-[3px]" aria-describedby="quiet-note">
              <caption className="sr-only">Average check-ins by day and hour, last 4 weeks</caption>
              <thead>
                <tr>
                  <th className="w-11" />
                  {hours.map((h) => <th key={h} scope="col" className="text-[11px] font-normal text-mute text-left whitespace-nowrap overflow-visible">{h % 3 === 0 ? hourLabel(h) : <span className="sr-only">{hourLabel(h)}</span>}</th>)}
                </tr>
              </thead>
              <tbody>
                {ORDER.map((d) => (
                  <tr key={d}>
                    <th scope="row" className={cx('label !text-[11px] pr-2 text-left', d === dow ? 'text-crest-hi' : 'text-mute')}>{DAYS[d]}</th>
                    {hours.map((h) => {
                      const v = grid[d]![h]
                      const isNow = d === dow && h === now.getHours() && open
                      return (
                        <td key={h} title={v === null ? 'Closed' : `${DAYS[d]} ${hourLabel(h)}: ~${v} check-ins`} className={cx('h-7 rounded-[1px]', isNow && 'outline outline-2 outline-ink')}
                          style={{ background: v === null ? 'transparent' : `color-mix(in srgb, var(--color-crest) ${Math.round(12 + (v / max) * 88)}%, var(--color-raised))` }}>
                          <span className="sr-only">{v === null ? 'closed' : `${v}`}</span>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p id="quiet-note" className="text-xs text-mute mt-3 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5"><span className="w-4 h-3 bg-raised" /> quiet</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-4 h-3 bg-crest" /> packed</span>
            <span>Average of the last 4 weeks of check-ins (demo data). Outlined box = right now.</span>
          </p>
        </div>
      </div>
    </Section>
  )
}

export function Location() {
  const [map, setMap] = useState(false)
  const a = gym.address
  return (
    <Section id="visit" labelledBy="visit-title">
      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-12">
        <div>
          <Head label="Find us" id="visit-title" title={<>Look for the KFC.<br />We&rsquo;re two floors up.</>} />
          <address className="not-italic mt-9 text-[17px] leading-relaxed">
            <span className="block font-bold">{gym.name}</span>
            {a.line1}<br />{a.line2}<br />{a.landmark.replace('Above KFC, ', '')}, {a.locality}<br />{a.city} {a.pin}
          </address>
          <p className="text-mute mt-4">Near {gym.nearby.slice(0, 3).join(', ')}. Short walk from {gym.nearby.at(-1)}.</p>
          <dl className="mt-6 border-t border-line pt-5 grid gap-1">
            {gym.hoursText.map((h) => <div key={h.days} className="flex justify-between max-w-[340px]"><dt className="text-mute">{h.days}</dt><dd className="font-bold">{h.time}</dd></div>)}
          </dl>
          <div className="mt-8 grid sm:grid-cols-2 gap-2 max-w-[460px]">
            {gym.phones.map((p) => (
              <a key={p.raw} href={telHref(p.raw)} className="inline-flex items-center justify-center gap-2 h-12 border border-line rounded-[2px] hover:bg-raised hover:border-mute transition-colors duration-150"><Phone size={16} /><span className="num text-lg">{p.display.replace('+91 ', '')}</span></a>
            ))}
            <a href={waHref()} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 h-12 border border-line rounded-[2px] hover:bg-raised hover:border-mute transition-colors duration-150"><WhatsAppIcon size={16} /> WhatsApp</a>
            <a href={gym.mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 h-12 bg-crest text-white font-bold rounded-[2px] hover:bg-[#E52B39] transition-colors duration-150"><Navigation size={16} /> Directions</a>
          </div>
        </div>
        <div className="relative min-h-[360px] lg:min-h-[520px] bg-panel border border-line overflow-hidden">
          {map ? (
            <iframe
              title={`Map: ${gym.name}`}
              src={`https://www.google.com/maps?q=${gym.geo.lat},${gym.geo.lng}&z=17&output=embed`}
              className="absolute inset-0 size-full grayscale-[0.6] invert-[0.92] hue-rotate-180"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          ) : (
            <button onClick={() => setMap(true)} className="absolute inset-0 grid place-items-center text-center p-6 group" style={{ backgroundImage: 'linear-gradient(var(--color-line) 1px, transparent 1px), linear-gradient(90deg, var(--color-line) 1px, transparent 1px)', backgroundSize: '44px 44px' }}>
              <span>
                <MapPin size={40} className="mx-auto text-crest" strokeWidth={1.75} />
                <span className="display block text-[34px] mt-3">Vani Vilas Road</span>
                <span className="block text-mute">{a.landmark}</span>
                <span className="mt-5 inline-flex items-center h-11 px-4 border border-line group-hover:border-mute label">Load the map</span>
              </span>
            </button>
          )}
        </div>
      </div>
    </Section>
  )
}

const INTERESTS: LeadInterest[] = ['Membership', 'Group classes', 'Personal training', 'Kids camp']

/** Enquiry / free trial form → Leads pipeline in the owner app. */
export function Enquiry() {
  const addLead = useStore((s) => s.addLead)
  const T = today()
  const days = useMemo(() => [0, 1, 2, 3].map((i) => addDays(T, i)).filter((d) => gym.hours[new Date(d + 'T00:00').getDay() as 0].open !== null), [T])
  const [f, setF] = useState({ name: '', phone: '', interest: 'Membership' as LeadInterest, day: days[1] ?? days[0]!, time: 'Evening', note: '' })
  const [err, setErr] = useState<string | null>(null)
  const [done, setDone] = useState<{ name: string; day: string; time: string } | null>(null)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (clean(f.name).length < 2) return setErr('Please enter your name.')
    if (!validPhone(f.phone)) return setErr('Please enter a 10-digit mobile number.')
    setErr(null)
    const time = f.time === 'Morning' ? '7:00 AM' : '6:30 PM'
    addLead({ name: clean(f.name, 60), phone: f.phone, goal: f.interest === 'Group classes' ? 'classes' : 'strength', interest: f.interest, source: 'Website', trialDate: f.day, trialTime: time, note: clean(f.note, 200) })
    setDone({ name: clean(f.name, 60).split(' ')[0]!, day: f.day, time })
  }
  const input = 'w-full h-12 rounded-[2px] bg-base border border-line px-3 text-ink placeholder:text-mute/70 focus:border-steel focus:outline-none'

  return (
    <section id="join" aria-labelledby="join-title" className="band pt-20 sm:pt-28 pb-24 bg-crest-deep/30 border-t border-crest/40">
      <div className="wrap grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-12">
        <div>
          <Head label="Free trial" id="join-title" title="Come train with us. On the house." sub="One free session with a trainer, plus a quick BMI check. Pick a day, we'll confirm on WhatsApp." />
        </div>
        {done ? (
          <div className="bg-panel border border-line p-6 sm:p-8 self-start" role="status">
            <Check size={30} className="text-go" />
            <p className="display text-[44px] mt-3">See you, {done.name}</p>
            <p className="text-mute mt-2">Your free trial is booked for <b className="text-ink">{fmtDate(done.day)}, {done.time}</b>. We&rsquo;ve sent the details on WhatsApp. Bring a towel and a water bottle.</p>
            <button onClick={() => { setDone(null); setF({ ...f, name: '', phone: '', note: '' }) }} className="mt-6 label text-steel hover:underline">Book for a friend</button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="bg-panel border border-line p-5 sm:p-7 grid sm:grid-cols-2 gap-4">
            <label className="block"><span className="block text-sm font-bold mb-1.5">Your name</span><input className={input} autoComplete="name" value={f.name} maxLength={60} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
            <label className="block"><span className="block text-sm font-bold mb-1.5">Mobile number</span><input className={input} inputMode="tel" autoComplete="tel" placeholder="10-digit mobile" value={f.phone} maxLength={14} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
            <fieldset className="sm:col-span-2">
              <legend className="text-sm font-bold mb-1.5">Interested in</legend>
              <div className="flex flex-wrap gap-2">
                {INTERESTS.map((x) => (
                  <label key={x} className={cx('h-11 px-3.5 inline-flex items-center rounded-[2px] border cursor-pointer text-[15px] font-semibold transition-colors duration-150 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-steel', f.interest === x ? 'bg-ink text-base border-ink' : 'border-line text-mute hover:text-ink')}>
                    <input type="radio" name="interest" value={x} checked={f.interest === x} onChange={() => setF({ ...f, interest: x })} className="sr-only" />{x}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="block"><span className="block text-sm font-bold mb-1.5">Day</span>
              <select className={input} value={f.day} onChange={(e) => setF({ ...f, day: e.target.value })}>
                {days.map((d, i) => <option key={d} value={d}>{i === 0 && d === T ? 'Today' : fmtDate(d)} ({new Date(d + 'T00:00').toLocaleDateString('en-IN', { weekday: 'short' })})</option>)}
              </select>
            </label>
            <label className="block"><span className="block text-sm font-bold mb-1.5">Time</span>
              <select className={input} value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })}>
                <option>Morning</option><option>Evening</option>
              </select>
            </label>
            <label className="block sm:col-span-2"><span className="block text-sm font-bold mb-1.5">Anything we should know? <span className="text-mute font-normal">(optional)</span></span><input className={input} value={f.note} maxLength={200} placeholder="Injury, goal, preferred class…" onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
            {err && <p className="sm:col-span-2 text-sm text-crest-hi" role="alert">{err}</p>}
            <button className="sm:col-span-2 h-14 rounded-[2px] bg-crest text-white font-bold text-[17px] hover:bg-[#E52B39] active:scale-[0.99] transition duration-150">Book my free trial</button>
            <p className="sm:col-span-2 text-xs text-mute">We only use your number to confirm the trial. No spam.</p>
          </form>
        )}
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="band pt-14 pb-28 lg:pb-14 border-t border-line">
      <div className="wrap grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10">
        <div>
          <Logo />
          <p className="display text-[34px] mt-6 text-mute">{gym.tagline.join(' · ')}</p>
          <a href={igHref} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-2 hover:text-crest-hi"><InstagramIcon /> @{gym.instagram.handle}</a>
        </div>
        <div className="grid sm:grid-cols-2 gap-8 text-[15px]">
          <div>
            <p className="label text-mute">Visit</p>
            <p className="mt-2">{gym.address.line1}, {gym.address.line2}, {gym.address.locality}, {gym.address.city} {gym.address.pin}</p>
            {gym.hoursText.map((h) => <p key={h.days} className="mt-1 text-mute">{h.days}: {h.time}</p>)}
          </div>
          <div>
            <p className="label text-mute">Membership</p>
            {gym.phones.map((p) => <a key={p.raw} href={telHref(p.raw)} className="block mt-2 num text-lg hover:text-crest-hi">{p.display}</a>)}
          </div>
        </div>
      </div>
      <div className="wrap mt-12 pt-6 border-t border-line flex flex-wrap justify-between gap-4 text-xs text-mute">
        <p>Concept website prepared by {gym.brand.studio} for {gym.name}. Not yet the gym&rsquo;s official site.</p>
        <p className="flex gap-4"><a href="/admin" className="hover:text-ink">Owner app demo</a><a href="/member" className="hover:text-ink">Member app demo</a></p>
      </div>
    </footer>
  )
}

/** Sticky call / WhatsApp bar on phones. */
export function MobileBar() {
  return (
    <div className="lg:hidden fixed z-30 bottom-0 inset-x-0 grid grid-cols-[1fr_1fr] border-t border-line bg-base/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
      <a href={telHref(gym.phones[0]!.raw)} className="flex items-center justify-center gap-2 h-14 bg-crest text-white font-bold"><Phone size={18} /> Call</a>
      <a href={waHref()} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 h-14 font-bold"><WhatsAppIcon size={18} /> WhatsApp</a>
    </div>
  )
}
