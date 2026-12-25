import { useLayoutEffect, useRef, useState } from 'react'
import { AlertTriangle, Lock, Shield, ShieldPlus, Wrench } from 'lucide-react'
import { equipmentArt } from '../game/equipmentArt'
import type { Game } from '../game/types'
import { arsenal, canBuild, covers, fixCost, needsCore, place, row, salvage, service } from '../game/field'
import { terrainAt, terrainNames, unlockedWeapons, weaponUnlockMeta } from '../game/regions'
import { deploy, guns, kits, lanes, modes, patchLane, prepare } from '../game/plan'
import { wallMax } from '../game/rules'
import { boonText } from '../game/config'

export function Hardware({ kind }: { kind: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!
    c.clearRect(0, 0, 80, 80)
    equipmentArt(c)(kind, 36, 40, 0)
  }, [kind])
  return <canvas width={80} height={80} ref={ref} aria-hidden="true" />
}

export function DeploymentLot({
  g,
  kind,
  source,
  select,
  commit,
  paused,
}: {
  g: Game
  kind: number
  source: number
  select: (k: number, from?: number) => void
  commit: (ok: boolean) => void
  paused: boolean
}) {
  const [hover, aim] = useState(-1)
  const u = g.field.find((v) => v.cell === source),
    item = arsenal[kind]

  function drop(cell: number) {
    if (paused || !item) return
    const ok = place(g, cell, kind, u?.cell)
    if (ok) {
      select(-1)
      commit(true)
    }
  }

  const preview = hover >= 0 ? hover : source
  return (
    <div className="lot">
      <div className={'cells ' + (item ? 'placing' : '')} onMouseLeave={() => aim(-1)}>
        {Array.from({ length: 40 }, (_, cell) => {
          const placed = g.field.find((v) => v.cell === cell)
          const tk = terrainAt(g.venue, cell)
          const tInfo = tk ? terrainNames[tk] : null
          const blockedTile = !!tInfo && !tInfo.buildable
          const range = item && preview >= 0 && covers(kind, preview, row(cell), cell % 8)
          return (
            <button
              key={cell}
              disabled={paused || (blockedTile && !placed)}
              draggable={!!placed}
              title={tInfo ? `${tInfo.name}：${tInfo.tip}` : undefined}
              aria-label={
                row(cell) +
                1 +
                '排' +
                ((cell % 8) + 1) +
                '列 ' +
                (placed ? arsenal[placed.kind].name : tInfo ? tInfo.name : '空地')
              }
              className={
                (cell === source
                  ? 'chosen '
                  : range && !blockedTile
                    ? 'covered '
                    : placed && item
                      ? 'occupied '
                      : '') +
                (blockedTile ? 'blockedTile' : tk === 'power' ? 'bonusTile' : tk === 'acid' ? 'acidTile' : '')
              }
              onDragStart={(e) => {
                if (placed) {
                  select(placed.kind, cell)
                  e.dataTransfer.setData('text/plain', 'move')
                }
              }}
              onDragOver={(e) => {
                if (canBuild(g, cell)) {
                  e.preventDefault()
                  aim(cell)
                }
              }}
              onDrop={(e) => {
                e.preventDefault()
                drop(cell)
              }}
              onMouseEnter={() => aim(cell)}
              onFocus={() => aim(cell)}
              onClick={() => (placed ? select(placed.kind, cell) : drop(cell))}
            />
          )
        })}
      </div>
      {item && (
        <div className="cellFloat">
          <b>
            {item.name}
            {u ? ` · 耐久 ${Math.ceil(u.hp)}/${item.hp}` : ` · ₵${item.cost}`}
          </b>
          <span className="meta">
            {u ? '点空地移动' : '点绿格部署 · ' + item.info}
          </span>
          {u && (
            <>
              <button
                disabled={paused || !fixCost(u) || g.scrap < fixCost(u)}
                onClick={() => commit(service(g, u.cell, false))}
              >
                维修 ⚙{fixCost(u)}
              </button>
              <button
                disabled={paused}
                onClick={() => {
                  commit(service(g, u.cell, true))
                  select(-1)
                }}
              >
                {u.fresh ? '全额退 ₵' + item.cost : '拆解 +⚙' + salvage(u)}
              </button>
            </>
          )}
          <button onClick={() => select(-1)}>取消</button>
        </div>
      )}
    </div>
  )
}

