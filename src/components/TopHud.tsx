import { BookOpen, CircleHelp, MapPin, Play, Pause, Sun, Moon, Shield, StickyNote } from 'lucide-react'
import { venues } from '../game/config'
import { prepWarnings, trading } from '../game/engine'
import { unreadWallCount } from '../game/wall'
import type { Game } from '../game/types'
import { SoundButton } from './StartScreen'
export type Drawer = 'defense' | ''
export function Meter({ n, max, color }: { n: number; max: number; color?: string }) {
  return (
    <div className="bar">
      <i style={{ width: Math.min(100, Math.max(0, (n / max) * 100)) + '%', background: color }} />
    </div>
  )
}
export function TopHud({
  g,
  speed,
  setSpeed,
  mute,
  toggle,
  help,
  openAtlas,
  openWall,
  drawer,
  setDrawer,
}: {
  g: Game
  speed: number
  setSpeed: (n: number) => void
  mute: boolean
  toggle: () => void
  help: () => void
  openAtlas: () => void
  openWall: () => void
  drawer: Drawer
  setDrawer: (d: Drawer) => void
}) {
  const night = g.phase === 'night',
    inShop = trading(g),
    warnCount = prepWarnings(g).length,
    wallUnread = unreadWallCount(g)
  return (
    <header className="slimHud">
      <div className="hudLeft">
        <span className="hudVenue">
          <MapPin size={16} color="var(--gold)" />
          <strong>{venues[g.venue].name}</strong>
          <small>Lv.{g.level}</small>
        </span>
        <span className="hudSep" />
        <span className="hudPhase">
          {night ? <Moon size={15} /> : <Sun size={15} />}第 {g.day} 天 · 驻留 {g.stay} 天 ·{' '}
          {night
            ? '夜战 ' + Math.ceil(g.duration - g.elapsed) + 's'
            : g.phase === 'stocking'
              ? '清晨进货'
              : g.phase === 'day'
                ? '接待 ' + (g.traffic + 1) + '/' + g.slots
                : g.phase === 'prep'
                  ? '黄昏备战'
                  : g.phase === 'shutter'
                    ? '落闸中'
                    : '日结'}
        </span>
        {inShop && g.notice && <span className="hudNotice">{g.notice}</span>}
      </div>
      <div className="hudRight">
        {inShop && (
          <div className="drawerBtns">
            <button title="点击墙上彩色便签也可打开留言墙" onClick={openWall}>
              <StickyNote size={15} />
              留言墙
              {wallUnread > 0 && <i className="dot mintBg" />}
            </button>
            <button title="查看地图、商品与夜战武器解锁进度" onClick={openAtlas}>
              <BookOpen size={15} />
              解锁图鉴
            </button>
            <button
              className={drawer === 'defense' ? 'selBtn' : ''}
              title="点击配电箱或晶核罐也可打开"
              onClick={() => setDrawer(drawer === 'defense' ? '' : 'defense')}
            >
              <Shield size={15} />
              防线科技
              {warnCount > 0 ? <i className="dot redBg" /> : g.cores > 0 ? <i className="dot psiBg" /> : null}
            </button>
          </div>
        )}
        <div className="seg">
          {!night && (
            <button
              onClick={() => setSpeed(speed ? 0 : 1)}
              title={speed ? '暂停（空格）' : '继续（空格）'}
            >
              {speed ? <Pause size={14} /> : <Play size={14} />}
            </button>
          )}
          {night &&
            [0, 1, 2].map((n) => (
              <button
                key={n}
                className={speed === n ? 'sel' : ''}
                title={n ? n + ' 倍速' : '暂停（空格）'}
                onClick={() => setSpeed(n)}
              >
                {n ? n + '×' : <Pause size={13} />}
              </button>
            ))}
        </div>
        <SoundButton mute={mute} toggle={toggle} />
        <button className="icon" title="店长手册（Esc）" aria-label="店长手册" onClick={help}>
          <CircleHelp />
        </button>
      </div>
    </header>
  )
}
