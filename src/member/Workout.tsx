import { useMemo, useState } from 'react'
import { Check, ChevronDown, Minus, Plus, Trophy } from 'lucide-react'
import { useStore } from '../lib/store'
import { EXERCISES, TEMPLATES } from '../lib/seed'
import { fmtDate, fmtDow, today } from '../lib/date'
import type { WorkoutLog, WorkoutSet } from '../lib/types'
import { Button, Segmented, cx } from '../components/ui'
import { Block } from './parts/shared'

type Tpl = (typeof TEMPLATES)[number]
type Draft = { kg: number; reps: number; done: boolean }

const volume = (w: WorkoutLog) => w.sets.reduce((a, s) => a + s.kg * s.reps, 0)

function lastSetsFor(workouts: WorkoutLog[], exercise: string): WorkoutSet[] {
  for (let i = workouts.length - 1; i >= 0; i--) {
    const sets = workouts[i]!.sets.filter((s) => s.exercise === exercise)
    if (sets.length) return sets
  }
  return []
}

function buildDraft(workouts: WorkoutLog[], tpl: Tpl): Record<string, Draft[]> {
  const out: Record<string, Draft[]> = {}
  for (const ex of EXERCISES[tpl]) {
    const last = lastSetsFor(workouts, ex)
    out[ex] = last.length
      ? last.map((s) => ({ kg: s.kg, reps: s.reps, done: false }))
      : [0, 1, 2].map(() => ({ kg: 10, reps: 12, done: false }))
  }
  return out
}

function Stepper({ value, onChange, step, unit, label, min = 0 }: { value: number; onChange: (v: number) => void; step: number; unit: string; label: string; min?: number }) {
  return (
    <div className="flex items-center rounded-[2px] border border-line bg-raised" role="group" aria-label={label}>
      <button aria-label={`Less ${label}`} onClick={() => onChange(Math.max(min, Math.round((value - step) * 10) / 10))} className="grid place-items-center w-9 h-11 text-mute hover:text-ink"><Minus size={16} /></button>
      <span className="num text-lg w-10 text-center">{value}<span className="text-xs text-mute ml-0.5">{unit}</span></span>
      <button aria-label={`More ${label}`} onClick={() => onChange(Math.round((value + step) * 10) / 10)} className="grid place-items-center w-9 h-11 text-mute hover:text-ink"><Plus size={16} /></button>
    </div>
  )
}

