import type { ReactNode } from 'react'
import { useStore } from '../lib/store'
import { activeOffer } from '../lib/selectors'
import { daysFromToday } from '../lib/date'
import { cx } from '../components/ui'

export function useOffer() {
  const offer = useStore((s) => activeOffer(s.offers))
  if (!offer) return null
  return { ...offer, left: offer.slotsTotal ? Math.max(0, offer.slotsTotal - offer.slotsTaken) : null, daysLeft: Math.max(0, daysFromToday(offer.endsOn)) }
}

/** Section heading: tracked red label with a bar, then the poster headline. Left-aligned. */
export function Head({ label, title, sub, id, className, tone = 'crest' }: { label: string; title: ReactNode; sub?: ReactNode; id?: string; className?: string; tone?: 'crest' | 'ember' }) {
  return (
    <div className={cx('max-w-[820px]', className)}>
      <p className={cx('label flex items-center gap-3', tone === 'ember' ? 'text-ember' : 'text-crest-hi')}>
        <span className={cx('h-[3px] w-8', tone === 'ember' ? 'bg-ember' : 'bg-crest')} aria-hidden="true" />
        {label}
      </p>
      <h2 id={id} className="display text-[clamp(44px,7vw,96px)] mt-4">{title}</h2>
      {sub && <p className="text-mute text-[17px] mt-5 max-w-[56ch]">{sub}</p>}
    </div>
  )
}

export function Section({ id, children, className, labelledBy }: { id: string; children: ReactNode; className?: string; labelledBy?: string }) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={cx('band py-20 sm:py-28', className)}>
      <div className="wrap">{children}</div>
    </section>
  )
}

/** Simple Indian mobile validation (10 digits, starts 6–9). */
export const validPhone = (p: string) => /^[6-9]\d{9}$/.test(p.replace(/\D/g, '').slice(-10)) && p.replace(/\D/g, '').length >= 10

/** Strip control characters / angle brackets from free text before it goes to the store. */
export const clean = (s: string, max = 80) => s.replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, max)

export function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
