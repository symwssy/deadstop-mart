import type { Game } from './types'
import { wallMax, sound } from './rules'
export const lanes = ['仓库', '正门', '配电室']
export const centers = [250, 450, 650]
export const modes = ['就近', '重装', '酸液', '疾行', '残血', '节弹']
export const guns = ['机枪', '穿甲', '霰弹']
export const initialPlan = () => ({
  fronts: [60, 60, 60],
  positions: [1, 0, 2],
  priorities: [0, 0, 0],
  weapons: [0, 0, 0],
  supplies: [0, 0],
  support: Array<boolean>(5).fill(false),
})
export function splitWall(n: number) {
  const a = Math.floor(n / 3)
  return [a, a + Number(n % 3 > 0), a + Number(n % 3 === 2)]
}
export function repair(g: Game, amount: number, target?: number) {
  if (g.fronts.reduce((a, b) => a + b, 0) !== g.wall) g.fronts = splitWall(g.wall)
  for (let i = 0; i < amount; i++) {
    const l = target ?? g.fronts.indexOf(Math.min(...g.fronts))
    if (g.fronts[l] >= wallMax(g) / 3) break
    g.fronts[l]++
    g.wall++
  }
}
export function deploy(
  g: Game,
  i: number,
  key: 'positions' | 'priorities' | 'weapons',
  value: number,
) {
  if (
    g.phase !== 'prep' ||
    !Number.isInteger(i) ||
    i < 0 ||
    i >= g.turret ||
    !Number.isInteger(value) ||
    value < 0 ||
    value >= (key === 'priorities' ? modes.length : 3)
  )
    return false
  g[key][i] = value
  return true
}
export function mount(g: Game, i: number) {
  const l = g.positions[i],
    same = g.positions
      .slice(0, g.turret)
      .map((v, j) => (v === l ? j : -1))
      .filter((j) => j >= 0)
  return centers[l] + (same.indexOf(i) - (same.length - 1) / 2) * 48
}
export const laneOf = (x: number) => (x < 350 ? 0 : x < 550 ? 1 : 2)
export function route(g: Game, i: number) {
  const block = Math.floor(i / 3)
  return (g.day + g.venue + block * 2 + (i % 3) + (block % 4 === 2 && i % 3 === 2 ? 1 : 0)) % 3
}
export const kits = [
  '口粮 ×3 · 巡逻护盾 +25',
  '净水 ×2 · 射速 +20%',
  '药品 ×2 · 店体 +30',
  '燃油 ×1 · 开局火墙 +6秒',
  '零件 ×1 · 抗干扰 50%',
]
export function prepare(g: Game, i: number) {
  if (
    g.phase !== 'prep' ||
    !Number.isInteger(i) ||
    !kits[i] ||
    g.support[i] ||
    (i === 2 && g.store >= 120)
  )
    return false
  const bag = i < 3 ? g.stock : g.supplies,
    k = i < 3 ? i : i - 3,
    n = [3, 2, 2, 1, 1][i]
  if (bag[k] < n) return false
  bag[k] -= n
  g.support[i] = true
  if (i === 2) g.store = Math.min(120, g.store + 30)
  sound(g, 'trade')
  return true
}
export function patchLane(g: Game, l: number) {
  if (g.phase !== 'prep' || !lanes[l] || g.scrap < 6 || g.fronts[l] >= wallMax(g) / 3) return false
  g.scrap -= 6
  repair(g, 32, l)
  return true
}
