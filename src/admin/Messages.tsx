import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { useStore } from '../lib/store'
import { fmtTime, timeAgo } from '../lib/date'
import { fill, maskPhone } from '../lib/format'
import { DemoNote, Empty, Input, Panel, Segmented, Switch, Tag } from '../components/ui'
import { Ticks } from '../components/Overlays'
import { gym } from '../lib/gym'
import { PageHead } from './AdminLayout'
import { Figure, FigureRow } from './manage/shared'
import type { Lang } from '../lib/types'

const SAMPLE = { name: 'Kavya', date: '3 Jan', link: gym.brand.payLink, offer: 'Christmas & Year-End: 12 Months ₹9,000', days: 11, batch: 'Evening', class: 'Zumba', time: '7 PM', festival: 'Ugadi', amount: '₹6,299', plan: '3 Months', invoice: 'SFC/26-27/1123', machine: 'Treadmill', by: 'Prakash N.', note: 'Belt slipping' }

export default function Messages() {
  const automations = useStore((s) => s.automations)
  const messages = useStore((s) => s.messages)
  const toggle = useStore((s) => s.toggleAutomation)
  const [tab, setTab] = useState<'auto' | 'log'>('auto')
  const [lang, setLang] = useState<Lang>('en')
  const [q, setQ] = useState('')

  const on = automations.filter((a) => a.enabled).length
  const sent = automations.reduce((a, x) => a + x.sent30d, 0)
  const replied = messages.filter((m) => m.status === 'replied').length
  const autoName = (id?: string) => automations.find((a) => a.id === id)?.name

  const log = useMemo(() => {
    const n = q.trim().toLowerCase()
    return n ? messages.filter((m) => m.toName.toLowerCase().includes(n) || m.body.toLowerCase().includes(n)) : messages
  }, [messages, q])

  return (
    <>
      <PageHead title="WhatsApp automations" sub={<>Reminders, receipts and follow-ups that go out on their own, in English, Kannada or Hindi, whichever the member prefers. <DemoNote>Simulated: nothing is really sent.</DemoNote></>} />

      <FigureRow>
        <Figure label="Automations running" value={`${on}/${automations.length}`} tone="go" />
        <Figure label="Messages sent, last 30 days" value={sent} />
        <Figure label="Replies in the log" value={replied} tone="steel" />
        <Figure label="Staff time saved" value={`~${Math.round((sent * 2) / 60)} h`} sub="At about 2 minutes per message typed by hand" />
      </FigureRow>

      <div className="mb-4">
        <Segmented label="View" value={tab} onChange={setTab} options={[{ value: 'auto', label: 'Automations' }, { value: 'log', label: `Message log (${messages.length})` }]} />
      </div>

      {tab === 'auto' ? (
        <>
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="text-sm text-mute">Preview language</span>
            <Segmented label="Preview language" value={lang} onChange={setLang} options={[{ value: 'en', label: 'English' }, { value: 'kn', label: 'ಕನ್ನಡ' }, { value: 'hi', label: 'हिन्दी' }]} />
          </div>
          <Panel>
            <ul className="divide-y divide-line">
              {automations.map((a) => (
                <li key={a.id} className="grid gap-4 px-4 sm:px-5 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                  <div className="flex gap-3">
                    <Switch on={a.enabled} onChange={() => toggle(a.id)} label={`${a.name} automation`} />
                    <div className="min-w-0">
                      <p className="font-semibold flex flex-wrap items-center gap-2">{a.name} <Tag tone={a.channel === 'SMS' ? 'mute' : 'go'}>{a.channel}</Tag></p>
                      <p className="text-sm text-mute">{a.when}</p>
                      <p className="text-sm mt-1.5">{a.outcome}</p>
                      <p className="text-xs text-mute mt-1"><span className="num text-sm text-ink">{a.sent30d}</span> sent in the last 30 days{!a.enabled && ' · paused'}</p>
                    </div>
                  </div>
                  <div className={`rounded-md bg-[#0b141a] p-3 ${a.enabled ? '' : 'opacity-50'}`}>
                    <div className="ml-auto max-w-[92%] rounded-lg rounded-tr-none bg-[#005c4b] text-[#e9edef] px-2.5 pt-1.5 pb-1 text-[14px] leading-snug">
                      <p className="whitespace-pre-line break-words">{fill(a.templates[lang], SAMPLE)}</p>
                      <p className="text-right text-[11px] text-[#e9edef]/60 mt-0.5">8:00 am</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </>
      ) : (
        <Panel>
          <div className="p-4 sm:px-5 border-b border-line">
            <label htmlFor="msg-search" className="relative block max-w-[420px]">
              <span className="sr-only">Search messages</span>
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
              <Input id="msg-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or text" className="pl-10" />
            </label>
          </div>
          {log.length === 0 ? <Empty title="No messages match" /> : (
            <ul className="divide-y divide-line">
              {log.slice(0, 120).map((m) => (
                <li key={m.id} className="px-4 sm:px-5 py-3">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-semibold">{m.toName}</span>
                    <span className="text-xs text-mute">{maskPhone(m.phone)}</span>
                    {autoName(m.automationId) && <Tag>{autoName(m.automationId)}</Tag>}
                    <span className="ml-auto inline-flex items-center gap-1 text-xs text-mute" title={new Date(m.ts).toLocaleString()}>
                      {m.channel} · {fmtTime(m.ts)} · {timeAgo(m.ts)} <Ticks status={m.status} />
                      {m.status === 'replied' && <span className="text-go font-semibold">Replied</span>}
                    </span>
                  </div>
                  <p className="text-sm text-mute mt-1 line-clamp-2 whitespace-pre-line">{m.body}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
    </>
  )
}
