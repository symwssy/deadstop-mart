import { useEffect, useRef, useState } from 'react'
import { Radio, Flame, ShieldPlus, RadioTower, Sparkles, Search, Bell, Droplets, Hammer, LayoutGrid } from 'lucide-react'
import { airDrop, callAid, aidNames } from '../game/field'
import { cheapest, unitCost } from '../game/rules'
import { DeploymentLot, MunitionsDock } from './Deployment'
import { ItemIcon } from './ItemIcon'
import { boonText, broadcasts, goods, hushCost, strikeText, threats, zombies } from '../game/config'
import { hitProp, renderer, type CounterUi, type PropId } from '../game/renderer'
import {
  active,
  canOrder,
  capacity,
  craft,
  current,
  deal,
  blocked,
  forecast,
  inspectSeller,
  luxury,
  openShop,
  earlyClose,
  prepWarnings,
  setShowcase,
  shutter,
  advance,
  skill,
  tick,
  tier,
  tonight,
  trading,
  wallMax,
  wholesale,
} from '../game/engine'
import { play } from '../game/audio'
import { preview } from '../game/espers'
import type { Game, Action } from '../game/types'
import { Meter, type Drawer } from './TopHud'

type Props = {
  g: Game
  speed: number
  mute: boolean
  refresh: () => void
  checkpoint: () => void
  warnReinforce: () => void
  openDrawer: (d: Drawer) => void
  openWall: () => void
}

