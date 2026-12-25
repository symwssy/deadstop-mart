import type { Game, Sound, Point } from './types'
import { goods } from './config'
export function random(g: Game) {
  g.seed = (Math.imul(g.seed, 1664525) + 1013904223) >>> 0
  return g.seed / 4294967296
}
export function sample(g: Game, values: number[], n: number) {
  const a = [...values],
    out: number[] = []
  while (out.length < n && a.length) out.push(...a.splice(Math.floor(random(g) * a.length), 1))
  return out
}
export const capacity = (g: Game) => (g.perks.includes(0) ? 28 : 20)
export const wallMax = (g: Game) => (g.perks.includes(1) ? 288 : 180)
export const luxury = (g: Game) => g.rep >= 25 || g.level >= 2
export const bonus = (g: Game) => Math.round(g.target * 0.2)
export const rush = (g: Game) => [1, 3, 2, 0, 3, 0][g.event]
export const unitCost = (g: Game, i: number) =>
  goods[i].cost + (rush(g) === i ? [2, 0, 4, 1, 3, -1][g.event] : 0)
export function cheapest(g: Game) {
  return Math.min(...g.stock.map((_, i) => (i === 4 && !luxury(g) ? Infinity : unitCost(g, i))))
}
export function price(g: Game, i: number) {
  return Math.round(
    goods[i].price *
      (g.venue === 4 ? 1.35 : 1) *
      (i === 2 && g.venue === 2 ? 1.45 : 1) *
      (i === 4 && g.venue === 5 ? 1.3 : 1) *
      (g.showcase === i ? 1.1 : 1) *
      (i === rush(g) ? [1.25, 1.1, 1.18, 1.12, 1.15, 1][g.event] : 1) *
      (g.perks.includes(0) ? 1.2 : 1),
  )
}
export const active = (g: Game) => trading(g) || g.phase === 'night'
export function sound(g: Game, s: Sound) {
  if (g.sounds.length < 12) g.sounds.push(s)
}
export function fx(g: Game, x: number, y: number, label: string, color = '#ffdc72', to?: Point) {
  g.effects.push({
    x,
    y,
    label,
    color,
    life: to?.x !== undefined ? 0.12 : 1,
    to: to && { x: to.x, y: to.y },
  })
}
export const trading = (g: Game) =>
  g.phase === 'stocking' || g.phase === 'day' || g.phase === 'prep'
