import { afterEach, expect, it, vi } from 'vitest'
import { advance, createGame, deal, openShop, tick, cheapest, relocate } from '../game/engine'
import { save, load } from '../game/storage'
import { wallY } from '../game/config'
function empty() {
  const g = createGame(11)
  g.cash = 0
  g.stock.fill(0)
  g.supplies = [2, 2]
  return g
}
function next(g: ReturnType<typeof empty>) {
  g.phase = 'summary'
  g.queue = []
  advance(g)
}
function storage() {
  let data = ''
  vi.stubGlobal('localStorage', {
    setItem: (_: string, value: string) => {
      data = value
    },
    getItem: () => data,
  })
}
afterEach(() => vi.unstubAllGlobals())
it('清晨连续三天才清算，存档和刷新不重复计数', () => {
  storage()
  let g = empty()
  for (const day of [1, 2, 3]) {
    next(g)
    save(g)
    g = load()!
    expect(g.dryDays).toBe(day)
    expect(g.phase).toBe(day === 3 ? 'defeat' : 'stocking')
  }
  expect(g.defeatCause).toBe('bankrupt')
  expect(g.queue).toHaveLength(0)
  expect(openShop(g)).toBe(false)
})
it('恰好够买最低价商品或恢复任一可售库存即解除危机', () => {
  const g = empty()
  next(g)
  next(g)
  g.cash = cheapest({ ...g, event: 0 })
  next(g)
  expect(g.dryDays).toBe(0)
  g.cash = 0
  next(g)
  g.stock[3] = 1
  next(g)
  expect(g.dryDays).toBe(0)
  expect(cheapest({ ...g, event: 0 })).toBe(10)
  expect(cheapest({ ...g, event: 1 })).toBe(8)
})
it('紧急迁徙跨天后仍可触发清算', () => {
  const g = empty()
  next(g)
  next(g)
  expect(relocate(g, 0, true)).toBe(true)
  expect(g.defeatCause).toBe('bankrupt')
})
it('每次完成接待只计一次，收购和拒绝不计入满足求购', () => {
  const g = createGame(22)
  openShop(g)
  const buyer = g.queue.find((e) => e.kind === 'buyer')!
  const seller = g.queue.find((e) => e.kind === 'seller')!
  g.queue = [buyer, seller, { ...buyer, id: 999 }]
  expect(deal(g, buyer.id, 'accept')).toBe(true)
  expect(deal(g, buyer.id, 'accept')).toBe(false)
  deal(g, seller.id, 'accept')
  deal(g, 999, 'refuse')
  expect([g.visits, g.helped]).toEqual([3, 1])
})
it('两种护盾叠加可读档，夜袭失败记录最后失守的防区', () => {
  storage()
  const g = createGame(12)
  g.phase = 'night'
  g.queue = []
  g.duration = 20
  g.fronts = [0, 60, 60]
  g.wall = 120
  g.store = 1
  g.barrier = true
  g.support[0] = true
  g.shield = 85
  save(g)
  expect(load()?.shield).toBe(85)
  g.shield = 0
  g.enemies = [{ id: 99, kind: 0, x: 250, lane: 250, y: wallY + 15, attack: 0, hp: 42, flash: 0 }]
  tick(g, 0.1)
  save(g)
  expect(load()).toMatchObject({ phase: 'defeat', defeatCause: 'horde', breach: 1 })
})
