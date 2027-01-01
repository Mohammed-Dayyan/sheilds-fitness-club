import { useEffect } from 'react'
import { Check, CheckCheck, X, MessageSquareText } from 'lucide-react'
import { useStore } from '../lib/store'
import { fmtTime } from '../lib/date'
import { maskPhone } from '../lib/format'
import type { Message } from '../lib/types'
import { cx } from './ui'

export function Toasts() {
  const toasts = useStore((s) => s.toasts)
  const dismiss = useStore((s) => s.dismissToast)
  return (
    <div aria-live="polite" className="fixed z-[60] top-4 left-1/2 -translate-x-1/2 flex flex-col gap-2 w-[min(92vw,420px)] pointer-events-none">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto rounded-[4px] bg-ink text-base px-4 py-3 shadow-[0_8px_30px_rgba(0,0,0,.45)] flex items-start gap-3 animate-[slidein_240ms_var(--ease-snap)]">
          <span className={cx('mt-1 size-2 rounded-full shrink-0', t.tone === 'ok' ? 'bg-go' : t.tone === 'warn' ? 'bg-warn' : 'bg-steel')} />
          <div className="flex-1">
            <p className="font-semibold leading-snug">{t.title}</p>
            {t.body && <p className="text-sm text-base/70 leading-snug mt-0.5">{t.body}</p>}
          </div>
          <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="text-base/50 hover:text-base"><X size={16} /></button>
        </div>
      ))}
    </div>
  )
}

export function Ticks({ status }: { status: Message['status'] }) {
  if (status === 'sent') return <Check size={14} className="text-[#8696a0]" aria-label="Sent" />
  return <CheckCheck size={14} className={status === 'read' || status === 'replied' ? 'text-[#53bdeb]' : 'text-[#8696a0]'} aria-label={status} />
}

/** WhatsApp-style bubble. Colours are WhatsApp's dark theme so the owner recognises it instantly. */
export function Bubble({ m }: { m: Message }) {
  return (
    <div className="ml-auto max-w-[88%] rounded-lg rounded-tr-none bg-[#005c4b] text-[#e9edef] px-2.5 pt-1.5 pb-1 text-[14px] leading-snug shadow-sm">
      <p className="whitespace-pre-line break-words">{m.body}</p>
      <p className="flex items-center justify-end gap-1 text-[11px] text-[#e9edef]/60 mt-0.5">
        {fmtTime(m.ts)} <Ticks status={m.status} />
      </p>
    </div>
  )
}

/** Slides in bottom-right whenever the admin sends something, so the demo SHOWS the message. */
export function PhonePreview() {
  const preview = useStore((s) => s.preview)
  const live = useStore((s) => (preview ? s.messages.find((m) => m.id === preview.id) : undefined))
  const close = useStore((s) => s.closePreview)
  useEffect(() => {
    if (!preview) return
    const t = setTimeout(close, 7000)
    return () => clearTimeout(t)
  }, [preview, close])
  if (!preview) return null
  const m = live ?? preview
  const sms = m.channel === 'SMS'
  return (
    <div className="fixed z-50 bottom-4 right-4 w-[min(340px,calc(100vw-32px))] rounded-[22px] border-[6px] border-[#2a2d33] bg-[#0b141a] shadow-[0_20px_60px_rgba(0,0,0,.6)] overflow-hidden animate-[slideup_240ms_var(--ease-snap)]" role="status">
      <div className="flex items-center gap-2.5 bg-[#202c33] px-3 py-2.5">
        <span className="grid place-items-center size-8 rounded-full bg-[#6a7175] text-[#e9edef] text-xs font-bold">{m.toName.slice(0, 1)}</span>
        <div className="flex-1 leading-tight">
          <p className="text-[#e9edef] text-sm font-semibold">{m.toName}</p>
          <p className="text-[#8696a0] text-xs">{sms ? 'SMS' : 'WhatsApp'} · {maskPhone(m.phone)}</p>
        </div>
        <button onClick={close} aria-label="Close preview" className="text-[#8696a0] hover:text-white"><X size={18} /></button>
      </div>
      <div className="px-3 py-4 min-h-[120px] bg-[#0b141a]">
        <p className="mx-auto mb-3 w-fit rounded-md bg-[#182229] px-2 py-0.5 text-[11px] text-[#8696a0]">Today</p>
        <Bubble m={m} />
      </div>
      <div className="flex items-center gap-2 bg-[#0b141a] px-3 pb-2.5 text-[11px] text-[#8696a0]">
        <MessageSquareText size={13} /> Sent automatically · demo, nothing is really sent
      </div>
    </div>
  )
}
