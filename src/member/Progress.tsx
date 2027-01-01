import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useStore } from '../lib/store'
import { addDays, fmtDate, parseDate, today, toISODate } from '../lib/date'
import { bmi, bmiBand } from '../lib/format'
import { Button, Input, cx } from '../components/ui'
import { Block, GOAL_KG, ME, Stat, axisProps, gridProps, tooltipProps, useMe } from './parts/shared'

const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export default function MProgress() {
  const me = useMe()
  const checkins = useStore((s) => s.checkins)
  const workouts = useStore((s) => s.workouts)
  const logWeight = useStore((s) => s.logWeight)
  const toast = useStore((s) => s.toast)
  const [kg, setKg] = useState('')
  const [err, setErr] = useState('')

  const T = today()
  const weights = useMemo(() => [...(me?.weights ?? [])].sort((a, b) => a.date.localeCompare(b.date)), [me])
  const chart = weights.map((w) => ({ label: fmtDate(w.date), kg: w.kg }))

  const days = useMemo(() => new Set(checkins.filter((c) => c.memberId === ME).map((c) => toISODate(new Date(c.ts)))), [checkins])
  const cal = useMemo(() => {
    const t = parseDate(T)
    const first = new Date(t.getFullYear(), t.getMonth(), 1)
    const lead = (first.getDay() + 6) % 7 // Monday-first
    const len = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate()
    const cells: (string | null)[] = Array.from({ length: lead }, () => null)
    for (let d = 1; d <= len; d++) cells.push(toISODate(new Date(t.getFullYear(), t.getMonth(), d)))
    return { cells, name: MON[t.getMonth()]!, count: cells.filter((c) => c && days.has(c)).length }
  }, [T, days])

  const weekly = useMemo(() => {
    const out = []
    for (let i = 5; i >= 0; i--) {
      const end = addDays(T, -i * 7)
      const start = addDays(end, -6)
      const vol = workouts.filter((w) => w.date >= start && w.date <= end).reduce((a, w) => a + w.sets.reduce((b, s) => b + s.kg * s.reps, 0), 0)
      out.push({ label: fmtDate(start), vol: Math.round(vol / 100) / 10 })
    }
    return out
  }, [workouts, T])

  if (!me) return <p className="mt-10 text-mute">Member not found.</p>
  const start = weights[0]?.kg ?? 0
  const now = weights[weights.length - 1]?.kg ?? start
  const lost = Math.round((start - now) * 10) / 10
  const toGo = Math.round((now - GOAL_KG) * 10) / 10
  const pctDone = start > GOAL_KG ? Math.min(1, Math.max(0, (start - now) / (start - GOAL_KG))) : 0
  const b = bmi(now, me.heightCm)
  const band = bmiBand(b)
  // scale 15..35 for the BMI bar
  const pos = (v: number) => `${((Math.min(35, Math.max(15, v)) - 15) / 20) * 100}%`

  const save = () => {
    const v = Number(kg)
    if (!Number.isFinite(v) || v < 30 || v > 250) {
      setErr('Enter a weight between 30 and 250 kg.')
      return
    }
    setErr('')
    logWeight(me.id, Math.round(v * 10) / 10)
    setKg('')
    toast({ title: `Saved ${v} kg`, body: v < now ? `Down ${Math.round((now - v) * 10) / 10} kg since your last weigh-in.` : 'Your trainer can see your trend.', tone: 'ok' })
  }

  const yMin = Math.floor(Math.min(GOAL_KG, ...weights.map((w) => w.kg)) - 1)
  const yMax = Math.ceil(Math.max(...weights.map((w) => w.kg), GOAL_KG) + 1)

  return (
    <div>
      <p className="text-mute mt-2">Fat loss goal · {GOAL_KG} kg</p>
      <h1 className="display text-[56px] mt-0.5 text-steel">{lost >= 0 ? '−' : '+'}{Math.abs(lost)} kg</h1>
      <p className="text-sm text-mute">since {weights[0] ? fmtDate(weights[0].date) : 'you joined'}</p>

      <div className="mt-5 flex justify-between gap-4">
        <Stat value={start} unit="kg" label="Start" />
        <Stat value={now} unit="kg" label="Now" tone="steel" />
        <Stat value={toGo > 0 ? toGo : 0} unit="kg" label="To goal" />
      </div>
      <div className="mt-3 h-2 rounded-full bg-raised overflow-hidden" role="progressbar" aria-valuenow={Math.round(pctDone * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to goal">
        <div className="h-full bg-steel" style={{ width: `${pctDone * 100}%` }} />
      </div>
      <p className="text-xs text-mute mt-1.5">{Math.round(pctDone * 100)}% of the way to {GOAL_KG} kg</p>

      <Block title="Weight">
        <div className="h-[190px] -ml-3">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chart} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={24} />
              <YAxis {...axisProps} domain={[yMin, yMax]} width={34} />
              <Tooltip {...tooltipProps} formatter={(v) => [`${v} kg`, 'Weight']} />
              <ReferenceLine y={GOAL_KG} stroke="var(--color-go)" strokeDasharray="4 4" label={{ value: 'Goal', fill: 'var(--color-go)', fontSize: 11, position: 'insideBottomRight' }} />
              <Line type="monotone" dataKey="kg" stroke="var(--color-crest)" strokeWidth={2.5} dot={{ r: 2.5, fill: 'var(--color-crest)' }} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); save() }}>
          <label htmlFor="kg-today" className="sr-only">Today's weight in kg</label>
          <Input id="kg-today" inputMode="decimal" type="number" step="0.1" min={30} max={250} placeholder={`Today’s weight, e.g. ${now}`} value={kg} onChange={(e) => setKg(e.target.value)} aria-invalid={!!err} />
          <Button type="submit" variant="brand" className="shrink-0">Save</Button>
        </form>
        {err && <p className="text-xs text-crest-hi mt-1.5">{err}</p>}
      </Block>

      <Block title="BMI" aside={`${me.heightCm} cm`}>
        <div className="flex items-baseline gap-3">
          <p className="num text-[34px] leading-none">{b}</p>
          <p className={cx('text-sm font-semibold', { go: 'text-go', warn: 'text-warn', crest: 'text-crest-hi', steel: 'text-steel' }[band.tone])}>{band.label}</p>
        </div>
        <div className="relative mt-3">
          <div className="flex h-2 rounded-full overflow-hidden" aria-hidden="true">
            <span className="bg-steel/60" style={{ width: pos(18.5) }} />
            <span className="bg-go/70" style={{ width: `calc(${pos(23)} - ${pos(18.5)})` }} />
            <span className="bg-warn/70" style={{ width: `calc(${pos(27.5)} - ${pos(23)})` }} />
            <span className="bg-crest/70 flex-1" />
          </div>
          <span className="absolute -top-1 h-4 w-1 rounded-[2px] bg-ink" style={{ left: `calc(${pos(b)} - 2px)` }} aria-hidden="true" />
        </div>
        <div className="relative h-4 mt-1 text-[11px] text-mute" aria-hidden="true">
          {[18.5, 23, 27.5].map((v) => <span key={v} className="absolute -translate-x-1/2" style={{ left: pos(v) }}>{v}</span>)}
        </div>
        <p className="text-xs text-mute mt-1">Uses Asian-Indian cut-offs (healthy 18.5–22.9).</p>
      </Block>

      <Block title={`${cal.name} attendance`} aside={`${cal.count} sessions`}>
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="text-[11px] text-mute">{d}</span>)}
          {cal.cells.map((d, i) =>
            d ? (
              <span
                key={d}
                className={cx(
                  'aspect-square rounded-[2px] grid place-items-center text-xs num',
                  days.has(d) ? 'bg-steel text-base' : d > T ? 'bg-panel text-mute/40' : 'bg-raised text-mute',
                  d === T && 'ring-1 ring-ink',
                )}
                aria-label={`${fmtDate(d)}${days.has(d) ? ', trained' : ''}`}
              >
                {Number(d.slice(8))}
              </span>
            ) : (
              <span key={`b${i}`} />
            ),
          )}
        </div>
      </Block>

      <Block title="Training volume" aside="tonnes per week">
        <div className="h-[160px] -ml-3">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekly} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="label" {...axisProps} interval={0} tick={{ fill: 'var(--color-mute)', fontSize: 10 }} />
              <YAxis {...axisProps} width={34} />
              <Tooltip {...tooltipProps} cursor={{ fill: 'var(--color-raised)' }} formatter={(v) => [`${v} t`, 'Volume']} />
              <Bar dataKey="vol" fill="var(--color-crest)" radius={[3, 3, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="text-xs text-mute mt-1">Weight × reps of every logged set. Rising volume while weight drops means you are keeping muscle.</p>
      </Block>
    </div>
  )
}
