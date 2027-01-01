/** Read a theme colour (from theme.css) at runtime, for charts and canvas. */
const cache = new Map<string, string>()
export function tok(name: string): string {
  if (typeof window === 'undefined') return '#888'
  const hit = cache.get(name)
  if (hit) return hit
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim() || '#888'
  cache.set(name, v)
  return v
}
