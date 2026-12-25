import { useEffect, useRef } from 'react'
import {
  ArrowRight,
  Play,
  RotateCcw,
  Store,
  Shield,
  Truck,
  Volume2,
  VolumeX,
  Radio,
  Map as MapIcon,
} from 'lucide-react'
import { titleArt } from '../game/titleArt'
import { loadAtlas } from '../game/regions'
import type { Game } from '../game/types'
import { venues } from '../game/config'
export function SoundButton({ mute, toggle }: { mute: boolean; toggle: () => void }) {
  return (
    <button
      className="icon"
      title={mute ? '开启声音' : '静音'}
      aria-label={mute ? '开启声音' : '静音'}
      onClick={toggle}
    >
      {mute ? <VolumeX /> : <Volume2 />}
    </button>
  )
}
export function StartScreen({
  saved,
  start,
  clear,
  mute,
  toggle,
  openAtlas,
}: {
  saved: Game | null
  start: (old: boolean) => void
  clear: () => void
  mute: boolean
  toggle: () => void
  openAtlas: () => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const atlas = loadAtlas()
  useEffect(() => {
    titleArt(canvas.current!)
  }, [])
  return (
    <div className="titleScreen">
      <canvas ref={canvas} aria-hidden="true" />
      <div className="shade" />
      <div className="titleTop flex justify-between items-center">
        <span className="flex items-center gap-2">
          <Radio size={19} /> 末世无线电　<span className="mono">FM 98.6</span>
        </span>
        <span className="flex items-center gap-2">
          <button onClick={openAtlas}>
            <MapIcon size={15} />
            废土图鉴 {atlas.unlocked.length}/{venues.length}
          </button>
          <SoundButton mute={mute} toggle={toggle} />
        </span>
      </div>
      <section className="titleContent">
        <div className="brand">
          <i /> DEADSTOP MART
        </div>
        <h1>
          末日<span>便利店</span>
        </h1>
        <h2>迁 徙 与 死 守</h2>
        <div className="steps">
          <div>
            <Store />
            <span>
              <b>白昼营业</b>六客上门，权衡异能订单
            </span>
          </div>
          <div>
            <Shield />
            <span>
              <b>黑夜守店</b>落闸迎战，电弧拦截尸潮
            </span>
          </div>
          <div>
            <Truck />
            <span>
              <b>达标抉择</b>原地扩建，或装车迁徙
            </span>
          </div>
        </div>
        <button className="primary begin" onClick={() => start(!!saved)}>
          <Play size={21} fill="currentColor" />
          {saved?.phase === 'defeat' ? '查看上局结算' : saved ? '继续上次存档' : '开始营业'}
          <ArrowRight className="ml-auto" />
        </button>
        {saved && (
          <div className="resume">
            <span>
              第 {saved.day} 天 · {venues[saved.venue].name}
            </span>
            <button onClick={clear}>
              <RotateCcw size={14} />
              重置存档
            </button>
          </div>
        )}
      </section>
      <div className="titleFoot">
        <span className="stripes" /> 末世公路 · 07 号补给站　/　V2
      </div>
    </div>
  )
}