export default function MWorkout() {
  const workouts = useStore((s) => s.workouts)
  const logWorkout = useStore((s) => s.logWorkout)
  const toast = useStore((s) => s.toast)

  const suggested: Tpl = useMemo(() => {
    const last = workouts[workouts.length - 1]
    const i = last ? TEMPLATES.indexOf(last.day as Tpl) : -1
    return TEMPLATES[(i + 1) % TEMPLATES.length]!
  }, [workouts])
  const [tpl, setTpl] = useState<Tpl>(suggested)
  const [draft, setDraft] = useState<Record<string, Draft[]>>(() => buildDraft(workouts, suggested))
  const [openEx, setOpenEx] = useState<string | null>(EXERCISES[suggested][0]!)

  const switchTpl = (t: Tpl) => {
    setTpl(t)
    setDraft(buildDraft(workouts, t))
    setOpenEx(EXERCISES[t][0]!)
  }

  const update = (ex: string, i: number, patch: Partial<Draft>) =>
    setDraft((d) => ({ ...d, [ex]: d[ex]!.map((s, j) => (j === i ? { ...s, ...patch } : s)) }))
  const addSet = (ex: string) =>
    setDraft((d) => {
      const prev = d[ex]![d[ex]!.length - 1] ?? { kg: 10, reps: 10, done: false }
      return { ...d, [ex]: [...d[ex]!, { ...prev, done: false }] }
    })

  const doneSets = Object.entries(draft).flatMap(([exercise, sets]) => sets.filter((s) => s.done).map((s) => ({ exercise, kg: s.kg, reps: s.reps })))
  const doneVol = doneSets.reduce((a, s) => a + s.kg * s.reps, 0)

  const finish = () => {
    if (!doneSets.length) return
    logWorkout(tpl, doneSets)
    toast({ title: `${tpl} day logged`, body: `${doneSets.length} sets · ${doneVol.toLocaleString('en-IN')} kg moved. Your trainer can see it.`, tone: 'ok' })
    const next = TEMPLATES[(TEMPLATES.indexOf(tpl) + 1) % TEMPLATES.length]!
    setTpl(next)
    setDraft(buildDraft([...workouts, { id: 'tmp', date: today(), day: tpl, sets: doneSets }], next))
    setOpenEx(EXERCISES[next][0]!)
  }

  const prs = useMemo(() => {
    const best = new Map<string, WorkoutSet & { date: string }>()
    for (const w of workouts) {
      for (const s of w.sets) {
        const cur = best.get(s.exercise)
        if (!cur || s.kg > cur.kg || (s.kg === cur.kg && s.reps > cur.reps)) best.set(s.exercise, { ...s, date: w.date })
      }
    }
    return [...best.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)
  }, [workouts])

  const history = useMemo(() => [...workouts].reverse().slice(0, 6), [workouts])

  return (
    <div>
      <h1 className="display text-[40px] mt-2">{tpl} day</h1>
      <p className="text-sm text-mute mt-1">Programme by Prakash N. (sample trainer) · {tpl === suggested ? 'up next in your split' : 'picked by you'}</p>

      <div className="mt-4">
        <Segmented<Tpl> label="Workout day" value={tpl} onChange={switchTpl} options={TEMPLATES.map((t) => ({ value: t, label: t }))} />
      </div>

      <ol className="mt-4 rounded-[4px] border border-line bg-panel divide-y divide-line">
        {EXERCISES[tpl].map((ex) => {
          const sets = draft[ex] ?? []
          const last = lastSetsFor(workouts, ex)
          const top = last.reduce<WorkoutSet | null>((a, s) => (!a || s.kg > a.kg ? s : a), null)
          const ready = last.length > 0 && last.every((s) => s.reps >= 10)
          const done = sets.filter((s) => s.done).length
          const isOpen = openEx === ex
          return (
            <li key={ex}>
              <button onClick={() => setOpenEx(isOpen ? null : ex)} aria-expanded={isOpen} className="w-full flex items-center gap-3 px-4 py-3 text-left min-h-[56px]">
                <span className={cx('grid place-items-center size-7 rounded-full shrink-0 border', done && done === sets.length ? 'bg-go border-go text-base' : done ? 'border-steel text-steel' : 'border-line text-mute')}>
                  {done && done === sets.length ? <Check size={14} /> : <span className="num text-sm">{done}</span>}
                </span>
                <span className="flex-1">
                  <span className="block font-semibold leading-tight">{ex}</span>
                  <span className="block text-xs text-mute mt-0.5">{top ? `Last time ${top.kg} kg × ${top.reps}` : 'First time, start light'}</span>
                </span>
                <ChevronDown size={18} className={cx('text-mute transition-transform duration-150', isOpen && 'rotate-180')} />
              </button>
              {isOpen && (
                <div className="px-4 pb-4">
                  {ready && top && <p className="text-xs text-steel mb-2">You hit 10+ reps on every set last time. Try {top.kg + 2.5} kg today.</p>}
                  <ul className="grid gap-2">
                    {sets.map((s, i) => (
                      <li key={i} className="flex items-center gap-1.5">
                        <span className="num text-mute w-4">{i + 1}</span>
                        <Stepper label="weight" unit="kg" step={2.5} value={s.kg} onChange={(v) => update(ex, i, { kg: v })} />
                        <Stepper label="reps" unit="" step={1} min={1} value={s.reps} onChange={(v) => update(ex, i, { reps: v })} />
                        <button
                          onClick={() => update(ex, i, { done: !s.done })}
                          aria-pressed={s.done}
                          aria-label={`Set ${i + 1} done`}
                          className={cx('grid place-items-center size-11 rounded-[2px] border ml-auto transition-colors duration-150', s.done ? 'bg-go border-go text-base' : 'border-line text-mute hover:text-ink')}
                        >
                          <Check size={18} />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button onClick={() => addSet(ex)} className="mt-2 h-10 px-2 text-sm text-steel hover:underline">+ Add a set</button>
                </div>
              )}
            </li>
          )
        })}
      </ol>

      <div className="sticky bottom-[58px] md:bottom-0 -mx-5 mt-4 px-5 py-3 bg-base/95 backdrop-blur border-t border-line z-10">
        <Button variant="primary" className="w-full" onClick={finish} disabled={!doneSets.length}>
          {doneSets.length ? `Finish workout · ${doneSets.length} sets, ${doneVol.toLocaleString('en-IN')} kg` : 'Tick a set to start logging'}
        </Button>
      </div>

      <Block title="Personal bests" aside={<Trophy size={16} className="text-warn" />}>
        <ul className="rounded-[4px] border border-line bg-panel divide-y divide-line">
          {prs.map((p) => (
            <li key={p.exercise} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span>
                <span className="block text-sm font-semibold">{p.exercise}</span>
                <span className="block text-xs text-mute">{fmtDate(p.date)}</span>
              </span>
              <span className="num text-xl">{p.kg}<span className="text-xs text-mute ml-0.5">kg</span> × {p.reps}</span>
            </li>
          ))}
        </ul>
      </Block>

      <Block title="Recent sessions">
        <ul className="grid gap-2">
          {history.map((w) => (
            <li key={w.id} className="flex items-center justify-between gap-3 rounded-[4px] border border-line px-4 py-3">
              <span>
                <span className="block font-semibold">{w.day}</span>
                <span className="block text-xs text-mute">{w.date === today() ? 'Today' : `${fmtDow(w.date)}, ${fmtDate(w.date)}`} · {w.sets.length} sets</span>
              </span>
              <span className="text-right">
                <span className="num text-xl block leading-none">{volume(w).toLocaleString('en-IN')}</span>
                <span className="text-[11px] text-mute">kg volume</span>
              </span>
            </li>
          ))}
        </ul>
      </Block>
    </div>
  )
}
