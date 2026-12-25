export type Phase =
  'stocking' | 'day' | 'prep' | 'shutter' | 'night' | 'summary' | 'decision' | 'victory' | 'defeat'
export type Point = { x: number; y: number }
export type EsperId = 'arc' | 'fire' | 'guide'
export type Mood = '冷静' | '偏执' | '易怒'
export type Action = 'accept' | 'refuse' | 'appease'
export type Strike = 'emp' | 'heat' | 'scorch' | 'runners'
export type Boon = 'overcharge' | 'ember' | 'shroud'
export type Memory = { goodwill: boolean; grudgeUntil: number; last: Action }
export type Bundle = [item: number, qty: number][]
export type Encounter = {
  id: number
  name: string
  line: string
  items: Bundle
  price: number
  rep: number
} & (
  | { kind: 'buyer' | 'seller'; role: string; tainted?: boolean; inspected?: boolean }
  | { kind: 'esper'; esper: EsperId; mood: Mood; cores: number }
)
export interface Enemy extends Point {
  id: number
  kind: number
  hp: number
  attack: number
  flash: number
  lane: number
}
export interface Effect extends Point {
  label: string
  color: string
  life: number
  to?: Point
}
export type Sound =
  | 'electric'
  | 'esper'
  | 'cash'
  | 'trade'
  | 'gun'
  | 'impact'
  | 'kill'
  | 'alarm'
  | 'win'
  | 'lose'
  | 'fire'
  | 'click'
export type Unit = {
  cell: number
  kind: number
  hp: number
  cd: number
  fresh: boolean
  fuel: number
}
export interface Game {
  field: Unit[]
  air: boolean
  aidUsed: boolean
  aidTime: number
  seed: number
  id: number
  phase: Phase
  elapsed: number
  duration: number
  day: number
  stay: number
  venue: number
  level: number
  event: number
  cash: number
  scrap: number
  rep: number
  stock: number[]
  cores: number
  misses: number
  memory: Partial<Record<EsperId, Memory>>
  strike: Strike | null
  boon: Boon | null
  scorched: boolean
  coil: boolean
  barrier: boolean
  glass: boolean
  shield: number
  coilCd: number
  wholesaleUsed: boolean
  showcase: number
  crafted: number[]
  notice: string
  queue: Encounter[]
  slots: number
  truck: number
  revenue: number
  target: number
  heat: number
  dryDays: number
  visits: number
  helped: number
  recordsSince: number
  defeatCause: '' | 'bankrupt' | 'horde'
  breach: number
  traffic: number
  total: number
  moves: number
  upgrades: number
  kills: number
  milestones: number
  endless: boolean
  fronts: number[]
  positions: number[]
  priorities: number[]
  weapons: number[]
  supplies: number[]
  support: boolean[]
  wall: number
  store: number
  turret: number
  wire: number
  gun: number
  invested: number
  perks: number[]
  enemies: Enemy[]
  wave: number[]
  spawned: number
  patch: number
  bottle: number
  burn: number
  acidJam: number
  empTimer: number
  turretCd: number
  angles: number[]
  shake: number
  effects: Effect[]
  sounds: Sound[]
  choices: number[]
  destinations: number[]
  todaySales: number
  todayKills: number
  loot: number
}
