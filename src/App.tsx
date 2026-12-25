import { useCallback, useEffect, useReducer, useState } from 'react'
import { createGame, active, skill, trading } from './game/engine'
import { load, save, reset } from './game/storage'
import { unlock, play } from './game/audio'
import { StartScreen } from './components/StartScreen'
import { GameCanvas } from './components/GameCanvas'
import { TopHud, type Drawer } from './components/TopHud'
import { ControlPanel } from './components/ControlPanel'
import { Dialogs, type Panel } from './components/Dialogs'
export default function App() {
  const [initial] = useState(() => load())
  const [g, setGame] = useState(() => initial ?? createGame()),
    [started, setStarted] = useState(false)
  const [hasSave, has] = useState(!!initial),
    [panel, setPanel] = useState<Panel>(''),
    [drawer, setDrawer] = useState<Drawer>(''),
    [speed, setSpeed] = useState(1)
  const [mute, setMute] = useState(false),
    [error, setError] = useState(false)
  const [, refresh] = useReducer((n) => n + 1, 0)
  const checkpoint = useCallback(() => {
    const ok = save(g)
    has(ok)
    setError(!ok)
    return ok
  }, [g])
  useEffect(() => {
    if (g.phase !== 'night' && speed === 2) setSpeed(1)
    if (!trading(g)) setDrawer('')
  }, [g, g.phase, speed])
  function toggle() {
    unlock()
    if (mute) play('click')
    setMute(!mute)
  }
  function start(old: boolean) {
    unlock()
    if (!mute) play('trade')
    if (!old) {
      const fresh = createGame()
      setGame(fresh)
      const ok = save(fresh)
      has(ok)
      setError(!ok)
    }
    setStarted(true)
    setSpeed(1)
    setPanel('')
    setDrawer('')
  }
  function restart() {
    if (!panel) {
      start(false)
      return
    }
    if (!reset()) {
      setError(true)
      return
    }
    setGame(createGame())
    has(false)
    setStarted(false)
    setPanel('')
    setError(false)
  }
  useEffect(() => {
    if (!started) return
    function key(e: KeyboardEvent) {
      if (g.phase === 'shutter') return
      if (e.repeat) return
      if (e.key === 'Escape') {
        if (drawer) {
          setDrawer('')
          return
        }
        setPanel(panel ? '' : active(g) ? 'help' : '')
        return
      }
      if (panel || !active(g)) return
      if (e.code === 'Space') {
        e.preventDefault()
        setSpeed((n) => (n ? 0 : 1))
        return
      }
      const k = e.key.toLowerCase()
      if (speed && (k === 'q' || k === 'e')) {
        if (skill(g, k)) checkpoint()
        refresh()
      }
    }
    function hidden() {
      if (document.hidden) {
        checkpoint()
        if (active(g)) setSpeed(0)
      }
    }
    window.addEventListener('keydown', key)
    window.addEventListener('pagehide', checkpoint)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('pagehide', checkpoint)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [g, started, panel, drawer, speed, checkpoint])
  return (
    <div className="app" onPointerDown={unlock} onClick={refresh}>
      <div className="contents" inert={!!panel || (started && !active(g) && g.phase !== 'summary')}>
        {!started ? (
          <StartScreen
            saved={hasSave ? g : null}
            start={start}
            clear={() => setPanel('reset')}
            openAtlas={() => setPanel('atlas')}
            mute={mute}
            toggle={toggle}
          />
        ) : (
          <>
            <TopHud
              {...{ g, speed, setSpeed, mute, toggle, drawer, setDrawer }}
              openAtlas={() => setPanel('atlas')}
              openWall={() => setPanel('wall')}
              help={() => setPanel('help')}
            />
            <div className="layout fullStage">
              <GameCanvas
                {...{ g, mute, refresh, checkpoint }}
                openDrawer={setDrawer}
                openWall={() => setPanel('wall')}
                warnReinforce={() => setPanel('reinforce')}
                speed={panel ? 0 : g.phase === 'night' ? speed : Math.min(1, speed)}
              />
              <ControlPanel
                key={g.day}
                {...{ g, drawer, setDrawer, checkpoint }}
                paused={!speed}
                evacuate={() => {
                  setDrawer('')
                  setPanel('evac')
                }}
              />
            </div>
          </>
        )}
      </div>
      {(started || panel) && (
        <Dialogs
          key={g.day + panel}
          {...{ g, panel, setPanel, restart }}
          saveNow={checkpoint}
          commit={() => {
            setPanel('')
            checkpoint()
            refresh()
          }}
          home={() => {
            if (checkpoint()) {
              setStarted(false)
              setPanel('')
            }
          }}
        />
      )}
      {error && <div className="error">本地存档不可用，请检查浏览器存储权限。</div>}
    </div>
  )
}
