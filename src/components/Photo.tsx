import { gym } from '../config/gym.config'
import { Crest } from './Logo'
import { cx } from './ui'

/** Gym photo slot: the real photo from the config, or a quiet branded panel (crest watermark) if none is set. */
export function Photo({ k, className, imgClassName, sizes }: { k: string; className?: string; imgClassName?: string; sizes?: string }) {
  const img = gym.images[k]
  if (img?.src) {
    return (
      <div className={cx('relative overflow-hidden bg-raised', className)}>
        <img src={img.src} alt={img.alt} loading="lazy" decoding="async" sizes={sizes} className={cx('absolute inset-0 size-full object-cover', imgClassName)} />
      </div>
    )
  }
  return (
    <div aria-hidden="true" className={cx('relative overflow-hidden bg-panel steel-tex grid place-items-center', className)}>
      <Crest size={64} className="opacity-25" />
    </div>
  )
}
