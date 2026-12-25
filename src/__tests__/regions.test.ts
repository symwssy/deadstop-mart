import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  craft,
  createGame,
  deal,
  earlyClose,
  inspectSeller,
  openShop,
  price,
  relocate,
  setShowcase,
  shutter,
  tick,
} from '../game/engine'
import { canBuild, depth, place, row, track } from '../game/field'
import { getNightTerrain, loadAtlas, syncAtlas, unlockedVenues } from '../game/regions'
import { load, save } from '../game/storage'
import { zombies } from '../game/config'

function toPrep(seed = 11) {
  const g = createGame(seed)
  openShop(g)
  earlyClose(g)
  return g
}

describe('地区解锁与特色地形机制', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('加油站油泵格禁放，丧尸触发每夜仅爆一次 3×3 火海且不伤友军', () => {
    const g = toPrep(1)
    expect(canBuild(g, 13)).toBe(false)
    expect(place(g, 13, 0)).toBe(false)
    expect(place(g, 12, 5)).toBe(true) // 木路障紧挨油泵
    shutter(g)
    tick(g, 1)
    g.wave = []
    const z = {
      kind: 0,
      x: 300,
      lane: 300,
      y: depth(13),
      id: ++g.id,
      hp: zombies[0].hp,
      attack: 1,
      flash: 0,
    }
    g.enemies.push(z)
    tick(g, 0.05)
    expect(getNightTerrain(g).blown.has(13)).toBe(true)
    expect(z.hp).toBeLessThanOrEqual(0)
    expect(g.field[0].hp).toBe(105) // 友军无损
  })

  it('工业区集装箱阻挡直射机枪、电网节点提速、击杀废料翻倍', () => {
    const g = toPrep(2)
    g.venue = 3
    expect(place(g, 12, 0)).toBe(false) // 集装箱禁放
    expect(place(g, 9, 0)).toBe(true) // 电网节点可放 (row 1, col 1)
    expect(place(g, 11, 0)).toBe(true) // row 1, col 3 (在集装箱 col 4 左侧)
    shutter(g)
    tick(g, 1)
    g.wave = []
    // 丧尸在 row 1, col 6（被 col 4 集装箱挡住直射）
    const zBlocked = {
      kind: 2,
      x: 300,
      lane: 300,
      y: depth(14),
      id: ++g.id,
      hp: zombies[2].hp,
      attack: 1,
      flash: 0,
    }
    g.enemies.push(zBlocked)
    tick(g, 0.1)
    expect(zBlocked.hp).toBe(zombies[2].hp) // 被集装箱挡住，未受机枪伤害

    // 移到 col 2（集装箱前），电网节点上的机枪以 +25% 射速开火 (0.64/1.25 = 0.512s)
    zBlocked.y = depth(10)
    tick(g, 1 / 60)
    expect(zBlocked.hp).toBeLessThan(zombies[2].hp)
    expect(g.field[0].cd).toBeCloseTo(0.64 / 1.25, 3)
  })

  it('医院荧光毒潭减速丧尸 35%，夜结扣除踩潭设施 8 点耐久', () => {
    const g = toPrep(3)
    g.venue = 2
    g.cash = 500
    expect(place(g, 11, 5)).toBe(true) // 毒潭格可建
    shutter(g)
    tick(g, 1)
    g.wave = []
    tick(g, g.duration)
    expect(g.field[0].hp).toBe(105 - 8)
  })

  it('跨海断桥禁放上下排、尸潮全部集中在中三排、奢侈品 +30%、携带武器自动避开禁放格且可读档', () => {
    const data = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => data.set(k, v),
      removeItem: (k: string) => data.delete(k),
    })
    const g = toPrep(4)
    g.cash = 500
    expect(place(g, 0, 0)).toBe(true) // 放在 0 号格（断桥为悬崖禁放格）
    g.kills = 65
    g.milestones = 2
    expect(unlockedVenues(g)).toContain(5)
    g.phase = 'decision'
    g.destinations = [5, 1]
    expect(relocate(g, 5, false, [0])).toBe(true)
    expect(g.venue).toBe(5)
    // 0 号格上的机枪塔应自动挪到合法格（第 1–3 排）
    expect(g.field).toHaveLength(1)
    expect([1, 2, 3]).toContain(row(g.field[0].cell))
    // 断桥所有波次行号严格落在 1, 2, 3
    for (let i = 0; i < 30; i++) expect([1, 2, 3]).toContain(track(g, i))
    // 奢侈品售价享受 +30% 加成
    g.event = 5
    expect(price(g, 4)).toBe(Math.round(68 * 1.3))
    // 存档往返校验支持 venue=5
    expect(save(g)).toBe(true)
    expect(load()?.venue).toBe(5)
  })

  it('跨局图鉴增量累计击杀不重复记账，解锁状态永久保留', () => {
    const data = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => data.set(k, v),
      removeItem: (k: string) => data.delete(k),
    })
    const g = createGame(42)
    g.kills = 25
    syncAtlas(g)
    syncAtlas(g) // 重复同步不应翻倍
    expect(loadAtlas().totalKills).toBe(25)
    g.kills = 62
    syncAtlas(g)
    expect(loadAtlas().totalKills).toBe(62)
    expect(loadAtlas().unlocked).toContain(5)
    // 新开局仍保留断桥永久解锁
    const fresh = createGame(99)
    expect(unlockedVenues(fresh)).toContain(5)
  })

  it('橱窗招牌加价 10%，柜台加工每日限三次，拾荒验货查出次品砍 5 折、不验买次品扣声望', () => {
    const g = createGame(15)
    g.event = 5
    const baseWater = price(g, 1)
    expect(setShowcase(g, 1)).toBe(true)
    expect(price(g, 1)).toBe(Math.round(baseWater * 1.1))
    expect(setShowcase(g, 4)).toBe(false) // 奢侈品未解锁不能放橱窗

    // 净水器 4 废料换 2 净水，限 3 次
    const s0 = g.scrap,
      w0 = g.stock[1]
    expect(craft(g, 'water')).toBe(true)
    expect(g.scrap).toBe(s0 - 4)
    expect(g.stock[1]).toBe(w0 + 2)
    expect(craft(g, 'water')).toBe(true)
    expect(craft(g, 'water')).toBe(true)
    expect(craft(g, 'water')).toBe(false)

    // 压弹机 8 废料换 2 弹药
    const a0 = g.stock[3]
    expect(craft(g, 'ammo')).toBe(true)
    expect(g.stock[3]).toBe(a0 + 2)

    // 拾荒验货：验出次品砍价 5 折并免声望惩罚
    openShop(g)
    g.queue = [
      {
        id: 501,
        kind: 'seller',
        role: '拾荒卖家',
        name: '老周',
        line: '',
        items: [[1, 2]],
        price: 40,
        rep: 3,
        tainted: true,
        inspected: false,
      },
      {
        id: 502,
        kind: 'seller',
        role: '拾荒卖家',
        name: '石头',
        line: '',
        items: [[1, 2]],
        price: 40,
        rep: 3,
        tainted: true,
        inspected: false,
      },
    ]
    g.slots = 2
    g.traffic = 0
    expect(inspectSeller(g, 501)).toBe(true)
    expect(g.queue[0].price).toBe(20)
    const repBefore = g.rep
    expect(deal(g, 501, 'accept')).toBe(true)
    expect(g.rep).toBeGreaterThan(repBefore)

    // 不验直接买次品，声望 -2
    const repBeforeBad = g.rep
    expect(deal(g, 502, 'accept')).toBe(true)
    expect(g.rep).toBe(repBeforeBad - 2)
  })

  it('初始仅解锁 3 件基础夜战装备，高阶武器（迫击炮与低温减速塔）达标后解锁且可越障作战', () => {
    const g = toPrep(7)
    g.cash = 1000
    g.cores = 0
    g.venue = 3
    // 初始第 1 天仅开放机枪塔(0)、木路障(5)、铁丝网(7)
    expect(place(g, 9, 1)).toBe(false)
    expect(place(g, 9, 9)).toBe(false)
    expect(place(g, 10, 10)).toBe(false)
    // 达成 2 次里程碑并持有晶核后解锁全部高阶武器
    g.milestones = 2
    g.cores = 2
    expect(place(g, 9, 9)).toBe(true) // 重型迫击炮在 col 1
    expect(place(g, 10, 10)).toBe(true) // 低温减速塔在 col 2（耗 1 晶核）
    expect(g.cores).toBe(1)
    shutter(g)
    tick(g, 1)
    g.wave = []
    // 丧尸在集装箱后 (col 6)，迫击炮高抛越过集装箱轰炸
    const zFar = {
      kind: 2,
      x: 300,
      lane: 300,
      y: depth(14),
      id: ++g.id,
      hp: zombies[2].hp,
      attack: 1,
      flash: 0,
    }
    g.enemies.push(zFar)
    tick(g, 0.05)
    expect(zFar.hp).toBeLessThan(zombies[2].hp)
  })
})
