import { describe, it, expect, vi } from 'vitest'
import { createGame, wholesale, shutter, tick, forecast, advance, queueDay } from '../game/engine'
import { combat } from '../game/combat'
import { deploy, route, laneOf, patchLane, prepare, mount } from '../game/plan'
import { unitCost, price } from '../game/rules'
import { load } from '../game/storage'
import { wallY } from '../game/config'
function prep() {
  const g = createGame(52)
  g.phase = 'prep'
  g.queue = []
  g.traffic = g.slots
  g.turret = 1
  return g
}
function raid() {
  const g = prep()
  shutter(g)
  tick(g, 1)
  g.wave = []
  return g
}
function foe(x: number, kind = 0) {
  return { x, y: wallY + 15, kind, attack: 0, lane: x, hp: 145, flash: 0, id: x }
}
describe('清晨市场与三路布防', () => {
  it('行情同时改变进价、售价与购买倾向', () => {
    const count = [0, 0]
    for (let seed = 1; seed <= 500; seed++) {
      const g = createGame(seed)
      for (const [j, event] of [0, 5].entries()) {
        const copy = { ...g, event }
        queueDay(copy)
        count[j] += copy.queue.filter((e) => e.kind === 'buyer' && e.items[0][0] === 1).length
      }
    }
    expect(count[0]).toBeGreaterThan(count[1])
    const g = createGame(1)
    g.event = 0
    expect([unitCost(g, 1), price(g, 1)]).toEqual([10, 19])
    expect(wholesale(g, [0, 1, 0, 0, 0], [1, 6])).toBe(false)
    expect(wholesale(g, [0, 1, 0, 0, 0], [1, 1])).toBe(true)
    expect(g.cash).toBe(174)
    expect(wholesale(g, [0, 0, 0, 0, 0], [1, 0])).toBe(false)
  })
  it('支援一次扣款，叠加恩惠，次日清空', () => {
    const g = prep()
    g.store = 80
    g.supplies = [1, 1]
    g.boon = 'ember'
    g.strike = 'emp'
    for (let i = 0; i < 5; i++) {
      expect(prepare(g, i)).toBe(true)
      expect(prepare(g, i)).toBe(false)
    }
    expect(g.stock.slice(0, 3)).toEqual([7, 8, 4])
    expect(g.supplies).toEqual([0, 0])
    expect(g.store).toBe(110)
    shutter(g)
    tick(g, 1)
    expect([g.shield, g.burn, g.empTimer]).toEqual([25, 14, 3])
    g.wave = []
    tick(g, g.duration)
    advance(g)
    expect(g.support.some(Boolean)).toBe(false)
  })
  it('黄昏预报对应实际每一只的路线', () => {
    const g = prep()
    g.heat = 70
    g.strike = 'runners'
    const wave = forecast(g)
    shutter(g)
    tick(g, 1)
    g.turret = 0
    expect(g.wave).toEqual(wave)
    for (let i = 0; i < wave.length; i++) {
      g.elapsed = g.duration
      combat(g, 0)
      expect(laneOf(g.enemies.pop()!.lane)).toBe(route(g, i))
    }
  })
  it('同路炮位错开，入夜锁阵，跨路优先穿甲', () => {
    const g = prep()
    g.turret = 2
    deploy(g, 0, 'positions', 0)
    expect(mount(g, 0)).not.toBe(mount(g, 1))
    deploy(g, 0, 'weapons', 1)
    deploy(g, 0, 'priorities', 1)
    shutter(g)
    tick(g, 1)
    g.wave = []
    g.turret = 1
    expect(deploy(g, 0, 'positions', 1)).toBe(false)
    const a = foe(250),
      b = foe(650, 2)
    g.enemies = [a, b]
    combat(g, 0)
    expect(a.hp).toBe(145)
    expect(b.hp).toBe(40)
  })
  it('霰弹溅射，节弹对远处行尸使用备用火力', () => {
    const g = raid()
    g.weapons[0] = 2
    g.priorities[0] = 5
    const a = foe(455),
      b = foe(458)
    a.y = b.y = 500
    g.enemies = [a, b]
    combat(g, 0)
    expect(g.stock[3]).toBe(12)
    expect(a.hp).toBeLessThan(145)
    expect(b.hp).toBeLessThan(145)
  })
  it.each([0, 1, 2])('独立受损、失守惩罚和定向修补 %i', (l) => {
    const g = raid()
    g.turret = 0
    g.fronts[l] = 6
    g.wall = 126
    const z = foe(250 + 200 * l)
    g.enemies = [z]
    combat(g, 0)
    expect(g.fronts[l]).toBe(0)
    expect(g.wall).toBe(120)
    z.attack = 0
    combat(g, 0)
    expect(g.stock[3]).toBe(l === 0 ? 11 : 12)
    expect(g.cash).toBe(l === 1 ? 234 : 240)
    expect(g.acidJam > 0).toBe(l === 2)
    g.phase = 'prep'
    expect(patchLane(g, l)).toBe(true)
    expect(g.fronts[l]).toBe(32)
    expect(g.wall).toBe(152)
  })
  it('旧 v2 存档拆分耐久，不丢失余数', () => {
    const state = {
      ...createGame(1),
      wall: 131,
      fronts: undefined,
      positions: undefined,
      priorities: undefined,
      weapons: undefined,
      supplies: undefined,
      support: undefined,
    }
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ version: 2, state }) })
    try {
      expect(load()?.fronts).toEqual([43, 44, 44])
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
