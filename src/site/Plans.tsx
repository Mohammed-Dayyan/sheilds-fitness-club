import { Check, Phone } from 'lucide-react'
import { gym, telHref } from '../lib/gym'
import { inr } from '../lib/format'
import { useStore } from '../lib/store'
import { cx } from '../components/ui'
import { Head, Section, useOffer } from './shared'

const HEIGHT: Record<number, number> = { 1: 46, 3: 60, 6: 78, 12: 100 }

/** Price ladder: four steps, each taller than the last. The annual plan is the top step. */
export function Plans() {
  const plans = useStore((s) => s.plans)
  const offer = useOffer()
  const rows = plans.map((p) => {
    const now = offer?.prices[p.id] ?? p.price
    const bonus = offer?.bonusMonths[p.id] ?? 0
    return { ...p, now, bonus, perMonth: Math.round(now / (p.months + bonus)), deal: now < p.price || bonus > 0, best: p.id === gym.bestValuePlanId }
  })
  const top = rows.find((r) => r.best)
  const monthly = rows.find((r) => r.months === 1)
  const saving = top && monthly ? monthly.price * 12 - top.now : 0

  return (
    <Section id="plans" labelledBy="plans-title">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Head label="Membership" id="plans-title" title={<>The longer you commit,<br className="hidden sm:block" /> the less you pay</>} />
        {saving > 0 && (
          <p className="max-w-[300px] text-mute">
            The annual plan works out to <b className="text-ink">{inr(top!.perMonth)} a month</b>. That is <b className="text-ink">{inr(saving)}</b> less than paying month by month for a year.
          </p>
        )}
      </div>

      {/* desktop ladder */}
      <ol className="hidden md:grid grid-cols-4 gap-3 items-end h-[480px] mt-14" aria-label="Membership plans">
        {rows.map((r) => (
          <li key={r.id} style={{ height: `${HEIGHT[r.months] ?? 60}%` }} className={cx('relative flex flex-col p-5 rounded-[2px]', r.best ? 'bg-crest text-white' : 'bg-panel border border-line')}>
            {r.best && <span className="label absolute -top-7 left-0 text-crest-hi">Best value</span>}
            <p className={cx('label', r.best ? 'text-white' : 'text-mute')}>{r.name}{r.bonus ? ` + ${r.bonus} free` : ''}</p>
            {r.deal && <s className={cx('num text-lg mt-3', r.best ? 'text-white' : 'text-mute')}>{inr(r.price)}</s>}
            <p className={cx('num leading-none text-[clamp(40px,4.4vw,60px)]', r.deal ? 'mt-0' : 'mt-3')}>{inr(r.now)}</p>
            <p className={cx('text-sm mt-2', r.best ? 'text-white' : 'text-mute')}>{inr(r.perMonth)} / month</p>
            {r.best && (
              <ul className="mt-auto space-y-1.5 text-[15px]">
                {['Full gym floor', 'BMI analysis', 'Free fitness assessment'].map((x) => <li key={x} className="flex gap-2"><Check size={17} className="shrink-0 mt-0.5" /> {x}</li>)}
              </ul>
            )}
          </li>
        ))}
      </ol>

      {/* mobile ladder: bar length grows with the plan */}
      <ol className="md:hidden mt-10 grid gap-2.5" aria-label="Membership plans">
        {rows.map((r) => (
          <li key={r.id} className={cx('relative overflow-hidden rounded-[2px] border', r.best ? 'border-crest bg-crest' : 'border-line bg-panel')}>
            <span aria-hidden="true" className={cx('absolute bottom-0 left-0 h-[3px]', r.best ? 'bg-white' : 'bg-crest')} style={{ width: `${HEIGHT[r.months] ?? 60}%` }} />
            <div className="relative flex items-center justify-between gap-3 px-4 py-4">
              <div>
                <p className="label">{r.name}{r.bonus ? ` + ${r.bonus} free` : ''}</p>
                <p className="text-sm text-ink mt-1">{inr(r.perMonth)} / month{r.best ? ' · best value' : ''}</p>
              </div>
              <div className="text-right">
                {r.deal && <s className="num text-sm text-ink block">{inr(r.price)}</s>}
                <p className="num text-[34px] leading-none">{inr(r.now)}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
        <p className="text-sm text-mute max-w-[60ch]">{gym.gstNote} Every plan starts with a free basic fitness assessment. Ask at the desk about group class batches and personal training.</p>
        <a href={telHref(gym.phones[0]!.raw)} className="inline-flex items-center gap-2 h-12 px-5 bg-crest text-white font-bold rounded-[2px] hover:bg-[#E52B39] transition-colors duration-150"><Phone size={17} /> Call to join</a>
      </div>
    </Section>
  )
}
