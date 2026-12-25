import type { Game } from './types'

export type TileKind = 'pump' | 'rubble' | 'vent' | 'acid' | 'crate' | 'power' | 'cliff'

export type Atlas = {
  unlocked: number[]
  totalKills: number
  wins: number
  bestDay: number
  runs: Record<string, number>
}

const ATLAS_KEY = 'deadstop.mart.atlas.v1'

const CLIFFS: Partial<Record<number, TileKind>> = Object.fromEntries([
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c, 'cliff' as const]),
  ...[32, 33, 34, 35, 36, 37, 38, 39].map((c) => [c, 'cliff' as const]),
])

const MAPS: Partial<Record<number, TileKind>>[] = [
  // 0 城郊废弃加油站：两座废弃油泵（避开旧部署测试常用格）
  { 13: 'pump', 29: 'pump' },
  // 1 废弃地铁枢纽口：上下塌方碎石 + 中段通风井
  { 2: 'rubble', 5: 'rubble', 34: 'rubble', 37: 'rubble', 20: 'vent' },
  // 2 隔离医院外围：三格荧光毒潭
  { 11: 'acid', 20: 'acid', 27: 'acid' },
  // 3 锈带货运工业区：两格集装箱阻直射 + 两格工业电网节点
  { 12: 'crate', 28: 'crate', 9: 'power', 25: 'power' },
  // 4 市中心死寂广场：开阔霓虹广场（夜战周期脉冲过载）
  {},
  // 5 跨海断桥检查站：上下两排悬崖海面，中间三排高密度冲锋
  CLIFFS,
]

export const terrainNames: Record<TileKind, { name: string; tip: string; buildable: boolean }> = {
  pump: { name: '废弃油泵', tip: '不可部署 · 丧尸接近引爆 3×3 烈焰火海（3秒）', buildable: false },
  rubble: { name: '塌方碎石', tip: '不可部署 · 地铁坍塌障碍', buildable: false },
  vent: { name: '通风井口', tip: '不可部署 · 每3只疾行者有1只从此钻出', buildable: false },
  acid: { name: '荧光毒潭', tip: '丧尸减速35% · 踩上设施每夜损 8 耐久', buildable: true },
  crate: { name: '重型集装箱', tip: '不可部署 · 阻挡同排直射，抛射与电弧可越过', buildable: false },
  power: { name: '工业电网', tip: '部署于此的武器射速 +25%', buildable: true },
  cliff: { name: '断桥海面', tip: '不可部署 · 尸潮集中在中三排冲锋', buildable: false },
}

export const regionTraits = [
  {
    terrain: '两座废弃油泵：触爆 3×3 免费火海',
    economy: '起步平稳 · 食品与净水畅销',
    unlock: '初始开放',
    x: 92,
    y: 165,
  },
  {
    terrain: '塌方瓶颈 + 井口疾行突袭',
    economy: '拾荒客活跃 · 水食旺销',
    unlock: '达成 1 次营业里程碑解锁',
    x: 215,
    y: 88,
  },
  {
    terrain: '荧光毒潭：丧尸减速35% / 设施慢蚀',
    economy: '急救药品售价 +45%',
    unlock: '达成 1 次里程碑 或 声望 ≥ 35',
    x: 235,
    y: 235,
  },
  {
    terrain: '集装箱挡直射 + 电网节点攻速 +25%',
    economy: '弹药热销 · 击杀掉落废料翻倍',
    unlock: '达成 2 次营业里程碑解锁',
    x: 370,
    y: 112,
  },
  {
    terrain: '霓虹脉冲：每8秒随机过载1排并刷援军',
    economy: '全品售价 +35% · 终局高危',
    unlock: '2 里程碑且持 2 晶核 或 3 里程碑',
    x: 495,
    y: 192,
  },
  {
    terrain: '断桥三排窄道 · 火力倾泻高密度冲锋',
    economy: '奢侈品售价 +30% · 过桥商队',
    unlock: '隐藏区：累计击杀 ≥ 60 或 通关 1 次',
    x: 382,
    y: 252,
  },
] as const

export const mapEdges: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [2, 5],
  [3, 4],
  [3, 5],
  [5, 4],
]

export function terrainMap(venue: number): Partial<Record<number, TileKind>> {
  return MAPS[venue] ?? {}
}

export function terrainAt(venue: number, cell: number): TileKind | null {
  return terrainMap(venue)[cell] ?? null
}

export function canBuildAt(venue: number, cell: number): boolean {
  const kind = terrainAt(venue, cell)
  return !kind || terrainNames[kind].buildable
}

export function blockedByCrate(venue: number, cell: number, targetCol: number): boolean {
  if (venue !== 3) return false
  const r = Math.floor(cell / 8),
    c0 = cell % 8
  const lo = Math.min(c0, targetCol),
    hi = Math.max(c0, targetCol)
  for (let col = lo + 1; col < hi; col++) {
    if (terrainAt(venue, r * 8 + col) === 'crate') return true
  }
  return false
}

export function relocateCell(venue: number, preferred: number, occupied: Set<number>): number {
  if (canBuildAt(venue, preferred) && !occupied.has(preferred)) return preferred
  const r0 = Math.floor(preferred / 8),
    c0 = preferred % 8
  let best = -1,
    bestDist = Infinity
  for (let cell = 0; cell < 40; cell++) {
    if (!canBuildAt(venue, cell) || occupied.has(cell)) continue
    const d = Math.abs(Math.floor(cell / 8) - r0) * 2 + Math.abs((cell % 8) - c0)
    if (d < bestDist) {
      bestDist = d
      best = cell
    }
  }
  return best >= 0 ? best : preferred
}

