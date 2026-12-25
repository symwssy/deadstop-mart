import { it, expect, vi } from 'vitest'
import {
  createGame,
  openShop,
  earlyClose,
  shutter,
  tick,
  advance,
  cargo,
  relocate,
} from '../game/engine'
import {
  airDrop,
  callAid,
  axes,
  depth,
  track,
  rowOf,
  service,
  place,
  validField,
  covers,
} from '../game/field'
import { combat } from '../game/combat'
import { save, load } from '../game/storage'
function prep() {
  const g = createGame(134)
  openShop(g)
  earlyClose(g)
  g.cash = 1000
  g.cores = 1
  g.milestones = 2
  g.day = 3
  return g
}
function night(g: ReturnType<typeof prep>) {
  shutter(g)
  tick(g, 1)
  g.wave = []
}
function zombie(r: number, col: number, kind = 0) {
  return {
    id: r,
    x: axes[r],
    lane: axes[r],
    y: depth(col) + 10,
    hp: 200,
    attack: 0,
    kind,
    flash: 0,
  }
}
it('布防购买、非法摆放、移动、全额退款及开战锁定', () => {
  const g = prep()
  expect(place(g, 40, 4)).toBe(false)
  expect(place(g, 0, 4)).toBe(true)
  expect(place(g, 0, 1)).toBe(false)
  expect(place(g, 1, 4)).toBe(false)
  expect(place(g, 39, 4, 0)).toBe(true)
  expect([g.cores, g.cash]).toEqual([0, 900])
  service(g, 39, true)
  expect([g.cores, g.cash]).toEqual([1, 1000])
  place(g, 7, 5)
  night(g)
  expect(place(g, 8, 0)).toBe(false)
  expect(service(g, 7, true)).toBe(false)
})
it('五排预告与出兵一致，机枪阵地无需技能即可守夜', () => {
  const g = prep()
  for (let i = 0; i < 5; i++) place(g, 8 * i, 0)
  shutter(g)
  tick(g, 1)
  const seen = new Set<number>()
  for (let i = 0; i < g.wave.length; i++) seen.add(track(g, i))
  expect(seen.size).toBe(5)
  tick(g, g.duration)
  expect(g.wall).toBe(180)
  expect(g.todayKills).toBe(g.wave.length)
  advance(g)
  expect(g.field).toHaveLength(5)
})
it('路障先吸收伤害，损坏跨夜保留，可维修与拆解', () => {
  const g = prep()
  place(g, 20, 6)
  night(g)
  const z = zombie(2, 4, 2)
  g.enemies = [z]
  combat(g, 0.1)
  expect(g.field[0].hp).toBe(298)
  expect(g.wall).toBe(180)
  g.enemies = []
  tick(g, g.duration)
  advance(g)
  openShop(g)
  earlyClose(g)
  expect(g.field[0].hp).toBe(298)
  expect(service(g, 20, false)).toBe(true)
  expect(g.field[0].hp).toBe(320)
  const cash = g.cash,
    scrap = g.scrap
  service(g, 20, true)
  expect(g.cash).toBe(cash)
  expect(g.scrap).toBeGreaterThan(scrap)
})
it('铁丝网减速，地雷一次引爆并波及邻排', () => {
  const g = prep()
  place(g, 0, 7)
  place(g, 16, 8)
  night(g)
  g.enemies = [zombie(0, 0), zombie(2, 0), zombie(3, 0)]
  combat(g, 0.1)
  expect(g.enemies[0].y).toBeGreaterThan(depth(0) + 8)
  expect(g.enemies[2].hp).toBe(45)
  expect(g.field).toHaveLength(1)
})
it('射程、燃油消耗与近身自爆', () => {
  const g = prep()
  expect(covers(0, 0, 1, 1)).toBe(false)
  expect(covers(2, 0, 1, 1)).toBe(true)
  g.supplies[0] = 1
  place(g, 0, 3)
  night(g)
  g.enemies = [zombie(0, 0, 4)]
  combat(g, 0.1)
  expect(g.supplies[0]).toBe(0)
  expect(g.field[0].fuel).toBe(11)
  expect(g.field[0].hp).toBe(52)
})
it('空投和异能支援每夜一次，存档保留阵地与技能状态', () => {
  const g = prep()
  g.boon = 'shroud'
  place(g, 1, 0)
  night(g)
  expect(airDrop(g)).toBe(true)
  expect(airDrop(g)).toBe(false)
  expect(callAid(g)).toBe(true)
  expect(callAid(g)).toBe(false)
  const z = zombie(2, 6)
  g.enemies = [z]
  combat(g, 0.2)
  expect(z.y).toBe(depth(6) + 10)
  expect(rowOf(z.lane)).toBe(2)
  let raw = ''
  vi.stubGlobal('localStorage', {
    setItem: (_: string, data: string) => {
      raw = data
    },
    getItem: () => raw,
  })
  try {
    save(g)
    expect(load()).toMatchObject({ field: g.field, air: true, aidUsed: true })
  } finally {
    vi.unstubAllGlobals()
  }
  expect(validField([...g.field, ...g.field])).toBe(false)
})
it('迁徙选择携带武器，挤占货舱，固定设施折算废料', () => {
  const g = prep()
  place(g, 1, 1)
  place(g, 7, 5)
  g.stock.fill(20)
  const pack = cargo(g, [1, 7])
  expect(pack.carried).toHaveLength(1)
  expect(pack.stock.reduce((a, b) => a + b)).toBe(40)
  expect(pack.salvage).toBe(6)
  expect(relocate(g, 0, true, [1])).toBe(true)
  expect(g.field).toHaveLength(1)
  expect(g.field[0].fresh).toBe(false)
})
