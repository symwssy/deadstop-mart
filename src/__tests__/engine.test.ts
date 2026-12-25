import { afterEach, describe, expect, it, vi } from 'vitest'
import { shutterSeconds, wallY, zombies } from '../game/config'
import {
  canOrder,
  current,
  blocked,
  earlyClose,
  openShop,
  shutter,
  queueDay,
  wholesale,
  advance,
  bonus,
  build,
  capacity,
  cargo,
  createGame,
  deal,
  endless,
  forecast,
  growth,
  luxury,
  price,
  prepWarnings,
  relocate,
  skill,
  tick,
  tier,
  tonight,
  upgrade,
  wallMax,
} from '../game/engine'
import { makeEsper, preview, grudge } from '../game/espers'
import type { Game, EsperId, Encounter } from '../game/types'
import { load, reset, save } from '../game/storage'

function raid() {
  const g = createGame(23)
  openShop(g)
  earlyClose(g)
  shutter(g)
  tick(g, 1)
  g.wave = []
  return g
}
function decide() {
  const g = raid()
  g.revenue = g.target
  tick(g, g.duration)
  return g
}
function enemy(g: Game, kind = 0, y = 450) {
  const z = { kind, x: 450, lane: 450, y, id: ++g.id, hp: zombies[kind].hp, attack: 0, flash: 0 }
  g.enemies.push(z)
  return z
}

