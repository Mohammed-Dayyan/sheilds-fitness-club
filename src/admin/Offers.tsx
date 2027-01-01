import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, Globe, Plus, Send, Trash2 } from 'lucide-react'
import { useStore } from '../lib/store'
import { addDays, fmtDate, today } from '../lib/date'
import { inr } from '../lib/format'
import { activeOffer, offerLine, offerState } from '../lib/selectors'
import { gym } from '../lib/gym'
import type { Offer } from '../lib/types'
import { Button, Field, Input, Panel, Switch, Tag, cx } from '../components/ui'
import { PageHead } from './AdminLayout'
import { drawPoster } from './poster'

type Draft = {
  id?: string
  key?: string
  title: string
  line: string
  prices: Record<string, string>
  bonus: Record<string, string>
  perks: string
  startsOn: string
  endsOn: string
  slots: string
  enabled: boolean
}

const fromOffer = (o: Offer): Draft => ({
  id: o.id, key: o.key, title: o.title, line: o.line, enabled: o.enabled,
  prices: Object.fromEntries(Object.entries(o.prices).map(([k, v]) => [k, String(v)])),
  bonus: Object.fromEntries(Object.entries(o.bonusMonths).map(([k, v]) => [k, String(v)])),
  perks: o.perks.join(', '), startsOn: o.startsOn, endsOn: o.endsOn, slots: o.slotsTotal ? String(o.slotsTotal) : '',
})

const fromPreset = (key: string): Draft => {
  const p = gym.offerPresets.find((x) => x.key === key)
  const T = today()
  if (!p) return { title: '', line: '', prices: {}, bonus: {}, perks: '', startsOn: T, endsOn: addDays(T, 14), slots: '', enabled: true }
  return {
    key, title: p.title, line: p.line, enabled: true,
    prices: Object.fromEntries(Object.entries(p.prices).map(([k, v]) => [k, String(v)])),
    bonus: Object.fromEntries(Object.entries(p.bonusMonths ?? {}).map(([k, v]) => [k, String(v)])),
    perks: p.perks.join(', '), startsOn: T, endsOn: addDays(T, 21), slots: '',
  }
}

const STATE_TONE = { live: 'go', scheduled: 'steel', ended: 'mute', off: 'mute' } as const
const STATE_LABEL = { live: 'Live on website', scheduled: 'Scheduled', ended: 'Ended', off: 'Switched off' } as const

