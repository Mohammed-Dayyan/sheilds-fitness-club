import { useMemo, useState } from 'react'
import { AlertTriangle, Wrench, CheckCircle2 } from 'lucide-react'
import { useStore } from '../lib/store'
import { equipStatus, nextService } from '../lib/selectors'
import { daysFromToday, fmtDate, relDays } from '../lib/date'
import { Button, DemoNote, Field, Input, Panel, Select, Tag } from '../components/ui'
import { PageHead } from './AdminLayout'
import { Figure, FigureRow } from './manage/shared'
import type { Equipment } from '../lib/types'

const ZONES: Equipment['zone'][] = ['Cardio', 'Strength', 'Free weights', 'Studio', 'Facility']
const STATUS = {
  ok: { label: 'OK', tone: 'go' as const },
  due: { label: 'Service due', tone: 'warn' as const },
  broken: { label: 'Needs repair', tone: 'crest' as const },
}

export default function EquipmentPage() {
  const equipment = useStore((s) => s.equipment)
  const staff = useStore((s) => s.staff)
  const { reportIssue, resolveIssue, markServiced, toast } = useStore.getState()
  const [eqId, setEqId] = useState(equipment[0]?.id ?? '')
  const [note, setNote] = useState('')
  const [by, setBy] = useState(staff[0]?.name ?? 'Front desk')

  const counts = useMemo(() => {
    const c = { ok: 0, due: 0, broken: 0 }
    equipment.forEach((e) => c[equipStatus(e)]++)
    return c
  }, [equipment])
  const amcSoon = equipment.filter((e) => e.amcUntil && daysFromToday(e.amcUntil) <= 30)
  const openIssues = equipment.flatMap((e) => e.issues.filter((i) => !i.resolved).map((i) => ({ e, i })))

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault()
    if (!note.trim()) return
    reportIssue(eqId, note.trim(), by)
    toast({ title: 'Problem reported', body: 'The owner gets an SMS straight away.', tone: 'warn' })
    setNote('')
  }

  return (
    <>
      <PageHead title="Equipment" sub={<>Every machine, when it was last serviced and what’s broken. Trainers report problems from their phone and you get an SMS. <DemoNote /></>} />

      <FigureRow>
        <Figure label="Working" value={counts.ok} tone="go" />
        <Figure label="Service due this week" value={counts.due} tone={counts.due ? 'warn' : undefined} />
        <Figure label="Needs repair" value={counts.broken} tone={counts.broken ? 'crest' : undefined} />
        <Figure label="Maintenance contracts ending ≤30 days" value={amcSoon.length} tone={amcSoon.length ? 'warn' : undefined} />
      </FigureRow>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="grid gap-5 content-start">
          {openIssues.length > 0 && (
            <Panel title="Open problems" sub="Fix these before a member writes about it on Google.">
              <ul className="divide-y divide-line">
                {openIssues.map(({ e, i }) => (
                  <li key={i.id} className="flex flex-wrap items-start gap-3 px-4 sm:px-5 py-3">
                    <AlertTriangle size={18} strokeWidth={1.75} className="text-crest-hi mt-0.5 shrink-0" />
                    <span className="flex-1 min-w-[200px]">
                      <span className="block font-semibold">{e.name}</span>
                      <span className="block text-sm">“{i.note}”</span>
                      <span className="block text-xs text-mute mt-0.5">Reported by {i.by} · {relDays(i.date)}</span>
                    </span>
                    <Button size="sm" onClick={() => { resolveIssue(e.id, i.id); toast({ title: `${e.name} marked fixed`, tone: 'ok' }) }}><CheckCircle2 size={16} strokeWidth={1.75} /> Mark fixed</Button>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {ZONES.map((z) => {
            const items = equipment.filter((e) => e.zone === z)
            if (!items.length) return null
            return (
              <Panel key={z} title={z}>
                <ul className="divide-y divide-line">
                  {items.map((e) => {
                    const st = equipStatus(e)
                    const next = nextService(e)
                    const amcDays = e.amcUntil ? daysFromToday(e.amcUntil) : undefined
                    return (
                      <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1.4fr)_auto_auto] gap-x-4 gap-y-1 items-center px-4 sm:px-5 py-3">
                        <span className="min-w-0">
                          <span className="block font-semibold">{e.name} {e.qty > 1 && <span className="text-mute font-normal">× {e.qty}</span>}</span>
                          {e.vendor && <span className="block text-xs text-mute">Serviced by {e.vendor}</span>}
                        </span>
                        <span className="sm:hidden justify-self-end"><Tag tone={STATUS[st].tone}>{STATUS[st].label}</Tag></span>
                        <span className="text-sm text-mute col-span-2 sm:col-span-1">
                          Next service {fmtDate(next)} <span className={daysFromToday(next) <= 7 ? 'text-warn' : ''}>({relDays(next)})</span>
                          {amcDays !== undefined && amcDays <= 30 && <span className="block text-warn text-xs">Maintenance contract ends {relDays(e.amcUntil!)}</span>}
                        </span>
                        <span className="hidden sm:block"><Tag tone={STATUS[st].tone}>{STATUS[st].label}</Tag></span>
                        <Button size="sm" variant="quiet" className="col-span-2 sm:col-span-1 justify-self-start sm:justify-self-end" onClick={() => { markServiced(e.id); toast({ title: `${e.name} serviced today`, tone: 'ok' }) }}>
                          <Wrench size={16} strokeWidth={1.75} /> Mark serviced
                        </Button>
                      </li>
                    )
                  })}
                </ul>
              </Panel>
            )
          })}
        </div>

        <Panel title="Report a problem" sub="What a trainer sees on the floor. Takes 10 seconds." className="lg:sticky lg:top-6 h-fit">
          <form onSubmit={submit} className="px-5 pb-5 grid gap-3">
            <Field label="Machine" htmlFor="eq-machine">
              <Select id="eq-machine" value={eqId} onChange={(e) => setEqId(e.target.value)}>
                {equipment.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </Select>
            </Field>
            <Field label="What’s wrong?" htmlFor="eq-note">
              <Input id="eq-note" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Seat pin on leg press is bent" />
            </Field>
            <Field label="Reported by" htmlFor="eq-by">
              <Select id="eq-by" value={by} onChange={(e) => setBy(e.target.value)}>
                {staff.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
              </Select>
            </Field>
            <Button type="submit" variant="primary" disabled={!note.trim()}>Report and alert owner</Button>
          </form>
        </Panel>
      </div>
    </>
  )
}
