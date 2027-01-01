/** Indian rupee formatting: ₹1,23,456 */
export function inr(n: number): string {
  return '₹' + Math.round(n).toLocaleString('en-IN')
}

/** Compact: ₹1.2L, ₹45k */
export function inrShort(n: number): string {
  if (n >= 100000) return `₹${(n / 100000).toFixed(n >= 1000000 ? 0 : 1)}L`
  if (n >= 1000) return `₹${Math.round(n / 1000)}k`
  return inr(n)
}

export function pct(n: number, digits = 0): string {
  return `${(n * 100).toFixed(digits)}%`
}

export function bmi(kg: number, cm: number): number {
  const m = cm / 100
  return Math.round((kg / (m * m)) * 10) / 10
}

export function bmiBand(v: number): { label: string; tone: 'go' | 'warn' | 'crest' | 'steel' } {
  if (v < 18.5) return { label: 'Underweight', tone: 'steel' }
  if (v < 23) return { label: 'Healthy', tone: 'go' } // Asian-Indian cut-offs
  if (v < 27.5) return { label: 'Overweight', tone: 'warn' }
  return { label: 'Well above healthy', tone: 'crest' }
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')
}

export function maskPhone(p: string): string {
  const d = p.replace(/\D/g, '')
  return d.length >= 10 ? `+91 ${d.slice(-10, -5)} ${d.slice(-5)}` : p
}

export function fill(tpl: string, vars: Record<string, string | number>): string {
  return tpl.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`))
}

export const uid = (p = 'id') => `${p}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`
