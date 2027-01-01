import type { ReactNode } from 'react'
import { useStore } from '../../lib/store'
import { DEMO_MEMBER_ID } from '../../lib/seed'
import type { Member } from '../../lib/types'
import { cx } from '../../components/ui'

/** The signed-in demo member (Ananya Rao, fictional). */
export function useMe(): Member | undefined {
  return useStore((s) => s.members.find((m) => m.id === DEMO_MEMBER_ID))
}

export const ME = DEMO_MEMBER_ID
export const COACH_ID = 's_prakash'
export const GOAL_KG = 64
export const PT_TIMES = ['6:00 am', '7:00 am', '8:00 am', '6:00 pm', '7:00 pm', '8:00 pm']
export const STEAM_TIMES = ['6:30 am', '7:00 am', '7:30 am', '8:00 am', '6:30 pm', '7:00 pm', '7:30 pm', '8:00 pm']
export const STEAM_CAP = 2

/** '6:30 pm' -> 18.5 */
export function slotHour(t: string): number {
  const m = t.match(/(\d+):(\d+)\s*(am|pm)/i)
  if (!m) return 0
  let h = Number(m[1]) % 12
  if (m[3]!.toLowerCase() === 'pm') h += 12
  return h + Number(m[2]) / 60
}

export function nowHour(): number {
  const d = new Date()
  return d.getHours() + d.getMinutes() / 60
}

/** Plain section block used across member screens. */
export function Block({ title, aside, children, className }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('mt-6', className)}>
      {(title || aside) && (
        <div className="flex items-baseline justify-between gap-3 mb-2.5">
          {title && <h2 className="font-semibold text-[17px] leading-tight">{title}</h2>}
          {aside && <div className="text-sm text-mute">{aside}</div>}
        </div>
      )}
      {children}
    </section>
  )
}

export function Stat({ value, unit, label, tone }: { value: ReactNode; unit?: string; label: string; tone?: 'steel' | 'go' | 'warn' | 'crest' }) {
  const c = tone ? { steel: 'text-steel', go: 'text-go', warn: 'text-warn', crest: 'text-crest-hi' }[tone] : 'text-ink'
  return (
    <div>
      <p className={cx('num text-[28px] leading-none', c)}>
        {value}
        {unit && <span className="text-base text-mute ml-0.5">{unit}</span>}
      </p>
      <p className="text-xs text-mute mt-1">{label}</p>
    </div>
  )
}

// Recharts styling, read from theme.css tokens
export const axisProps = {
  stroke: 'var(--color-line)',
  tick: { fill: 'var(--color-mute)', fontSize: 11 },
  tickLine: false,
  axisLine: false,
} as const
export const gridProps = { stroke: 'var(--color-line)', strokeDasharray: '0', vertical: false } as const
export const tooltipProps = {
  contentStyle: { background: 'var(--color-panel)', border: '1px solid var(--color-line)', borderRadius: 6, color: 'var(--color-ink)', fontSize: 13 },
  labelStyle: { color: 'var(--color-mute)' },
  itemStyle: { color: 'var(--color-ink)' },
  cursor: { stroke: 'var(--color-line)' },
} as const