export function defaultAtlas(): Atlas {
  return { unlocked: [0], totalKills: 0, wins: 0, bestDay: 1, runs: {} }
}

export function loadAtlas(): Atlas {
  try {
    const raw = localStorage.getItem(ATLAS_KEY)
    if (!raw) return defaultAtlas()
    const d = JSON.parse(raw)
    if (!d || !Array.isArray(d.unlocked)) return defaultAtlas()
    const unlocked = Array.from(
      new Set([0, ...d.unlocked.filter((n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < MAPS.length)]),
    ).sort((a, b) => a - b)
    return {
      unlocked,
      totalKills: Number.isFinite(d.totalKills) && d.totalKills >= 0 ? Math.floor(d.totalKills) : 0,
      wins: Number.isFinite(d.wins) && d.wins >= 0 ? Math.floor(d.wins) : 0,
      bestDay: Number.isFinite(d.bestDay) && d.bestDay >= 1 ? Math.floor(d.bestDay) : 1,
      runs: d.runs && typeof d.runs === 'object' ? d.runs : {},
    }
  } catch {
    return defaultAtlas()
  }
}

export function saveAtlas(a: Atlas) {
  try {
    localStorage.setItem(ATLAS_KEY, JSON.stringify(a))
  } catch {
    // Ignore storage errors in restricted environments or unit tests.
  }
}

export function unlockedVenues(g: Game, atlas?: Atlas): number[] {
  const a = atlas ?? loadAtlas()
  const set = new Set<number>([0, g.venue, ...a.unlocked])
  if (g.milestones >= 1) {
    set.add(1)
    set.add(2)
  }
  if (g.rep >= 35) set.add(2)
  if (g.milestones >= 2) set.add(3)
  if ((g.milestones >= 2 && g.cores >= 2) || g.milestones >= 3) set.add(4)
  if (g.kills >= 60 || g.milestones >= 4 || a.totalKills >= 60 || a.wins >= 1) set.add(5)
  return Array.from(set).sort((x, y) => x - y)
}

export const weaponUnlockMeta: Record<number, { unlock: string; core?: boolean }> = {
  1: { unlock: '达成 1 次里程碑 或 累计击杀 ≥ 20 解锁' },
  2: { unlock: '生存至第 2 天 或 累计击杀 ≥ 8 解锁' },
  3: { unlock: '达成 1 次里程碑 或 累计击杀 ≥ 25 解锁' },
  4: { unlock: '持有晶核 或 达成 1 次里程碑 解锁 · 需 1 晶核', core: true },
  6: { unlock: '生存至第 2 天 或 累计击杀 ≥ 10 解锁' },
  8: { unlock: '生存至第 3 天 或 累计击杀 ≥ 15 解锁' },
  9: { unlock: '达成 2 次里程碑 或 累计击杀 ≥ 40 解锁' },
  10: { unlock: '达成 2 次里程碑 或 累计击杀 ≥ 55 解锁 · 需 1 晶核', core: true },
}

export function unlockedWeapons(g?: Game | null, atlas?: Atlas): number[] {
  const a = atlas ?? loadAtlas()
  const base = [0, 5, 7]
  const day = Math.max(g?.day ?? 1, a.bestDay)
  const ms = g?.milestones ?? 0
  const kills = Math.max(g?.kills ?? 0, a.totalKills)
  const cores = g?.cores ?? 0
  const won = a.wins >= 1
  if (day >= 2 || kills >= 8 || won) base.push(2)
  if (day >= 2 || kills >= 10 || won) base.push(6)
  if (day >= 3 || kills >= 15 || won) base.push(8)
  if (ms >= 1 || kills >= 20 || won) base.push(1)
  if (ms >= 1 || kills >= 25 || won) base.push(3)
  if (cores >= 1 || ms >= 1 || won) base.push(4)
  if (ms >= 2 || kills >= 40 || won) base.push(9)
  if (ms >= 2 || kills >= 55 || won) base.push(10)
  return base.sort((x, y) => x - y)
}

export function weaponUnlocked(g: Game, kind: number, atlas?: Atlas): boolean {
  return unlockedWeapons(g, atlas).includes(kind)
}

export function syncAtlas(g: Game): Atlas {
  const a = loadAtlas()
  const runId = `${g.seed}:${g.recordsSince}`
  const prevKills = a.runs[runId] ?? 0
  if (g.kills > prevKills) {
    a.totalKills += g.kills - prevKills
    a.runs[runId] = g.kills
  }
  if (g.day > a.bestDay) a.bestDay = g.day
  if (g.phase === 'victory' || g.milestones >= 4) {
    const winKey = `win:${runId}`
    if (!a.runs[winKey]) {
      a.wins++
      a.runs[winKey] = 1
    }
  }
  a.unlocked = unlockedVenues(g, a)
  saveAtlas(a)
  return a
}

// Transient per-night battlefield terrain state (kept out of Game JSON for v2 save compatibility).
export type NightTerrain = {
  blown: Set<number>
  fires: { cell: number; life: number }[]
  pulseIdx: number
  runners: number
}
const nightState = new WeakMap<Game, NightTerrain>()

export function resetNightTerrain(g: Game): NightTerrain {
  const s: NightTerrain = { blown: new Set(), fires: [], pulseIdx: 0, runners: 0 }
  nightState.set(g, s)
  return s
}

export function getNightTerrain(g: Game): NightTerrain {
  return nightState.get(g) ?? resetNightTerrain(g)
}
