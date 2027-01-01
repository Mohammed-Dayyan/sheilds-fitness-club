import { useState, type ReactNode } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, RefreshCcw, Megaphone, UserPlus, Users, ScanLine, IdCard, Dumbbell, MessageCircle, IndianRupee, CalendarRange, Baby, X, ExternalLink, RotateCcw, Smartphone, LayoutGrid,
} from 'lucide-react'
import { Logo } from '../components/Logo'
import { useStore } from '../lib/store'
import { daysFromToday } from '../lib/date'
import { equipStatus } from '../lib/selectors'
import { gym } from '../lib/gym'
import { cx } from '../components/ui'

export const DEMO_KEY = `${gym.id}-owner`

type Badge = 'renewals' | 'leads' | 'equipment' | 'camp'
function useBadges(): Record<Badge, number> {
  const members = useStore((s) => s.members)
  const leads = useStore((s) => s.leads)
  const equipment = useStore((s) => s.equipment)
  const camp = useStore((s) => s.camp)
  return {
    renewals: members.filter((m) => { const d = daysFromToday(m.endDate); return d >= -30 && d <= 7 }).length,
    leads: leads.filter((l) => l.stage === 'new').length,
    equipment: equipment.filter((e) => equipStatus(e) === 'broken').length,
    camp: camp.filter((c) => c.fresh || c.feeStatus === 'pending').length,
  }
}

type NavItem = { to: string; label: string; short?: string; icon: typeof Users; end?: boolean; badge?: Badge }
const NAV: { group: string; items: NavItem[] }[] = [
  { group: 'Run the day', items: [
    { to: '/admin', label: 'Today', icon: LayoutDashboard, end: true },
    { to: '/admin/renewals', label: 'Renewals & dues', short: 'Renewals', icon: RefreshCcw, badge: 'renewals' },
    { to: '/admin/payments', label: 'Payments & GST', short: 'Payments', icon: IndianRupee },
    { to: '/admin/leads', label: 'Leads', icon: UserPlus, badge: 'leads' },
    { to: '/admin/checkins', label: 'Check-ins', icon: ScanLine },
  ] },
  { group: 'Grow', items: [
    { to: '/admin/offers', label: 'Offer Manager', short: 'Offers', icon: Megaphone },
    { to: '/admin/automations', label: 'Automations', icon: MessageCircle },
  ] },
  { group: 'Studio', items: [
    { to: '/admin/classes', label: 'Group class batches', short: 'Classes', icon: CalendarRange },
    { to: '/admin/camp', label: 'Kids camp', icon: Baby, badge: 'camp' },
  ] },
  { group: 'Manage', items: [
    { to: '/admin/members', label: 'All members', short: 'Members', icon: Users },
    { to: '/admin/staff', label: 'Trainers & staff', short: 'Staff', icon: IdCard },
    { to: '/admin/equipment', label: 'Equipment', icon: Dumbbell, badge: 'equipment' },
  ] },
]
const ALL = NAV.flatMap((g) => g.items)
const TAB_BAR = ['/admin', '/admin/renewals', '/admin/leads', '/admin/classes'].map((to) => ALL.find((i) => i.to === to)!)

