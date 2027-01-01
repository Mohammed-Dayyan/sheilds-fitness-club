import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { Home, Dumbbell, TrendingUp, CalendarRange, BellRing, QrCode, IndianRupee, Store, RefreshCw, X, Smartphone } from 'lucide-react'
import { Crest } from '../components/Logo'
import { cx } from '../components/ui'
import { gym } from '../lib/gym'

const TABS = [
  { to: '/member', label: 'Home', icon: Home, end: true, what: 'Check in, how busy the gym is right now, streak, plan and renewal.' },
  { to: '/member/classes', label: 'Classes', icon: CalendarRange, what: 'Book a spot in the morning or evening batch. Spots left are live.' },
  { to: '/member/workout', label: 'Workout', icon: Dumbbell, what: 'Today’s plan from the trainer. Last session’s weights are pre-filled.' },
  { to: '/member/progress', label: 'Progress', icon: TrendingUp, what: 'Weight and BMI chart, attendance calendar and training volume.' },
]

const FULL = [
  { icon: Store, title: 'On the Play Store and App Store', body: `Listed as “${gym.name}”, with the crest on members’ home screens.` },
  { icon: BellRing, title: 'Push notifications', body: 'Class in 1 hour, renewal due, new festival offer.' },
  { icon: QrCode, title: 'Scan to enter', body: 'The entry pass is scanned at the desk and feeds the live crowd count on the website.' },
  { icon: IndianRupee, title: 'Renew inside the app', body: 'UPI in two taps, GST invoice sent automatically.' },
  { icon: RefreshCw, title: 'Synced with the owner app', body: 'Trainers update workouts from their phone and members see it instantly.' },
]

function useAppManifest() {
  useEffect(() => {
    const prev = document.title
    document.title = `${gym.shortName} Members · app preview`
    return () => { document.title = prev }
  }, [])
}

function MobileIntro() {
  const [open, setOpen] = useState(() => { try { return sessionStorage.getItem('sfc-app-intro') !== '1' } catch { return true } })
  if (!open) return null
  const close = () => { try { sessionStorage.setItem('sfc-app-intro', '1') } catch { /* ignore */ } setOpen(false) }
  return (
    <div className="md:hidden fixed inset-0 z-50 flex items-end bg-black/75" role="dialog" aria-modal="true" aria-labelledby="intro-title">
      <div className="w-full max-h-[88dvh] overflow-y-auto rounded-t-[12px] bg-panel border-t border-line p-5 pb-[max(20px,env(safe-area-inset-bottom))] animate-[slideup_240ms_var(--ease-snap)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="label text-crest-hi">Demo: sample data</p>
            <h2 id="intro-title" className="display text-[40px] mt-2">Your members’ app</h2>
          </div>
          <button onClick={close} aria-label="Close" className="grid place-items-center size-11 -mr-2 text-mute"><X size={20} /></button>
        </div>
        <p className="text-mute mt-2">What {gym.shortName} members would have on their phones. You’re signed in as a fictional member, Ananya.</p>
        <ul className="mt-5 space-y-3">
          {TABS.map((t) => (
            <li key={t.to} className="flex gap-3">
              <t.icon size={20} strokeWidth={1.75} className="text-crest-hi shrink-0 mt-0.5" />
              <span className="text-[15px]"><b>{t.label}.</b> <span className="text-mute">{t.what}</span></span>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-sm text-mute flex gap-2"><Smartphone size={16} className="shrink-0 mt-0.5" /> The full version is a real app with notifications and UPI renewals.</p>
        <button onClick={close} className="mt-5 w-full h-13 rounded-[2px] bg-crest text-white font-bold text-[16px] active:scale-[0.98] transition-transform duration-150">Start exploring</button>
      </div>
    </div>
  )
}

/** On desktop the member app sits in a phone frame, with notes either side. */
export default function MemberLayout() {
  useAppManifest()
  return (
    <div className="min-h-dvh md:grid md:place-items-center md:py-8 md:bg-[radial-gradient(ellipse_at_top,var(--color-panel),var(--color-base)_70%)]">
      <aside className="hidden md:block fixed left-8 top-8 bottom-8 w-[min(300px,calc((100vw-430px)/2-48px))] overflow-y-auto">
        <p className="label text-crest-hi">App preview · sample data</p>
        <p className="display text-[48px] mt-2">Your members’ app</p>
        <p className="text-mute mt-3 text-[15px]">What {gym.shortName} members would have on their phones. Signed in as a fictional member, Ananya R.</p>
        <ul className="mt-6 space-y-1">
          {TABS.map((t) => (
            <li key={t.to}>
              <NavLink to={t.to} end={t.end} className={({ isActive }) => cx('block rounded-[2px] p-3 transition-colors duration-150', isActive ? 'bg-raised' : 'hover:bg-raised/60')}>
                {({ isActive }) => (
                  <>
                    <span className={cx('flex items-center gap-2 font-semibold', isActive && 'text-crest-hi')}><t.icon size={17} strokeWidth={1.75} /> {t.label}</span>
                    <span className="block text-sm text-mute mt-1 leading-snug">{t.what}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
        <a href="/admin" className="inline-block mt-5 text-sm text-steel hover:underline">← Owner app</a>
      </aside>

      <aside className="hidden lg:block fixed right-8 top-8 bottom-8 w-[min(300px,calc((100vw-430px)/2-48px))] overflow-y-auto">
        <p className="font-semibold">In the full version</p>
        <ul className="mt-4 space-y-4">
          {FULL.map((f) => (
            <li key={f.title} className="flex gap-3">
              <span className="grid place-items-center size-9 rounded-[2px] bg-crest/15 text-crest-hi shrink-0"><f.icon size={18} strokeWidth={1.75} /></span>
              <span>
                <span className="block font-semibold text-[15px]">{f.title}</span>
                <span className="block text-sm text-mute leading-snug mt-0.5">{f.body}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-mute border border-line p-3">Connected to the owner app. Book a class here and it shows in the owner’s batch roster and on the website’s spots-left count.</p>
      </aside>

      <div className="relative mx-auto w-full md:w-[390px] md:h-[min(844px,calc(100dvh-64px))] md:rounded-[44px] md:border-[10px] md:border-[#1d1a19] md:shadow-[0_30px_80px_rgba(0,0,0,.7)] md:overflow-hidden bg-base flex flex-col min-h-dvh md:min-h-0">
        <header className="flex items-center justify-between px-5 pt-4 pb-2">
          <span className="inline-flex items-center gap-2"><Crest size={26} /><span className="display text-lg tracking-[0.04em]">Shield&rsquo;s</span></span>
          <span className="label !text-[9px] text-warn border border-warn/40 px-1.5 py-0.5">Demo: sample data</span>
        </header>
        <div className="flex-1 overflow-y-auto px-5 pb-24 md:pb-20">
          <Outlet />
        </div>
        <nav aria-label="Member" className="fixed md:absolute z-20 bottom-0 inset-x-0 grid grid-cols-4 border-t border-line bg-panel/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
          {TABS.map((t) => (
            <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => cx('relative flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold transition-colors duration-150', isActive ? 'text-ink' : 'text-mute hover:text-ink')}>
              {({ isActive }) => (
                <>
                  {isActive && <span className="absolute top-0 inset-x-6 h-[3px] bg-crest" aria-hidden="true" />}
                  <t.icon size={20} strokeWidth={1.75} />
                  {t.label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
      <MobileIntro />
    </div>
  )
}
