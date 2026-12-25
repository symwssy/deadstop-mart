import { useState } from 'react'
import { arsenal, isWeapon, needsCore, row } from '../game/field'
import { luxury, unitLoad } from '../game/engine'
import {
  Store,
  Truck,
  Target,
  Trophy,
  AlertTriangle,
  ShieldPlus,
  Map as MapIcon,
  Package,
  Crosshair,
  Lock,
} from 'lucide-react'
import { FailureReport } from './FailureReport'
import { NoticeWall } from './NoticeWall'
import { RoadMap } from './RoadMap'
import { Hardware } from './Deployment'
import { ItemIcon } from './ItemIcon'
import { loadAtlas, unlockedWeapons, weaponUnlockMeta } from '../game/regions'
import type { Game } from '../game/types'
import {
  bonus,
  build,
  cargo,
  forecast,
  prepWarnings,
  relocate,
  shutter,
  upgrade,
  endless,
  wallMax,
} from '../game/engine'
import { goods, venues, perks } from '../game/config'
export type Panel = 'help' | 'evac' | 'reset' | 'reinforce' | 'atlas' | 'wall' | ''
export function Dialogs({
  g,
  panel,
  setPanel,
  restart,
  commit,
  saveNow,
  home,
}: {
  g: Game
  panel: Panel
  setPanel: (p: Panel) => void
  restart: () => void
  commit: () => void
  saveNow: () => void
  home: () => void
}) {
  const [picked, setPicked] = useState<number[]>([])
  const [codexTab, setCodexTab] = useState<'map' | 'goods' | 'weapons'>('map')
  const c = cargo(g, picked),
    win = g.phase === 'victory'
  const stats = (
    <div className="stats">
      生存 {g.day} 天　·　累计营业 ₵ {g.total.toLocaleString()}　·　迁徙 {g.moves} 次　·　扩建{' '}
      {g.upgrades} 次　·　击杀 {g.kills} 只
    </div>
  )
  const packing = g.field.some((u) => isWeapon(u.kind)) && (
    <div className="packing">
      <b>携带武器 · 每件占 {unitLoad} 格</b>
      <p>勾选后保留耐久与位置，未装车的设施按剩余耐久拆解。</p>
      {g.field
        .filter((u) => isWeapon(u.kind))
        .map((u) => (
          <label key={u.cell}>
            <input
              type="checkbox"
              checked={picked.includes(u.cell)}
              disabled={!picked.includes(u.cell) && (picked.length + 1) * unitLoad > g.truck}
              onChange={(e) =>
                setPicked(
                  e.target.checked ? [...picked, u.cell] : picked.filter((n) => n !== u.cell),
                )
              }
            />
            {row(u.cell) + 1}排{(u.cell % 8) + 1}列 · {arsenal[u.kind].name} · 耐久{' '}
            {Math.ceil(u.hp)}
          </label>
        ))}
    </div>
  )
  if (panel === 'wall') {
    return (
      <NoticeWall
        g={g}
        onClose={() => setPanel('')}
        onCommit={() => {
          saveNow()
        }}
      />
    )
  }
  if (panel === 'atlas') {
    const atlas = loadAtlas()
    const openWeapons = unlockedWeapons(g, atlas)
    const hasLux = luxury(g)
    return (
      <div className="overlay">
        <article className="decision">
          <div className="eyebrow">
            <MapIcon size={16} />
            废土解锁图鉴 · 地图 {atlas.unlocked.length}/{venues.length} · 武器{' '}
            {openWeapons.length}/{arsenal.length} · 累计击杀 {atlas.totalKills} 只
          </div>
          <div className="codexTabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={codexTab === 'map'}
              className={codexTab === 'map' ? 'selBtn' : ''}
              onClick={() => setCodexTab('map')}
            >
              <MapIcon size={14} />
              地图 ({atlas.unlocked.length}/{venues.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={codexTab === 'goods'}
              className={codexTab === 'goods' ? 'selBtn' : ''}
              onClick={() => setCodexTab('goods')}
            >
              <Package size={14} />
              商品 ({hasLux ? 5 : 4}/5)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={codexTab === 'weapons'}
              className={codexTab === 'weapons' ? 'selBtn' : ''}
              onClick={() => setCodexTab('weapons')}
            >
              <Crosshair size={14} />
              夜战武器 ({openWeapons.length}/{arsenal.length})
            </button>
          </div>
          {codexTab === 'map' && <RoadMap g={g} />}
          {codexTab === 'goods' && (
            <div className="codexGrid">
              {goods.slice(0, 5).map((item, i) => {
                const open = i < 4 || hasLux
                return (
                  <div key={item.name} className={'codexCard ' + (!open ? 'locked' : '')}>
                    <ItemIcon index={i} />
                    <div>
                      <b>
                        {!open && <Lock size={12} />} {item.name}
                      </b>
                      <p className="meta">
                        进价 ₵{item.cost} · 均价 ₵{item.price}
                      </p>
                      <small className={open ? 'mint' : 'gold'}>
                        {open ? '已解锁 · 可进货与橱窗陈列' : '解锁条件：声望 ≥ 25 或 店铺升至 Lv.2'}
                      </small>
                    </div>
                  </div>
                )
              })}
              <div className="codexCard locked">
                <span className="codexStub">?</span>
                <div>
                  <b>
                    <Lock size={12} /> 净水滤芯 / 抗辐药剂（待拓展）
                  </b>
                  <p className="meta">后续高阶商品蓝图位 · 预留于柜台工坊与图鉴</p>
                  <small className="meta">随后续地区与工坊升级逐步开放</small>
                </div>
              </div>
            </div>
          )}
          {codexTab === 'weapons' && (
            <div className="codexGrid">
              {arsenal.map((w, k) => {
                const open = openWeapons.includes(k)
                const meta = weaponUnlockMeta[k]
                return (
                  <div key={w.name} className={'codexCard ' + (!open ? 'locked' : '')}>
                    <Hardware kind={k} />
                    <div>
                      <b>
                        {!open && <Lock size={12} />} {w.name}{' '}
                        <span className="gold">
                          ₵{w.cost}
                          {needsCore(k) ? '+◈' : ''}
                        </span>
                      </b>
                      <p className="meta">{w.info}</p>
                      <small className={open ? 'mint' : 'gold'}>
                        {open
                          ? '已解锁 · 黄昏军火箱可布置于 5×8 停车场'
                          : `解锁条件：${meta?.unlock ?? '推进战役解锁'}`}
                      </small>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
          <div className="actions">
            <button className="primary" onClick={() => setPanel('')}>
              关闭图鉴
            </button>
          </div>
        </article>
      </div>
    )
  }
  if (panel === 'help')
    return (
      <div className="overlay">
        <article>
          <h2>店长手册</h2>
          <p>
            <b>店面实体道具</b>
            　顶棚挂屏显示本期营业目标；左侧货架与柜台批发夹可直看余货并点击查看库存；右侧声呐雷达查看今晚尸潮，配电箱与晶核罐点击打开防线与科技蓝图；左角收音机播报今日事件，收银机显示现金与废料。
          </p>
          <p>
            <b>清晨进货（开门前唯一一次）</b>
            　每天开店前的第一件事是结合无线电播报，在柜台自由挑选进货品类与数量。点击确认进货或直接开门后，当天进货功能立即关闭，营业期间只能通过拾荒卖家收购补货。声望
            25 或店铺升至二级解锁奢侈品。
          </p>
          <p>
            <b>白昼接待</b>
            　基础客流为四名买家、一名拾荒卖家和一名异能者。普通交易干脆利落，直接决定成交或拒绝。仅售货计入营业额。
          </p>
          <p>
            <b>异能者与超凡恩惠</b>　三位异能者各有鲜明异能表现与专属战斗恩惠：交付物资不仅有 70%
            获得晶核（首日及连空两次必得），还会为今晚解锁专属恩惠——<b>雷弧·拾电者</b>
            （炮台伤害与射速 +35%）、<b>灼焰·焚行者</b>（开战前 8 秒自动燃起烈焰火带）、
            <b>念力·引路人</b>（驱散 30% 尸潮并减速 25%）。安抚 ₵35
            零风险送客；拒绝会记仇三天并可能触发强力报复。
          </p>
          <p>
            <b>今日行情与备战</b>
            　热销标记代表普通订单更偏向该商品，不保证成交。进价和参考售价随广播变化。燃油与电子零件各限存
            5 件，随车携带，不占货舱。黄昏可消耗物资换取支援，每项每天一次。
          </p>
          <p>
            <b>停车场布防</b>
            　黄昏选中军需车装备后点击空格，也可拖放。购买扣现金，场外线圈另需一枚晶核。选中设施可移动、维修、回收。参战前全额退货，参战后按剩余耐久折算废料。守住的设施留到次日。换场时可选带武器，每件占五格。
          </p>
          <p>
            <b>五排与三个入口</b>
            　上下两排分别通向仓库与配电室，中排通向正门。屋顶炮可跨区支援，机枪和狙击塔守本排，霰弹塔覆盖相邻排，喷火器消耗燃油。自爆者死亡会炸伤周围设施。夜战可花
            ₵55 空投最多 8 发，一夜一次。成交的异能者还能主动支援一次，雷弧解除干扰并加速 5
            秒，灼焰延长火墙 5 秒，念力禁锢 4 秒。
          </p>
          <p>
            <b>黄昏加固与夜战塔防</b>
            　入夜前务必检查防线耐久并架设自动炮台、铁丝网、电弧线圈或晶能屏障；若防线受损或缺少火力，落闸前会触发加固提醒。夜晚由堡垒自动迎战（无需手动点击射击），可按
            Q 紧急加固、E 投燃烧瓶支援，店体归零即失败。
          </p>
          <p>
            <b>破产清算</b>
            　连续三个清晨无货可卖且现金低于当日最低进价，商店将停业。燃油、零件、晶核和废料不算可售库存。任一清晨有货或买得起商品，计数清零。
          </p>
          <p>
            <b>达标并守夜</b>
            　扩建保留防线与街区关系，迁徙清空热度和恩怨。四次达标获胜。空格暂停，每次接待后自动保存在本机。
          </p>
          {stats}
          <div className="actions">
            <button onClick={() => setPanel('reset')}>重置存档</button>
            <button onClick={home}>保存并返回标题</button>
            <button className="primary" onClick={() => setPanel('')}>
              继续游戏
            </button>
          </div>
        </article>
      </div>
    )
  if (panel === 'reinforce') {
    const warnings = prepWarnings(g)
    return (
      <div className="overlay">
        <article>
          <h2 className="warnTitle">
            <AlertTriangle />
            夜晚来临前 · 加固提醒
          </h2>
          <p>
            今晚预计来袭 <b>{forecast(g).length}</b>{' '}
            只丧尸，入夜后将无法维修、建塔或批发。当前防线仍有以下隐患：
          </p>
          <ul className="warnList">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
          <div className="actions">
            {g.wall < wallMax(g) && (
              <button
                disabled={g.scrap < 12}
                onClick={() => {
                  if (build(g, 0)) {
                    saveNow()
                    if (!prepWarnings(g).length) setPanel('')
                  }
                }}
              >
                <ShieldPlus />
                修复防线 ⚙12
              </button>
            )}
            {g.turret === 0 && !g.coil && !g.field.some((u) => u.kind < 5) && (
              <button
                disabled={g.scrap < 35}
                onClick={() => {
                  if (build(g, 2)) {
                    saveNow()
                    if (!prepWarnings(g).length) setPanel('')
                  }
                }}
              >
                架设屋顶炮 ⚙35
              </button>
            )}
            <button className="primary" onClick={() => setPanel('')}>
              返回加固
            </button>
            <button
              className="danger"
              onClick={() => {
                if (shutter(g)) commit()
              }}
            >
              仍然落闸迎战
            </button>
          </div>
        </article>
      </div>
    )
  }
  if (panel === 'reset' || panel === 'evac')
    return (
      <div className="overlay">
        <article>
          {panel === 'evac' && packing}
          <h2>{panel === 'reset' ? '重置存档？' : '紧急撤离？'}</h2>
          <p>
            {panel === 'reset'
              ? '当前进度将被删除，返回标题界面。此操作无法撤销。'
              : '将随机迁往低热度场地。本期进度清零，损失 ₵ ' +
                Math.ceil(g.cash * 0.3) +
                ' 和 ' +
                c.lost +
                ' 件超载货物，固定设施返还 ' +
                c.salvage +
                ' 废料。保留晶核和防爆玻璃，清空街区好感与仇恨。'}
          </p>
          <div className="actions">
            <button onClick={() => setPanel('')}>取消</button>
            <button
              className="danger"
              onClick={() => {
                if (panel === 'reset') restart()
                else {
                  relocate(g, 0, true, picked)
                  commit()
                }
              }}
            >
              确认{panel === 'reset' ? '重置' : '撤离'}
            </button>
          </div>
        </article>
      </div>
    )
  if (g.phase === 'defeat') return <FailureReport g={g} restart={restart} home={home} />
  if (win)
    return (
      <div className="overlay">
        <article className="text-center">
          <div className="endIcon">
            <Trophy />
          </div>
          <h2>末世商业传奇</h2>
          <p>补给网络已经建立，幸存者记住了你的招牌。</p>
          {stats}
          <div className="actions justify-center">
            <button onClick={restart}>重新开局</button>
            {win && (
              <button
                className="primary"
                onClick={() => {
                  endless(g)
                  commit()
                }}
              >
                继续无尽模式
              </button>
            )}
          </div>
        </article>
      </div>
    )
  if (g.phase !== 'decision') return null
  return (
    <div className="overlay">
      <article className="decision">
        <div className="eyebrow">
          <Target />第 {g.milestones} 次里程碑　·　销售 ₵ {g.revenue}　·　◈ {g.cores}{' '}
          晶核　·　防爆玻璃
          {g.glass ? '已安装' : '未安装'}
        </div>
        <h2>营业目标达成</h2>
        <div className="paths">
          <div>
            <h3>
              <Store />
              原地升级扩建
            </h3>
            <p>
              奖金 ₵ {bonus(g)}　·　下期目标 ₵ {Math.ceil(g.target * 1.85)}
              <br />
              <span className="red">保留热度 {Math.floor(g.heat)}，保留设施、好感与敌意</span>
            </p>
            {g.level >= 3 ? (
              <div className="stats">已达 Lv.3 上限，请选择下一站。</div>
            ) : (
              g.choices.map((i) => (
                <button
                  key={i}
                  onClick={() => {
                    upgrade(g, i)
                    commit()
                  }}
                >
                  <b>{perks[i][0]}</b>
                  <em>{perks[i][1]}</em>
                </button>
              ))
            )}
          </div>
          <div>
            <h3>
              <Truck />
              打包换场地
            </h3>
            <p>
              装车 {c.loaded}/{g.truck}　·　清仓 +₵ {c.refund}　·　拆解 +{c.salvage} 废料
              <br />
              携带晶核和防爆玻璃，热度、好感与仇恨清零
            </p>
            {packing}
            <RoadMap
              g={g}
              destinations={g.destinations}
              onSelect={(i) => {
                relocate(g, i, false, picked)
                commit()
              }}
            />
          </div>
        </div>
      </article>
    </div>
  )
}
