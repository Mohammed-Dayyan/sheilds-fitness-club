import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Wrench, UserPlus, RefreshCcw, Moon, Cake, CalendarCheck, Baby, Phone } from 'lucide-react'
import { useStore } from '../lib/store'
import { activeOffer, collectedOn, daysSinceVisit, equipStatus, inGymNow, isOpenNow, offerLine, revenueByMonth } from '../lib/selectors'
import { today, daysFromToday, fmtDate, parseDate, toISODate } from '../lib/date'
import { inr } from '../lib/format'
import { gym, fmtHour } from '../lib/gym'
import { Button, Panel, cx } from '../components/ui'

const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export default function Today() {
  const s = useStore()
  const T = today()
  const price = (id: string) => s.plans.find((p) => p.id === id)?.price ?? 0
  const dow = parseDate(T).getDay()

  const d = useMemo(() => {
    const ending = s.members.filter((m) => { const x = daysFromToday(m.endDate); return x >= 0 && x <= 7 })
    const lapsed = s.members.filter((m) => { const x = daysFromToday(m.endDate); return x < 0 && x >= -30 })
    const quiet = s.members.filter((m) => daysFromToday(m.endDate) > 7 && daysSinceVisit(m) >= 10)
    const newLeads = s.leads.filter((l) => l.stage === 'new')
    const phoneLeads = newLeads.filter((l) => l.source === 'Phone')
    const trialsToday = s.leads.filter((l) => l.stage === 'trial' && l.trialDate === T)
    const broken = s.equipment.filter((e) => equipStatus(e) === 'broken')
    const mmdd = T.slice(5)
    const bdays = s.members.filter((m) => m.birthday === mmdd && m.endDate >= T)
    const coll = collectedOn(s.payments, T)
    const rev = revenueByMonth(s.payments, 2)
    const here = isOpenNow() ? inGymNow(s.checkins).length : 0
    const visitsToday = new Set(s.checkins.filter((c) => toISODate(new Date(c.ts)) === T).map((c) => c.memberId)).size
    const active = s.members.filter((m) => m.endDate >= T).length
    const classes = gym.batches.map((b) => {
      const slot = s.timetable.find((t) => t.dow === dow && t.batchId === b.id)
      const booked = s.bookings.filter((x) => x.date === T && x.batchId === b.id).length
      return { b, cls: gym.classes.find((c) => c.id === slot?.classId), booked, cap: s.capacity[b.id] ?? b.capacity }
    }).filter((x) => x.cls)
    const campPending = s.camp.filter((c) => c.feeStatus !== 'paid')
    return { ending, lapsed, quiet, newLeads, phoneLeads, trialsToday, broken, bdays, coll, rev, here, visitsToday, active, classes, campPending }
  }, [s.members, s.leads, s.equipment, s.payments, s.checkins, s.timetable, s.bookings, s.capacity, s.camp, T, dow])

  const atStake = [...d.ending, ...d.lapsed].reduce((a, m) => a + price(m.planId), 0)
  const offer = activeOffer(s.offers)
  const hour = new Date().getHours()
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const thisMonth = d.rev[1]!.total
  const lastMonth = d.rev[0]!.total

  const remindAll = () => {
    d.ending.forEach((m, i) => s.sendTemplate('a_renew7', m, { silent: i === 0 ? 0 : 1 }))
    s.toast({ title: `Reminder sent to ${d.ending.length} members`, body: 'Each got a UPI link on WhatsApp in their own language.', tone: 'ok' })
  }
  const nudgeQuiet = () => {
    d.quiet.slice(0, 12).forEach((m, i) => s.sendTemplate('a_missed', m, { silent: i === 0 ? 0 : 1 }))
    s.toast({ title: `Checked in on ${Math.min(12, d.quiet.length)} quiet members`, tone: 'ok' })
  }
  const wishAll = () => {
    d.bdays.forEach((m, i) => s.sendTemplate('a_bday', m, { silent: i === 0 ? 0 : 1 }))
    s.toast({ title: 'Birthday wishes sent', tone: 'ok' })
  }

  type Task = { icon: typeof Wrench; tone: 'crest' | 'steel' | 'warn' | 'go' | 'ember'; title: string; body: string; action: React.ReactNode }
  const tasks = ([
    d.ending.length > 0 && { icon: RefreshCcw, tone: 'crest', title: `${d.ending.length} memberships end this week`, body: `${inr(d.ending.reduce((a, m) => a + price(m.planId), 0))} in renewals. One tap sends everyone a UPI link.`, action: <Button variant="primary" size="sm" onClick={remindAll}>Send {d.ending.length} reminders</Button> },
    d.newLeads.length > 0 && { icon: UserPlus, tone: 'steel', title: `${d.newLeads.length} new leads waiting for a reply`, body: d.phoneLeads.length ? `${d.phoneLeads.length} from calls on the two membership numbers, the rest from the website and Instagram.` : 'From the website, Instagram and walk-ins. Reply while they’re keen.', action: <Link to="/admin/leads"><Button size="sm">Reply <ArrowRight size={15} /></Button></Link> },
    d.trialsToday.length > 0 && { icon: CalendarCheck, tone: 'steel', title: `${d.trialsToday.length} free trial${d.trialsToday.length > 1 ? 's' : ''} today`, body: d.trialsToday.map((l) => `${l.name} at ${l.trialTime}`).join(' · '), action: <Link to="/admin/leads"><Button size="sm">View</Button></Link> },
    d.broken.length > 0 && { icon: Wrench, tone: 'crest', title: `${d.broken.length} machine${d.broken.length > 1 ? 's' : ''} reported`, body: d.broken.map((e) => e.issues.find((i) => !i.resolved)?.note).join(' · '), action: <Link to="/admin/equipment"><Button size="sm">Open</Button></Link> },
    d.campPending.length > 0 && { icon: Baby, tone: 'ember', title: `${d.campPending.length} kids camp fees pending`, body: 'Registrations for next summer’s camp with fee not fully paid.', action: <Link to="/admin/camp"><Button size="sm">Kids camp</Button></Link> },
    d.quiet.length > 0 && { icon: Moon, tone: 'warn', title: `${d.quiet.length} paid members haven’t come in 10+ days`, body: 'These are the people who quietly don’t renew. A personal check-in keeps them.', action: <Button size="sm" onClick={nudgeQuiet}>Check in on them</Button> },
    d.bdays.length > 0 && { icon: Cake, tone: 'go', title: `${d.bdays.map((m) => m.name.split(' ')[0]).join(', ')}’s birthday today`, body: 'A personal WhatsApp wish from the gym.', action: <Button size="sm" onClick={wishAll}>Send wish</Button> },
  ].filter(Boolean) as Task[])

  const summary = `*${gym.shortName} · ${fmtDate(T)} summary*\n💰 Collected ${inr(d.coll.total)} (${d.coll.count} payments)\n🏋️ ${d.visitsToday} check-ins · ${d.classes.map((c) => `${c.cls!.name} ${c.booked}/${c.cap}`).join(' · ') || 'no classes'}\n🔁 ${d.ending.length} renewals due this week (${inr(d.ending.reduce((a, m) => a + price(m.planId), 0))})\n📞 ${d.newLeads.length} new leads, ${d.trialsToday.length} trials today\n🔧 ${d.broken.length} equipment issue${d.broken.length === 1 ? '' : 's'} open`

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <p className="label text-mute">{DOW[dow]}, {fmtDate(T, true)}</p>
          <h1 className="display text-[38px] sm:text-[52px] mt-2">{hello}.</h1>
        </div>
        <p className="text-sm text-mute">Demo: sample data</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 border border-line bg-panel rounded-[4px] overflow-hidden">
        <Stat label="Collected today" value={inr(d.coll.total)} sub={d.coll.byMode.filter((x) => x.amount).map((x) => `${x.mode} ${inr(x.amount)}`).join(' · ') || 'No payments yet'} />
        <Stat label="Check-ins today" value={String(d.visitsToday)} sub={`${d.here} on the floor now · ${d.active} active`} className="border-l border-line" />
        <Stat label="Renewals due" value={inr(atStake)} sub={`${d.ending.length} this week · ${d.lapsed.length} lapsed`} tone="crest" className="border-t lg:border-t-0 lg:border-l border-line" />
        <Stat label="This month" value={inr(thisMonth)} sub={`${thisMonth >= lastMonth ? '▲' : '▼'} ${inr(Math.abs(thisMonth - lastMonth))} vs last month`} className="border-l border-t lg:border-t-0 border-line" />
      </div>

      <div className="grid xl:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] gap-4 mt-4">
        <div className="grid gap-4 content-start">
          <Panel title="Needs you today" sub="Built from renewals, leads, check-ins, equipment reports and the camp.">
            <ul className="divide-y divide-line">
              {tasks.map((t) => (
                <li key={t.title} className="flex flex-col sm:flex-row sm:items-center gap-3 px-4 sm:px-5 py-4">
                  <div className="flex items-start gap-3 flex-1">
                    <span className={cx('grid place-items-center size-10 rounded-[2px] shrink-0', { crest: 'bg-crest/15 text-crest-hi', steel: 'bg-steel/10 text-steel', warn: 'bg-warn/12 text-warn', go: 'bg-go/12 text-go', ember: 'bg-ember/15 text-ember' }[t.tone])}>
                      <t.icon size={19} strokeWidth={1.75} />
                    </span>
                    <div className="flex-1">
                      <p className="font-semibold">{t.title}</p>
                      <p className="text-sm text-mute mt-0.5 line-clamp-2">{t.body}</p>
                    </div>
                  </div>
                  <div className="shrink-0 pl-13 sm:pl-0">{t.action}</div>
                </li>
              ))}
              {tasks.length === 0 && <li className="px-5 py-8 text-mute">All clear. Nothing needs you right now.</li>}
            </ul>
          </Panel>

          <Panel title="Today’s classes" action={<Link to="/admin/classes" className="text-sm text-steel hover:underline">Batches</Link>}>
            <ul className="divide-y divide-line">
              {d.classes.map((c) => (
                <li key={c.b.id} className="flex items-center gap-4 px-4 sm:px-5 py-3.5">
                  <span className="w-[72px] text-sm text-mute">{fmtHour(c.b.start)}</span>
                  <span className="flex-1 font-semibold">{c.cls!.name}</span>
                  <span className="w-32 hidden sm:block h-1.5 bg-raised rounded-full overflow-hidden"><span className={cx('block h-full', c.booked >= c.cap ? 'bg-crest' : 'bg-steel')} style={{ width: `${Math.min(100, (c.booked / c.cap) * 100)}%` }} /></span>
                  <span className="num text-lg">{c.booked}<span className="text-mute text-sm">/{c.cap}</span></span>
                </li>
              ))}
              {d.classes.length === 0 && <li className="px-5 py-6 text-mute">No group classes today.</li>}
            </ul>
          </Panel>
        </div>

        <div className="grid gap-4 content-start">
          {offer ? (
            <Panel title={offer.title} sub={`Live on the website · ends ${fmtDate(offer.endsOn)}`} action={<Link to="/admin/offers" className="text-sm text-steel hover:underline whitespace-nowrap">Edit</Link>}>
              <div className="px-4 sm:px-5 pb-5">
                <p className="text-sm">{offerLine(offer, s.plans)}</p>
                {offer.slotsTotal > 0 && (
                  <>
                    <p className="flex items-baseline gap-2 mt-3"><span className="num text-[36px] leading-none">{offer.slotsTaken}</span><span className="text-mute">of {offer.slotsTotal} slots taken</span></p>
                    <div className="mt-2 h-2 rounded-full bg-raised overflow-hidden"><div className="h-full bg-crest" style={{ width: `${(offer.slotsTaken / offer.slotsTotal) * 100}%` }} /></div>
                  </>
                )}
              </div>
            </Panel>
          ) : (
            <Panel title="No offer live" action={<Link to="/admin/offers" className="text-sm text-steel hover:underline">Create one</Link>}><p className="px-5 pb-5 text-sm text-mute">The website shows regular prices.</p></Panel>
          )}

          <Panel title="Daily summary" sub={`Sent to you on WhatsApp at ${fmtHour(gym.hours[dow as 0].close ?? 22)}, after closing`}>
            <div className="mx-4 sm:mx-5 mb-5 rounded-[10px] bg-[#0b141a] p-3">
              <div className="ml-auto max-w-[96%] rounded-lg rounded-tr-none bg-[#005c4b] text-[#e9edef] px-2.5 py-1.5 text-[13px] leading-snug whitespace-pre-line">{summary.replace(/\*/g, '')}</div>
            </div>
          </Panel>

          <Panel title="Calls on the two numbers" sub="Phone enquiries logged as leads">
            <ul className="px-4 sm:px-5 pb-4 grid gap-2">
              {gym.phones.map((p, i) => {
                const n = s.leads.filter((l) => l.source === 'Phone' && l.line === i + 1).length
                return <li key={p.raw} className="flex items-center gap-3"><Phone size={16} className="text-mute" /><span className="flex-1 num text-[17px]">{p.display}</span><span className="num text-lg">{n}</span><span className="text-sm text-mute">leads</span></li>
              })}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value, sub, tone, className }: { label: string; value: string; sub: string; tone?: 'crest'; className?: string }) {
  return (
    <div className={cx('p-4 sm:p-5', className)}>
      <p className="label !text-[11px] text-mute">{label}</p>
      <p className={cx('num text-[30px] sm:text-[40px] leading-none mt-2', tone === 'crest' && 'text-crest-hi')}>{value}</p>
      <p className="text-xs sm:text-sm text-mute mt-2 line-clamp-1">{sub}</p>
    </div>
  )
}
