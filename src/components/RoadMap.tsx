import { useState } from 'react'
import { Lock, MapPin, Navigation } from 'lucide-react'
import { venues } from '../game/config'
import { loadAtlas, mapEdges, regionTraits, unlockedVenues } from '../game/regions'
import type { Game } from '../game/types'

export function RoadMap({
  g,
  destinations,
  onSelect,
}: {
  g?: Game | null
  destinations?: number[]
  onSelect?: (venue: number) => void
}) {
  const atlas = loadAtlas()
  const unlocked = g ? unlockedVenues(g, atlas) : atlas.unlocked
  const current = g ? g.venue : -1
  const initialFocus = destinations?.[0] ?? (current >= 0 ? current : 0)
  const [focus, setFocus] = useState(initialFocus)

  const focusVenue = venues[focus] ?? venues[0]
  const focusTrait = regionTraits[focus] ?? regionTraits[0]
  const focusUnlocked = unlocked.includes(focus)
  const canMove = !!destinations?.includes(focus) && !!onSelect

  return (
    <div className="roadMapWrap">
      <div className="roadMapBoard">
        <svg viewBox="0 0 580 310" className="roadSvg" aria-hidden="true">
          <defs>
            <pattern id="mapGrid" width="28" height="28" patternUnits="userSpaceOnUse">
              <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#ffae1912" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="580" height="310" fill="url(#mapGrid)" />
          {/* Coastline / wasteland river silhouette for Bridge */}
          <path
            d="M 330 220 Q 410 230 580 280 L 580 310 L 310 310 Z"
            fill="#11283a"
            opacity="0.7"
          />
          {mapEdges.map(([a, b]) => {
            const p1 = regionTraits[a],
              p2 = regionTraits[b]
            const lit = unlocked.includes(a) && unlocked.includes(b)
            return (
              <line
                key={`${a}-${b}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={lit ? '#ffae19' : '#4a404f'}
                strokeWidth={lit ? 2.8 : 1.6}
                strokeDasharray={lit ? '8 5' : '4 6'}
                opacity={lit ? 0.85 : 0.45}
              />
            )
          })}
        </svg>

        {venues.map((v, i) => {
          const t = regionTraits[i]
          const isUnlocked = unlocked.includes(i)
          const isHere = i === current
          const isReachable = !!destinations?.includes(i)
          const isFocus = i === focus
          return (
            <button
              key={v.name}
              type="button"
              className={
                'mapPin ' +
                (isHere ? 'here ' : '') +
                (isReachable ? 'reachable ' : '') +
                (!isUnlocked ? 'locked ' : '') +
                (isFocus ? 'focused' : '')
              }
              style={{ left: `${(t.x / 580) * 100}%`, top: `${(t.y / 310) * 100}%` }}
              onMouseEnter={() => setFocus(i)}
              onClick={() => {
                setFocus(i)
                if (isReachable && onSelect && isFocus) onSelect(i)
              }}
            >
              <span className="pinHead">
                {!isUnlocked ? <Lock size={13} /> : <MapPin size={14} />}
              </span>
              <span className="pinLabel">
                {isUnlocked ? v.name.slice(0, 6) : '???'}
                {isHere && <em>当前</em>}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mapDossier">
        <div className="between">
          <div>
            <b>
              {focusUnlocked ? focusVenue.name : '未探索地区'}
              {focusUnlocked && <small>目标 ₵{focusVenue.target}</small>}
            </b>
            <div className="meta">
              {focusUnlocked
                ? `地形：${focusTrait.terrain}　·　行情：${focusTrait.economy}`
                : `解锁条件：${focusTrait.unlock}`}
            </div>
          </div>
          {canMove ? (
            <button className="primary" onClick={() => onSelect(focus)}>
              <Navigation size={15} />
              扎钉迁徙至此
            </button>
          ) : (
            <span className="meta">
              {focus === current
                ? '当前驻扎地'
                : !focusUnlocked
                  ? '尚未解锁'
                  : destinations
                    ? '本轮不可选'
                    : `已解锁 ${unlocked.length}/${venues.length}`}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
