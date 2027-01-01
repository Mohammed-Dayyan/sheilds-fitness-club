import { gym } from '../config/gym.config'
import { cx } from './ui'

/**
 * Crest mark. If the real logo file is set in gym.config (brand.logo), it is used.
 * Otherwise an interim crest is drawn: red-and-white shield, crossed swords behind, "S" monogram.
 * REPLACE: their real lion-head crest goes in /public/brand/logo.png.
 */
export function Crest({ size = 40, className, glow = false }: { size?: number; className?: string; glow?: boolean }) {
  if (gym.brand.logo) {
    return <img src={gym.brand.logo} alt="" aria-hidden="true" width={size} height={size} decoding="async" className={cx('shrink-0 select-none object-contain', className)} draggable={false} />
  }
  return (
    <svg
      width={size}
      height={size * 1.1}
      viewBox="0 0 100 110"
      aria-hidden="true"
      className={cx('shrink-0', className)}
      style={glow ? { filter: 'drop-shadow(0 0 10px rgba(255,50,64,.55)) drop-shadow(0 0 28px rgba(255,40,55,.3))' } : undefined}
    >
      {/* crossed swords */}
      <g stroke="var(--color-steel)" strokeWidth="3.2" strokeLinecap="square">
        <line x1="8" y1="8" x2="92" y2="96" />
        <line x1="92" y1="8" x2="8" y2="96" />
      </g>
      <g fill="var(--color-steel)">
        <rect x="2" y="2" width="12" height="4" transform="rotate(45 8 4)" />
        <rect x="86" y="2" width="12" height="4" transform="rotate(-45 92 4)" />
      </g>
      {/* shield: white field, red half */}
      <path d="M20 16 H80 V58 C80 80 64 94 50 102 C36 94 20 80 20 58 Z" fill="#F4F1EB" />
      <path d="M50 16 H80 V58 C80 80 64 94 50 102 Z" fill="var(--color-crest)" />
      <path d="M20 16 H80 V58 C80 80 64 94 50 102 C36 94 20 80 20 58 Z" fill="none" stroke="#0A0909" strokeWidth="3" />
      {/* monogram */}
      <text x="50" y="72" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="50" fill="#0A0909" stroke="#F4F1EB" strokeWidth="1.2" paintOrder="stroke">S</text>
    </svg>
  )
}

export function Logo({ sub = true, size = 34 }: { sub?: boolean; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Crest size={size} />
      <span className="leading-none">
        <span className="display block text-[21px] tracking-[0.04em]">Shield&rsquo;s</span>
        {sub && <span className="label block !text-[10px] text-mute mt-1">Fitness Club · {gym.area}</span>}
      </span>
    </span>
  )
}
