/** Deterministic QR-style entry pass drawn from the member id. Visual only: the live app would encode a signed, expiring token. */
export function EntryPass({ seed, size = 120 }: { seed: string; size?: number }) {
  const N = 21
  let h = 2166136261
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  const rand = () => {
    h ^= h << 13
    h ^= h >>> 17
    h ^= h << 5
    return ((h >>> 0) % 1000) / 1000
  }
  const inFinder = (x: number, y: number) =>
    (x < 8 && y < 8) || (x >= N - 8 && y < 8) || (x < 8 && y >= N - 8)
  const cells: string[] = []
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (inFinder(x, y)) continue
      if (rand() < 0.48) cells.push(`M${x} ${y}h1v1h-1z`)
    }
  }
  const finder = (ox: number, oy: number) => (
    <g key={`${ox}-${oy}`}>
      <rect x={ox} y={oy} width={7} height={7} fill="#0A0909" />
      <rect x={ox + 1} y={oy + 1} width={5} height={5} fill="var(--color-ink)" />
      <rect x={ox + 2} y={oy + 2} width={3} height={3} fill="#0A0909" />
    </g>
  )
  return (
    <svg width={size} height={size} viewBox={`-1 -1 ${N + 2} ${N + 2}`} role="img" aria-label="Entry pass code" shapeRendering="crispEdges" className="rounded-md bg-ink">
      <path d={cells.join('')} fill="#0A0909" />
      {finder(0, 0)}
      {finder(N - 7, 0)}
      {finder(0, N - 7)}
    </svg>
  )
}
