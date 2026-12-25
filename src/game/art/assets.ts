// Lazy asset loader for hand-painted graphic novel WebP illustrations in public/art/.
// Safe in headless Vitest (no top-level Image creation) and works over both http:// and file://.

export type ArtKey =
  | 'titleHero'
  | 'district0'
  | 'counterFrame'
  | 'portraitArc'
  | 'portraitScavenger'

const paths: Partial<Record<ArtKey, string>> = {
  titleHero: './art/title/hero.webp',
  district0: './art/regions/district-01.webp',
  counterFrame: './art/counter/frame.webp',
}

type Entry = {
  img: HTMLImageElement
  ok: boolean
  failed: boolean
  listeners: (() => void)[]
}

const cache = new Map<ArtKey, Entry>()

export function getArt(key: ArtKey, onReady?: () => void): HTMLImageElement | null {
  const src = paths[key]
  if (!src || typeof window === 'undefined' || typeof Image === 'undefined') return null
  let entry = cache.get(key)
  if (!entry) {
    const img = new Image()
    entry = { img, ok: false, failed: false, listeners: [] }
    cache.set(key, entry)
    img.onload = () => {
      entry!.ok = img.naturalWidth > 0
      const cbs = entry!.listeners.splice(0)
      for (const cb of cbs) cb()
    }
    img.onerror = () => {
      entry!.failed = true
      entry!.listeners.length = 0
    }
    try {
      img.src = new URL(src, document.baseURI).href
    } catch {
      img.src = src
    }
  }
  if (entry.ok) return entry.img
  if (!entry.failed && onReady) entry.listeners.push(onReady)
  return null
}

export function preloadCounterArt() {
  getArt('district0')
  getArt('counterFrame')
}
