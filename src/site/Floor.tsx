import { Activity, BadgeCheck, ClipboardCheck, Dumbbell, Lock, ShowerHead, Sparkles, Users, type LucideIcon } from 'lucide-react'
import { gym, igHref } from '../lib/gym'
import { Photo } from '../components/Photo'
import { Crest } from '../components/Logo'
import { cx } from '../components/ui'
import { InstagramIcon } from './icons'
import { Head, Section } from './shared'

const ICONS: Record<string, LucideIcon> = { Dumbbell, BadgeCheck, ClipboardCheck, Activity, Users, ShowerHead, Lock, Sparkles }

export function Facilities() {
  return (
    <Section id="facilities" labelledBy="fac-title">
      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-12">
        <div>
          <Head label="Facilities" id="fac-title" title="Everything you need. Nothing you don't." />
          <Photo k="floor" className="mt-10 aspect-[4/3] hidden lg:block" />
        </div>
        <ul className="grid sm:grid-cols-2 gap-x-10 self-end">
          {gym.facilities.map((f) => {
            const Icon = ICONS[f.icon] ?? Dumbbell
            return (
              <li key={f.id} className="flex gap-4 py-5 border-t border-line">
                <Icon size={22} strokeWidth={1.6} className="text-crest-hi shrink-0 mt-0.5" />
                <span>
                  <span className="block font-bold text-[17px]">{f.name}</span>
                  <span className="block text-mute mt-1">{f.body}</span>
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </Section>
  )
}

export function Coaches() {
  const named = gym.coaches.filter((c) => c.verified)
  return (
    <Section id="coaches" labelledBy="coach-title" className="bg-panel">
      <Head label="Coaches" id="coach-title" title="Coached, not just counted" />
      <div className="mt-12 grid md:grid-cols-2 gap-x-14">
        {named.map((c) => (
          <article key={c.id} className="flex gap-5 py-8 border-t border-line">
            <Crest size={52} className="mt-1" />
            <div>
              <p className="label text-crest-hi">{c.role}</p>
              <h3 className="display text-[clamp(40px,5vw,60px)] mt-2">{c.name}</h3>
              <p className="text-mute mt-3 max-w-[44ch]">{c.bio}</p>
              <p className="flex flex-wrap gap-2 mt-4">{c.specialties.map((x) => <span key={x} className="label text-ink border border-line px-2 py-1">{x}</span>)}</p>
            </div>
          </article>
        ))}
      </div>
      <p className="mt-4 pt-6 border-t border-line text-mute max-w-[60ch]">Plus certified floor trainers on every shift, and class coaches for Zumba, Aerobics, Bolly Beats, Power Yoga and Pilates.</p>
    </Section>
  )
}

export function Gallery() {
  return (
    <Section id="gallery" labelledBy="gal-title">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Head label="Inside" id="gal-title" title="Third floor. Lights on." />
        <a href={igHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 label text-mute hover:text-ink"><InstagramIcon size={16} /> @{gym.instagram.handle}</a>
      </div>
      <div className="mt-10 grid grid-cols-2 lg:grid-cols-12 gap-2 sm:gap-3 auto-rows-[180px] sm:auto-rows-[260px]">
        <Photo k="neon" className="col-span-2 lg:col-span-7 row-span-2" imgClassName="object-[50%_40%]" />
        <Photo k="dumbbells" className="lg:col-span-5" imgClassName="object-[50%_55%]" />
        <Photo k="floor" className="lg:col-span-5" imgClassName="object-[50%_62%]" />
      </div>
    </Section>
  )
}

export function Proof() {
  const p = gym.proof
  const [lead, ...rest] = p.quotes.filter((q) => q.verified)
  const stats = [
    { k: p.rating.toFixed(1), v: `on ${p.ratingSource}, ${p.ratingCount} reviews`, href: p.ratingUrl },
    ...(p.second ? [{ k: p.second.rating.toFixed(1), v: `on ${p.second.source}, ${p.second.count} ratings`, href: p.second.url }] : []),
    { k: `${(gym.instagram.followers / 1000).toFixed(1)}k`, v: 'Instagram followers', href: igHref },
    { k: `${new Date().getFullYear() - gym.founded}`, v: `years in ${gym.area}`, href: undefined as string | undefined },
  ]
  return (
    <section aria-labelledby="proof-title" className="band py-20 sm:py-28 border-y border-line bg-[linear-gradient(180deg,var(--color-base),var(--color-panel))]">
      <div className="wrap">
        <h2 id="proof-title" className="sr-only">What Basavanagudi says</h2>
        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-y-8">
          {stats.map((x, i) => (
            <div key={x.v} className={cx('pr-4', i > 0 && 'lg:border-l lg:border-line lg:pl-8')}>
              <dt className="num text-[clamp(56px,7vw,96px)] leading-none">{x.k}</dt>
              <dd className="text-mute mt-2">{x.href ? <a href={x.href} target="_blank" rel="noopener noreferrer" className="hover:text-ink underline decoration-line underline-offset-4">{x.v}</a> : x.v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-16 grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-10 lg:gap-14">
          {lead && (
            <figure>
              <blockquote className="display text-[clamp(36px,4.6vw,64px)] leading-[0.98]">&ldquo;{lead.text}&rdquo;</blockquote>
              <figcaption className="mt-5 text-mute">{lead.author}, {lead.source}</figcaption>
            </figure>
          )}
          <ul className="grid gap-6 content-end">
            {rest.map((q) => (
              <li key={q.text} className="border-l-[3px] border-crest pl-4">
                <p className="text-[17px]">&ldquo;{q.text}&rdquo;</p>
                <p className="text-sm text-mute mt-2">{q.author}, {q.url ? <a href={q.url} target="_blank" rel="noopener noreferrer" className="hover:text-ink underline decoration-line underline-offset-4">{q.source}</a> : q.source}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