export function GameCanvas(props: Props) {
  const { g, speed, refresh, checkpoint, warnReinforce, openDrawer, openWall } = props
  const ref = useRef<HTMLCanvasElement>(null),
    latest = useRef(props),
    hoveredRef = useRef<PropId | null>(null),
    dragRef = useRef<{ active: boolean; y0: number } | null>(null),
    holdRef = useRef<number | null>(null)

  const uiRef = useRef<CounterUi>({
    trayOffset: 0,
    trayPulse: 0,
    registerPop: 0,
    cashShake: 0,
    gapTimer: 0,
    scanFlash: 0,
    craftWaterAnim: 0,
    craftAmmoAnim: 0,
    flyItems: [],
    coins: [],
    highlightShelf: [],
  })

  const [hovered, setHovered] = useState<PropId | null>(null)
  const [pinned, setPinned] = useState<'radar' | 'radio' | null>(null)
  const [extras, setExtras] = useState([0, 0])
  const [cart, setCart] = useState([0, 0, 0, 0, 0])
  const [prepKind, setPrepKind] = useState(-1)
  const [prepSource, setPrepSource] = useState(-1)
  const [gap, setGap] = useState(0)
  const gapRef = useRef(0)

  function setGapBoth(val: number) {
    gapRef.current = val
    uiRef.current.gapTimer = val
    setGap(val)
  }

  function selectPrep(k: number, from = -1) {
    setPrepKind(k)
    setPrepSource(from)
  }

  function resetOrder() {
    setCart([0, 0, 0, 0, 0])
    setExtras([0, 0])
  }

  latest.current = props
  useEffect(() => {
    resetOrder()
    selectPrep(-1)
    setGapBoth(0)
  }, [g.day, g.phase])

  useEffect(() => {
    const cur = gapRef.current > 0 ? undefined : current(g)
    uiRef.current.highlightShelf =
      cur && cur.kind !== 'seller' ? cur.items.map(([i]) => i).filter((i) => i < 5) : []
    uiRef.current.shelfOrder = order
  })

  useEffect(() => {
    const draw = renderer(ref.current!)
    let last = performance.now(),
      uiTime = 0,
      saveAt = 0,
      frame = 0,
      t = 0
    function update(now: number) {
      const p = latest.current,
        phase = g.phase,
        rawDt = Math.max(0, Math.min(0.1, (now - last) / 1000)),
        dt = rawDt * (!p.speed ? 0 : phase === 'night' ? p.speed : 1)
      last = now
      t += dt
      if (dt > 0) tick(g, dt)
      if (phase !== g.phase) p.checkpoint()
      if (g.sounds.length) {
        if (!p.mute) for (const s of new Set(g.sounds)) play(s)
        g.sounds = []
      }
      // Smooth spring updates for tactile counter feedback
      const u = uiRef.current
      if (gapRef.current > 0 && p.speed && phase === 'day') {
        const nextGap = Math.max(0, gapRef.current - rawDt)
        const prevSec = Math.ceil(gapRef.current),
          nextSec = Math.ceil(nextGap)
        gapRef.current = nextGap
        u.gapTimer = nextGap
        if (nextGap === 0 || prevSec !== nextSec) {
          if (nextGap === 0 && !p.mute) play(g.queue[0]?.kind === 'esper' ? 'esper' : 'click')
          setGap(nextGap)
        }
      }
      if (!dragRef.current?.active) u.trayOffset *= Math.max(0, 1 - rawDt * 12)
      u.trayPulse = Math.max(0, u.trayPulse - rawDt * 3.5)
      u.registerPop = Math.max(0, u.registerPop - rawDt * 2.4)
      u.cashShake = Math.max(0, u.cashShake - rawDt * 3.2)
      u.scanFlash = Math.max(0, u.scanFlash - rawDt * 2.6)
      u.craftWaterAnim = Math.max(0, u.craftWaterAnim - rawDt * 1.55)
      u.craftAmmoAnim = Math.max(0, u.craftAmmoAnim - rawDt * 1.8)
      u.flyItems = u.flyItems.filter((f) => {
        f.p += rawDt * 3.2
        return f.p < 1
      })
      u.coins = u.coins.filter((cn) => {
        cn.p += rawDt * 1.5
        cn.x += cn.vx * rawDt
        cn.y += cn.vy * rawDt
        if (!cn.text) cn.vy += 280 * rawDt
        return cn.p < 1
      })
      draw(g, t, trading(g) && g.phase !== 'prep' ? hoveredRef.current : null, u)
      if ((phase === 'night' && now - uiTime > 70) || phase !== g.phase) {
        uiTime = now
        p.refresh()
      }
      if (now - saveAt > 2000 && phase === 'night') {
        p.checkpoint()
        saveAt = now
      }
      frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [g])

  const outdoor = g.field.filter((u) => u.kind < 5).length
  const night = g.phase === 'night',
    inShop = trading(g) && g.phase !== 'prep',
    event = broadcasts[g.event],
    waitingNext = g.phase === 'day' && gap > 0 && g.queue.length > 0,
    e = waitingNext ? undefined : current(g),
    risk = e?.kind === 'esper' ? preview(g, e) : null,
    warnings = g.phase === 'prep' ? prepWarnings(g) : [],
    heat = tonight(g),
    lv = tier(heat),
    wave = g.wave.length ? g.wave : forecast(g),
    cap = capacity(g),
    order = cart.map((n, i) => Math.max(0, Math.min(n, cap - g.stock[i]))),
    orderCost = order.reduce(
      (sum, n, i) => sum + n * unitCost(g, i),
      extras[0] * 32 + extras[1] * 24,
    )

  function spawnCoins(text: string, count = 5) {
    const u = uiRef.current
    u.registerPop = 1
    u.coins.push({ x: 711, y: 342, vx: 0, vy: -58, p: 0, text })
    for (let i = 0; i < count; i++) {
      u.coins.push({
        x: 711 + (i - 2) * 8,
        y: 356,
        vx: (i - 2) * 34,
        vy: -120 - (i % 3) * 32,
        p: 0,
      })
    }
  }

  function triggerShake() {
    uiRef.current.cashShake = 1
    if (!props.mute) play('click')
  }

  function tapCrate(i: number, delta: number) {
    if (!speed || g.phase !== 'stocking') return
    if (i === 4 && !luxury(g)) {
      triggerShake()
      return
    }
    setCart((prev) => {
      const cur = Math.max(0, Math.min(prev[i], cap - g.stock[i]))
      const next = Math.max(0, Math.min(cap - g.stock[i], cur + delta))
      if (next === cur) {
        if (delta > 0) triggerShake()
        return prev
      }
      const nextOrder = prev.map((q, j) => (j === i ? next : Math.max(0, Math.min(q, cap - g.stock[j]))))
      const nextCost = nextOrder.reduce(
        (sum, n, j) => sum + n * unitCost(g, j),
        extras[0] * 32 + extras[1] * 24,
      )
      if (delta > 0 && nextCost > g.cash) {
        triggerShake()
        return prev
      }
      if (delta > 0) {
        uiRef.current.flyItems.push({
          item: i,
          x0: 450,
          y0: 370,
          x1: 74,
          y1: 120 + i * 43,
          p: 0,
        })
        uiRef.current.trayPulse = 0.65
        if (!props.mute) play('click')
      }
      return nextOrder
    })
  }

  function startHold(i: number) {
    tapCrate(i, 1)
    stopHold()
    let delay = 220
    const step = () => {
      tapCrate(i, 1)
      delay = Math.max(85, delay - 28)
      holdRef.current = window.setTimeout(step, delay)
    }
    holdRef.current = window.setTimeout(step, 340)
  }

  function stopHold() {
    if (holdRef.current !== null) {
      clearTimeout(holdRef.current)
      holdRef.current = null
    }
  }

  function commit(ok: boolean | void) {
    if (ok !== false) {
      checkpoint()
      refresh()
    }
  }

  function finishStocking() {
    if (!speed || g.phase !== 'stocking') return
    if (orderCost > g.cash) {
      triggerShake()
      return
    }
    if (orderCost > 0) {
      if (wholesale(g, order, extras)) {
        spawnCoins('−₵' + orderCost, 4)
        resetOrder()
        commit()
      }
    } else {
      commit(openShop(g))
    }
  }

  function choose(a: Action) {
    if (!speed || !e) return
    if (blocked(g, e, a)) {
      uiRef.current.cashShake = 1
      if (!props.mute) play('click')
      return
    }
    const ok = deal(g, e.id, a)
    if (ok) {
      if (a === 'accept') {
        uiRef.current.trayOffset = 1
        spawnCoins((e.kind === 'seller' ? '−₵' : '+₵') + e.price, 6)
        for (const [i] of e.items) {
          if (i < 5)
            uiRef.current.flyItems.push({
              item: i,
              x0: e.kind === 'seller' ? 450 : 72,
              y0: e.kind === 'seller' ? 355 : 120 + i * 42,
              x1: e.kind === 'seller' ? 72 : 450,
              y1: e.kind === 'seller' ? 120 + i * 42 : 250,
              p: 0,
            })
        }
      } else if (a === 'appease') {
        spawnCoins('−₵' + hushCost, 4)
      } else {
        uiRef.current.trayOffset = -1
      }
      if (g.phase === 'day' && g.queue.length > 0) setGapBoth(3.2)
      commit()
    }
  }

  function cycleShowcase() {
    if (!speed) return
    const maxItem = luxury(g) ? 4 : 3
    const next = g.showcase >= maxItem ? -1 : g.showcase + 1
    if (setShowcase(g, next)) {
      if (gapRef.current > 0) setGapBoth(Math.min(3.5, Math.max(gapRef.current, 1.8)))
      commit()
    }
  }

  function runCraft(kind: 'water' | 'ammo') {
    if (!speed) return
    if (craft(g, kind)) {
      const targetItem = kind === 'water' ? 1 : 3
      const mx = kind === 'water' ? 178 : 276,
        my = 368
      // 1. Scrap visibly flies from scrap plate into machine hopper
      uiRef.current.flyItems.push({ item: 5, x0: 680, y0: 388, x1: mx, y1: my - 18, p: 0 })
      // 2. Machine animates (bubbling purifier / slamming hydraulic press with sparks)
      if (kind === 'water') uiRef.current.craftWaterAnim = 1
      else uiRef.current.craftAmmoAnim = 1
      // 3. Finished product pops out of machine and flies onto shelf
      uiRef.current.flyItems.push({
        item: targetItem,
        x0: mx,
        y0: my,
        x1: 72,
        y1: 120 + targetItem * 42,
        p: -0.35,
      })
      uiRef.current.coins.push({
        x: mx,
        y: my - 26,
        vx: 0,
        vy: -42,
        p: 0,
        text: kind === 'water' ? '⚙−4 → 水+2' : '⚙−8 → 弹+2',
      })
      if (gapRef.current > 0) setGapBoth(Math.min(3.5, Math.max(gapRef.current, 1.8)))
      commit()
    } else {
      uiRef.current.cashShake = 0.8
    }
  }

  function runInspect() {
    if (!speed || !e || e.kind !== 'seller') return
    if (inspectSeller(g, e.id)) {
      uiRef.current.scanFlash = 1
      uiRef.current.trayPulse = 0.7
      commit()
    }
  }

  const inspect = inShop ? (hovered ?? pinned) : null
  function inspectText(id: PropId) {
    if (id === 'target')
      return `悬挂电子屏 · 本期目标 ₵${g.revenue}/${g.target}（${g.revenue >= g.target ? '已达标，守夜后可升级或换场' : '累计售货计入'}）`
    if (id === 'stock')
      return `左侧货架 · ${canOrder(g) ? '点击下方货箱装货（长按连装，右键退回）' : `余货：食${g.stock[0]} 水${g.stock[1]} 药${g.stock[2]} 弹${g.stock[3]}${luxury(g) ? ' 奢' + g.stock[4] : ''}`}`
    if (id === 'sign')
      return g.phase === 'stocking' ? '翻牌开门 · 确认今日进货并开始营业' : '营业中'
    if (id === 'showcase')
      return `橱窗招牌 · ${g.showcase >= 0 ? `正在热推「${goods[g.showcase].name}」（售价 +10%，吸引专客）` : '空置'}，点击切换展示品`
    if (id === 'craftWater')
      return `便携净水机 · 点击投入 ⚙4 废料过滤 +2 瓶装净水（今日剩余 ${3 - g.crafted[0]}/3 次，当前废料 ⚙${Math.floor(g.scrap)}）`
    if (id === 'craftAmmo')
      return `液压压弹机 · 点击投入 ⚙8 废料压制 +2 弹药工具（今日剩余 ${3 - g.crafted[1]}/3 次，当前废料 ⚙${Math.floor(g.scrap)}）`
    if (id === 'wall')
      return '柜台旁的留言墙 · 点击查看街坊互助便签，或每天自贴 1 张纸条'
    if (id === 'bell')
      return '服务铃 · 点击立刻叫下一位顾客上前'
    if (id === 'tray')
      return e ? '交易托盘 · 点击或向上推盘成交，向下拉回拒客' : '交易托盘'
    if (id === 'register')
      return e?.kind === 'esper'
        ? `收银机 · 点击直接抽 ₵${hushCost} 安抚异能者`
        : `收银机 · 现金 ₵${g.cash.toLocaleString()} · 废料 ⚙${Math.floor(g.scrap)}`
    if (id === 'defense')
      return `堡垒配电箱 & 晶核罐 · 废料 ⚙${Math.floor(g.scrap)} · 晶核 ◈${g.cores} · 点击加固与建造`
    if (id === 'radar')
      return `声呐雷达 · 热度 ${Math.floor(heat)}（Lv.${lv} ${threats[lv - 1]}）· 今晚预计 ${wave.length} 只：${zombies
        .map((z, i) => {
          const n = wave.filter((k) => k === i).length
          return n ? `${z.name}×${n}` : ''
        })
        .filter(Boolean)
        .join(
          ' ',
        )}${g.boon ? ' · 恩惠：' + boonText[g.boon] : ''}${g.strike ? ' · 报复：' + strikeText[g.strike] : ''}`
    return `末世无线电 · 今日播报「${event[0]}」：${event[1]}`
  }

  return (
    <main className="stage">
      <div className="field">
        <div className="scene">
          <canvas
            className={inShop && hovered ? 'interactive' : ''}
            aria-label={g.phase === 'prep' || night ? '超市外停车场' : '末日便利店街区'}
            ref={ref}
            onPointerDown={(ev) => {
              if (!inShop || !speed) return
              const hit = hitProp(ev.currentTarget, ev.clientX, ev.clientY)
              if (g.phase === 'stocking' && hit && hit.startsWith('shelf') && ev.button === 0) {
                startHold(Number(hit.slice(5)))
                return
              }
              if (hit === 'tray' && e) {
                dragRef.current = { active: true, y0: ev.clientY }
                ev.currentTarget.setPointerCapture(ev.pointerId)
              }
            }}
            onContextMenu={(ev) => {
              if (g.phase !== 'stocking' || !speed) return
              const hit = hitProp(ev.currentTarget, ev.clientX, ev.clientY)
              if (hit && hit.startsWith('shelf')) {
                ev.preventDefault()
                tapCrate(Number(hit.slice(5)), -1)
              }
            }}
            onPointerMove={(ev) => {
              if (dragRef.current?.active && e) {
                const dy = dragRef.current.y0 - ev.clientY
                uiRef.current.trayOffset = Math.max(-1, Math.min(1, dy / 42))
                return
              }
              if (!inShop) {
                if (hoveredRef.current) {
                  hoveredRef.current = null
                  setHovered(null)
                }
                return
              }
              const hit = hitProp(ev.currentTarget, ev.clientX, ev.clientY)
              if (hit !== hoveredRef.current) {
                hoveredRef.current = hit
                setHovered(hit)
              }
            }}
            onPointerUp={(ev) => {
              stopHold()
              if (!dragRef.current?.active) return
              const dy = dragRef.current.y0 - ev.clientY
              dragRef.current = null
              if (ev.currentTarget.hasPointerCapture(ev.pointerId))
                ev.currentTarget.releasePointerCapture(ev.pointerId)
              if (!e || !speed) return
              if (dy > 22 || Math.abs(dy) < 10) choose('accept')
              else if (dy < -22) choose('refuse')
            }}
            onPointerLeave={() => {
              stopHold()
              hoveredRef.current = null
              setHovered(null)
            }}
            onClick={(ev) => {
              if (!inShop || !speed) return
              const hit = hitProp(ev.currentTarget, ev.clientX, ev.clientY)
              if (hit === 'sign' && g.phase === 'stocking') {
                finishStocking()
              } else if (hit === 'wall') {
                openWall()
              } else if (hit === 'showcase') {
                cycleShowcase()
              } else if (hit === 'craftWater') {
                runCraft('water')
              } else if (hit === 'craftAmmo') {
                runCraft('ammo')
              } else if (hit === 'bell' && waitingNext) {
                setGapBoth(0)
                if (!props.mute) play(g.queue[0]?.kind === 'esper' ? 'esper' : 'click')
              } else if (hit === 'register' && e?.kind === 'esper') {
                choose('appease')
              } else if (hit === 'stock' || (hit && hit.startsWith('shelf'))) {
                if (g.phase === 'stocking') return
                if (e && e.kind !== 'seller') {
                  uiRef.current.trayPulse = 1
                  for (const [i] of e.items) {
                    if (i < 5)
                      uiRef.current.flyItems.push({
                        item: i,
                        x0: 72,
                        y0: 120 + i * 42,
                        x1: 450,
                        y1: 360,
                        p: 0,
                      })
                  }
                  if (!props.mute) play('click')
                } else {
                  setPinned(null)
                }
              } else if (hit === 'defense') {
                setPinned(null)
                openDrawer('defense')
              } else if (hit === 'radar' || hit === 'radio') {
                setPinned((cur) => (cur === hit ? null : hit))
              } else {
                setPinned(null)
              }
            }}
          />

          {inShop && (
            <div className="floatingInfo">
              {inspect ? (
                <div className="diegeticTip">
                  {inspect === 'radar' ? <RadioTower size={15} /> : <Radio size={15} />}
                  <span>{inspectText(inspect)}</span>
                </div>
              ) : (
                <div className="whisperRadio" title={event[1]} onClick={() => setPinned('radio')}>
                  <span className="fmBadge">
                    <Radio size={13} />
                    FM
                  </span>
                  <strong>{event[0]}</strong>
                  <span className="fmDesc">
                    {['💧+25%', '拾荒×2 · 弹⚙↑', '✚ 需求×2', '热度减半', '尸潮+25% · ⚙+50%', '★+30%'][g.event]}
                  </span>
                </div>
              )}
            </div>
          )}

          {e && (
            <div
              key={e.id}
              className={'comicBubble ' + (e.kind === 'esper' ? 'esper ' + e.esper : '')}
              aria-live="polite"
            >
              <div className="bubbleHead">
                <b>{e.name}</b>
                {e.kind === 'esper' && risk ? (
                  <>
                    <span
                      className="powerTag"
                      style={{ borderColor: risk.meta.color, color: risk.meta.color }}
                    >
                      {risk.meta.title}
                    </span>
                    <small>{e.mood}</small>
                  </>
                ) : (
                  <small>{e.kind !== 'esper' ? e.role : ''}</small>
                )}
                {e.kind === 'seller' && e.items[0][0] < 5 && (
                  <span
                    className={
                      'inspectBadge ' +
                      (!e.inspected ? 'pending' : e.tainted ? 'bad' : 'ok')
                    }
                  >
                    {!e.inspected ? '未验货' : e.tainted ? '次品·5折' : '验货合格'}
                  </span>
                )}
                {!!risk?.hostile && <span className="red">敌意 {risk.hostile}天</span>}
              </div>
              <p className="bubbleQuote">“{e.line}”</p>
              <div className="bubbleItems">
                {e.items.map(([i, n]) => {
                  const before = i === 5 ? g.scrap : g.stock[i]
                  const after = before + (e.kind === 'seller' ? n : -n)
                  const warn =
                    after < 0
                      ? '缺' + -after
                      : i !== 5 && after > cap
                        ? '满架'
                        : i === 3 && after === 0 && g.turret
                          ? '弹尽'
                          : ''
                  return (
                    <span key={i} className="bubbleChip">
                      <ItemIcon index={i} />
                      <b style={{ color: goods[i].color }}>×{n}</b>
                      {warn && <em className="red">{warn}</em>}
                    </span>
                  )
                })}
                <strong className="gold">
                  {e.kind === 'seller' ? '−' : '+'}₵{e.price}
                </strong>
                {e.kind === 'esper' && risk && (
                  <b className="psi">
                    ◈{e.cores} ({risk.chance}%)
                  </b>
                )}
              </div>
              {risk && (
                <div className="bubbleEsper">
                  <span style={{ color: risk.meta.color }}>
                    <Sparkles size={12} /> {risk.boonDesc.split('：')[0]}
                  </span>
                  <span className="red">
                    拒 {risk.risk}%：{risk.consequence.split('：')[0]}
                  </span>
                </div>
              )}
            </div>
          )}

          {g.phase === 'prep' && (
            <DeploymentLot
              g={g}
              kind={prepKind}
              source={prepSource}
              select={selectPrep}
              commit={commit}
              paused={!speed}
            />
          )}

          {!speed && active(g) && <div className="paused">已暂停</div>}
          {g.phase === 'summary' && (
            <div className="daily">
              <strong>第 {g.day} 夜 · 守店成功</strong>
              <p>
                销售 ₵ {g.todaySales}　击杀 {g.todayKills}　废料 +{Math.floor(g.loot)}
              </p>
              <button onClick={() => commit(advance(g))}>开始新一天 ›</button>
            </div>
          )}
        </div>

        {g.phase === 'stocking' && (
          <div className="crateDock slimStockBar" aria-live="polite">
            {g.dryDays > 0 && (
              <div role="alert" className="dryAlert">
                清算预警 {g.dryDays}/3 · 最低进价 ₵{cheapest(g)}
                {g.dryDays === 2 ? '（明早仍无货将破产）' : ''}
              </div>
            )}
            <div className="stockStrip">
              <span className="stockHint">
                <b>← 货架</b>
              </span>
              <div className="stockActions">
                {orderCost > 0 && (
                  <button className="tacBtn" disabled={!speed} onClick={resetOrder}>
                    清空
                  </button>
                )}
                {['燃油', '零件'].map((name, i) => {
                  const unit = i ? 24 : 32
                  return (
                    <button
                      key={name}
                      className={'tacBtn ' + (extras[i] ? 'picked' : '')}
                      disabled={!speed || g.supplies[i] >= 5}
                      title={`${name} · ₵${unit} · ${g.supplies[i]}/5`}
                      onClick={() => {
                        const next = (extras[i] + 1) % (6 - g.supplies[i])
                        const cand = extras.map((v, j) => (i === j ? next : v))
                        const candCost =
                          order.reduce((s, q, j) => s + q * unitCost(g, j), 0) +
                          cand[0] * 32 +
                          cand[1] * 24
                        if (candCost > g.cash && next > extras[i]) {
                          triggerShake()
                          return
                        }
                        setExtras(cand)
                        if (!props.mute) play('click')
                      }}
                    >
                      <b>{name}</b>
                      <span>₵{unit}</span>
                      {extras[i] > 0 && <em className="mint">+{extras[i]}</em>}
                    </button>
                  )
                })}
                <button
                  className={'flipSignBtn slim ' + (orderCost > 0 ? 'primary' : '')}
                  disabled={!speed}
                  onClick={finishStocking}
                >
                  <b>{orderCost > 0 ? `−₵${orderCost} · 开门 ›` : '开门 ›'}</b>
                </button>
              </div>
            </div>
          </div>
        )}

        {waitingNext && (
          <div className="gapBar" aria-live="polite">
            <span className="gapStatus">
              <b>{Math.ceil(gap)}s</b>
            </span>
            <button
              disabled={!speed || g.crafted[0] >= 3 || g.scrap < 4 || g.stock[1] >= cap}
              onClick={() => runCraft('water')}
              title="净水机：⚙4 → 净水+2"
            >
              <Droplets size={15} />
              ⚙4→💧2
            </button>
            <button
              disabled={!speed || g.crafted[1] >= 3 || g.scrap < 8 || g.stock[3] >= cap}
              onClick={() => runCraft('ammo')}
              title="压弹机：⚙8 → 弹药+2"
            >
              <Hammer size={15} />
              ⚙8→弹2
            </button>
            <button disabled={!speed} onClick={cycleShowcase} title="切换橱窗陈列 (+10%)">
              <LayoutGrid size={15} />
              {g.showcase >= 0 ? goods[g.showcase].short + ' +10%' : '橱窗'}
            </button>
            <button
              className="primary"
              disabled={!speed}
              onClick={() => {
                setGapBoth(0)
                if (!props.mute) play(g.queue[0]?.kind === 'esper' ? 'esper' : 'click')
              }}
            >
              <Bell size={15} />
              叫客 ›
            </button>
          </div>
        )}

        {e && (
          <div className={'counterBar ' + (e.kind === 'esper' ? 'esper' : '')}>
            <div className="dealButtons two">
              <button
                disabled={!speed || !!blocked(g, e, 'accept')}
                className="primary"
                onClick={() => choose('accept')}
              >
                {blocked(g, e, 'accept') ||
                  (e.kind === 'seller'
                    ? `收购 −₵${e.price}`
                    : risk
                      ? `交付 · ◈`
                      : `成交 +₵${e.price}`)}
              </button>
              {e.kind === 'seller' && e.items[0][0] < 5 && !e.inspected && (
                <button className="inspectBtn" disabled={!speed} onClick={runInspect}>
                  <Search size={15} />
                  验货
                </button>
              )}
              {risk && (
                <button
                  disabled={!speed || !!blocked(g, e, 'appease')}
                  onClick={() => choose('appease')}
                >
                  安抚 −₵{hushCost}
                </button>
              )}
              <button
                className={risk ? 'danger' : ''}
                disabled={!speed}
                onClick={() => choose('refuse')}
              >
                {risk ? `拒绝 ${risk.risk}%` : '拒客'}
              </button>
            </div>
            <button
              className="closeDay"
              disabled={!speed || !!risk}
              onClick={() => commit(earlyClose(g))}
            >
              {risk ? '需处理' : '打烊 ›'}
            </button>
          </div>
        )}

        {(g.phase === 'prep' || g.phase === 'shutter') && (
          <MunitionsDock
            g={g}
            kind={prepKind}
            source={prepSource}
            select={selectPrep}
            warnings={warnings}
            commit={commit}
            paused={!speed}
            openDefense={() => openDrawer('defense')}
            pullShutter={() => {
              if (warnings.length) warnReinforce()
              else commit(shutter(g))
            }}
          />
        )}

        {night && (
          <div className="nightBar">
            <div>
              <b className={!g.turret && !g.coil && !outdoor ? 'red' : ''}>
                {outdoor
                  ? '场外武器 ×' + outdoor
                  : g.turret
                    ? '自动炮台 ×' + g.turret
                    : g.coil
                      ? '电弧线圈拦截'
                      : '无自动火力'}
              </b>
              <div className="meta">
                {g.empTimer
                  ? 'EMP 停机 ' + Math.ceil(g.empTimer) + 's'
                  : g.acidJam
                    ? '酸液干扰中'
                    : outdoor
                      ? '燃油 ' + g.supplies[0] + ' · 弹药 ' + g.stock[3]
                      : g.turret
                        ? g.stock[3]
                          ? '弹药 ' + g.stock[3] + ' · 自动开火'
                          : '弹尽 · 备用低伤'
                        : g.coil
                          ? '免弹药链式电击'
                          : '请靠防线与技能撑过今晚'}
              </div>
              {g.boon && <div className="boonInline">{boonText[g.boon]}</div>}
            </div>
            <div className="grow">
              <b>
                防线 {g.wall} / {wallMax(g)}
              </b>
              {!!g.shield && <b className="psi">　护盾 {g.shield}</b>}
              {g.barrier && <Meter n={g.shield} max={g.support[0] ? 85 : 60} color="#a294ff" />}
              <Meter n={g.wall} max={wallMax(g)} color="var(--mint)" />
            </div>
            {g.boon && (
              <button onClick={() => commit(callAid(g))} disabled={!speed || g.aidUsed}>
                {aidNames[g.boon]}
                {g.aidUsed ? (g.aidTime ? ' ' + Math.ceil(g.aidTime) + 's' : ' · 已用') : ''}
              </button>
            )}
            <button
              disabled={!speed || g.air || g.cash < 55 || g.stock[3] >= cap}
              onClick={() => commit(airDrop(g))}
            >
              {g.air ? '已空投' : '空投 +8 · ₵55'}
            </button>
            <button
              disabled={!speed || g.scrap < 15 || g.patch > 0 || g.wall === wallMax(g)}
              onClick={() => commit(skill(g, 'q'))}
            >
              <ShieldPlus />
              [Q] {g.patch ? Math.ceil(g.patch) + 's' : '加固 ⚙15'}
            </button>
            <button
              disabled={!speed || g.cash < 40 || g.bottle > 0}
              onClick={() => commit(skill(g, 'e'))}
            >
              <Flame />
              [E] {g.bottle ? Math.ceil(g.bottle) + 's' : '燃烧瓶 ₵40'}
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
