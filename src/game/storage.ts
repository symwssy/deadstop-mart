import { validField } from './field'
import { initialPlan, splitWall } from './plan'
import { syncAtlas } from './regions'
import { shutterSeconds, venues } from './config'
import type { Game, Encounter } from './types'
import { createGame, queueDay, capacity, wallMax } from './engine'
const key = 'deadstop.mart.v2',
  old = 'deadstop.mart.v1'
const index = (x: number, max: number) => Number.isInteger(x) && x >= 0 && x <= max
const esperIds = ['arc', 'fire', 'guide']
function validVisit(e: Encounter) {
  return (
    e &&
    index(e.id, Number.MAX_SAFE_INTEGER) &&
    typeof e.name === 'string' &&
    typeof e.line === 'string' &&
    index(e.rep, 100) &&
    index(e.price, 100000) &&
    Array.isArray(e.items) &&
    e.items.length > 0 &&
    e.items.length <= 3 &&
    e.items.every(
      (pair) =>
        Array.isArray(pair) &&
        index(pair[0], e.kind === 'seller' ? 5 : 4) &&
        index(pair[1], 50) &&
        pair[1] > 0,
    ) &&
    new Set(e.items.map((pair) => pair[0])).size === e.items.length &&
    (e.kind === 'esper' || e.items.length === 1) &&
    (e.kind === 'esper'
      ? esperIds.includes(e.esper) &&
        ['冷静', '偏执', '易怒'].includes(e.mood) &&
        [1, 2].includes(e.cores)
      : ['buyer', 'seller'].includes(e.kind) &&
        typeof e.role === 'string' &&
        (e.tainted === undefined || typeof e.tainted === 'boolean') &&
        (e.inspected === undefined || typeof e.inspected === 'boolean'))
  )
}
function valid(g: Game) {
  if (!g) return false
  for (const [k, v] of Object.entries(createGame(1))) {
    const x = g[k as keyof Game]
    if (k === 'strike' || k === 'boon' || k === 'showcase') continue
    if (Array.isArray(v) ? !Array.isArray(x) : typeof v !== typeof x) return false
    if (typeof x === 'number' && (!Number.isFinite(x) || x < 0)) return false
  }
  return (
    [
      'stocking',
      'day',
      'prep',
      'shutter',
      'night',
      'summary',
      'decision',
      'victory',
      'defeat',
    ].includes(g.phase) &&
    (g.phase === 'stocking'
      ? g.queue.length === g.slots && g.traffic === 0
      : g.phase === 'day'
        ? g.queue.length > 0 && g.queue.length + g.traffic === g.slots
        : !g.queue.length) &&
    index(g.slots, 9) &&
    g.slots >= 6 &&
    g.queue.every(validVisit) &&
    new Set(g.queue.map((e) => e.id)).size === g.queue.length &&
    [null, 'emp', 'runners', 'scorch', 'heat'].includes(g.strike) &&
    [null, 'overcharge', 'ember', 'shroud'].includes(g.boon) &&
    g.memory &&
    !Array.isArray(g.memory) &&
    Object.entries(g.memory).every(
      ([id, m]) =>
        esperIds.includes(id) &&
        m &&
        typeof m.goodwill === 'boolean' &&
        index(m.grudgeUntil, Number.MAX_SAFE_INTEGER) &&
        ['accept', 'refuse', 'appease'].includes(m.last),
    ) &&
    index(g.venue, venues.length - 1) &&
    index(g.event, 5) &&
    [1, 2, 3].includes(g.level) &&
    g.day >= 1 &&
    g.stay >= 1 &&
    g.target > 0 &&
    (g.phase !== 'shutter' || (g.duration === shutterSeconds && g.elapsed < shutterSeconds)) &&
    g.rep <= 100 &&
    g.fronts.length === 3 &&
    g.fronts.every((n) => index(n, wallMax(g) / 3)) &&
    g.fronts.reduce((a, b) => a + b, 0) === g.wall &&
    [g.positions, g.weapons, g.priorities].every(
      (a) => a.length === 3 && a.every((n) => index(n, a === g.priorities ? 5 : 2)),
    ) &&
    g.supplies.length === 2 &&
    g.supplies.every((n) => index(n, 5)) &&
    Number.isInteger(g.showcase) &&
    g.showcase >= -1 &&
    g.showcase <= 4 &&
    g.crafted.length === 2 &&
    g.crafted.every((n) => index(n, 3)) &&
    g.support.length === 5 &&
    g.support.every((v) => typeof v === 'boolean') &&
    g.wall <= wallMax(g) &&
    g.store <= 120 &&
    index(g.dryDays, 3) &&
    index(g.breach, 3) &&
    index(g.visits, Number.MAX_SAFE_INTEGER) &&
    index(g.helped, g.visits) &&
    index(g.recordsSince, g.day) &&
    g.recordsSince >= 1 &&
    (g.phase === 'defeat' ? ['bankrupt', 'horde'].includes(g.defeatCause) : g.defeatCause === '') &&
    (g.dryDays === 3) === (g.defeatCause === 'bankrupt') &&
    g.shield <= (g.support[0] ? 85 : 60) &&
    index(g.turret, 3) &&
    index(g.wire, 3) &&
    index(g.gun, 4) &&
    g.truck >= 45 &&
    g.truck <= 105 &&
    g.stock.length === 5 &&
    g.stock.every((n) => index(n, capacity(g))) &&
    [...g.perks, ...g.choices].every((i) => index(i, 4)) &&
    g.destinations.every((i) => index(i, venues.length - 1)) &&
    (g.phase !== 'decision' || g.destinations.length > 0) &&
    g.angles.length === 3 &&
    g.angles.every(Number.isFinite) &&
    validField(g.field) &&
    g.wave.every((i) => index(i, 4)) &&
    g.enemies.every(
      (z) =>
        z &&
        index(z.kind, 4) &&
        [z.id, z.x, z.y, z.lane, z.attack, z.hp, z.flash].every(Number.isFinite),
    ) &&
    (g.phase !== 'night' ||
      (g.duration > 0 && g.elapsed <= g.duration && index(g.spawned, g.wave.length))) &&
    [g.cash, g.cores, g.misses, g.day, g.stay, g.id, g.seed].every(Number.isSafeInteger) &&
    g.misses <= 2
  )
}
type Legacy = Partial<Game> & { jam?: number; visitors?: { stage: number; item: number }[] }
function migrate(v: Legacy) {
  if (
    !v ||
    !Array.isArray(v.stock) ||
    v.stock.length !== 5 ||
    !v.stock.every(Number.isFinite) ||
    !['day', 'night', 'decision', 'summary', 'victory', 'defeat'].includes(v.phase ?? '') ||
    !Number.isFinite(v.seed) ||
    !index(v.venue!, 4) ||
    !index(v.event!, 5)
  )
    return null
  const g = createGame(1)
  // Copy only fields shared with v1. Never trust obsolete visitors or offers as encounters.
  for (const k of 'seed id phase elapsed duration day stay venue level event cash scrap rep stock truck revenue target heat total moves upgrades kills milestones endless wall store turret wire gun invested perks enemies wave spawned patch bottle burn turretCd angles choices destinations todaySales todayKills loot'.split(
    ' ',
  ) as (keyof Game)[]) {
    if (v[k] !== undefined) Object.assign(g, { [k]: v[k] })
  }
  g.recordsSince = g.day
  if (g.phase === 'defeat') g.defeatCause = 'horde'
  g.queue = []
  g.cash = Math.max(0, Math.floor(g.cash))
  g.scrap = Math.max(0, g.scrap)
  g.rep = Math.min(100, Math.max(0, Math.round(g.rep)))
  g.wall = Math.min(wallMax(g), Math.max(0, g.wall))
  g.fronts = splitWall(g.wall)
  g.store = Math.min(120, Math.max(0, g.store))
  g.stock = g.stock.map((n) => Math.max(0, Math.min(capacity(g), Math.floor(n))))
  if (g.phase === 'day') {
    for (const customer of v.visitors ?? []) {
      const i = customer.item
      if (customer.stage === 3 && index(i, 4) && g.stock[i] < capacity(g)) g.stock[i]++
    }
    g.elapsed = g.duration = g.spawned = 0
    g.enemies = []
    g.wave = []
    g.wholesaleUsed = true
    queueDay(g)
  } else if (g.phase === 'night') g.acidJam = Math.min(0.48, Math.max(0, v.jam ?? 0))
  return valid(g) ? g : null
}
export function save(g: Game) {
  try {
    syncAtlas(g)
    localStorage.setItem(
      key,
      JSON.stringify({ version: 2, state: { ...g, effects: [], sounds: [], shake: 0 } }),
    )
    return true
  } catch {
    return false
  }
}
export function load(): Game | null {
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const data = JSON.parse(raw)
      if (data?.version !== 2 || !data.state) return null
      const state: Game = {
        ...initialPlan(),
        field: [],
        air: false,
        aidUsed: false,
        aidTime: 0,
        dryDays: 0,
        visits: 0,
        helped: 0,
        recordsSince: data.state.day,
        breach: 0,
        defeatCause: data.state.phase === 'defeat' ? 'horde' : '',
        fronts: splitWall(data.state.wall),
        boon: null,
        showcase: -1,
        crafted: [0, 0],
        ...data.state,
        effects: [],
        sounds: [],
        shake: 0,
      }
      if (!valid(state)) return null
      return state
    }
    const original = localStorage.getItem(old)
    if (!original) return null
    const data = JSON.parse(original)
    if (data?.version !== 1) return null
    localStorage.setItem(old + '.backup', original)
    const migrated = migrate(data.state)
    if (!migrated || !save(migrated)) return null
    return migrated
  } catch {
    return null
  }
}
export function reset() {
  try {
    localStorage.removeItem(old)
    localStorage.removeItem(key)
    return true
  } catch {
    return false
  }
}