export function MunitionsDock({
  g,
  kind,
  source,
  select,
  warnings,
  commit,
  paused,
  openDefense,
  pullShutter,
}: {
  g: Game
  kind: number
  source: number
  select: (k: number, from?: number) => void
  warnings: string[]
  commit: (ok: boolean | void) => void
  paused: boolean
  openDefense: () => void
  pullShutter: () => void
}) {
  const [roofOpen, setRoofOpen] = useState(false)
  const u = g.field.find((v) => v.cell === source)
  const max = wallMax(g) / 3

  return (
    <div className={'ammoCrateBar ' + (warnings.length ? 'warn' : '')}>
      {roofOpen && g.phase === 'prep' && (
        <div className="roofPopover">
          <div className="between">
            <b>屋顶防线 &amp; 物资支援</b>
            <button onClick={() => setRoofOpen(false)}>收起</button>
          </div>
          <div className="roofRow">
            {lanes.map((name, l) => (
              <button
                key={l}
                disabled={paused || g.scrap < 6 || g.fronts[l] >= max}
                onClick={() => commit(patchLane(g, l))}
              >
                <ShieldPlus size={14} />
                {name} {g.fronts[l]}/{max} · ⚙6
              </button>
            ))}
          </div>
          {g.turret > 0 && (
            <div className="roofTurrets">
              {g.positions.slice(0, g.turret).map((_, i) => (
                <div className="gunRow" key={i}>
                  {(['positions', 'weapons', 'priorities'] as const).map((key) => (
                    <select
                      key={key}
                      aria-label={i + 1 + '号屋顶炮' + key}
                      value={g[key][i]}
                      onChange={(e) => commit(deploy(g, i, key, +e.target.value))}
                    >
                      {(key === 'positions' ? lanes : key === 'weapons' ? guns : modes).map(
                        (m, j) => (
                          <option value={j} key={m}>
                            {m}
                          </option>
                        ),
                      )}
                    </select>
                  ))}
                </div>
              ))}
            </div>
          )}
          <div className="kitRow">
            {kits.map((label, i) => {
              const n = i < 3 ? g.stock[i] : g.supplies[i - 3]
              return (
                <button
                  key={i}
                  disabled={
                    paused || g.support[i] || n < [3, 2, 2, 1, 1][i] || (i === 2 && g.store >= 120)
                  }
                  onClick={() => commit(prepare(g, i))}
                >
                  {label} · {g.support[i] ? '已用' : '余' + n}
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="ammoRack" role="toolbar" aria-label="军火箱">
        {(() => {
          const openList = unlockedWeapons(g)
          const unlockedItems = arsenal.map((a, k) => ({ a, k })).filter(({ k }) => openList.includes(k))
          const lockedItems = arsenal.map((a, k) => ({ a, k })).filter(({ k }) => !openList.includes(k))
          return (
            <>
              {unlockedItems.map(({ a, k }) => {
                const coreReq = needsCore(k)
                return (
                  <button
                    key={k}
                    draggable={!paused && g.cash >= a.cost && (!coreReq || g.cores > 0)}
                    disabled={
                      paused || g.phase === 'shutter' || g.cash < a.cost || (coreReq && !g.cores)
                    }
                    className={'ammoSlot ' + (!u && k === kind ? 'armed' : '')}
                    title={a.name + '：' + a.info}
                    onDragStart={(e) => {
                      select(k)
                      e.dataTransfer.setData('text/plain', 'buy')
                    }}
                    onClick={() => select(k === kind && !u ? -1 : k)}
                  >
                    <Hardware kind={k} />
                    <b>{a.name}</b>
                    <span>
                      ₵{a.cost}
                      {coreReq ? '+◈' : ''}
                    </span>
                  </button>
                )
              })}
              {lockedItems.length > 0 && (
                <div
                  className="ammoSlot lockedSummary"
                  title={lockedItems
                    .map(({ a, k }) => `${a.name}（${weaponUnlockMeta[k]?.unlock ?? '推进解锁'}）`)
                    .join('\n')}
                >
                  <Lock size={16} />
                  <b>+{lockedItems.length} 待解锁</b>
                  <span>详见图鉴</span>
                </div>
              )}
            </>
          )
        })()}
      </div>

      <div className="crateTools">
        <div className="crateWallet">
          <b className="gold">₵{g.cash}</b>
          <span className="meta">
            ⚙{Math.floor(g.scrap)} · ◈{g.cores}
          </span>
          {g.boon && <span className="boonBadge">{boonText[g.boon].split('：')[0]}</span>}
        </div>
        <div className="crateMiniBtns">
          <button
            disabled={paused || g.phase === 'shutter'}
            className={roofOpen ? 'selBtn' : ''}
            onClick={() => setRoofOpen((v) => !v)}
          >
            <Wrench size={14} />
            屋顶 / 支援
          </button>
          <button disabled={paused || g.phase === 'shutter'} onClick={openDefense}>
            <Shield size={14} />
            防线蓝图
          </button>
        </div>
      </div>

      <button
        className={'shutterLever ' + (warnings.length ? 'warn' : '')}
        disabled={paused || g.phase === 'shutter'}
        title={warnings.length ? warnings.join('；') : '拉下铁闸进入夜战'}
        onClick={pullShutter}
      >
        {warnings.length > 0 && <AlertTriangle size={16} />}
        <span>{g.phase === 'shutter' ? '落闸中…' : '拉闸迎战'}</span>
        <small>{warnings.length ? `${warnings.length} 项提醒` : 'IRON SHUTTER'}</small>
      </button>
    </div>
  )
}