function Nav({ onNavigate }: { onNavigate?: () => void }) {
  const b = useBadges()
  return (
    <nav aria-label="Owner app" className="flex flex-col gap-5 py-4">
      {NAV.map((g) => (
        <div key={g.group}>
          <p className="px-4 pb-1.5 label !text-[10px] text-mute/80">{g.group}</p>
          <ul>
            {g.items.map((it) => {
              const count = it.badge ? b[it.badge] : 0
              return (
                <li key={it.to}>
                  <NavLink
                    to={it.to}
                    end={it.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cx(
                        'relative flex items-center gap-3 h-11 lg:h-10 mx-2 px-2.5 rounded-[2px] text-[15px] transition-colors duration-150',
                        isActive ? 'bg-raised text-ink font-semibold before:absolute before:-left-2 before:top-2 before:bottom-2 before:w-[3px] before:bg-crest' : 'text-mute hover:text-ink hover:bg-raised/60',
                      )
                    }
                  >
                    <it.icon size={18} strokeWidth={1.75} />
                    <span className="flex-1">{it.label}</span>
                    {count > 0 && <span className={cx('num text-sm px-1.5 rounded-[2px]', it.badge === 'equipment' ? 'text-crest-hi' : 'text-ink bg-line')}>{count}</span>}
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

/** Phone: bottom tab bar with the four screens an owner opens most, plus "More". */
function TabBar({ onMore }: { onMore: () => void }) {
  const b = useBadges()
  const loc = useLocation()
  const inTabs = TAB_BAR.some((t) => (t.end ? loc.pathname === t.to : loc.pathname.startsWith(t.to)))
  return (
    <nav aria-label="Owner app quick" className="lg:hidden fixed z-30 bottom-0 inset-x-0 grid grid-cols-5 border-t border-line bg-panel/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
      {TAB_BAR.map((t) => {
        const count = t.badge ? b[t.badge] : 0
        return (
          <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => cx('relative flex flex-col items-center gap-0.5 pt-2.5 pb-2 text-[11px] font-semibold', isActive ? 'text-ink' : 'text-mute')}>
            {({ isActive }) => (
              <>
                {isActive && <span className="absolute top-0 inset-x-5 h-[3px] bg-crest" aria-hidden="true" />}
                <span className="relative"><t.icon size={21} strokeWidth={1.75} />{count > 0 && <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-crest text-white text-[10px] leading-4 text-center num">{count}</span>}</span>
                {t.short ?? t.label}
              </>
            )}
          </NavLink>
        )
      })}
      <button onClick={onMore} className={cx('flex flex-col items-center gap-0.5 pt-2.5 pb-2 text-[11px] font-semibold', !inTabs ? 'text-ink' : 'text-mute')}>
        <LayoutGrid size={21} strokeWidth={1.75} /> More
      </button>
    </nav>
  )
}

export default function AdminLayout() {
  const [open, setOpen] = useState(false)
  const reset = useStore((s) => s.resetDemo)
  const toast = useStore((s) => s.toast)
  const loc = useLocation()
  // DEVELOPMENT ONLY — demo gate, not authentication.
  if (typeof window !== 'undefined' && !sessionStorage.getItem(DEMO_KEY)) return <Navigate to="/admin/login" replace state={{ from: loc.pathname }} />
  const doReset = () => { reset(); setOpen(false); toast({ title: 'Demo reset', body: 'Fresh sample data loaded.', tone: 'info' }) }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <aside className="hidden lg:flex flex-col sticky top-0 h-dvh border-r border-line bg-panel">
        <div className="px-4 pt-5 pb-3"><Link to="/admin"><Logo /></Link></div>
        <div className="flex-1 overflow-y-auto"><Nav /></div>
        <SideFoot onReset={doReset} />
      </aside>

      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between h-14 px-4 bg-panel/95 backdrop-blur border-b border-line">
        <Link to="/admin"><Logo sub={false} size={28} /></Link>
        <span className="label !text-[10px] text-warn border border-warn/40 px-1.5 py-0.5">Demo · sample data</span>
      </header>

      {open && (
        <div className="lg:hidden fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label="All screens">
          <button aria-label="Close" onClick={() => setOpen(false)} className="absolute inset-0 bg-black/70" />
          <div className="absolute inset-x-0 bottom-0 max-h-[86dvh] bg-panel border-t border-line flex flex-col rounded-t-[10px] animate-[slideup_240ms_var(--ease-snap)]">
            <div className="flex items-center justify-between px-4 h-14 border-b border-line">
              <p className="font-semibold">All screens</p>
              <button onClick={() => setOpen(false)} aria-label="Close" className="grid place-items-center size-11 -mr-2"><X size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto"><Nav onNavigate={() => setOpen(false)} /></div>
            <SideFoot onReset={doReset} />
            <div className="h-[env(safe-area-inset-bottom)]" />
          </div>
        </div>
      )}

      <main className="min-w-0 pb-24 lg:pb-0">
        <div className="hidden lg:flex flex-wrap items-center gap-x-3 gap-y-1 px-6 py-2 text-xs text-mute border-b border-line">
          <span className="font-bold text-warn tracking-[0.06em]">DEMO: SAMPLE DATA · DEVELOPMENT ONLY, NOT SECURE FOR PRODUCTION</span>
          <span>Fictional members. No real messages or payments.</span>
        </div>
        <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-7 max-w-[1280px]">
          <Outlet />
        </div>
      </main>
      <TabBar onMore={() => setOpen(true)} />
    </div>
  )
}

function SideFoot({ onReset }: { onReset: () => void }) {
  return (
    <div className="border-t border-line p-3 grid gap-1 text-sm">
      <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 h-10 px-2 rounded-[2px] text-mute hover:text-ink hover:bg-raised"><ExternalLink size={16} /> Open the website</a>
      <a href="/member" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 h-10 px-2 rounded-[2px] text-mute hover:text-ink hover:bg-raised"><Smartphone size={16} /> Open member app</a>
      <button onClick={onReset} className="flex items-center gap-2 h-10 px-2 rounded-[2px] text-mute hover:text-ink hover:bg-raised text-left"><RotateCcw size={16} /> Reset demo data</button>
    </div>
  )
}

/** Shared page header for admin screens. */
export function PageHead({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
      <div>
        <h1 className="display text-[34px] sm:text-[44px]">{title}</h1>
        {sub && <p className="text-mute mt-2 max-w-[70ch]">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}