function visit(g: Game, id: EsperId) {
  const e = makeEsper(g, id, '易怒')
  g.phase = 'day'
  g.queue = [e]
  g.slots = 1
  g.traffic = 0
  return e
}
describe('柜台经营', () => {
  it('清晨进货起步、白天静止、种子可复现、六客中首日第三或第四位为冷静异能者', () => {
    for (let seed = 0; seed < 64; seed++) {
      const g = createGame(seed)
      expect(g.phase).toBe('stocking')
      expect(canOrder(g)).toBe(true)
      expect(current(g)).toBeUndefined()
      tick(g, 400)
      expect(g).toEqual(createGame(seed))
      expect(g.queue.filter((e) => e.kind === 'buyer')).toHaveLength(4)
      expect(g.queue.filter((e) => e.kind === 'seller')).toHaveLength(1)
      const i = g.queue.findIndex((e) => e.kind === 'esper')
      expect([2, 3]).toContain(i)
      expect(g.queue[i]).toMatchObject({ mood: '冷静', cores: 1 })
      expect(openShop(g)).toBe(true)
      expect(g.phase).toBe('day')
      expect(canOrder(g)).toBe(false)
      for (const e of [...g.queue]) expect(deal(g, e.id, 'refuse')).toBe(true)
      expect(g.phase).toBe('prep')
      expect(g.traffic).toBe(6)
    }
  })
  it('模拟一万次首日：清晨根据广播选品进货后开门营业，核对设计目标', () => {
    let revenue = 0,
      goals = 0
    for (let i = 0; i < 10000; i++) {
      const g = createGame(i * 173)
      // Morning stocking before opening based on today's broadcast
      const cart = [4, g.event === 0 ? 8 : 4, g.event === 2 ? 4 : 2, 2, 0]
      wholesale(g, cart)
      for (const e of [...g.queue]) {
        if (!deal(g, e.id, 'accept')) deal(g, e.id, 'refuse')
      }
      revenue += g.revenue
      if (g.revenue >= g.target) goals++
    }
    expect(revenue / 10000).toBeGreaterThanOrEqual(400)
    expect(revenue / 10000).toBeLessThanOrEqual(520)
    expect(goals).toBeGreaterThanOrEqual(6500)
    expect(goals).toBeLessThanOrEqual(9000)
  })
  it('广播多两买家，黑市多一卖家且收购享 85 折，场地和事件调价', () => {
    const a = createGame(2),
      b = createGame(2)
    b.perks = [2]
    queueDay(a)
    queueDay(b)
    expect(b.queue.filter((e) => e.kind === 'seller')).toHaveLength(2)
    const g = createGame(2)
    g.perks = [2, 3]
    queueDay(g)
    expect(g.queue.filter((e) => e.kind === 'seller')).toHaveLength(2)
    expect(g.slots).toBe(9)
    g.venue = 2
    g.event = 0
    expect(price(g, 2)).toBe(64)
    expect(price(g, 1)).toBe(19)
  })
  it('清晨进货整单校验，进货或直接开门后立即关闭当日进货，次日清晨恢复', () => {
    const g = createGame(1)
    for (const cart of [
      [2, 11, 0, 0, 0],
      [0, 0, 0, 0, 1],
      [0, -1, 0, 0, 0],
      [0, 0, 12, 0, 0],
      [1],
      [0, 0, 0.1, 0, 0],
    ])
      expect(wholesale(g, cart)).toBe(false)
    expect(g).toEqual(createGame(1))
    expect(wholesale(g, [1, 2, 3, 4, 0])).toBe(true)
    expect(g.phase).toBe('day')
    expect(canOrder(g)).toBe(false)
    expect(g.stock).toEqual([11, 12, 9, 16, 0])
    expect(g.cash).toBe(62)
    expect(g.revenue).toBe(0)
    expect(wholesale(g, [1, 0, 0, 0, 0])).toBe(false)
    earlyClose(g)
    expect(wholesale(g, [1, 0, 0, 0, 0])).toBe(false)
    shutter(g)
    tick(g, 1)
    g.wave = []
    tick(g, g.duration)
    advance(g)
    expect(g.phase).toBe('stocking')
    expect(canOrder(g)).toBe(true)
    expect(wholesale(g, [1, 0, 0, 0, 0])).toBe(true)
    expect(g.phase).toBe('day')
  })
  it('异能者无法逃单，营业中、黄昏与夜晚均不可再进货', () => {
    const g = createGame(7),
      e = visit(g, 'arc'),
      cart = [1, 0, 0, 0, 0]
    expect([earlyClose(g), relocate(g, 0, true), wholesale(g, cart)]).toEqual([false, false, false])
    deal(g, e.id, 'appease')
    expect(g.phase).toBe('prep')
    expect(wholesale(g, cart)).toBe(false)
    expect(wholesale(raid(), cart)).toBe(false)
  })
  it.each(['seller', 'buyer'] as const)('%s 直接成交与拒绝（无议价）', (kind) => {
    const e: Encounter = {
      id: 12,
      kind,
      role: '求生者',
      line: '',
      name: '陈',
      items: [[0, 5]],
      price: 100,
      rep: 4,
    }
    const g1 = createGame(1)
    openShop(g1)
    g1.event = 0
    g1.queue = [e]
    expect(deal(g1, 12, 'accept')).toBe(true)
    expect(deal(g1, 12, 'accept')).toBe(false)
    expect(g1.phase).toBe('prep')
    const sold = kind === 'buyer'
    expect(g1.cash).toBe(sold ? 340 : 140)
    expect(g1.stock[0]).toBe(sold ? 5 : 15)
    expect(g1.revenue).toBe(sold ? 100 : 0)
    expect(g1.rep).toBe(9)

    const g2 = createGame(1)
    openShop(g2)
    g2.event = 0
    g2.queue = [e]
    expect(deal(g2, 12, 'refuse')).toBe(true)
    expect(g2.cash).toBe(240)
    expect(g2.stock[0]).toBe(10)
    expect(g2.revenue).toBe(0)
  })
  it('卖家满架拒绝无扣款，废料不占货架', () => {
    const g = createGame(5),
      e = g.queue.find((e) => e.kind === 'seller')!
    openShop(g)
    g.queue = [e]
    e.items = [[0, 11]]
    e.price = 40
    expect(deal(g, e.id, 'accept')).toBe(false)
    e.items = [[5, 20]]
    expect(deal(g, e.id, 'accept')).toBe(true)
    expect([g.scrap, g.cash, g.total]).toEqual([75, 200, 0])
  })
})
describe('异能者、街区记忆与防线', () => {
  it.each(['arc', 'fire', 'guide'] as const)('%s 满足获恩惠、回访、安抚及拒绝后果与预报一致', (id) => {
    const g = createGame(3),
      e = visit(g, id),
      before = g.stock.slice()
    const expectedBoon = id === 'arc' ? 'overcharge' : id === 'fire' ? 'ember' : 'shroud'
    expect(preview(g, e)).toMatchObject({ chance: 100, risk: 60, boon: expectedBoon })
    expect(deal(g, e.id, 'accept')).toBe(true)
    expect(g.cores).toBe(1)
    expect(g.boon).toBe(expectedBoon)
    for (const [i, n] of e.items) expect(g.stock[i]).toBe(before[i] - n)
    expect(g.revenue).toBe(e.price)
    g.day++
    const friend = visit(g, id)
    expect(friend.price).toBe(e.price + 15)
    expect(friend.line).toContain('上回')
    const cash = g.cash
    deal(g, friend.id, 'appease')
    expect(g.cash).toBe(cash - 35)
    expect(g.strike).toBeNull()
    g.boon = null
    const bad = visit(g, id)
    g.seed = 1
    const strike = preview(g, bad).strike,
      wave = forecast({ ...g, traffic: g.traffic + 1 })
    deal(g, bad.id, 'refuse')
    expect(g.strike).toBe(strike)
    if (id === 'arc') expect([g.heat, g.wall]).toEqual([8, 165])
    if (id === 'fire') expect([g.wall, g.scorched, g.shake]).toEqual([150, true, 0.52])
    if (id === 'guide') expect(forecast(g)).toEqual([1, 1, 1, 1, ...wave])
    const actual = forecast(g)
    shutter(g)
    tick(g, 1)
    expect(g.wave).toEqual(actual)
  })
  it('三大异能恩惠在夜战中生效：过载充能、余烬火墙、念力迷障', () => {
    // 1. overcharge: +35% turret dmg (50 * 1.35 = 67.5) & 0.53s cd
    const gArc = raid()
    gArc.boon = 'overcharge'
    gArc.turret = 1
    const zArc = enemy(gArc, 2)
    tick(gArc, 0.1)
    expect(zArc.hp).toBeCloseTo(145 - 67.5)
    tick(gArc, 0.55)
    expect(zArc.hp).toBeCloseTo(145 - 135)

    // 2. ember: starts night with 8s burning wall
    const gFire = createGame(9)
    openShop(gFire)
    earlyClose(gFire)
    gFire.boon = 'ember'
    shutter(gFire)
    tick(gFire, 1)
    expect(gFire.burn).toBe(8)
    gFire.wave = []
    const zFire = enemy(gFire, 0, wallY + 80)
    tick(gFire, 1)
    expect(zFire.hp).toBeLessThan(zombies[0].hp)

    // 3. shroud: reduces wave count by ~30% and slows zombies by 25%
    const gBase = createGame(12)
    openShop(gBase)
    earlyClose(gBase)
    gBase.heat = 60
    const normalWave = forecast(gBase).length
    gBase.boon = 'shroud'
    const shroudWave = forecast(gBase).length
    expect(shroudWave).toBeLessThan(normalWave)
    expect(shroudWave).toBe(Math.max(1, Math.round(normalWave * 0.7)))

    const gFast = raid(),
      gSlow = raid()
    gSlow.boon = 'shroud'
    const z1 = enemy(gFast, 0, 500),
      z2 = enemy(gSlow, 0, 500)
    tick(gFast, 1)
    tick(gSlow, 1)
    expect(500 - z2.y).toBeCloseTo((500 - z1.y) * 0.75, 1)
  })
  it('两次未掉落后组合订单保底两核', () => {
    const g = createGame(2)
    for (let n = 0; n < 3; n++) {
      g.day++
      g.seed = 1600
      const e = visit(g, 'arc')
      if (n === 2) {
        g.stock[3] = 10
        e.cores = 2
      }
      expect(preview(g, e).chance).toBe(n === 2 ? 100 : 70)
      deal(g, e.id, 'accept')
      expect(g.misses).toBe((n + 1) % 3)
    }
    expect(g.cores).toBe(2)
  })
  it('拒绝后三次回访增加 15 个百分点，满足可提前化解，玻璃下限 5%', () => {
    const g = createGame(1),
      e = visit(g, 'arc')
    g.seed = 1600
    deal(g, e.id, 'refuse')
    expect(g.strike).toBeNull()
    for (const day of [2, 3, 4, 5]) {
      g.day = day
      expect(grudge(g, 'arc')).toBe(5 - day)
      expect(preview(g, e).risk).toBe(day === 5 ? 60 : 75)
    }
    g.day = 3
    g.cores = 1
    visit(g, 'arc')
    expect(build(g, 8)).toBe(true)
    expect(preview(g, e).risk).toBe(60)
    deal(g, g.queue[0].id, 'accept')
    expect(grudge(g, 'arc')).toBe(0)
    expect(preview(g, makeEsper(g, 'arc', '冷静')).risk).toBe(5)
  })
  it('EMP 6 秒不会被 0.48 秒酸液缩短', () => {
    const g = createGame(5),
      e = visit(g, 'arc')
    build(g, 2)
    expect(preview(g, e).strike).toBe('emp')
    g.seed = 1
    deal(g, e.id, 'refuse')
    shutter(g)
    tick(g, 1)
    expect(g.empTimer).toBe(6)
    g.wave = []
    enemy(g, 3, wallY + 97)
    tick(g, 0.1)
    expect(g.acidJam).toBeGreaterThan(0)
    expect(g.empTimer).toBeCloseTo(5.9)
    tick(g, 5.8)
    expect(g.stock[3]).toBe(12)
    tick(g, 0.2)
    expect(g.stock[3]).toBe(11)
  })
  it('线圈最多三目标且不耗弹药，2.5 秒重新充能', () => {
    const g = raid()
    g.coil = true
    for (let i = 0; i < 4; i++) enemy(g, 2)
    tick(g, 0.02)
    expect(g.enemies.map((z) => z.hp)).toEqual([123, 123, 123, 145])
    expect(g.effects.filter((e) => e.label === 'arc')).toHaveLength(3)
    tick(g, 2.4)
    expect(g.enemies[0].hp).toBe(123)
    tick(g, 0.2)
    expect(g.enemies[0].hp).toBe(101)
    expect(g.stock[3]).toBe(12)
  })
  it('护盾优先并溢出到防线，下夜恢复', () => {
    const g = createGame(4)
    expect(build(g, 7)).toBe(false)
    g.cores = 2
    expect(build(g, 7)).toBe(true)
    for (let i = 0; i < 2; i++) {
      openShop(g)
      earlyClose(g)
      shutter(g)
      tick(g, 1)
      g.wave = []
      expect(g.shield).toBe(60)
      for (let j = 0; j < 3; j++) enemy(g, 2, wallY + 15)
      tick(g, 0.1)
      expect(g.shield).toBe(0)
      expect(g.wall).toBe(174 - i * 6)
      g.enemies = []
      tick(g, g.duration - 0.1)
      advance(g)
    }
  })
  it('扩建保留科技与仇恨，迁徙只携带玻璃和余核，拆解返半价', () => {
    const g = createGame(1)
    g.scrap = 100
    g.cores = 6
    for (const i of [6, 7, 8]) expect(build(g, i)).toBe(true)
    expect([g.scrap, g.cores]).toEqual([20, 2])
    g.memory.arc = { last: 'refuse', grudgeUntil: 4, goodwill: false }
    g.phase = 'decision'
    g.choices = [2]
    upgrade(g, 2)
    expect(grudge(g, 'arc')).toBe(3)
    expect(g.coil && g.barrier && g.glass).toBe(true)
    expect(relocate(g, 1, true)).toBe(true)
    expect([g.scrap, g.cores, g.coil, g.barrier, g.glass, g.memory, g.heat]).toEqual([
      50,
      2,
      false,
      false,
      true,
      {},
      0,
    ])
  })
})
describe('热度与转场', () => {
  it('各等级边界精确，驻留加速，客流和广播增热，雾天减半', () => {
    expect([0, 24.9, 25, 49, 50, 79, 80, 114, 115].map(tier)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5])
    const g = createGame(3)
    g.event = 5
    expect(growth(g)).toBe(16)
    g.stay++
    expect(growth(g)).toBe(20)
    g.traffic = 10
    expect(growth(g)).toBeGreaterThan(20)
    const n = growth(g)
    g.perks = [3]
    expect(growth(g)).toBeCloseTo(n * 1.2)
    g.event = 3
    expect(growth(g)).toBeCloseTo(n * 0.6)
  })
  it('预报与实战一致，未达标进入日结，下日保留进度和热度', () => {
    const g = createGame(6)
    g.target = 9000
    openShop(g)
    earlyClose(g)
    const heat = tonight(g),
      wave = forecast(g)
    expect(shutter(g)).toBe(true)
    tick(g, shutterSeconds - 0.01)
    expect(g.phase).toBe('shutter')
    expect([skill(g, 'e'), build(g, 2), relocate(g, 1, true)]).toEqual([false, false, false])
    expect(g.spawned).toBe(0)
    tick(g, 0.01)
    expect(g.elapsed).toBe(0)
    expect(g.phase).toBe('night')
    expect(g.wave).toEqual(wave)
    expect(g.heat).toBeCloseTo(heat)
    const sales = g.revenue
    g.wave = []
    tick(g, g.duration)
    expect(g.phase).toBe('summary')
    advance(g)
    expect(g.stay).toBe(2)
    expect(g.revenue).toBe(sales)
    expect(tonight(g)).toBeGreaterThan(heat)
  })
  it('场地改变早期出怪，异动增加数量', () => {
    const g = createGame(7)
    g.event = 5
    expect(new Set(forecast(g))).toEqual(new Set([0]))
    g.venue = 1
    expect(forecast(g)).toContain(1)
    g.venue = 2
    expect(forecast(g)).toContain(3)
    g.venue = 3
    expect(forecast(g)).toContain(2)
    g.venue = 4
    expect(new Set(forecast(g)).size).toBe(4)
    const n = forecast(g).length
    g.event = 4
    expect(forecast(g).length).toBeGreaterThan(n)
  })
  it('扩建保留热度，增加目标和奖金，三级封顶', () => {
    const g = decide(),
      heat = g.heat,
      cash = g.cash + bonus(g)
    g.choices = [0, 1, 2]
    expect(upgrade(g, 0)).toBe(true)
    expect(g.cash).toBe(cash)
    expect(g.level).toBe(2)
    expect(capacity(g)).toBe(28)
    expect(g.target).toBe(703)
    expect(g.revenue).toBe(0)
    expect(g.heat).toBe(heat)
    expect(g.stay).toBe(2)
    g.phase = 'decision'
    g.choices = [1]
    expect(upgrade(g, 1)).toBe(true)
    expect(g.turret).toBe(1)
    expect(wallMax(g)).toBe(288)
    g.phase = 'decision'
    g.choices = [3]
    expect(upgrade(g, 3)).toBe(false)
  })
  it('高价优先装车，低价半价折现，固定设施返还废料', () => {
    const g = decide()
    g.stock = [20, 20, 20, 20, 20]
    g.gun = 2
    g.invested = 57
    g.turret = g.wire = 1
    g.rep = 48
    const c = cargo(g)
    expect(c.stock).toEqual([0, 0, 20, 5, 20])
    expect(c.refund).toBe(330)
    const cash = g.cash,
      scrap = g.scrap
    expect(relocate(g, 1)).toBe(true)
    expect(g.cash).toBe(cash + 330)
    expect(g.scrap).toBe(scrap + 28)
    expect([g.level, g.stay, g.turret, g.wire, g.gun, g.rep, g.moves]).toEqual([1, 1, 0, 0, 2, 48, 1])
    expect(g.heat).toBe(0)
    expect(g.target).toBe(680)
  })
  it('紧急撤离损失 30% 现金和超载库存，不能跳过里程碑', () => {
    const g = raid()
    g.stock = [20, 20, 20, 20, 20]
    expect(relocate(g, 0, true)).toBe(true)
    expect(g.cash).toBe(168)
    expect(g.venue).not.toBe(0)
    expect(g.phase).toBe('stocking')
    expect(g.stock.reduce((a, b) => a + b)).toBe(45)
    expect(relocate(decide(), 1, true)).toBe(false)
  })
})
describe('夜战与结局', () => {
  it('实际连续清晨进货、接待、迎战与迁徙完成四里程碑', () => {
    const g = createGame(7)
    for (let i = 0; i < 20 && g.phase === 'stocking'; i++) {
      build(g, 6)
      build(g, 2)
      let funds = g.cash
      const cart = [0, 0, 0, 0, 0]
      for (const j of [3, 2, 0, 1, 4]) {
        const unit = [10, 8, 24, 20, 35][j]
        if (j === 4 && !luxury(g)) continue
        const targetStock = [14, 14, 10, 16, 4][j]
        const qty = Math.max(
          0,
          Math.min(targetStock - g.stock[j], capacity(g) - g.stock[j], Math.floor(funds / unit)),
        )
        cart[j] = qty
        funds -= qty * unit
      }
      if (!wholesale(g, cart)) openShop(g)
      expect(g.phase).toBe('day')
      for (const e of [...g.queue]) {
        deal(
          g,
          e.id,
          blocked(g, e, 'accept')
            ? e.kind === 'esper' && g.cash >= 35
              ? 'appease'
              : 'refuse'
            : 'accept',
        )
      }
      expect(g.phase).toBe('prep')
      build(g, 6)
      build(g, 0)
      build(g, 1)
      build(g, 4)
      build(g, 7)
      build(g, 3)
      shutter(g)
      tick(g, 1)
      for (let step = 0; step < 270 && String(g.phase) === 'night'; step++) {
        if (g.wall < 85) skill(g, 'q')
        if (g.enemies.length > 6) skill(g, 'e')
        tick(g, 0.1)
      }
      if (String(g.phase) === 'decision') relocate(g, g.destinations[0])
      advance(g)
    }
    expect(g.phase).toBe('victory')
    expect(g.milestones).toBe(4)
    expect(g.moves).toBe(3)
    expect(g.total).toBeGreaterThanOrEqual(3230)
  })
  it('驻留时复装工坊每晚补充 6 发，撤离不带走场地加成', () => {
    const g = raid()
    g.perks = [4]
    g.stock[3] = 3
    g.revenue = g.target
    tick(g, g.duration)
    expect(g.stock[3]).toBe(9)
    relocate(g, g.destinations[0])
    expect(g.perks).toEqual([])
  })
  it('入夜前防线预警检查无火力、防线受损、弹尽与异能报复', () => {
    const g = createGame(3)
    expect(prepWarnings(g)).toEqual(['尚未架设自动炮台或电弧线圈，今晚将缺少自动火力'])
    expect(build(g, 2)).toBe(true)
    expect(prepWarnings(g)).toEqual([])
    g.wall = 120
    g.stock[3] = 0
    g.strike = 'emp'
    expect(prepWarnings(g)).toHaveLength(3)
  })
  it('炮台消耗同一库存并受火控升级加成，备用模式仍可攻击，铁丝网减速并灼伤', () => {
    const g = raid()
    g.stock[3] = 1
    g.turret = 1
    const z = enemy(g, 2)
    tick(g, 0.1)
    expect(g.stock[3]).toBe(0)
    expect(z.hp).toBe(95)
    tick(g, 0.8)
    expect(z.hp).toBe(79)
    g.gun = 2
    g.stock[3] = 1
    tick(g, 0.8)
    expect(z.hp).toBe(4)
    g.turret = 0
    g.wire = 2
    z.y = 400
    tick(g, 1)
    expect(z.y).toBeGreaterThan(366)
    expect(z.hp).toBeLessThanOrEqual(0)
    expect(g.enemies).toHaveLength(0)
  })
  it('加固、燃烧瓶消耗资源并进入冷却，火焰持续伤害', () => {
    const g = raid()
    g.wall = 10
    expect(skill(g, 'q')).toBe(true)
    expect(g.wall).toBe(100)
    expect(g.scrap).toBe(40)
    expect(skill(g, 'q')).toBe(false)
    enemy(g)
    expect(skill(g, 'e')).toBe(true)
    expect(g.cash).toBe(200)
    tick(g, 1.5)
    expect(g.kills).toBe(1)
    expect(skill(g, 'e')).toBe(false)
    tick(g, 11)
    expect(skill(g, 'e')).toBe(true)
  })
  it('酸液在远距离干扰炮台，防线先破，随后掠夺现金并摧毁店体', () => {
    const g = raid()
    g.wall = 1
    g.store = 8
    enemy(g, 3, wallY + 97)
    tick(g, 0.1)
    expect(g.acidJam).toBeGreaterThan(0)
    expect(g.wall).toBe(0)
    expect(g.store).toBe(8)
    tick(g, 2.1)
    expect(g.cash).toBe(234)
    expect(g.phase).toBe('defeat')
  })
  it.each([
    [3, 0],
    [3, 4],
  ])('四次里程碑获胜，允许继续无尽模式 (%i,%i)', (milestones, venue) => {
    const g = raid()
    g.milestones = milestones
    g.venue = venue
    g.revenue = g.target
    tick(g, g.duration)
    expect(g.phase).toBe('victory')
    endless(g)
    expect(g.phase).toBe('decision')
    expect(g.endless).toBe(true)
    expect(relocate(g, g.destinations[0])).toBe(true)
    expect(g.phase).toBe('stocking')
  })
})
describe('本地存档', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('可恢复随机序列与战斗状态，忽略错误版本及损坏数据', () => {
    let value = ''
    vi.stubGlobal('localStorage', {
      getItem: () => value,
      setItem: (_: string, v: string) => (value = v),
      removeItem: () => (value = ''),
    })
    const g = raid()
    enemy(g, 2)
    expect(save(g)).toBe(true)
    const copy = load()!
    tick(copy, 0.5)
    tick(g, 0.5)
    expect(copy.enemies).toEqual(g.enemies)
    expect(copy.seed).toEqual(g.seed)
    value = '{"version":0}'
    expect(load()).toBeNull()
    value = '!'
    expect(load()).toBeNull()
    reset()
    expect(load()).toBeNull()
  })

  it.each(['day', 'night'] as const)('v1 %s 备份、迁移、校正库存并持久化 v2', (phase) => {
    const g = phase === 'night' ? raid() : createGame(17)
    if (phase === 'day') openShop(g)
    if (phase === 'night') {
      enemy(g)
      tick(g, 0.2)
    }
    const legacy = JSON.stringify({
      version: 1,
      state: {
        ...g,
        cash: -20,
        scrap: -1,
        rep: 153,
        stock: [-10, 25, 1.25, 6, 0],
        jam: 0.25,
        visitors: [{ stage: 3, item: 3 }],
        pricing: 2,
      },
    })
    const data = new Map([['deadstop.mart.v1', legacy]])
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k),
      setItem: (k: string, v: string) => data.set(k, v),
      removeItem: (k: string) => data.delete(k),
    })
    const restored = load()!
    expect(data.get('deadstop.mart.v1.backup')).toBe(legacy)
    expect(restored).toMatchObject({
      phase,
      cash: 0,
      scrap: 0,
      rep: 100,
      stock: [0, 20, 1, phase === 'day' ? 7 : 6, 0],
      cores: 0,
    })
    if (phase === 'day') {
      expect(restored.queue.length).toBe(6)
      const e = current(restored)!
      deal(restored, e.id, 'refuse')
      save(restored)
      expect(load()?.queue).toEqual(restored.queue)
      expect(load()?.traffic).toBe(1)
    } else {
      expect(restored.enemies).toEqual(g.enemies)
      expect(restored.acidJam).toBe(0.25)
      expect(load()).toEqual(restored)
    }
    expect(reset()).toBe(true)
    expect(load()).toBeNull()
  })
  it('每个阶段往返读档，不重抽队列、保底和报复', () => {
    const data = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => data.get(key),
      setItem: (key: string, value: string) => data.set(key, value),
    })
    const g = createGame(11)
    function resume() {
      expect(save(g)).toBe(true)
      expect(load()).toEqual({ ...g, sounds: [], shake: 0, effects: [] })
    }
    resume()
    openShop(g)
    resume()
    for (const e of [...g.queue]) {
      deal(g, e.id, 'refuse')
      resume()
    }
    shutter(g)
    tick(g, 0.4)
    resume()
    tick(g, 0.6)
    tick(g, 0.8)
    resume()
    g.revenue = g.target
    g.wave = []
    g.spawned = 0
    g.enemies = []
    tick(g, g.duration)
    resume()
    upgrade(g, g.choices[0])
    resume()
  })
  it('备份失败保留旧档，不写入 v2', () => {
    const old = JSON.stringify({ version: 1, state: createGame(1) })
    const setItem = vi.fn(() => {
      throw Error('quota')
    })
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => (k === 'deadstop.mart.v1' ? old : null),
      setItem,
    })
    expect(load()).toBeNull()
    expect(setItem).toHaveBeenCalledExactlyOnceWith('deadstop.mart.v1.backup', old)
  })
})
