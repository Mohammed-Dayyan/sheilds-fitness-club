import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, ChevronRight } from 'lucide-react'
import { useStore } from '../lib/store'
import { memberStatus, STATUS_LABEL, daysSinceVisit, type MemberStatus } from '../lib/selectors'
import { fmtDate, relDays } from '../lib/date'
import { maskPhone } from '../lib/format'
import { Avatar, DemoNote, Empty, Input, Panel, Segmented, Tag } from '../components/ui'
import { PageHead } from './AdminLayout'
import { Chip, usePlanName, useStaffName } from './manage/shared'
import type { Goal } from '../lib/types'

const TONE: Record<MemberStatus, 'go' | 'warn' | 'crest' | 'steel' | 'mute'> = { active: 'go', expiring: 'warn', expired: 'crest', 'at-risk': 'steel', frozen: 'mute' }
const GOAL_LABEL: Record<Goal, string> = { loss: 'Weight loss', gain: 'Weight gain', strength: 'Strength', classes: 'Group classes' }

export default function Members() {
  const members = useStore((s) => s.members)
  const planName = usePlanName()
  const staffName = useStaffName()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<MemberStatus | 'all'>('all')
  const [goal, setGoal] = useState<Goal | 'all'>('all')

  const withStatus = useMemo(() => members.map((m) => ({ m, st: memberStatus(m) })), [members])
  const counts = useMemo(() => {
    const c: Record<MemberStatus, number> = { active: 0, expiring: 0, expired: 0, 'at-risk': 0, frozen: 0 }
    withStatus.forEach(({ st }) => c[st]++)
    return c
  }, [withStatus])

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const digits = q.replace(/\D/g, '')
    return withStatus
      .filter(({ m, st }) => (status === 'all' || st === status) && (goal === 'all' || m.goal === goal))
      .filter(({ m }) => !needle || m.name.toLowerCase().includes(needle) || (digits.length >= 3 && m.phone.includes(digits)))
      .sort((a, b) => a.m.endDate.localeCompare(b.m.endDate))
  }, [withStatus, q, status, goal])

  return (
    <>
      <PageHead title="Members" sub={<>{members.length} members on the books. Tap anyone to renew, check in, message or assign a trainer. <DemoNote /></>} />

      <div className="flex flex-col gap-3 mb-4">
        <label htmlFor="m-search" className="relative block max-w-[420px]">
          <span className="sr-only">Search members</span>
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <Input id="m-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or phone" className="pl-10" />
        </label>
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          <Chip active={status === 'all'} onClick={() => setStatus('all')} count={members.length}>All</Chip>
          {(Object.keys(STATUS_LABEL) as MemberStatus[]).map((k) => (
            <Chip key={k} active={status === k} onClick={() => setStatus(k)} count={counts[k]}>{STATUS_LABEL[k]}</Chip>
          ))}
        </div>
        <div className="overflow-x-auto">
          <Segmented
            label="Goal"
            value={goal}
            onChange={setGoal}
            options={[{ value: 'all', label: 'Any goal' }, { value: 'loss', label: 'Loss' }, { value: 'gain', label: 'Gain' }, { value: 'strength', label: 'Strength' }]}
          />
        </div>
      </div>

      <Panel>
        <div className="hidden md:grid grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1.1fr)_20px] gap-3 px-5 py-3 text-xs font-semibold text-mute border-b border-line">
          <span>Member</span><span>Plan</span><span>Ends</span><span>Last visit</span><span>Trainer</span><span>Status</span><span />
        </div>
        {rows.length === 0 && <Empty title="No members match" body="Try a different name, number or filter." />}
        <ul>
          {rows.slice(0, 200).map(({ m, st }) => {
            const gap = daysSinceVisit(m)
            return (
              <li key={m.id} className="border-b border-line last:border-0">
                <Link
                  to={`/admin/members/${m.id}`}
                  className="grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1.1fr)_20px] gap-x-3 gap-y-1 items-center px-4 md:px-5 py-3 min-h-[60px] hover:bg-raised/50 transition-colors duration-150"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Avatar name={m.name} />
                    <span className="min-w-0">
                      <span className="block font-semibold truncate">{m.name}</span>
                      <span className="block text-xs text-mute truncate">{maskPhone(m.phone)} · {GOAL_LABEL[m.goal]}</span>
                    </span>
                  </span>
                  <span className="md:hidden justify-self-end"><Tag tone={TONE[st]}>{STATUS_LABEL[st]}</Tag></span>
                  <span className="text-sm col-span-2 md:col-span-1 text-mute md:text-ink pl-12 md:pl-0">
                    {planName(m.planId)}
                    <span className="md:hidden"> · ends {fmtDate(m.endDate)} ({relDays(m.endDate)}) · seen {gap === 0 ? 'today' : `${gap}d ago`}</span>
                  </span>
                  <span className="hidden md:block text-sm">
                    {fmtDate(m.endDate)} <span className={st === 'expired' ? 'text-crest-hi' : st === 'expiring' ? 'text-warn' : 'text-mute'}>· {relDays(m.endDate)}</span>
                  </span>
                  <span className={`hidden md:block text-sm ${gap >= 10 ? 'text-steel' : 'text-mute'}`}>{gap === 0 ? 'Today' : gap === 1 ? 'Yesterday' : `${gap} days ago`}</span>
                  <span className="hidden md:block text-sm text-mute truncate">{m.trainerId ? staffName(m.trainerId) : 'No PT'}</span>
                  <span className="hidden md:block"><Tag tone={TONE[st]}>{STATUS_LABEL[st]}</Tag></span>
                  <ChevronRight size={18} className="hidden md:block text-mute" />
                </Link>
              </li>
            )
          })}
        </ul>
      </Panel>
    </>
  )
}
