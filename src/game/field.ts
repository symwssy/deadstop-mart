import { wallY } from './config'
import { route } from './plan'
import { canBuildAt, weaponUnlocked } from './regions'
import { capacity, sound } from './rules'
import type { Game, Unit } from './types'

export const arsenal = [
  { name: '机枪塔', cost: 80, hp: 85, range: 6, info: '同排连射 · 每次 1 发' },
  { name: '狙击塔', cost: 180, hp: 65, range: 8, info: '全排穿甲 · 优先自爆、重装' },
  { name: '霰弹塔', cost: 120, hp: 95, range: 3, info: '前方三排散射 · 每次 1 发' },
  { name: '喷火器', cost: 150, hp: 100, range: 3, info: '同排灼烧 · 每罐燃油喷射 12 次' },
  { name: '电弧线圈', cost: 100, hp: 80, range: 3, info: '周围三格连击三敌 · 免弹药' },
  { name: '木路障', cost: 25, hp: 105, range: 0, info: '拦截近战，保护后排' },
  { name: '钢路障', cost: 75, hp: 320, range: 0, info: '高耐久，抵挡重装冲击' },
  { name: '铁丝网', cost: 35, hp: 80, range: 0, info: '经过时减速 60% 并受伤，持续磨损' },
  { name: '地雷', cost: 40, hp: 1, range: 1, info: '接触引爆，周围九格 155 伤害，一次性' },
  { name: '重型迫击炮', cost: 210, hp: 90, range: 8, info: '越障高抛轰炸 · 3×3 范围爆破 · 耗 2 弹' },
  { name: '低温减速塔', cost: 160, hp: 85, range: 4, info: '周围 4 格液氮寒雾 · 击退减速 · 免弹药' },
]
export const isWeapon = (kind: number) => kind < 5 || kind >= 9
export const needsCore = (kind: number) => kind === 4 || kind === 10
export const row = (cell: number) => Math.floor(cell / 8)
export const axes = [200, 300, 450, 600, 700]
export const rowOf = (x: number) => (x < 250 ? 0 : x < 350 ? 1 : x < 550 ? 2 : x < 650 ? 3 : 4)
export const track = (g: Game, i: number) => {
  const l = route(g, i)
  if (g.venue === 5) return l + 1
  const offset = (Math.floor(i / 3) + g.day) % 2
  return l === 1 ? 2 : l === 0 ? offset : 3 + offset
}
export const depth = (cell: number) => wallY + 26 + (cell % 8) * 22
export const salvage = (u: Unit) =>
  Math.floor((arsenal[u.kind].cost * 0.25 * u.hp) / arsenal[u.kind].hp)
export const fixCost = (u: Unit) => Math.ceil((arsenal[u.kind].hp - u.hp) / 8)
const validCell = (n: number) => Number.isInteger(n) && n >= 0 && n < 40
export function validField(list: Unit[]) {
  return (
    list.length <= 40 &&
    list.every(
      (u) =>
        u &&
        validCell(u.cell) &&
        Number.isInteger(u.kind) &&
        arsenal[u.kind] &&
        typeof u.fresh === 'boolean' &&
        Number.isFinite(u.hp) &&
        u.hp > 0 &&
        u.hp <= arsenal[u.kind].hp &&
        Number.isFinite(u.cd) &&
        u.cd >= 0 &&
        Number.isInteger(u.fuel) &&
        u.fuel >= 0 &&
        u.fuel <= 12,
    ) &&
    new Set(list.map((u) => u.cell)).size === list.length
  )
}
export function canBuild(g: Game, cell: number) {
  return validCell(cell) && canBuildAt(g.venue, cell) && !g.field.some((u) => u.cell === cell)
}
export function place(g: Game, cell: number, kind: number, source?: number) {
  const item = arsenal[kind]
  if (g.phase !== 'prep' || !canBuild(g, cell) || !Number.isInteger(kind) || !item) return false
  if (source !== undefined) {
    const u = g.field.find((u) => u.cell === source && u.kind === kind)
    if (!u) return false
    u.cell = cell
  } else {
    if (!weaponUnlocked(g, kind) || g.cash < item.cost || (needsCore(kind) && !g.cores)) return false
    g.cash -= item.cost
    if (needsCore(kind)) g.cores--
    g.field.push({ cell, kind, hp: item.hp, cd: 0, fresh: true, fuel: 0 })
  }
  sound(g, 'click')
  return true
}
export function service(g: Game, cell: number, remove: boolean) {
  const u = g.field.find((u) => u.cell === cell)
  if (!u || g.phase !== 'prep') return false
  if (remove) {
    if (u.fresh) {
      g.cash += arsenal[u.kind].cost
      if (needsCore(u.kind)) g.cores++
    } else g.scrap += salvage(u)
    g.field.splice(g.field.indexOf(u), 1)
  } else {
    const cost = fixCost(u)
    if (!cost || g.scrap < cost) return false
    g.scrap -= cost
    u.hp = arsenal[u.kind].hp
  }
  sound(g, 'trade')
  return true
}
export function covers(kind: number, cell: number, r: number, col: number) {
  const d = col - (cell % 8),
    side = Math.abs(row(cell) - r)
  if (kind === 4 || kind === 8 || kind === 10) return Math.max(Math.abs(d), side) <= arsenal[kind].range
  if (kind === 9) return d >= 1 && d <= arsenal[kind].range && side <= 2
  return d >= 0 && d <= arsenal[kind].range && side <= (kind === 2 ? 1 : 0)
}
export function airDrop(g: Game) {
  if (g.phase !== 'night' || g.air || g.cash < 55 || g.stock[3] >= capacity(g)) return false
  g.cash -= 55
  g.air = true
  g.stock[3] = Math.min(g.stock[3] + 8, capacity(g))
  sound(g, 'trade')
  return true
}

export const aidNames = { overcharge: '雷弧清障', ember: '烈焰增援', shroud: '念力禁锢' }
export function callAid(g: Game) {
  if (g.phase !== 'night' || g.aidUsed || !g.boon) return false
  g.aidUsed = true
  if (g.boon === 'overcharge') {
    g.empTimer = g.acidJam = 0
    g.aidTime = 5
  }
  if (g.boon === 'ember') g.burn += 5
  if (g.boon === 'shroud') g.aidTime = 4
  sound(g, g.boon === 'ember' ? 'fire' : 'electric')
  return true
}
