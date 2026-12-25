import { Shield, RadioTower, X } from 'lucide-react'
import { boonText, zombies, strikeText } from '../game/config'
import { builds, build, locked, forecast, trading, current } from '../game/engine'
import { preview } from '../game/espers'
import type { Game } from '../game/types'
import type { Drawer } from './TopHud'

export function ControlPanel({
  g,
  drawer,
  setDrawer,
  paused,
  checkpoint,
  evacuate,
}: {
  g: Game
  drawer: Drawer
  setDrawer: (d: Drawer) => void
  paused: boolean
  checkpoint: () => void
  evacuate: () => void
}) {
  if (!drawer) return null
  const wave = g.wave.length ? g.wave : forecast(g)
  const e = current(g),
    risk = e?.kind === 'esper' ? preview(g, e) : null
  const levels = ['', '', g.turret, g.wire, g.gun, g.truck]

  return (
    <div className="drawerBackdrop" onClick={() => setDrawer('')}>
      <aside className="drawer" onClick={(ev) => ev.stopPropagation()}>
        <div className="drawerTop">
          <div className="drawerTitle">
            <Shield size={18} />
            <b>防线与科技蓝图</b>
          </div>
          <button className="icon closeDrawer" aria-label="关闭抽屉" onClick={() => setDrawer('')}>
            <X />
          </button>
        </div>
        <section className="manage">
          <div className="between subhead">
            <b className="psi">◈ {g.cores} 晶核</b>
            <b>⚙ {Math.floor(g.scrap)} 废料</b>
          </div>
          <div className="rows upgrades">
            {builds(g).map(([name, price, max, desc, cores], i) => (
              <button
                key={name}
                disabled={paused || !trading(g) || max || g.scrap < price || g.cores < cores}
                title={desc}
                onClick={() => {
                  if (build(g, i)) checkpoint()
                }}
              >
                <span>
                  <b className={cores ? 'psi' : ''}>
                    {name} {levels[i] || ''}
                  </b>
                  <em>{desc}</em>
                </span>
                <strong>
                  {max ? (
                    i < 2 ? (
                      '完好'
                    ) : cores ? (
                      '已安装'
                    ) : (
                      '满级'
                    )
                  ) : (
                    <>
                      {cores > 0 && <span className="psi">◈{cores} </span>}⚙{price}
                    </>
                  )}
                </strong>
              </button>
            ))}
          </div>
          <div className="drawerFoot">
            <div className="between">
              <span className="meta flex items-center gap-1">
                <RadioTower size={14} /> 今晚预计 {wave.length} 只（
                {zombies
                  .map((z, i) => {
                    const n = wave.filter((k) => k === i).length
                    return n ? `${z.name}${n}` : ''
                  })
                  .filter(Boolean)
                  .join(' ')}
                ）
              </span>
              <button
                className="danger"
                disabled={paused || locked(g) || g.revenue >= g.target}
                onClick={evacuate}
              >
                紧急撤离
              </button>
            </div>
            {g.boon && <div className="psi meta">异能恩惠 · {boonText[g.boon]}</div>}
            {(g.strike || risk) && (
              <div className="red meta">
                {g.strike
                  ? '报复预警 · ' + strikeText[g.strike]
                  : '当前拒绝风险 ' + risk!.risk + '% · ' + risk!.consequence}
              </div>
            )}
          </div>
        </section>
      </aside>
    </div>
  )
}