export default function Offers() {
  const s = useStore()
  const live = activeOffer(s.offers)
  const [draft, setDraft] = useState<Draft>(() => (live ? fromOffer(live) : fromPreset(gym.defaultOfferKey)))
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }))

  const prices = useMemo(() => Object.fromEntries(Object.entries(draft.prices).filter(([, v]) => Number(v) > 0).map(([k, v]) => [k, Number(v)])), [draft.prices])
  const bonusMonths = useMemo(() => Object.fromEntries(Object.entries(draft.bonus).filter(([k, v]) => Number(v) > 0 && prices[k]).map(([k, v]) => [k, Number(v)])), [draft.bonus, prices])
  const perks = draft.perks.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 4)
  const slotsTotal = Number(draft.slots) || 0
  const existing = draft.id ? s.offers.find((o) => o.id === draft.id) : undefined
  const slotsLeft = slotsTotal ? Math.max(0, slotsTotal - (existing?.slotsTaken ?? 0)) : null
  const valid = draft.title.trim().length >= 3 && Object.keys(prices).length > 0 && draft.endsOn >= draft.startsOn && draft.endsOn >= today()

  const asOffer = (): Omit<Offer, 'id' | 'gymId' | 'createdAt' | 'sentTo' | 'slotsTaken'> & { id?: string } => ({
    id: draft.id, key: draft.key, title: draft.title.trim().slice(0, 40), line: draft.line.trim().slice(0, 80), prices, bonusMonths, perks,
    startsOn: draft.startsOn, endsOn: draft.endsOn, enabled: draft.enabled, slotsTotal,
  })
  const previewOffer = { ...asOffer(), id: 'preview', gymId: gym.id, createdAt: today(), sentTo: 0, slotsTaken: 0 } as Offer
  const line = offerLine(previewOffer, s.plans)

  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const t = setTimeout(() => {
      if (!canvas.current) return
      void drawPoster(canvas.current, {
        title: draft.title || 'Offer', line: draft.line, perks, ends: fmtDate(draft.endsOn), slotsLeft,
        prices: s.plans.filter((p) => prices[p.id]).map((p) => ({ label: p.name, price: prices[p.id]!, was: p.price, bonus: bonusMonths[p.id] })),
      })
    }, 120)
    return () => clearTimeout(t)
  }, [draft.title, draft.line, draft.endsOn, draft.perks, prices, bonusMonths, slotsLeft, s.plans]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = () => {
    const o = s.saveOffer(asOffer())
    set('id', o.id)
    return o
  }
  const publish = () => {
    const o = save()
    const st = offerState(o)
    const winner = activeOffer(useStore.getState().offers)
    s.toast(st === 'live' && winner?.id === o.id
      ? { title: 'Live on the website', body: 'Banner, hero badge and plan prices now show this offer.', tone: 'ok' }
      : st === 'scheduled' ? { title: `Scheduled for ${fmtDate(o.startsOn)}`, body: 'It goes live on the website automatically.', tone: 'info' }
        : st === 'live' ? { title: 'Saved', body: `"${winner?.title}" started later, so it stays on the website.`, tone: 'warn' }
          : { title: 'Saved', body: 'Switched off, not shown on the website.', tone: 'info' })
  }
  const blast = () => {
    const o = save()
    const n = s.broadcastOffer(o.id)
    s.toast({ title: `Sent to ${n} people on WhatsApp`, body: 'Members and open leads. Nothing is really sent in the demo.', tone: 'ok' })
  }
  const download = () => {
    if (!canvas.current) return
    const a = document.createElement('a')
    a.href = canvas.current.toDataURL('image/png')
    a.download = `shields-${(draft.title || 'offer').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`
    a.click()
  }

  const sorted = [...s.offers].sort((a, b) => b.startsOn.localeCompare(a.startsOn))

  return (
    <div>
      <PageHead title="Offer Manager" sub="Your seasonal posters, as offers with dates. The live one shows on the website banner, the hero badge and the plan prices. Change it here and the site updates." />

      <div className="flex flex-wrap items-center gap-2 mb-4">
        <span className="label !text-[11px] text-mute mr-1">New from your posters</span>
        {gym.offerPresets.map((p) => (
          <button key={p.key} onClick={() => setDraft(fromPreset(p.key))} className="h-10 px-3 rounded-[2px] border border-line text-sm font-semibold hover:border-mute hover:bg-raised">{p.title}</button>
        ))}
        <button onClick={() => setDraft(fromPreset(''))} className="h-10 px-3 rounded-[2px] border border-dashed border-line text-sm text-mute hover:text-ink inline-flex items-center gap-1.5"><Plus size={15} /> Blank</button>
      </div>

      <div className="grid xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-4">
        <Panel title={draft.id ? 'Edit offer' : 'New offer'} sub={draft.key ? `From your ${gym.offerPresets.find((p) => p.key === draft.key)?.source ?? 'poster'}` : undefined}>
          <div className="px-4 sm:px-5 pb-5 grid gap-4">
            <Field label="Offer name" htmlFor="o-title"><Input id="o-title" value={draft.title} maxLength={40} onChange={(e) => set('title', e.target.value)} /></Field>
            <Field label="One line" htmlFor="o-line" hint="Shown on the website banner and the poster."><Input id="o-line" value={draft.line} maxLength={80} onChange={(e) => set('line', e.target.value)} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Starts" htmlFor="o-start"><Input id="o-start" type="date" value={draft.startsOn} onChange={(e) => set('startsOn', e.target.value)} /></Field>
              <Field label="Ends" htmlFor="o-end"><Input id="o-end" type="date" min={draft.startsOn} value={draft.endsOn} onChange={(e) => set('endsOn', e.target.value)} /></Field>
            </div>
            <fieldset>
              <legend className="text-sm font-semibold mb-1.5">Offer price per plan <span className="text-mute font-normal">(blank = not in offer)</span></legend>
              <div className="grid gap-2">
                {s.plans.map((p) => (
                  <div key={p.id} className="grid grid-cols-[minmax(0,1fr)_110px_84px] gap-2 items-center">
                    <span className="text-sm">{p.name} <span className="text-mute">· {inr(p.price)}</span></span>
                    <Input aria-label={`${p.name} offer price`} inputMode="numeric" placeholder="₹" className="num text-lg" value={draft.prices[p.id] ?? ''} onChange={(e) => set('prices', { ...draft.prices, [p.id]: e.target.value.replace(/\D/g, '').slice(0, 6) })} />
                    <Input aria-label={`${p.name} free months`} inputMode="numeric" placeholder="+ mo" className="num text-lg" value={draft.bonus[p.id] ?? ''} onChange={(e) => set('bonus', { ...draft.bonus, [p.id]: e.target.value.replace(/\D/g, '').slice(0, 2) })} />
                  </div>
                ))}
              </div>
            </fieldset>
            <Field label="Perks" htmlFor="o-perks" hint="Comma-separated, e.g. Group classes free, BMI analysis free"><Input id="o-perks" value={draft.perks} maxLength={160} onChange={(e) => set('perks', e.target.value)} /></Field>
            <div className="grid grid-cols-2 gap-3 items-end">
              <Field label="Slots (optional)" htmlFor="o-slots" hint={existing ? `${existing.slotsTaken} taken so far` : 'Counts down on the website'}><Input id="o-slots" inputMode="numeric" className="num text-lg" value={draft.slots} onChange={(e) => set('slots', e.target.value.replace(/\D/g, '').slice(0, 4))} /></Field>
              <label className="flex items-center gap-3 h-11 mb-5"><Switch on={draft.enabled} onChange={() => set('enabled', !draft.enabled)} label="Show on website" /> <span className="text-sm">Show on website</span></label>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={publish} disabled={!valid}><Globe size={16} /> Save & publish</Button>
              <Button onClick={blast} disabled={!valid}><Send size={16} /> Publish + WhatsApp</Button>
            </div>
            {!valid && <p className="text-xs text-mute">Needs a name, at least one plan price, and an end date from today on.</p>}
          </div>
        </Panel>

        <div className="grid gap-4 content-start">
          <Panel title="How it will look" action={<Button size="sm" onClick={download}><Download size={15} /> Poster PNG</Button>}>
            <div className="px-4 sm:px-5 pb-5 grid sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-4 items-start">
              <canvas ref={canvas} className="w-full h-auto border border-line bg-base" aria-label="Instagram poster preview, 1080 by 1350" />
              <div className="grid gap-4">
                <div>
                  <p className="label !text-[11px] text-mute mb-2">Website banner</p>
                  <div className="bg-crest text-white px-3 py-3">
                    <p className="label !text-[10px] text-white/85">Live now · ends {fmtDate(draft.endsOn)}</p>
                    <p className="display text-[26px] mt-1">{draft.title || 'Offer'}</p>
                    <p className="text-sm font-semibold mt-1">{line || 'Add a plan price'}</p>
                  </div>
                </div>
                <div>
                  <p className="label !text-[11px] text-mute mb-2">WhatsApp broadcast</p>
                  <div className="rounded-[10px] bg-[#0b141a] p-3">
                    <div className="ml-auto max-w-[96%] rounded-lg rounded-tr-none bg-[#005c4b] text-[#e9edef] px-2.5 py-1.5 text-[13px] leading-snug whitespace-pre-line">
                      {`🔥 ${(draft.title || 'Offer').toUpperCase()} at ${gym.name}, Kavya!\n${line}\n${draft.line}\nValid till ${fmtDate(draft.endsOn)}${slotsLeft !== null ? `, only ${slotsLeft} slots left` : ''}. Reply YES to lock yours. 📞 ${gym.phones[0]!.display}`}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Panel>

          <Panel title="All offers" sub="Only one shows at a time: the switched-on offer in date with the latest start.">
            <ul className="divide-y divide-line">
              {sorted.map((o) => {
                const st = offerState(o)
                const isWinner = live?.id === o.id
                return (
                  <li key={o.id} className={cx('flex flex-wrap items-center gap-3 px-4 sm:px-5 py-3', draft.id === o.id && 'bg-raised/50')}>
                    <button className="flex-1 min-w-[200px] text-left" onClick={() => setDraft(fromOffer(o))}>
                      <p className="font-semibold">{o.title} <Tag tone={isWinner ? 'go' : STATE_TONE[st]} className="ml-1">{isWinner ? 'Live on website' : st === 'live' ? 'In date, hidden' : STATE_LABEL[st]}</Tag></p>
                      <p className="text-sm text-mute">{fmtDate(o.startsOn)} – {fmtDate(o.endsOn, true)} · {offerLine(o, s.plans)}</p>
                      <p className="text-xs text-mute mt-0.5">Sent to {o.sentTo}{o.slotsTotal ? ` · ${o.slotsTaken}/${o.slotsTotal} slots` : ` · ${o.slotsTaken} joined`}</p>
                    </button>
                    <Switch on={o.enabled} onChange={() => s.setOfferEnabled(o.id, !o.enabled)} label={`Show ${o.title} on website`} />
                    <button aria-label={`Delete ${o.title}`} onClick={() => { s.deleteOffer(o.id); if (draft.id === o.id) set('id', undefined); s.toast({ title: 'Offer deleted', tone: 'info' }) }} className="grid place-items-center size-10 text-mute hover:text-crest-hi"><Trash2 size={16} /></button>
                  </li>
                )
              })}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  )
}
