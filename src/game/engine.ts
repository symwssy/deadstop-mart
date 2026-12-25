import { salvage } from './field'
import { initialPlan, repair, splitWall } from './plan'
import { relocateCell, syncAtlas, terrainAt, unlockedVenues } from './regions'
import { goods, perks, venues, shutterSeconds } from './config'
import type { Game } from './types'
import { cheapest, capacity, random, sample, wallMax, sound, bonus, trading, active } from './rules'
import { queueDay, locked } from './encounters'
import { night, combat } from './combat'
export * from './rules'
export * from './encounters'
export { forecast, growth, tonight, tier, prepWarnings, skill } from './combat'
export function createGame(seed = Date.now() >>> 0): Game {
  const g: Game = {
    field: [],
    air: false,
    aidUsed: false,
    aidTime: 0,
    seed,
    id: 0,
    phase: 'stocking',
    elapsed: 0,
    duration: 0,
    day: 1,
    stay: 1,
    venue: 0,
    level: 1,
    event: 0,
    cash: 240,
    scrap: 55,
    rep: 5,
    stock: [10, 10, 6, 12, 0],
    cores: 0,
    misses: 0,
    memory: {},
    strike: null,
    boon: null,
    scorched: false,
    coil: false,
    barrier: false,
    glass: false,
    shield: 0,
    coilCd: 0,
    wholesaleUsed: false,
    showcase: -1,
    crafted: [0, 0],
    notice: '',
    queue: [],
    slots: 0,
    acidJam: 0,
    empTimer: 0,
    truck: 45,
    revenue: 0,
    target: 380,
    heat: 0,
    dryDays: 0,
    visits: 0,
    helped: 0,
    recordsSince: 1,
    defeatCause: '',
    breach: 0,
    traffic: 0,
    total: 0,
    moves: 0,
    upgrades: 0,
    kills: 0,
    milestones: 0,
    endless: false,
    ...initialPlan(),
    wall: 180,
    store: 120,
    turret: 0,
    wire: 0,
    gun: 0,
    invested: 0,
    perks: [],
    enemies: [],
    wave: [],
    spawned: 0,
    patch: 0,
    bottle: 0,
    burn: 0,
    turretCd: 0,
    angles: [0, 0, 0],
    shake: 0,
    effects: [],
    sounds: [],
    choices: [],
    destinations: [],
    todaySales: 0,
    todayKills: 0,
    loot: 0,
  }
  dawn(g)
  return g
}
function dawn(g: Game) {
  g.support.fill(false)
  g.phase = 'stocking'
  g.elapsed = 0
  g.duration = 0
  g.event = Math.floor(random(g) * 6)
  g.burn = g.patch = g.bottle = g.acidJam = g.empTimer = g.shield = g.coilCd = 0
  g.angles = [Math.PI / 2, Math.PI / 2, Math.PI / 2]
  g.traffic = g.todaySales = g.todayKills = g.loot = 0
  g.spawned = g.turretCd = 0
  g.wave = []
  g.enemies = []
  g.effects = []
  g.shake = 0
  g.choices = []
  g.destinations = []
  g.notice = ''
  g.strike = null
  g.boon = null
  g.wholesaleUsed = false
  g.crafted = [0, 0]
  g.dryDays = g.cash < cheapest(g) && g.stock.every((n) => n === 0) ? g.dryDays + 1 : 0
  if (g.dryDays >= 3) {
    g.queue = []
    g.phase = 'defeat'
    g.defeatCause = 'bankrupt'
    sound(g, 'lose')
    return
  }
  queueDay(g)
}
export function builds(g: Game) {
  return [
    ['修复防线', 12, g.wall >= wallMax(g), '恢复 65 防线耐久', 0],
    ['维修店体', 22, g.store >= 120, '恢复 45 店体耐久', 0],
    [
      '屋顶炮台',
      35 + g.turret * 20,
      g.turret >= 2 + Number(g.perks.includes(1)),
      '自动射击，共用弹药',
      0,
    ],
    ['门前铁丝网', 22 + g.wire * 14, g.wire >= 3, '减速并持续伤害近身敌人', 0],
    ['火控升级', 30 + g.gun * 20, g.gun >= 4, '炮台伤害 +25%，换场保留', 0],
    [
      '补给车',
      25 + Math.floor((g.truck - 45) / 15) * 10,
      g.truck >= 105,
      '装载上限 +15，换场保留',
      0,
    ],
    ['屋顶电弧线圈', 25, g.coil, '每 2.5 秒电击 3 敌，各 22 伤，免弹药', 1],
    ['晶能屏障', 35, g.barrier, '每夜获得 60 点优先吸伤护盾', 2],
    ['异能防爆玻璃', 20, g.glass, '报复概率 −15%，最低 5%，迁徙保留', 1],
  ] as const
}
export function build(g: Game, i: number) {
  if (!trading(g) || !builds(g)[i]) return false
  const [, cost, max, , cores] = builds(g)[i]
  if (max || g.scrap < cost || g.cores < cores) return false
  g.cores -= cores
  g.scrap -= cost
  if (i === 2 || i === 3 || i === 6 || i === 7) g.invested += cost
  switch (i) {
    case 6:
      g.coil = true
      break
    case 7:
      g.barrier = true
      break
    case 8:
      g.glass = true
      g.scorched = false
      break
    case 0:
      repair(g, 65)
      break
    case 1:
      g.store = Math.min(g.store + 45, 120)
      break
    case 2:
      g.turret++
      break
    case 3:
      g.wire++
      break
    case 4:
      g.gun++
      break
    case 5:
      g.truck += 15
      break
  }
  sound(g, 'trade')
  return true
}
function settle(g: Game) {
  g.enemies = []
  g.burn = g.shake = 0
  if (g.venue === 2) {
    for (const u of g.field) {
      if (terrainAt(2, u.cell) === 'acid') u.hp = Math.max(1, u.hp - 8)
    }
  }
  if (g.perks.includes(4)) g.stock[3] = Math.min(capacity(g), g.stock[3] + 6)
  g.phase = 'summary'
  g.elapsed = 0
  g.duration = 3
  if (g.revenue >= g.target) {
    g.milestones++
    g.choices = sample(
      g,
      perks.map((_, i) => i).filter((i) => !g.perks.includes(i)),
      3,
    )
    const atlas = syncAtlas(g)
    const pool = unlockedVenues(g, atlas).filter((i) => i !== g.venue)
    const preferred = pool.find((i) => i > g.venue) ?? pool[0] ?? (g.venue + 1) % venues.length
    g.destinations = [preferred, ...pool.filter((i) => i !== preferred)]
    if (!g.endless && g.milestones >= 4) {
      g.phase = 'victory'
      syncAtlas(g)
      sound(g, 'win')
    } else {
      g.phase = 'decision'
      sound(g, 'trade')
    }
  } else {
    syncAtlas(g)
  }
}
export function endless(g: Game) {
  if (g.phase === 'victory') {
    g.endless = true
    g.phase = 'decision'
  }
}
export function advance(g: Game) {
  if (g.phase !== 'summary') return
  g.day++
  g.stay++
  dawn(g)
}
export function upgrade(g: Game, i: number) {
  if (g.phase !== 'decision' || !g.choices.includes(i) || g.level >= 3) return false
  g.cash += bonus(g)
  g.target = Math.ceil(g.target * 1.85)
  g.level++
  g.revenue = 0
  g.upgrades++
  g.perks.push(i)
  if (i === 1) {
    g.wall = wallMax(g)
    g.fronts = splitWall(g.wall)
    g.turret++
    g.invested += 35
  }
  g.day++
  g.stay++
  dawn(g)
  return true
}
export const unitLoad = 5
export function cargo(g: Game, selected: number[] = []) {
  const carried = g.field
    .filter((u) => (u.kind < 5 || u.kind >= 9) && selected.includes(u.cell))
    .slice(0, Math.floor(g.truck / unitLoad))
  let left = g.truck - carried.length * unitLoad,
    refund = 0,
    lost = 0
  const stock = g.stock.map(() => 0)
  for (const i of [4, 2, 3, 0, 1]) {
    stock[i] = Math.min(left, 20, g.stock[i])
    left -= stock[i]
    const extra = g.stock[i] - stock[i]
    refund += extra * goods[i].cost * 0.5
    lost += extra
  }
  return {
    stock,
    carried,
    lost,
    refund: Math.floor(refund),
    loaded: g.truck - left,
    salvage:
      Math.floor(g.invested * 0.5) +
      g.field.reduce((sum, u) => sum + (carried.includes(u) ? 0 : salvage(u)), 0),
  }
}
export function relocate(g: Game, to: number, emergency = false, selected: number[] = []) {
  if (emergency) {
    if (!active(g) || locked(g) || g.revenue >= g.target) return false
    const safeUnlocked = unlockedVenues(g).filter((i) => i !== g.venue && i <= 2)
    const candidates = safeUnlocked.length ? safeUnlocked : [0, 1, 2].filter((i) => i !== g.venue)
    to = sample(g, candidates, 1)[0]
  } else if (g.phase !== 'decision' || !g.destinations.includes(to)) return false
  const c = cargo(g, selected)
  g.cash = emergency ? Math.floor(g.cash * 0.7) : g.cash + c.refund
  g.scrap += c.salvage
  g.stock = c.stock
  const used = new Set<number>()
  g.field = c.carried.map((u) => {
    const cell = relocateCell(to, u.cell, used)
    used.add(cell)
    return { ...u, cell, fresh: false, cd: 0 }
  })
  g.venue = to
  g.level = 1
  g.stay = 1
  g.day++
  g.moves++
  g.heat = 0
  g.memory = {}
  g.coil = g.barrier = g.scorched = false
  g.target = venues[to].target
  g.revenue = 0
  g.perks = []
  g.wall = 180
  Object.assign(g, initialPlan(), { supplies: g.supplies })
  g.store = 120
  g.invested = g.turret = g.wire = 0
  syncAtlas(g)
  dawn(g)
  return true
}

export function shutter(g: Game) {
  if (g.phase !== 'prep') return false
  g.phase = 'shutter'
  g.elapsed = 0
  g.duration = shutterSeconds
  sound(g, 'click')
  return true
}
export function tick(g: Game, seconds: number) {
  if (trading(g)) {
    g.shake = Math.max(0, g.shake - seconds)
    return
  }
  if (g.phase === 'shutter') {
    g.elapsed += seconds
    if (g.elapsed >= shutterSeconds - 1e-8) night(g)
    return
  }
  while (seconds > 1e-8 && (g.phase === 'night' || g.phase === 'summary')) {
    const dt = Math.min(seconds, 1 / 60)
    seconds -= dt
    g.elapsed += dt
    g.effects = g.effects.filter((e) => (e.life -= dt) > 0)
    g.shake = Math.max(0, g.shake - dt)
    if (g.phase === 'night') {
      combat(g, dt)
      if (g.store > 0 && g.elapsed >= g.duration - 1e-8) settle(g)
    } else if (g.elapsed >= g.duration - 1e-8) advance(g)
  }
}
