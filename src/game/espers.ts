import { boonText, esperMeta, hushCost, strikeText } from './config'
import { random, sound } from './rules'
import type { Action, Bundle, Encounter, EsperId, Game, Mood, Strike } from './types'
type Esper = Extract<Encounter, { kind: 'esper' }>
const profiles: Record<
  EsperId,
  { name: string; line: string; items: Bundle; price: number; extra: [number, number] }
> = {
  arc: {
    name: '雷弧·拾电者',
    line: '电网断了。我得靠弹壳里的铜接通北站。',
    items: [[3, 5]],
    price: 80,
    extra: [1, 4],
  },
  fire: {
    name: '灼焰·焚行者',
    line: '火压下去了。给我水和药，外面还有伤员。',
    items: [
      [2, 3],
      [1, 2],
    ],
    price: 75,
    extra: [3, 4],
  },
  guide: {
    name: '念力·引路人',
    line: '他们听得见我。给我补给，我带他们绕过这里。',
    items: [
      [0, 5],
      [2, 2],
    ],
    price: 90,
    extra: [1, 5],
  },
}
const risks = { 冷静: 15, 偏执: 35, 易怒: 60 }
export function grudge(g: Game, id: EsperId) {
  return Math.min(3, Math.max(0, (g.memory[id]?.grudgeUntil ?? 0) - g.day + 1))
}
export function makeEsper(g: Game, esper: EsperId, mood: Mood, combo = false): Esper {
  const p = profiles[esper],
    friendly = g.memory[esper]?.goodwill
  return {
    id: ++g.id,
    kind: 'esper',
    esper,
    mood,
    name: p.name,
    rep: 4,
    line: friendly
      ? '上回多亏了你。这次多给你 ₵15。'
      : grudge(g, esper)
        ? '上次你把我拒之门外。这次呢？'
        : p.line,
    items: combo ? [...p.items, p.extra] : [...p.items],
    price: p.price + (friendly ? 15 : 0),
    cores: combo ? 2 : 1,
  }
}
export function preview(g: Game, e: Esper) {
  const strike: Strike =
    e.esper === 'arc' ? (g.turret ? 'emp' : 'heat') : e.esper === 'fire' ? 'scorch' : 'runners'
  const hostile = grudge(g, e.esper)
  const risk = g.strike ? 0 : Math.max(5, risks[e.mood] + (hostile ? 15 : 0) - (g.glass ? 15 : 0))
  const meta = esperMeta[e.esper]
  return {
    strike,
    hostile,
    risk,
    consequence: strikeText[strike],
    chance: g.day === 1 || g.misses >= 2 ? 100 : 70,
    boon: meta.boon,
    boonDesc: boonText[meta.boon],
    meta,
  }
}
// The same quote drives the deck and the roll, even if a turret was built mid-visit.
export function resolveEsper(g: Game, e: Esper, action: Action) {
  const { chance, risk, strike, consequence, boon, boonDesc } = preview(g, e)
  const m = (g.memory[e.esper] ??= { goodwill: false, grudgeUntil: 0, last: action })
  m.last = action
  if (action === 'accept') {
    m.goodwill = true
    m.grudgeUntil = 0
    g.boon = boon
    if (chance === 100 || random(g) * 100 < chance) {
      g.cores += e.cores
      g.misses = 0
      g.notice += ' · 晶核 +' + e.cores
    } else {
      g.misses++
      g.notice += ' · 未获晶核（' + g.misses + '/2）'
    }
    g.notice += ' · ' + boonDesc.split('：')[0]
    sound(g, 'electric')
  } else if (action === 'appease') {
    g.cash -= hushCost
    g.notice = '已安抚 · −₵' + hushCost
  } else {
    m.goodwill = false
    m.grudgeUntil = g.day + 3
    g.notice = '未触发报复 · 记仇 3 天'
    if (random(g) * 100 < risk) {
      g.strike = strike
      if (strike === 'heat') {
        g.heat += 8
        g.fronts = g.fronts.map((v) => Math.max(0, v - 5))
        g.wall = g.fronts.reduce((a, b) => a + b, 0)
        g.shake = 0.42
        sound(g, 'electric')
      } else if (strike === 'emp') {
        g.shake = 0.35
        sound(g, 'electric')
      } else if (strike === 'scorch') {
        g.fronts = g.fronts.map((v) => Math.max(0, v - 10))
        g.wall = g.fronts.reduce((a, b) => a + b, 0)
        g.scorched = true
        g.shake = 0.52
        sound(g, 'fire')
      } else {
        g.shake = 0.35
        sound(g, 'esper')
      }
      g.notice = '报复 · ' + consequence
      sound(g, 'impact')
    }
  }
}
