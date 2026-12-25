import { goods, hushCost, venues } from './config'
import { makeEsper, resolveEsper } from './espers'
import { rush, unitCost, capacity, luxury, price, random, sound, trading } from './rules'
import type { Action, Encounter, Game } from './types'

const roll = (g: Game, n: number) => Math.floor(random(g) * n)
function weighted(g: Game, weights: number[]) {
  let r = random(g) * weights.reduce((a, b) => a + b, 0)
  return weights.findIndex((w) => (r -= w) < 0)
}
const people = [
  ['老周', '桥下还驻着一队人，得替他们多备些。'],
  ['小鹿', '我赶着上车。帮我打个结实的包吧。'],
  ['阿岚', '西边那条路还通，趁天亮我想再走一段。'],
  ['石头', '门外留下的脚印，比昨天多了不少。'],
  ['林叔', '听见广播我就过来了。还剩多少？'],
  ['阿七', '今晚要轮到我守哨了。'],
]
function ordinary(g: Game, seller: boolean): Encounter {
  const id = ++g.id,
    [name, line] = people[roll(g, people.length)]
  if (seller) {
    const arms = (g.event === 1 ? 4 : 1) * (g.venue === 3 ? 3 : 1)
    const show = (idx: number) => (g.showcase === idx ? 2.8 : 1)
    const item = weighted(g, [
      2 * show(0),
      2 * show(1),
      (g.venue === 2 ? 7 : 1.5) * show(2),
      2 * arms * show(3),
      (luxury(g) ? 1 + g.rep * 0.02 + (g.perks.includes(2) ? 4 : 0) : 0) * show(4),
      2 * arms,
    ])
    const qty = (item === 5 ? 12 + roll(g, 10) : 2 + roll(g, 4)) * (g.event === 1 ? 2 : 1)
    const cost = Math.floor(
      goods[item].cost * qty * (0.56 + 0.3 * random(g)) * (g.perks.includes(2) ? 0.85 : 1),
    )
    const tainted = item < 5 && (id + g.day + cost) % 3 === 0
    return {
      id,
      name,
      kind: 'seller',
      role: '拾荒卖家',
      line: '从封锁线外扛回来的。整批收，算你便宜。',
      items: [[item, qty]],
      rep: 3,
      price: cost,
      tainted,
      inspected: false,
    }
  }
  const dilemma = random(g)
  if (dilemma < 0.065)
    return {
      id,
      name: '许婶',
      kind: 'buyer',
      role: '受伤的母亲',
      line: '孩子还在发烧。这是我身上所有的钱了。',
      items: [[2, 4]],
      price: 58,
      rep: 12,
    }
  if (dilemma < 0.09)
    return {
      id,
      name: '铁隼',
      kind: 'buyer',
      role: '武装佣兵',
      line: '八发子弹，我出高价。你今晚还得守店吧？',
      items: [[3, 8]],
      price: 340,
      rep: 3,
    }
  const rich = 1 + g.rep / 65 + (g.venue === 3 ? 1.3 : 0)
  const item = weighted(
    g,
    [3, 3, 1.5, 1.2 * rich, luxury(g) ? 0.95 * rich : 0].map(
      (w, i) =>
        w *
        venues[g.venue].bias[i] *
        (i === rush(g) ? [1.6, 1.6, 2, 1.7, 1.8, 1.5][g.event] : 1) *
        (g.showcase === i ? 2.8 : 1),
    ),
  )
  const qty = [5, 5, 2, 2, 1][item] + roll(g, [3, 4, 2, 2, 2][item])
  return {
    id,
    name,
    line,
    kind: 'buyer',
    role: '求生者',
    items: [[item, qty]],
    price: price(g, item) * qty,
    rep: 3 + roll(g, 2),
  }
}
export function queueDay(g: Game) {
  const q = Array.from({ length: g.perks.includes(3) ? 6 : 4 }, () => ordinary(g, false))
  for (let i = 0; i < (g.perks.includes(2) ? 2 : 1); i++)
    q.splice(roll(g, q.length + 1), 0, ordinary(g, true))
  const slot = g.day === 1 ? 2 + roll(g, 2) : 1 + roll(g, q.length - 1)
  q.splice(
    slot,
    0,
    makeEsper(
      g,
      (['arc', 'fire', 'guide'] as const)[roll(g, 3)],
      g.day === 1 ? '冷静' : (['冷静', '偏执', '易怒'] as const)[roll(g, 3)],
      g.day > 1 && random(g) < 0.2,
    ),
  )
  // Rotate repeat portraits without consuming another random draw.
  const served = new Set<string>()
  for (const guest of q) {
    if (guest.kind === 'esper' || !['求生者', '拾荒卖家'].includes(guest.role)) continue
    if (served.has(guest.name)) {
      const next = people.find(([name]) => !served.has(name))
      if (next) {
        guest.name = next[0]
        if (guest.kind === 'buyer') guest.line = next[1]
      }
    }
    served.add(guest.name)
  }
  g.queue = q
  g.slots = q.length
}
export const current = (g: Game): Encounter | undefined =>
  g.phase === 'day' ? g.queue[0] : undefined
