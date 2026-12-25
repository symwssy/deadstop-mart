import type { Game } from './types'
import { fortressRenderer } from './fortressRenderer'
import { counterRenderer, drawShutter, type CounterUi, type PropId } from './counterRenderer'
export { hitProp, type CounterUi, type PropId } from './counterRenderer'

export function renderer(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!
  const fortress = fortressRenderer(canvas)
  return (g: Game, t: number, hovered: PropId | null = null, ui?: CounterUi) => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      d = Math.min(3, window.devicePixelRatio || 1)
    if (!w || !h) return
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
      canvas.width = Math.round(w * d)
      canvas.height = Math.round(h * d)
    }
    c.save()
    c.setTransform(d, 0, 0, d, 0, 0)
    const closing = g.phase === 'shutter',
      progress = closing ? g.elapsed / g.duration : 0
    if (g.phase === 'stocking' || g.phase === 'day') counterRenderer(c, g, t, w, h, hovered, ui)
    else fortress(g, t)
    c.restore()
    if (closing) {
      c.save()
      c.setTransform(d, 0, 0, d, 0, 0)
      drawShutter(c, w, h, progress)
      c.restore()
    }
  }
}
