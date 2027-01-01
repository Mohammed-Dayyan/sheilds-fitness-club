import { useEffect, useState } from 'react'
import { Phone, MapPin, Clock, Menu, X, ArrowDown } from 'lucide-react'
import { gym, telHref, waHref } from '../lib/gym'
import { inr } from '../lib/format'
import { fmtDate } from '../lib/date'
import { useStore } from '../lib/store'
import { offerLine } from '../lib/selectors'
import { Logo } from '../components/Logo'
import { cx } from '../components/ui'
import { WhatsAppIcon } from './icons'
import { scrollToId, useOffer } from './shared'

const LINKS = [
  { id: 'plans', label: 'Plans' },
  { id: 'classes', label: 'Classes' },
  { id: 'kids-camp', label: 'Kids camp' },
  { id: 'quiet', label: 'Quiet hours' },
  { id: 'visit', label: 'Visit' },
]

export function Nav() {
  const [open, setOpen] = useState(false)
  const [solid, setSolid] = useState(false)
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 40)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  const go = (id: string) => { setOpen(false); scrollToId(id) }
  return (
    <header className={cx('sticky top-0 z-40 band transition-colors duration-150', solid ? 'bg-base/95 backdrop-blur border-b border-line' : 'bg-transparent border-b border-transparent')}>
      <div className="wrap flex items-center justify-between h-16">
        <a href="#top" aria-label={`${gym.name} home`}><Logo /></a>
        <nav aria-label="Main" className="hidden lg:flex items-center gap-7">
          {LINKS.map((l) => (
            <a key={l.id} href={`#${l.id}`} onClick={(e) => { e.preventDefault(); go(l.id) }} className="label text-mute hover:text-ink transition-colors duration-150">{l.label}</a>
          ))}
          <a href={telHref(gym.phones[0]!.raw)} className="inline-flex items-center gap-2 h-10 px-4 bg-crest text-white font-bold rounded-[2px] hover:bg-[#E52B39] transition-colors duration-150">
            <Phone size={16} /> Call now
          </a>
        </nav>
        <button className="lg:hidden grid place-items-center size-11 -mr-2" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><Menu size={24} /></button>
      </div>
      {open && (
        <div className="lg:hidden fixed inset-0 z-50 bg-base flex flex-col" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="band flex items-center justify-between h-16 border-b border-line">
            <Logo />
            <button className="grid place-items-center size-11 -mr-2" aria-label="Close menu" onClick={() => setOpen(false)}><X size={24} /></button>
          </div>
          <nav aria-label="Mobile" className="band flex-1 flex flex-col justify-center gap-2">
            {LINKS.map((l) => (
              <a key={l.id} href={`#${l.id}`} onClick={(e) => { e.preventDefault(); go(l.id) }} className="display text-[52px] py-1">{l.label}</a>
            ))}
          </nav>
          <div className="band pb-8 grid gap-2">
            {gym.phones.map((p) => (
              <a key={p.raw} href={telHref(p.raw)} className="flex items-center justify-center gap-2 h-13 bg-crest text-white font-bold rounded-[2px]"><Phone size={18} /> {p.display}</a>
            ))}
          </div>
        </div>
      )}
    </header>
  )
}

/** The neon sign on their dark wall: their real photo when set in the config, otherwise typeset. */
function NeonSign() {
  const img = gym.images.neon
  if (img?.src) {
    return (
      <div className="relative aspect-[4/5] w-full max-w-[460px] ml-auto shield bg-[#0d0b0b]">
        <img src={img.src} alt={img.alt} width={337} height={528} fetchPriority="high" decoding="async" className="absolute inset-0 size-full object-cover object-[50%_45%]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,transparent_35%,rgba(10,9,9,.55))]" aria-hidden="true" />
      </div>
    )
  }
  return (
    <div className="relative aspect-[4/5] w-full max-w-[460px] ml-auto bg-[#0d0b0b] shield steel-tex">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_38%,rgba(210,28,42,.22),transparent_62%)]" aria-hidden="true" />
      <div className="absolute inset-x-0 top-[14%] flex flex-col items-center text-center">
        <div className="motion-safe:animate-[flicker_7s_linear_infinite]">
          <p className="display neon text-[clamp(54px,8vw,92px)] tracking-[0.06em]">Shields</p>
          <p className="neon label !text-[clamp(12px,1.5vw,16px)] !tracking-[0.5em] mt-2 pl-[0.5em]">Basavanagudi</p>
        </div>
      </div>
    </div>
  )
}

