import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')
export { cx }

type BtnVariant = 'primary' | 'brand' | 'ghost' | 'quiet' | 'danger'
const variants: Record<BtnVariant, string> = {
  // crest = the ONE main action on a screen
  primary: 'bg-crest text-white hover:bg-[#E52B39] active:bg-crest-deep',
  brand: 'bg-ink text-base hover:bg-white active:bg-steel',
  ghost: 'border border-line text-ink hover:border-mute hover:bg-raised',
  quiet: 'text-mute hover:text-ink hover:bg-raised',
  danger: 'border border-crest/50 text-crest-hi hover:bg-crest/10',
}

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' | 'lg' }>(
  function Button({ variant = 'ghost', size = 'md', className, ...p }, ref) {
    return (
      <button
        ref={ref}
        {...p}
        className={cx(
          'inline-flex items-center justify-center gap-2 rounded-[2px] font-bold tracking-[0.01em] transition-[background,border,color,transform] duration-150 ease-[var(--ease-snap)] active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none select-none',
          size === 'sm' && 'h-9 px-3 text-sm',
          size === 'md' && 'h-11 px-4 text-[15px]',
          size === 'lg' && 'h-13 px-6 text-base',
          variants[variant],
          className,
        )}
      />
    )
  },
)

type Tone = 'go' | 'warn' | 'crest' | 'steel' | 'mute'
const tones: Record<Tone, string> = {
  go: 'text-go bg-go/10 border-go/25',
  warn: 'text-warn bg-warn/10 border-warn/25',
  crest: 'text-crest-hi bg-crest/10 border-crest/30',
  steel: 'text-steel bg-steel/10 border-steel/25',
  mute: 'text-mute bg-raised border-line',
}
export function Tag({ tone = 'mute', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-[2px] border px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap', tones[tone], className)}>{children}</span>
}

export function Dot({ tone }: { tone: Tone }) {
  const c = { go: 'bg-go', warn: 'bg-warn', crest: 'bg-crest', steel: 'bg-steel', mute: 'bg-mute' }[tone]
  return <span className={cx('inline-block size-2 rounded-full shrink-0', c)} />
}

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: string; children: ReactNode; htmlFor: string }) {
  return (
    <label htmlFor={htmlFor} className="block">
      <span className="block text-sm font-semibold mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-xs text-mute mt-1">{hint}</span>}
    </label>
  )
}

const inputCls = 'w-full h-11 rounded-[2px] bg-raised border border-line px-3 text-ink placeholder:text-mute/70 hover:border-mute/50 focus:border-steel focus:outline-none transition-colors duration-150'
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...p }, ref) {
  return <input ref={ref} {...p} className={cx(inputCls, className)} />
})
export function Select({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...p} className={cx(inputCls, 'appearance-none bg-[length:16px] bg-no-repeat bg-[right_12px_center] pr-9', className)} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23A6AAB2' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }} />
}

export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-[2px] border border-line bg-panel p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx('h-9 px-3 rounded-[3px] text-sm font-semibold transition-colors duration-150', value === o.value ? 'bg-ink text-base' : 'text-mute hover:text-ink')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={onChange} className={cx('relative h-6 w-11 rounded-full transition-colors duration-150 shrink-0', on ? 'bg-go' : 'bg-line')}>
      <span className={cx('absolute left-0 top-0.5 size-5 rounded-full bg-ink transition-transform duration-150 ease-[var(--ease-snap)]', on ? 'translate-x-[22px]' : 'translate-x-[2px]')} />
    </button>
  )
}

export function Panel({ children, className, title, action, sub }: { children: ReactNode; className?: string; title?: ReactNode; action?: ReactNode; sub?: ReactNode }) {
  return (
    <section className={cx('rounded-[4px] bg-panel border border-line', className)}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 px-4 pt-4 pb-2 sm:px-5">
          <div>
            {title && <h2 className="font-semibold text-[17px] leading-tight">{title}</h2>}
            {sub && <p className="text-sm text-mute mt-0.5">{sub}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

export function Avatar({ name, size = 36, tone = 'mute' }: { name: string; size?: number; tone?: 'mute' | 'steel' }) {
  const ini = name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('')
  return (
    <span className={cx('inline-grid place-items-center rounded-full font-semibold shrink-0', tone === 'steel' ? 'bg-steel/15 text-steel' : 'bg-raised text-mute')} style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {ini}
    </span>
  )
}

export function DemoNote({ children = 'Demo data', className }: { children?: ReactNode; className?: string }) {
  return <span className={cx('text-xs text-mute', className)}>{children}</span>
}

export function Empty({ title, body }: { title: string; body?: string }) {
  return (
    <div className="px-5 py-10 text-center">
      <p className="font-semibold">{title}</p>
      {body && <p className="text-sm text-mute mt-1">{body}</p>}
    </div>
  )
}