export const locked = (g: Game) => current(g)?.kind === 'esper'
export const canOrder = (g: Game) => g.phase === 'stocking' && !g.wholesaleUsed
export function openShop(g: Game) {
  if (g.phase !== 'stocking') return false
  g.wholesaleUsed = true
  g.phase = 'day'
  sound(g, g.queue[0]?.kind === 'esper' ? 'esper' : 'click')
  return true
}
export function wholesale(g: Game, cart: number[], extras: number[] = [0, 0]) {
  if (!canOrder(g) || cart.length !== 5) return false
  if (
    extras.length !== 2 ||
    extras.some((n, i) => !Number.isInteger(n) || n < 0 || n + g.supplies[i] > 5)
  )
    return false
  let sum = extras[0] * 32 + extras[1] * 24
  for (let i = 0; i < 5; i++) {
    const n = cart[i]
    if (
      !Number.isInteger(n) ||
      n < 0 ||
      n + g.stock[i] > capacity(g) ||
      (i === 4 && n && !luxury(g))
    )
      return false
    sum += unitCost(g, i) * n
  }
  if (!sum || sum > g.cash) return false
  g.cash -= sum
  g.supplies = g.supplies.map((n, i) => n + extras[i])
  g.stock = g.stock.map((n, i) => n + cart[i])
  g.wholesaleUsed = true
  g.phase = 'day'
  g.notice = '清晨进货完成 · −₵' + sum
  sound(g, g.queue[0]?.kind === 'esper' ? 'esper' : 'trade')
  return true
}
export const repGain = (g: Game, e: Encounter) =>
  Math.min(
    100 - g.rep,
    Math.round(e.rep * (g.event === 5 ? 1.3 : 1) * (g.perks.includes(3) ? 1.3 : 1)),
  )
export function blocked(g: Game, e: Encounter, a: Action) {
  if (a === 'refuse') return ''
  if (a === 'appease') return e.kind !== 'esper' ? '不可安抚' : g.cash < hushCost ? '现金不足' : ''
  if (e.kind === 'seller') {
    const [[i, n]] = e.items
    if (i !== 5 && g.stock[i] + n > capacity(g)) return '货架空间不足'
    return g.cash < e.price ? '现金不足' : ''
  }
  return e.items.some(([i, n]) => g.stock[i] < n) ? '库存不足' : ''
}
export function earlyClose(g: Game) {
  if (g.phase !== 'day' || locked(g)) return false
  g.phase = 'prep'
  g.queue = []
  return true
}
export function setShowcase(g: Game, item: number) {
  if (!trading(g) || !Number.isInteger(item) || item < -1 || item > 4) return false
  if (item === 4 && !luxury(g)) return false
  g.showcase = item
  g.notice = item < 0 ? '已清空橱窗招牌' : `橱窗招牌：${goods[item].name}（售价 +10% · 吸引专客）`
  sound(g, 'click')
  return true
}
export function inspectSeller(g: Game, id: number) {
  const e = current(g)
  if (!e || e.id !== id || e.kind !== 'seller' || e.inspected || e.items[0][0] === 5) return false
  e.inspected = true
  if (e.tainted) {
    e.price = Math.max(1, Math.floor(e.price * 0.5))
    g.notice = '验出次品 · 已砍价至 5 折（₵' + e.price + '）'
    sound(g, 'electric')
  } else {
    g.notice = '验货合格 · 品质完好'
    sound(g, 'click')
  }
  return true
}
export function craft(g: Game, kind: 'water' | 'ammo') {
  if (!trading(g) || locked(g)) return false
  const idx = kind === 'water' ? 0 : 1
  const item = kind === 'water' ? 1 : 3
  const scrapCost = kind === 'water' ? 4 : 8
  const yieldQty = 2
  if (g.crafted[idx] >= 3 || g.scrap < scrapCost || g.stock[item] >= capacity(g)) return false
  g.scrap -= scrapCost
  g.crafted[idx]++
  const added = Math.min(yieldQty, capacity(g) - g.stock[item])
  g.stock[item] += added
  g.notice =
    kind === 'water'
      ? `净水器过滤完成 · 净水 +${added}（今日 ${g.crafted[0]}/3）`
      : `压弹机完工 · 弹药 +${added}（今日 ${g.crafted[1]}/3）`
  sound(g, 'trade')
  return true
}
function transact(g: Game, e: Encounter, price: number) {
  const buying = e.kind === 'seller'
  for (const [i, n] of e.items) {
    if (i === 5) g.scrap += n
    else g.stock[i] += buying ? n : -n
  }
  g.cash += buying ? -price : price
  if (!buying) {
    g.revenue += price
    g.total += price
    g.todaySales += price
  }
  if (buying && e.tainted && !e.inspected) {
    g.rep = Math.max(0, g.rep - 2)
    g.notice = '未验货收到次品 · 收购 −₵' + price + ' · 声望 −2'
    sound(g, 'impact')
    return
  }
  const gain = repGain(g, e)
  g.rep += gain
  g.notice = (buying ? '收购 −' : '售出 +') + '₵' + price + ' · 声望 +' + gain
  sound(g, buying ? 'trade' : 'cash')
}
export function deal(g: Game, id: number, action: Action) {
  const e = current(g)
  if (!e || e.id !== id || blocked(g, e, action)) return false
  if (action === 'accept') transact(g, e, e.price)
  else g.notice = '已拒绝交易'
  if (e.kind === 'esper') resolveEsper(g, e, action)
  g.queue.shift()
  g.traffic++
  g.visits++
  if(action==='accept' && e.kind!=='seller')g.helped++
  if (!g.queue.length) earlyClose(g)
  else if (g.queue[0]?.kind === 'esper') sound(g, 'esper')
  return true
}