export function Hero() {
  const offer = useOffer()
  const plans = useStore((s) => s.plans)
  const [kn, en] = [gym.hello.kn, gym.hello.en]
  return (
    <section id="top" aria-labelledby="hero-title" className="relative band pt-6 sm:pt-10 pb-20 sm:pb-28 overflow-hidden">
      <div className="wrap grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-12 lg:gap-10 items-center">
        <div>
          <p className="label text-crest-hi flex flex-wrap gap-x-2"><span lang="kn">{kn}</span><span className="text-mute"><span className="hidden sm:inline">· </span>{en}</span></p>
          <h1 id="hero-title" className="display mt-5 text-[clamp(64px,12.5vw,168px)] leading-[0.9]">
            <span className="block">Stronger.</span>
            <span className="block text-transparent [-webkit-text-stroke:2px_var(--color-ink)]">Fitter.</span>
            <span className="block text-crest">Healthier.</span>
          </h1>
          <p className="mt-6 text-[18px] text-ink/85 max-w-[44ch]">
            Strength floor, six group classes and coaches who know your name. Third floor, above KFC, Gandhi Bazaar.
          </p>

          {offer && (
            <a href="#offer" onClick={(e) => { e.preventDefault(); scrollToId('offer') }} className="group mt-7 inline-flex items-stretch max-w-full border border-crest/60 hover:border-crest transition-colors duration-150">
              <span className="label bg-crest text-white px-3 grid place-items-center">Live offer</span>
              <span className="px-3 py-2 text-[15px] leading-snug">
                <b>{offer.title}</b> <span className="text-mute">· {offerLine(offer, plans)}</span>
              </span>
            </a>
          )}

          <div className="mt-8 flex flex-col sm:flex-row flex-wrap gap-3">
            {gym.phones.map((p, i) => (
              <a key={p.raw} href={telHref(p.raw)} className={cx('inline-flex items-center justify-center gap-2.5 h-14 px-5 font-bold rounded-[2px] transition-colors duration-150', i === 0 ? 'bg-crest text-white hover:bg-[#E52B39]' : 'border border-line hover:border-mute hover:bg-raised')}>
                <Phone size={18} /> <span className="num text-[19px] tracking-[0.01em]">{p.display.replace('+91 ', '')}</span>
              </a>
            ))}
            <a href={waHref()} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2.5 h-14 px-5 font-bold rounded-[2px] border border-line hover:border-mute hover:bg-raised transition-colors duration-150">
              <WhatsAppIcon size={18} /> WhatsApp us
            </a>
          </div>
          <p className="text-sm text-mute mt-3">Call for membership. Both lines ring at the front desk.</p>

          <div className="mt-9 grid sm:grid-cols-2 gap-x-8 gap-y-4 border-t border-line pt-6 max-w-[620px]">
            <div className="flex gap-3">
              <Clock size={18} className="text-crest-hi shrink-0 mt-0.5" />
              <div>
                <p className="sr-only">Timings</p>
                {gym.hoursText.map((h) => <p key={h.days} className="text-[15px]"><span className="text-mute">{h.days}</span> {h.time}</p>)}
              </div>
            </div>
            <div className="flex gap-3">
              <MapPin size={18} className="text-crest-hi shrink-0 mt-0.5" />
              <div>
                <p className="sr-only">Address</p>
                <p className="text-[15px]">Above KFC, Vani Vilas Road</p>
                <p className="text-[15px] text-mute">Gandhi Bazaar, Basavanagudi</p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative">
          <NeonSign />
          <div className="hidden lg:flex absolute -left-6 bottom-[12%] items-center gap-3 bg-base border border-line px-4 py-3">
            <span className="num text-[40px] leading-none">{gym.proof.rating.toFixed(1)}</span>
            <span className="text-sm leading-tight text-mute">on {gym.proof.ratingSource}<br /><span className="text-ink">{gym.proof.ratingCount} reviews</span></span>
          </div>
        </div>
      </div>
      <a href="#offer" onClick={(e) => { e.preventDefault(); scrollToId('offer') }} className="hidden lg:inline-flex absolute left-1/2 -translate-x-1/2 bottom-6 items-center gap-2 label text-mute hover:text-ink">
        Scroll <ArrowDown size={14} />
      </a>
    </section>
  )
}

/** Live offer banner, driven by the Offer Manager in the owner app. */
export function OfferBand() {
  const offer = useOffer()
  const plans = useStore((s) => s.plans)
  if (!offer) {
    return <div id="offer" />
  }
  const items = plans.filter((p) => offer.prices[p.id] !== undefined)
  return (
    <section id="offer" aria-labelledby="offer-title" className="relative bg-crest text-white point-b pb-[calc(var(--shield-point)+40px)]">
      <div className="band pt-10">
        <div className="wrap grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-8 items-end">
          <div>
            <p className="label text-white">Live now · ends {fmtDate(offer.endsOn)}{offer.daysLeft <= 30 ? ` · ${offer.daysLeft} day${offer.daysLeft === 1 ? '' : 's'} left` : ''}</p>
            <h2 id="offer-title" className="display text-[clamp(48px,8vw,104px)] mt-3">{offer.title}</h2>
            <p className="text-[19px] font-semibold mt-3">{offer.line}</p>
          </div>
          <div>
            <ul className="divide-y divide-white/25 border-y border-white/25">
              {items.map((p) => {
                const base = p.price
                const now = offer.prices[p.id]!
                const bonus = offer.bonusMonths[p.id]
                return (
                  <li key={p.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
                    <span className="label !text-[13px]">{p.name}{bonus ? ` + ${bonus} free` : ''}</span>
                    <span className="flex items-baseline gap-3">
                      {now < base && <s className="text-white num text-lg">{inr(base)}</s>}
                      <span className="num text-[40px] leading-none">{inr(now)}</span>
                    </span>
                  </li>
                )
              })}
            </ul>
            <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
              <p className="text-sm text-white">{offer.perks.join(' · ')}{offer.left !== null ? ` · ${offer.left} slots left` : ''} · + GST</p>
              <a href={telHref(gym.phones[0]!.raw)} className="inline-flex items-center gap-2 h-12 px-5 bg-base text-ink font-bold rounded-[2px] hover:bg-black transition-colors duration-150"><Phone size={17} /> Lock this price</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
