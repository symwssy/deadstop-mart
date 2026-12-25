import { drawItem } from './itemArt'
import { getArt } from './art/assets'
import type { Game, Encounter } from './types'
import { goods, venues } from './config'
import { capacity, luxury, prepWarnings, rush, tier, tonight, unitCost, wallMax } from './engine'
import { unreadWallCount } from './wall'
import { brush } from './brush'
type C = CanvasRenderingContext2D
export type PropId =
  | 'stock'
  | 'shelf0'
  | 'shelf1'
  | 'shelf2'
  | 'shelf3'
  | 'shelf4'
  | 'defense'
  | 'radar'
  | 'radio'
  | 'target'
  | 'tray'
  | 'register'
  | 'sign'
  | 'showcase'
  | 'bell'
  | 'craftWater'
  | 'craftAmmo'
  | 'wall'
export type PropBox = { id: PropId; x: number; y: number; w: number; h: number }
export type CounterUi = {
  trayOffset: number
  trayPulse: number
  registerPop: number
  cashShake: number
  gapTimer: number
  scanFlash: number
  craftWaterAnim: number
  craftAmmoAnim: number
  flyItems: { item: number; x0: number; y0: number; x1: number; y1: number; p: number }[]
  coins: { x: number; y: number; vx: number; vy: number; p: number; text?: string }[]
  highlightShelf: number[]
  shelfOrder?: number[]
}
let grainTile: HTMLCanvasElement | null = null
function getGrain() {
  if (grainTile) return grainTile
  const tile = document.createElement('canvas')
  tile.width = tile.height = 96
  const g = tile.getContext('2d')!
  let s = 1337
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 480; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,235,205,0.035)'
    g.fillRect(r() * 96, r() * 96, 1.5, 1.5)
  }
  for (let y = 0; y < 96; y += 6) {
    for (let x = 0; x < 96; x += 6) {
      g.fillStyle = 'rgba(0,0,0,0.025)'
      g.fillRect(x + (y % 12 ? 3 : 0), y, 1.5, 1.5)
    }
  }
  return (grainTile = tile)
}
export const propBoxes: PropBox[] = [
  { id: 'target', x: 266, y: 10, w: 368, h: 52 },
  { id: 'stock', x: 16, y: 72, w: 116, h: 254 },
  { id: 'shelf0', x: 20, y: 102, w: 108, h: 40 },
  { id: 'shelf1', x: 20, y: 145, w: 108, h: 40 },
  { id: 'shelf2', x: 20, y: 188, w: 108, h: 40 },
  { id: 'shelf3', x: 20, y: 231, w: 108, h: 40 },
  { id: 'shelf4', x: 20, y: 274, w: 108, h: 40 },
  { id: 'wall', x: 136, y: 72, w: 96, h: 58 },
  { id: 'sign', x: 142, y: 138, w: 92, h: 48 },
  { id: 'showcase', x: 142, y: 196, w: 92, h: 64 },
  { id: 'radio', x: 20, y: 344, w: 104, h: 64 },
  { id: 'craftWater', x: 132, y: 336, w: 92, h: 72 },
  { id: 'craftAmmo', x: 230, y: 336, w: 92, h: 72 },
  { id: 'tray', x: 336, y: 342, w: 228, h: 68 },
  { id: 'bell', x: 568, y: 310, w: 42, h: 30 },
  { id: 'register', x: 614, y: 344, w: 132, h: 64 },
  { id: 'radar', x: 778, y: 74, w: 98, h: 92 },
  { id: 'defense', x: 778, y: 176, w: 98, h: 146 },
  { id: 'defense', x: 754, y: 336, w: 124, h: 72 },
]
export function hitProp(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
): PropId | null {
  const b = canvas.getBoundingClientRect()
  if (!b.width || !b.height) return null
  const x = ((clientX - b.left) / b.width) * 900,
    y = ((clientY - b.top) / b.height) * 420
  for (let i = propBoxes.length - 1; i >= 0; i--) {
    const p = propBoxes[i]
    if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) return p.id
  }
  return null
}
const ink = '#120d0b',
  metal = '#312824'
function hazardBar(c: C, x: number, y: number, w: number, h: number) {
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  c.fillStyle = '#ffae19'
  c.fillRect(x, y, w, h)
  c.fillStyle = '#14121b'
  for (let i = x - h; i < x + w + h; i += 18) {
    c.beginPath()
    c.moveTo(i, y)
    c.lineTo(i + 9, y)
    c.lineTo(i + 9 - h, y + h)
    c.lineTo(i - h, y + h)
    c.closePath()
    c.fill()
  }
  c.restore()
}
function vista(c: C, g: Game, t: number) {
  const { box, line, circle, poly, label, glow } = brush(c)
  const dusk = g.phase === 'stocking' ? 0 : g.phase === 'day' ? g.traffic / g.slots : 1
  const painted = g.venue === 0 ? getArt('district0') : null
  if (painted) {
    const sw = painted.naturalWidth,
      sh = painted.naturalHeight
    const sc = Math.max(900 / sw, 350 / sh)
    c.save()
    c.imageSmoothingEnabled = true
    c.imageSmoothingQuality = 'high'
    c.drawImage(painted, (900 - sw * sc) / 2, (350 - sh * sc) / 2, sw * sc, sh * sc)
    c.restore()
    // Dynamic dusk atmosphere tint + drifting wasteland ash + wandering zombies
    box(0, 0, 900, 350, `rgba(18, 12, 34, ${dusk * 0.36})`)
    if (dusk > 0.25) {
      const glowG = c.createLinearGradient(0, 0, 0, 340)
      glowG.addColorStop(0, `rgba(42, 16, 48, ${dusk * 0.28})`)
      glowG.addColorStop(1, `rgba(255, 118, 46, ${dusk * 0.18})`)
      c.fillStyle = glowG
      c.fillRect(0, 0, 900, 340)
    }
    for (let i = 0; i < 20; i++) {
      const ex = ((i * 93 + t * 28) % 920) - 10,
        ey = 40 + (((i * 57 - t * 14) % 280) + 280) % 280
      box(ex, ey, 3, 1.8, i % 4 === 0 ? '#2ef2e2aa' : '#ff9838aa')
    }
    const heat = tonight(g)
    for (let i = 0; i < Math.min(28, Math.floor(heat / 4)); i++) {
      const zx = ((i * 317 + 125 + t * 4) % 720) + 95,
        zy = 252 + (i % 4) * 13
      c.save()
      c.translate(zx, zy)
      const zs = 0.65 + (i % 4) * 0.22
      c.scale(zs, zs)
      const step = 5 * Math.sin(t * 2 + i)
      circle(4, -13, 6, '#18141e')
      line(1, -9, -3, 6, ink, 11)
      for (const n of [-1, 1]) line(-3, 6, step * n - 4, 22, ink, 5)
      line(2, -6, 15, step / 2 - 6, ink, 4)
      box(6, -14, 2, 2, '#ff7145')
      c.restore()
    }
    if (g.strike === 'runners') {
      glow(690, 218, 72, '#a948ffaa')
      circle(683, 212, 3, '#f0bcff')
      circle(697, 212, 3, '#f0bcff')
    }
    return
  }
  const sky = c.createLinearGradient(0, 0, 0, 315)
  sky.addColorStop(0, '#181326')
  sky.addColorStop(0.45, '#592439')
  sky.addColorStop(0.82, '#c8502c')
  sky.addColorStop(1, '#ff9838')
  c.fillStyle = sky
  c.fillRect(-15, -15, 930, 360)
  c.globalAlpha = dusk
  const sunset = c.createLinearGradient(0, 0, 0, 325)
  sunset.addColorStop(0, '#0c081a')
  sunset.addColorStop(0.55, '#4c1436')
  sunset.addColorStop(1, '#d93d4a')
  c.fillStyle = sunset
  c.fillRect(-15, -15, 930, 360)
  c.globalAlpha = 1
  const sy = 76 + dusk * 130
  glow(628, sy, 180, '#ff4b3a88')
  // Retro-punk sliced wasteland sun
  c.save()
  c.beginPath()
  c.arc(628, sy, 48, 0, Math.PI * 2)
  c.clip()
  const sunG = c.createLinearGradient(0, sy - 48, 0, sy + 48)
  sunG.addColorStop(0, '#fff2b2')
  sunG.addColorStop(0.6, '#ff9634')
  sunG.addColorStop(1, '#ff2e7a')
  c.fillStyle = sunG
  c.fillRect(576, sy - 50, 104, 100)
  c.fillStyle = '#3c142e'
  for (let s = 10; s < 48; s += 8) c.fillRect(576, sy + s, 104, 2.5)
  c.restore()
  for (let j = 0; j < 18; j++) {
    const x = ((j * 137 + t * 5) % 1120) - 180,
      y = 34 + j * 10
    poly(j % 2 ? '#ff6a4526' : '#24122e3d', x, y, x + 86, y - 6, x + 168, y, x + 15, y + 4)
  }
  for (let i = 0; i < 33; i++) {
    const x = i * 29,
      y = 132 + Math.sin(i * 17) * 48
    box(x, y, 29, 200, '#2a182c94')
    box(x + 7, y - 9, 16, 13, '#2a182c94')
    if (i % 5 === 0) {
      line(x + 14, y - 9, x + 14, y - 28, '#1b1121', 2)
      circle(x + 14, y - 29, 2, Math.sin(t * 4 + i) > 0 ? '#ff2e7a' : '#2ef2e2')
    }
    for (let j = 0; j < 4; j++)
      box(x + 6, y + 7 + j * 18, 12, 5, (i + j) % 5 === 0 ? '#2ef2e255' : '#ff9f4344')
  }
  poly('#321c2c', 0, 205, 135, 160, 240, 231, 490, 254, 674, 204, 900, 161, 900, 322, 0, 322)
  const light = venues[g.venue].light
  box(0, 266, 900, 132, '#211924')
  for (let i = 0; i < 35; i++) box(i * 29, 268 + ((i * 13) % 70), 25 + (i % 5) * 9, 2.5, '#ff734044')
  for (const x of [295, 725]) {
    line(x, 82, x - 10, 278, '#1a1622', 8)
    line(x - 31, 98, x + 32, 98, '#1a1622', 6)
    for (const dy of [0, 10]) {
      c.strokeStyle = ink
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(x - 478, 89 + dy)
      c.quadraticCurveTo(x - 250, 210 + dy, x, 92 + dy)
      c.stroke()
    }
  }
  if (g.venue === 0) {
    for (const x of [162, 268]) {
      box(x, 145, 12, 130, '#2a202c')
      box(x - 13, 211, 41, 66, '#9c2d2c')
      box(x - 10, 216, 35, 21, '#121822')
      box(x - 6, 220, 26, 10, '#2ef2e2')
      line(x + 29, 216, x + 40, 252, ink, 5)
      line(x + 40, 252, x + 26, 262, ink, 5)
    }
    poly('#201622', 110, 123, 250, 123, 330, 149, 331, 170, 110, 157)
    box(110, 118, 148, 33, '#17111e')
    box(110, 147, 148, 4, '#2ef2e2')
    glow(184, 134, 72, '#ff2e7a44')
    label('G A S // 07', 184, 133, Math.sin(t * 11) > -0.8 ? '#ff5490' : '#4a1b2d', 15)
  } else if (g.venue === 1) {
    box(126, 153, 180, 123, ink)
    for (let j = 0; j < 9; j++) box(132, 208 + j * 8, 129 + j * 5, 3, '#3b5868')
    circle(205, 141, 36, '#0d1c28')
    circle(205, 141, 30, '#14384e')
    glow(205, 141, 64, '#2ef2e244')
    label('M-04', 205, 142, '#2ef2e2', 22)
  } else if (g.venue === 2) {
    box(126, 105, 185, 170, '#4f4c48')
    box(134, 112, 170, 44, '#1b141c')
    hazardBar(c, 134, 150, 170, 7)
    glow(238, 133, 72, '#ff3b6b44')
    label('隔 离 区', 238, 133, '#ff4f7a', 20)
    for (let x = 138; x < 292; x += 30)
      for (let y = 171; y < 262; y += 32) box(x, y, 22, 19, '#222a36')
    box(156, 86, 18, 56, '#ff3b6b')
    box(137, 105, 56, 18, '#ff3b6b')
  } else if (g.venue === 3) {
    for (const x of [146, 198, 244]) {
      box(x, 82 + (x % 34), 24, 176, '#48282c')
      for (let j = 0; j < 3; j++) box(x, 96 + (x % 34) + j * 21, 24, 10, '#ff8e38')
    }
    for (let j = 0; j < 4; j++) {
      const x = 128 + (j % 2) * 97,
        y = 225 - Math.floor(j / 2) * 47
      box(x, y, 92, 45, j % 2 ? '#7c3224' : '#2a3a4a')
      for (let a = 0; a < 7; a++) box(x + 5 + a * 12, y + 4, 3, 37, '#ffae1944')
    }
  } else if (g.venue === 4) {
    for (const x of [130, 212, 680]) {
      const y = 44 + (x % 63)
      box(x, y, 72, 246, '#1f152a')
      box(x + 5, y + 5, 62, 125, '#3b1c44')
      for (let j = 0; j < 7; j++) box(x + 9, y + 10 + j * 16, 48, 5, j % 2 ? '#ff2e7a' : '#2ef2e2')
      line(x, y, x, 260, light, 3)
    }
    box(136, 124, 178, 54, ink)
    label('中 央 广 场', 225, 152, '#ff48a0', 24)
    glow(225, 150, 120, '#ff2e7a55')
  } else {
    // Broken Sea Bridge Checkpoint vista
    box(0, 224, 900, 48, '#14334a')
    for (let wx = 40; wx < 880; wx += 74)
      line(wx + Math.sin(t * 2 + wx) * 8, 244, wx + 36, 244, '#47f0ff55', 2)
    for (const px of [185, 695]) {
      box(px, 68, 18, 200, '#362d36')
      line(px + 9, 72, px - 140, 232, '#1f1b24', 3)
      line(px + 9, 72, px + 165, 232, '#1f1b24', 3)
    }
    box(134, 134, 182, 46, ink)
    box(134, 176, 182, 4, '#47f0ff')
    glow(225, 156, 86, '#47f0ff44')
    label('断 桥 09', 225, 156, '#47f0ff', 22)
  }
  // Drifting wasteland embers & ash
  for (let i = 0; i < 22; i++) {
    const ex = ((i * 93 + t * 28) % 920) - 10,
      ey = 40 + ((i * 57 - t * 14) % 280 + 280) % 280
    box(ex, ey, 3, 1.8, i % 4 === 0 ? '#2ef2e2aa' : '#ff9838aa')
  }
  const heat = tonight(g)
  for (let i = 0; i < Math.min(35, Math.floor(heat / 4)); i++) {
    const x = ((i * 317 + 125 + t * 4) % 720) + 95,
      y = 248 + (i % 4) * 13
    c.save()
    c.translate(x, y)
    const s = 0.65 + (i % 4) * 0.24
    c.scale(s, s)
    const step = 5 * Math.sin(t * 2 + i)
    circle(4, -13, 6, '#262333')
    line(1, -9, -3, 6, ink, 11)
    for (const n of [-1, 1]) line(-3, 6, step * n - 4, 22, ink, 5)
    line(2, -6, 15, step / 2 - 6, ink, 4)
    box(6, -14, 2, 2, '#ff7145')
    c.restore()
  }
  if (g.strike === 'runners') {
    glow(690, 218, 72, '#a948ffaa')
    circle(683, 212, 3, '#f0bcff')
    circle(697, 212, 3, '#f0bcff')
  }
  box(0, 0, 900, 345, 'rgba(34,20,61,' + (dusk * 0.24 + Math.min(0.2, heat / 600)) + ')')
}
function portrait(c: C, e: Encounter, t: number) {
  const { box, circle, line, poly, glow, bolt } = brush(c)
  const painted =
    e.kind === 'esper' && e.esper === 'arc'
      ? getArt('portraitArc')
      : e.kind === 'seller'
        ? getArt('portraitScavenger')
        : null
  if (painted) {
    const isArc = e.kind === 'esper' && e.esper === 'arc'
    const breath = Math.sin(t * 1.8) * 2.2
    c.save()
    c.translate(450, 178 + breath)
    if (isArc) {
      glow(0, -10, 200, '#2ef2e244')
      for (let i = 0; i < 6; i++) {
        const bx = (i % 2 ? -1 : 1) * (105 + Math.sin(i * 19 + t * 2) * 28),
          by = 120 - ((i * 55 + t * 48) % 240)
        if (i % 2 === 0) bolt(bx * 1.15, by, bx * 0.85, by + 52, t + i)
      }
    }
    // Draw hand-painted graphic novel bust portrait anchored to counter line
    const targetH = 328
    const targetW = (painted.naturalWidth / Math.max(1, painted.naturalHeight)) * targetH
    c.imageSmoothingEnabled = true
    c.imageSmoothingQuality = 'high'
    c.drawImage(painted, -targetW / 2, -162, targetW, targetH)
    // Subtle warm indoor bounce light on lower chest + ambient shadow
    const rim = c.createLinearGradient(0, 80, 0, 166)
    rim.addColorStop(0, 'rgba(255, 174, 66, 0)')
    rim.addColorStop(1, 'rgba(255, 174, 66, 0.16)')
    c.fillStyle = rim
    c.fillRect(-targetW / 2, 80, targetW, 86)
    c.restore()
    return
  }
  const esper = e.kind === 'esper' ? e.esper : null,
    arc = esper === 'arc',
    fire = esper === 'fire',
    guide = esper === 'guide'
  const angry = e.kind === 'esper' && e.mood === '易怒',
    seller = e.kind === 'seller'
  const id = e.name.charCodeAt(0) + (e.name.charCodeAt(1) || 0)
  // Restrained Industrial Wasteland Graphic Novel palette (matches district-01 & frame.webp)
  const accent = arc
    ? '#6fd4c8'
    : fire
      ? '#de6e38'
      : guide
        ? '#b284d4'
        : seller
          ? '#c78d42'
          : ['#b88952', '#a85a42', '#64857c', '#c2924c'][id % 4]
  const coat = esper
    ? arc
      ? '#2d3740'
      : fire
        ? '#4d2b24'
        : '#3a2d40'
    : seller
      ? '#543e2d'
      : ['#454a40', '#4f3a2e', '#3c4447', '#543e30'][id % 4]
  const coatDark = '#1c1512'
  const scarf = esper
    ? accent
    : seller
      ? '#7c5338'
      : ['#6b4d38', '#4d5c54', '#754638', '#5e503d'][id % 4]
  const hair = guide
    ? '#cfc2d4'
    : fire
      ? '#291a16'
      : ['#211a17', '#3b261d', '#292522', '#33221a'][id % 4]
  const skin = guide ? '#c4b1b8' : ['#cf9f7e', '#b58467', '#d9ac8c'][id % 3]
  const lean = Math.sin(t * 1.95 + id) * 2.1

  c.save()
  c.translate(450, 178 + lean)
  c.scale(0.92, 0.92)

  // Subtle localized esper atmospheric aura (no garish flat rings)
  if (esper) {
    glow(0, -10, 195, accent + '48')
    for (let i = 0; i < 16; i++) {
      const x = (i % 2 ? -1 : 1) * (88 + Math.sin(i * 74 + t) * 38 + (i % 5) * 10),
        y = 150 - ((i * 53 + t * (fire ? 82 : 34)) % 270)
      if (arc && i % 4 === 0) bolt(x * 1.15, y, x * 0.92, y + 48, t)
      else if (guide) poly(accent + 'cc', x, y - 8, x + 3.5, y, x, y + 5, x - 3.5, y)
      else {
        glow(x, y, 13, accent + '66')
        box(x, y, 2.5, fire ? 7 : 3.5, '#f5d9a8')
      }
    }
  }

  // 1. Backpack / field gear behind shoulders (scavengers & rugged survivors)
  if (seller || (!esper && id % 2 === 1)) {
    for (const side of [-1, 1]) {
      c.save()
      c.scale(side, 1)
      c.fillStyle = '#4f3f30'
      c.strokeStyle = ink
      c.lineWidth = 3.2
      c.beginPath()
      c.moveTo(48, 22)
      c.quadraticCurveTo(106, 18, 118, 52)
      c.lineTo(124, 152)
      c.lineTo(44, 148)
      c.closePath()
      c.fill()
      c.stroke()
      // Canvas straps & buckles
      line(64, 46, 116, 56, '#2e241d', 6)
      line(62, 86, 118, 94, '#2e241d', 5)
      box(88, 44, 11, 13, '#8a6b44')
      c.restore()
    }
  }

  // 2. Sculpted organic torso & layered wasteland coat
  const torsoG = c.createLinearGradient(-130, 40, 130, 195)
  torsoG.addColorStop(0, '#5a6362') // cool overcast daylight on left shoulder
  torsoG.addColorStop(0.28, coat)
  torsoG.addColorStop(0.78, coatDark)
  torsoG.addColorStop(1, '#3b2618') // warm indoor tungsten bounce on right
  c.fillStyle = torsoG
  c.strokeStyle = ink
  c.lineWidth = 3.8
  c.beginPath()
  c.moveTo(-142, 206)
  c.quadraticCurveTo(-124, 88, -86, 60)
  c.quadraticCurveTo(-50, 38, 0, 42)
  c.quadraticCurveTo(50, 38, 86, 60)
  c.quadraticCurveTo(124, 88, 142, 206)
  c.closePath()
  c.fill()
  c.stroke()

  // Deep graphic shadow mass on coat left/under-collar + weathered brush folds
  poly('rgba(16, 11, 9, 0.45)', -135, 202, -96, 86, -42, 66, -12, 132, -38, 202)
  for (const [x1, y1, x2, y2] of [
    [-76, 82, -52, 174],
    [-46, 98, -32, 186],
    [68, 84, 46, 178],
    [94, 102, 110, 190],
  ])
    line(x1, y1, x2, y2, 'rgba(18, 13, 11, 0.55)', 2.4)

  // Rim light edges: cool desaturated wasteland teal on left, warm tungsten amber on right
  c.strokeStyle = 'rgba(164, 196, 194, 0.36)'
  c.lineWidth = 3
  c.beginPath()
  c.moveTo(-122, 140)
  c.quadraticCurveTo(-104, 78, -62, 52)
  c.stroke()
  c.strokeStyle = 'rgba(240, 174, 84, 0.42)'
  c.lineWidth = 3
  c.beginPath()
  c.moveTo(62, 52)
  c.quadraticCurveTo(104, 78, 126, 152)
  c.stroke()

  // Leather shoulder harness / strap + weathered brass buckle
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    c.fillStyle = '#33241c'
    c.strokeStyle = ink
    c.lineWidth = 2.6
    c.beginPath()
    c.moveTo(52, 46)
    c.lineTo(72, 54)
    c.lineTo(54, 202)
    c.lineTo(34, 202)
    c.closePath()
    c.fill()
    c.stroke()
    box(44, 114, 22, 14, '#9c7442')
    box(48, 118, 14, 6, ink)
    c.restore()
  }

  // Welded scrap-steel shoulder pad on right shoulder (scavengers / rugged buyers)
  if (seller || id % 2 === 0) {
    c.fillStyle = '#4a433d'
    c.strokeStyle = ink
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(56, 46)
    c.quadraticCurveTo(98, 56, 116, 98)
    c.lineTo(76, 96)
    c.quadraticCurveTo(64, 70, 56, 46)
    c.closePath()
    c.fill()
    c.stroke()
    line(66, 62, 102, 76, accent, 3.2)
    circle(68, 54, 2.3, '#a89b8c')
    circle(96, 86, 2.3, '#a89b8c')
  }

  // Center coat seam & collar scarf / wrapped neckcloth
  line(0, 108, 0, 204, ink, 3.2)
  for (let i = 0; i < 3; i++) circle(11, 132 + i * 20, 3, '#7d6b58')

  // Neck with strong cast shadow under jaw
  c.fillStyle = skin
  c.strokeStyle = ink
  c.lineWidth = 3
  c.beginPath()
  c.moveTo(-24, 16)
  c.lineTo(24, 16)
  c.lineTo(27, 74)
  c.lineTo(0, 96)
  c.lineTo(-27, 74)
  c.closePath()
  c.fill()
  c.stroke()
  poly('rgba(32, 18, 14, 0.55)', -24, 22, 24, 22, 21, 56, -6, 64, -25, 50)

  // Layered tattered scarf / high collar
  c.fillStyle = scarf
  c.strokeStyle = ink
  c.lineWidth = 3.2
  c.beginPath()
  c.moveTo(-64, 42)
  c.quadraticCurveTo(0, 74, 64, 42)
  c.quadraticCurveTo(56, 90, 0, 116)
  c.quadraticCurveTo(-56, 90, -64, 42)
  c.closePath()
  c.fill()
  c.stroke()
  line(-46, 66, 38, 76, 'rgba(18,12,10,0.55)', 2.4)
  line(-34, 84, 26, 94, 'rgba(18,12,10,0.45)', 2.2)

  // Hood behind head for Arc / Guide espers
  if (arc || guide) {
    c.fillStyle = coat
    c.strokeStyle = ink
    c.lineWidth = 3.6
    c.beginPath()
    c.moveTo(-78, 52)
    c.quadraticCurveTo(-82, -56, -28, -96)
    c.quadraticCurveTo(4, -112, 42, -90)
    c.quadraticCurveTo(84, -52, 78, 52)
    c.quadraticCurveTo(32, 66, -32, 62)
    c.closePath()
    c.fill()
    c.stroke()
    poly('rgba(12, 9, 8, 0.72)', -62, 34, -56, -44, 0, -78, 52, -46, 62, 34, 34, 58, -34, 54)
  }

  // 3. Head with organic graphic-novel proportions & cinematic 3-value shading
  c.save()
  c.rotate(Math.sin(t * 0.91 + id) * 0.02)
  c.scale(guide ? 0.94 : id % 2 ? 0.98 : 1.04, 1)

  if (guide || id % 3 === 0) {
    c.fillStyle = hair
    c.strokeStyle = ink
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(-58, 58)
    c.quadraticCurveTo(-60, -48, 0, -76)
    c.quadraticCurveTo(60, -48, 58, 62)
    c.quadraticCurveTo(22, 46, -24, 46)
    c.closePath()
    c.fill()
    c.stroke()
  }

  // Ears
  for (const n of [-1, 1]) {
    c.fillStyle = n < 0 ? '#9c6e55' : skin
    c.strokeStyle = ink
    c.lineWidth = 2.8
    c.beginPath()
    c.ellipse(n * 45, 2, 8.5, 13, n * 0.14, 0, Math.PI * 2)
    c.fill()
    c.stroke()
  }

  // Sculpted jawline & cranium (organic curves, no blocky hexagon!)
  const faceG = c.createLinearGradient(-48, -20, 48, 24)
  faceG.addColorStop(0, '#8d624d') // cool shadow side (left)
  faceG.addColorStop(0.42, skin)
  faceG.addColorStop(0.85, skin)
  faceG.addColorStop(1, '#ecc094') // warm tungsten shop key light (right)
  c.fillStyle = faceG
  c.strokeStyle = ink
  c.lineWidth = 3.4
  c.beginPath()
  c.moveTo(-45, -34)
  c.quadraticCurveTo(-48, -64, 0, -68)
  c.quadraticCurveTo(48, -64, 45, -34)
  c.quadraticCurveTo(46, 10, 34, 30)
  c.quadraticCurveTo(16, 52, 0, 54)
  c.quadraticCurveTo(-16, 52, -34, 30)
  c.quadraticCurveTo(-46, 10, -45, -34)
  c.closePath()
  c.fill()
  c.stroke()

  // Graphic novel shadow mass (brow, left cheek, under cheekbone)
  c.fillStyle = 'rgba(28, 17, 14, 0.36)'
  c.beginPath()
  c.moveTo(-44, -34)
  c.quadraticCurveTo(-44, 16, -24, 36)
  c.lineTo(-4, 52)
  c.quadraticCurveTo(-18, 22, -16, -12)
  c.lineTo(38, -22)
  c.quadraticCurveTo(36, -48, 0, -56)
  c.closePath()
  c.fill()

  // Warm tungsten highlight on right cheekbone & nose bridge
  c.fillStyle = 'rgba(250, 206, 140, 0.24)'
  c.beginPath()
  c.ellipse(24, 8, 11, 14, 0.25, 0, Math.PI * 2)
  c.fill()

  // Sculpted nose with cast shadow & highlight
  line(1, -12, -2, 11, 'rgba(32, 18, 14, 0.65)', 2.4)
  poly('rgba(32, 18, 14, 0.45)', -6, 13, 6, 15, 1, 19, -8, 16)
  line(3, -8, 4, 9, 'rgba(255, 226, 180, 0.48)', 2)

  // Hair (layered painterly strands)
  if (!arc) {
    c.fillStyle = hair
    c.strokeStyle = ink
    c.lineWidth = 3.2
    c.beginPath()
    c.moveTo(-48, -4)
    c.quadraticCurveTo(-56, -54, -18, -76)
    c.quadraticCurveTo(14, -84, 42, -62)
    c.quadraticCurveTo(56, -38, 48, -4)
    c.quadraticCurveTo(34, -34, 8, -38)
    c.quadraticCurveTo(-18, -40, -34, -22)
    c.closePath()
    c.fill()
    c.stroke()
    // Dry-brush hair highlight
    line(-24, -58, 16, -64, 'rgba(210, 190, 165, 0.22)', 3)
  }

  // Weathered beanie / cap with pushed-up brass wasteland goggles (replaces neon pink visor!)
  if ((seller || id % 4 === 1) && !esper) {
    c.fillStyle = coat
    c.strokeStyle = ink
    c.lineWidth = 3.2
    c.beginPath()
    c.moveTo(-50, -34)
    c.quadraticCurveTo(-44, -76, 0, -82)
    c.quadraticCurveTo(44, -76, 50, -34)
    c.closePath()
    c.fill()
    c.stroke()
    // Folded wool/canvas cuff
    box(-52, -44, 104, 13, ink)
    box(-49, -41, 98, 7, '#5c4635')
    // Brass wasteland goggles resting on forehead
    for (const gx of [-18, 18]) {
      circle(gx, -46, 13, ink)
      circle(gx, -46, 10, '#7d6242')
      circle(gx, -46, 6.5, '#2b241d')
      circle(gx - 2, -48, 2.2, '#e6b872')
    }
    line(-5, -46, 5, -46, ink, 4)
  }

  if (fire) {
    // Heat-scorched welding goggles
    box(-48, -22, 96, 26, ink)
    box(-43, -18, 86, 18, '#4a261c')
    line(-40, -14, 40, -14, '#e07a3b', 2)
  }

  // Expressive eyes & weathered brows
  const blink = (t + id) % 4.2 < 0.13
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    const slope = angry || fire ? 7 : esper || id % 2 ? 3 : -2
    line(8, -14, 31, -13 - slope, ink, 4.2)
    line(10, -4, 30, -5, ink, 3.2)
    if (!blink) {
      poly(esper ? accent : '#ebe0ce', 10, -3, 29, -4, 26, 3, 14, 3.5)
      circle(19, -1, 3.6, esper ? '#fff5df' : '#1f1512')
      circle(20.5, -2.5, 1.2, '#ffffff')
      if (esper) glow(19, -1, 20, accent + '88')
    }
    // Weathered under-eye line & cheek crease
    line(13, 6, 26, 5, 'rgba(56, 30, 22, 0.42)', 1.6)
    c.restore()
  }

  // Respirator half-mask OR expressive weathered mouth & stubble
  if (fire || arc || (!esper && id % 3 === 0)) {
    c.fillStyle = '#38312c'
    c.strokeStyle = ink
    c.lineWidth = 3.2
    c.beginPath()
    c.moveTo(-36, 12)
    c.quadraticCurveTo(0, 22, 36, 12)
    c.lineTo(31, 38)
    c.quadraticCurveTo(0, 56, -31, 38)
    c.closePath()
    c.fill()
    c.stroke()
    for (let j = 0; j < 3; j++) line(-11, 26 + j * 6, 11, 26 + j * 6, accent, 2.4)
    if (fire || seller) {
      for (const n of [-1, 1]) {
        circle(n * 33, 29, 13, ink)
        circle(n * 33, 29, 8.5, fire ? '#b84b26' : '#574e46')
        circle(n * 33, 29, 4, fire ? '#e69d38' : ink)
      }
    }
  } else {
    const smile = esper ? (angry ? 4 : -1) : id % 2 ? 1.5 : -3
    line(-12, 28 + smile, 2, 27, '#4a261e', 2.8)
    line(2, 27, 13, 26 + smile, '#4a261e', 2.6)
    // Rugged stubble shadow on lower jaw
    if (!guide && id % 2 === 0)
      poly('rgba(42, 25, 20, 0.28)', -34, 18, -12, 38, 12, 38, 34, 18, 26, 38, 0, 52, -26, 38)
    if (guide) poly(accent, -6, -33, 0, -45, 6, -33, 0, -22)
  }

  c.restore() // end head

  // 4. Atmospheric grounding pass: warm indoor tungsten bounce on lower chest
  const bounceG = c.createLinearGradient(0, 95, 0, 198)
  bounceG.addColorStop(0, 'rgba(230, 157, 56, 0)')
  bounceG.addColorStop(1, 'rgba(230, 157, 56, 0.16)')
  c.fillStyle = bounceG
  c.fillRect(-145, 95, 290, 108)

  c.restore()
}
function drawCeilingBoard(c: C, g: Game, t: number, hovered: boolean, arcFlicker = false) {
  const { box, line, label, glow, bolt, circle } = brush(c)
  const done = g.revenue >= g.target,
    pct = Math.min(1, g.revenue / Math.max(1, g.target)),
    led = arcFlicker && Math.sin(t * 29) > 0.65 ? '#88e3dc' : done ? '#6fd4c0' : '#f0a846'
  for (const x of [318, 582]) line(x, -8, x, 14, '#4d4038', 4)
  box(264, 9, 372, 54, ink)
  box(268, 13, 364, 46, '#2d231e')
  box(274, 18, 352, 36, '#14100e')
  for (const [rx, ry] of [
    [272, 16],
    [628, 16],
    [272, 55],
    [628, 55],
  ])
    circle(rx, ry, 2.2, '#7d6858')
  if (hovered) {
    c.strokeStyle = '#f2c16b'
    c.lineWidth = 2
    c.strokeRect(265, 10, 370, 52)
  }
  for (let y = 20; y < 53; y += 4) box(274, y, 352, 1, '#ffffff07')
  const glitch = arcFlicker && Math.sin(t * 37) > 0.72
  const blink = !glitch && (!done || Math.sin(t * 5) > -0.35)
  glow(450, 34, 150, arcFlicker ? '#60c8ff26' : done ? '#5ec2b022' : '#e69d381e')
  if (blink) {
    label(
      done
        ? `目标达成 · ₵${g.revenue.toLocaleString()} / ${g.target.toLocaleString()}`
        : `营业目标  ₵${g.revenue.toLocaleString()} / ${g.target.toLocaleString()}`,
      422 + (arcFlicker && Math.sin(t * 43) > 0.6 ? 2 : 0),
      30,
      led,
      15,
    )
  } else if (glitch) {
    label('⚡ 电压波动 · 信号干扰 ⚡', 422, 30, '#85e4ff', 14)
  }
  label(g.endless ? '无尽' : `里程碑 ${g.milestones}/4`, 586, 30, '#b5a48f', 11)
  // Segmented LED bar
  const segs = 24
  for (let i = 0; i < segs; i++) {
    const lit = (i + 0.5) / segs <= pct
    box(282 + i * 14, 42, 11, 7, lit ? led : '#261e1a')
  }
  if (arcFlicker && Math.sin(t * 17) > 0.25) {
    bolt(274, 24, 326, 48, t)
    bolt(574, 20, 622, 46, t + 1.3)
  }
}
function drawShelves(
  c: C,
  g: Game,
  t: number,
  hovered: PropId | null,
  highlight: number[] = [],
  order: number[] = [0, 0, 0, 0, 0],
) {
  const { box, label, circle, glow } = brush(c)
  const cap = capacity(g),
    hasLux = luxury(g),
    stocking = g.phase === 'stocking',
    hotIdx = rush(g)
  box(19, 75, 116, 254, 'rgba(8,6,5,0.52)')
  box(16, 72, 116, 254, '#3a2d24')
  box(19, 75, 110, 248, '#231b17')
  c.strokeStyle = hovered === 'stock' ? '#f2c16b' : '#5c4a3d'
  c.lineWidth = hovered === 'stock' ? 2 : 1.4
  c.strokeRect(17, 73, 114, 252)
  label(stocking ? '点 货 架 进 货' : '货 架 余 量', 74, 89, stocking ? '#f2c16b' : '#e8cfa6', 11)
  for (let i = 0; i < 5; i++) {
    const y = 102 + i * 43,
      item = goods[i],
      n = g.stock[i],
      picked = stocking ? (order[i] ?? 0) : 0,
      locked = i === 4 && !hasLux,
      hot = highlight.includes(i),
      rowHover = hovered === (`shelf${i}` as PropId)
    box(22, y, 104, 39, picked > 0 ? '#1b2b27' : hot ? '#2c2319' : '#171210')
    if (rowHover && !locked) {
      c.strokeStyle = '#f2c16b'
      c.lineWidth = 1.8
      c.strokeRect(22, y, 104, 39)
      glow(74, y + 20, 44, '#e69d3822')
    } else if (picked > 0) {
      c.strokeStyle = '#5ec2b0'
      c.lineWidth = 1.6
      c.strokeRect(22, y, 104, 39)
    } else if (hot) {
      const p = 0.55 + 0.45 * Math.sin(t * 7)
      c.strokeStyle = `rgba(230, 157, 56, ${p})`
      c.lineWidth = 1.8
      c.strokeRect(22, y, 104, 39)
    }
    box(22, y + 35, 104, 4, '#594332')
    if (locked) {
      label('🔒 声望25解锁', 74, y + 19, '#7a6f66', 10)
      continue
    }
    if (stocking) {
      drawItem(c, i, 24, y + 6, 26)
      label(item.short, 57, y + 12, item.color, 11)
      label(`₵${unitCost(g, i)}`, 62, y + 26, '#e6b86a', 10)
      if (picked > 0) {
        label(`${n}+${picked}`, 101, y + 24, '#74d6c4', 11)
      } else {
        label(`余${n}`, 102, y + 24, n < 4 ? '#e8685c' : '#cfc2ae', 10)
      }
      if (i === hotIdx) {
        box(93, y + 2, 31, 13, '#b84434')
        label('热销', 108.5, y + 8.5, '#fff2df', 8.5)
      } else if (rowHover) {
        label('+1', 112, y + 10, '#f2c16b', 10)
      }
    } else {
      const blocks = Math.min(4, Math.ceil((n / cap) * 4))
      for (let b = 0; b < blocks; b++) drawItem(c, i, 25 + b * 22, y + 11, 24)
      if (!n) label('售 罄', 74, y + 23, '#e88376', 10)
      label(item.short, 34, y + 8, item.color, 10)
      label(`${n}`, 111, y + 8, n < 4 ? '#e8685c' : '#ede4d3', 11)
      if (n < 4 && Math.sin(t * 6 + i) > 0) circle(120, y + 28, 3, '#d95344')
    }
  }
}
function drawDoorSign(c: C, g: Game, t: number, hovered: boolean) {
  const { box, line, label, glow } = brush(c)
  const open = g.phase !== 'stocking'
  c.save()
  c.translate(183, 162)
  c.rotate(Math.sin(t * 2.1) * (open ? 0.015 : 0.04))
  line(-24, -22, 0, -34, '#5a4a3f', 2)
  line(24, -22, 0, -34, '#5a4a3f', 2)
  box(-47, -23, 94, 46, 'rgba(10,7,5,0.68)')
  box(-45, -21, 90, 42, open ? '#1f2b26' : '#3a2119')
  c.strokeStyle = hovered ? '#f2c16b' : open ? '#5ec2b0' : '#c96a38'
  c.lineWidth = hovered ? 2.2 : 1.6
  c.strokeRect(-43, -19, 86, 38)
  if (!open) glow(0, 0, 44, '#e69d382a')
  label(open ? 'OPEN' : 'CLOSED', 0, -4, open ? '#7cd4c2' : '#f0a846', 16)
  label(open ? '营业中' : '翻牌开门', 0, 11, open ? '#b3cbc5' : '#f0d5ab', 9.5)
  c.restore()
}
function drawShowcase(c: C, g: Game, t: number, hovered: boolean) {
  const { box, label, glow, circle } = brush(c)
  const item = g.showcase >= 0 ? goods[g.showcase] : null
  box(139, 199, 92, 62, 'rgba(10,7,5,0.52)')
  box(136, 196, 94, 64, '#2a201a')
  box(140, 200, 86, 56, '#1b1411')
  c.strokeStyle = hovered ? '#f2c16b' : item ? item.color : '#5c4a3d'
  c.lineWidth = hovered ? 2.2 : 1.4
  c.strokeRect(138, 198, 90, 60)
  for (const [rx, ry] of [
    [142, 202],
    [224, 202],
  ])
    circle(rx, ry, 1.8, '#856e5c')
  if (item) {
    glow(183, 224, 34, item.color + '28')
    drawItem(c, g.showcase, 165, 202, 36)
    label(`橱窗 ${item.short}+10%`, 183, 248, item.color, 9.5)
  } else {
    label('橱窗招牌', 183, 219, '#cbb9a1', 10)
    label(Math.sin(t * 4) > 0 ? '点此摆放' : '招客+10%', 183, 237, '#e69d38', 9.5)
  }
}
function drawWorkshop(c: C, g: Game, t: number, hovered: PropId | null, ui?: CounterUi) {
  const { box, line, circle, label, glow } = brush(c)
  const cap = capacity(g)
  // Grounded countertop machines sitting directly on the wooden desk (left of compact tray)
  // 1. Portable Water Purifier (⚙4 -> +2 Water) at x=132..224, y=336..408
  const wReady = g.crafted[0] < 3 && g.scrap >= 4 && g.stock[1] < cap
  const wAnim = ui?.craftWaterAnim ?? 0
  box(135, 340, 92, 70, 'rgba(8,6,5,0.55)')
  box(132, 336, 92, 72, '#3a2d24')
  box(135, 339, 86, 66, '#211c19')
  c.strokeStyle = hovered === 'craftWater' || wAnim > 0 ? '#69d4c4' : '#5c4a3d'
  c.lineWidth = hovered === 'craftWater' || wAnim > 0 ? 2.2 : 1.4
  c.strokeRect(133, 337, 90, 70)
  // Copper intake funnel + glass filter tank + brass gauge
  box(144, 341, 24, 6, '#b86d3b')
  box(140, 348, 32, 32, '#111817')
  const fillH = wAnim > 0 ? 10 + (1 - wAnim) * 20 : wReady ? 16 : 7
  box(142, 378 - fillH, 28, fillH, wReady || wAnim > 0 ? '#42999e' : '#303b3a')
  if (wAnim > 0 || wReady) {
    for (let i = 0; i < 4; i++) {
      const by = 376 - ((t * (wAnim > 0 ? 38 : 12) + i * 6) % Math.max(8, fillH))
      circle(146 + i * 6, by, wAnim > 0 ? 2.2 : 1.4, '#b6ede6')
    }
    if (wAnim > 0) glow(156, 364, 32, '#5ec2b066')
  }
  circle(196, 358, 10, '#141110')
  circle(196, 358, 8, '#382e28')
  line(196, 358, 196 + Math.cos(t * 2.4) * 5, 358 + Math.sin(t * 2.4) * 5, '#e69d38', 1.6)
  label('净水机', 196, 379, wReady ? '#98ded2' : '#968b7e', 10)
  label(`⚙4→水 ${3 - g.crafted[0]}/3`, 178, 396, wReady ? '#69d4c4' : '#73685e', 9)

  // 2. Hydraulic Ammo Press (⚙8 -> +2 Ammo) at x=230..322, y=336..408
  const aReady = g.crafted[1] < 3 && g.scrap >= 8 && g.stock[3] < cap
  const aAnim = ui?.craftAmmoAnim ?? 0
  box(233, 340, 92, 70, 'rgba(8,6,5,0.55)')
  box(230, 336, 92, 72, '#3a2d24')
  box(233, 339, 86, 66, '#241c19')
  c.strokeStyle = hovered === 'craftAmmo' || aAnim > 0 ? '#e69d38' : '#5c4a3d'
  c.lineWidth = hovered === 'craftAmmo' || aAnim > 0 ? 2.2 : 1.4
  c.strokeRect(231, 337, 90, 70)
  // Cast-iron press frame + moving hydraulic piston
  box(239, 344, 38, 36, '#151110')
  const slam = aAnim > 0 ? Math.sin(aAnim * Math.PI) * 14 : 0
  box(252, 344, 12, 8 + slam, '#8f8479')
  box(243, 352 + slam, 30, 7, '#e69d38')
  box(242, 373, 32, 6, '#564c45')
  if (aAnim > 0) {
    glow(258, 370, 32, '#e69d3888')
    for (let s = -2; s <= 2; s++) {
      line(258, 370, 258 + s * 9, 361 + Math.abs(s) * 3, '#fff0a6', 1.8)
    }
  } else {
    box(253, 366, 4, 7, aReady ? '#f0c75e' : '#5e5546')
    box(259, 366, 4, 7, aReady ? '#f0c75e' : '#5e5546')
  }
  label('压弹机', 298, 358, aReady ? '#f0c775' : '#968b7e', 10)
  label('工坊', 298, 374, '#7d7065', 9)
  label(`⚙8→弹 ${3 - g.crafted[1]}/3`, 276, 396, aReady ? '#e69d38' : '#73685e', 9)
}
function drawReputationNotes(c: C, g: Game, t: number, hovered: boolean) {
  const { box, circle, label, glow } = brush(c)
  const unread = unreadWallCount(g)
  const notes = Math.min(4, Math.max(2, Math.floor(g.rep / 12) + 2))
  const colors = ['#f0dfba', '#cbe0d2', '#efc8b3', '#d4e2ea']
  if (hovered) {
    box(136, 72, 96, 58, 'rgba(26, 19, 14, 0.72)')
    c.strokeStyle = '#f2c16b'
    c.lineWidth = 2
    c.strokeRect(136, 72, 96, 58)
    glow(184, 100, 56, '#e69d3828')
  }
  for (let i = 0; i < notes; i++) {
    c.save()
    c.translate(150 + i * 20, 90 + (i % 2) * 7)
    c.rotate((i % 2 ? 1 : -1) * 0.08)
    box(-10, -10, 20, 20, ink)
    box(-8.5, -8.5, 17, 17, colors[i])
    box(-5.5, -3.5, 11, 2, '#5a4a3b88')
    box(-5.5, 1, 8.5, 2, '#5a4a3b88')
    c.restore()
  }
  if (unread > 0) {
    const pulse = 0.65 + 0.35 * Math.sin(t * 5)
    glow(224, 80, 14 * pulse, '#e69d3888')
    circle(224, 80, 6.5, '#c9493b')
    label(`${unread}`, 224, 80.5, '#fff3df', 8.5)
  }
  label(`留言墙 · ★${Math.floor(g.rep)}`, 184, 120, hovered ? '#f5d28c' : '#e8cfa0', 10)
}
function drawRadar(c: C, g: Game, t: number, hovered: boolean) {
  const { box, circle, line, label, glow } = brush(c)
  const heat = tonight(g),
    lv = tier(heat),
    color = lv <= 1 ? '#5ec2b0' : lv === 2 ? '#e6a840' : lv === 3 ? '#df7b3c' : '#d95344'
  box(778, 74, 98, 92, ink)
  box(782, 78, 90, 84, '#241e1b')
  if (hovered) {
    c.strokeStyle = color
    c.lineWidth = 2.5
    c.strokeRect(778, 74, 98, 92)
  }
  // Warning beacon bulb on top
  const pulse = 0.55 + 0.45 * Math.sin(t * (2 + lv * 1.5))
  glow(827, 74, 24 + lv * 5, color + (pulse > 0.7 ? '88' : '33'))
  circle(827, 74, 6, color)
  // Radar screen
  const cx = 827,
    cy = 114
  circle(cx, cy, 26, '#101815')
  c.strokeStyle = color + '55'
  c.lineWidth = 1
  for (const r of [10, 19, 26]) {
    c.beginPath()
    c.arc(cx, cy, r, 0, Math.PI * 2)
    c.stroke()
  }
  const a = (t * (1.2 + lv * 0.35)) % (Math.PI * 2)
  line(cx, cy, cx + Math.cos(a) * 25, cy + Math.sin(a) * 25, color, 2)
  const blips = Math.min(9, 1 + Math.floor(heat / 14))
  for (let i = 0; i < blips; i++) {
    const ba = i * 2.1,
      br = 6 + ((i * 7) % 18)
    circle(cx + Math.cos(ba) * br, cy + Math.sin(ba) * br, 2, color)
  }
  label(`尸潮 Lv.${lv}`, 827, 151, color, 11)
}
function drawControlBox(c: C, g: Game, t: number, hovered: boolean) {
  const { box, circle, label, glow } = brush(c)
  const warn = prepWarnings(g).length > 0
  box(778, 176, 98, 146, ink)
  box(782, 180, 90, 138, '#28211d')
  if (hovered) {
    c.strokeStyle = '#e69d38'
    c.lineWidth = 2.5
    c.strokeRect(778, 176, 98, 146)
    glow(827, 249, 85, '#e69d3826')
  }
  label('堡垒配电箱', 827, 194, '#ebd2a7', 11)
  // Barricade mini gauge
  const wPct = Math.max(0, Math.min(1, g.wall / wallMax(g)))
  box(790, 206, 74, 10, '#14100e')
  box(791, 207, 72 * wPct, 8, wPct < 0.6 ? '#d95344' : '#5ec2b0')
  label(`防线 ${g.wall}`, 827, 224, wPct < 0.6 ? '#e88376' : '#c7c1b4', 10)
  // Turret / Wire / Tech LEDs
  const leds: [string, boolean, string][] = [
    [`炮台×${g.turret}`, g.turret > 0, '#e69d38'],
    [`铁丝Lv${g.wire}`, g.wire > 0, '#8fb8c2'],
    ['电弧线圈', g.coil, '#b49bff'],
    ['晶能屏障', g.barrier, '#74d6c4'],
  ]
  leds.forEach(([txt, on, col], i) => {
    const y = 240 + i * 16
    circle(794, y, 3.5, on ? col : '#403630')
    label(txt, 833, y, on ? '#efe2c6' : '#7d7166', 10)
  })
  if (warn) {
    const blink = Math.sin(t * 7) > 0
    box(788, 299, 78, 15, blink ? '#9c3227' : '#52211c')
    label('点击加固!', 827, 307, '#fce5c0', 10)
  } else {
    box(788, 299, 78, 15, '#1d362d')
    label('防线完好', 827, 307, '#7fd9c0', 10)
  }
}
function drawCounterProps(
  c: C,
  g: Game,
  t: number,
  hovered: PropId | null,
  ui?: CounterUi,
  esperActive = false,
) {
  const { box, line, circle, poly, label, glow } = brush(c)
  // 1. Vintage Radio (bottom-left: x=20..124, y=344..408)
  box(23, 348, 104, 62, 'rgba(8,6,5,0.55)')
  box(20, 344, 104, 64, '#3a2d24')
  box(23, 347, 98, 58, '#29201b')
  box(29, 353, 56, 24, '#141a17')
  for (let i = 0; i < 7; i++) {
    const bh = 4 + Math.abs(Math.sin(t * 4 + i * 0.9)) * 12
    box(33 + i * 7, 373 - bh, 4, bh, '#69c9b6')
  }
  circle(104, 365, 9, '#5e4b40')
  circle(104, 365, 5, '#d6a469')
  label('FM 无线电', 72, 392, '#d1c4b0', 9.5)
  c.strokeStyle = hovered === 'radio' ? '#e69d38' : '#5c4a3d'
  c.lineWidth = hovered === 'radio' ? 2.2 : 1.4
  c.strokeRect(21, 345, 102, 62)

  // 2. Cash Register + Scrap Plate (right-center: x=614..746, y=344..408)
  const rx = ui?.cashShake ? Math.sin(t * 65) * 4 * ui.cashShake : 0,
    pop = ui?.registerPop ? Math.sin(Math.min(1, ui.registerPop) * Math.PI) * 10 : 0
  c.save()
  c.translate(rx, 0)
  if (pop > 0.5) {
    box(622, 404, 116, 10 + pop, ink)
    box(626, 405, 108, 6 + pop, '#473a32')
    for (let i = 0; i < 4; i++) box(632 + i * 24, 407, 18, 4 + pop * 0.5, '#e69d38')
  }
  box(617, 348, 132, 62, 'rgba(8,6,5,0.55)')
  box(614, 344, 132, 64, '#3a2d24')
  box(617, 347, 126, 58, '#2a221d')
  box(623, 352, 114, 25, '#131b18')
  label(`₵ ${g.cash.toLocaleString()}`, 680, 365, ui?.cashShake ? '#e8685c' : '#85dbb8', 17)
  box(623, 381, 114, 18, esperActive ? '#3d281a' : '#1d1714')
  label(
    esperActive ? '点此抽 ₵35 安抚' : `⚙ 废料 ${Math.floor(g.scrap)}`,
    680,
    390,
    esperActive ? '#f2c16b' : '#d6cab8',
    10,
  )
  c.strokeStyle =
    hovered === 'register' || (esperActive && Math.sin(t * 6) > 0.2)
      ? esperActive
        ? '#e69d38'
        : '#5ec2b0'
      : '#5c4a3d'
  c.lineWidth = hovered === 'register' ? 2.2 : 1.4
  c.strokeRect(615, 345, 130, 62)
  c.restore()

  // 3. Esper Core Jar & Defense Blueprints (far-right: x=754..878, y=336..408)
  box(757, 340, 124, 70, 'rgba(8,6,5,0.55)')
  box(754, 336, 124, 72, '#3a2d24')
  box(757, 339, 118, 66, '#231d1f')
  box(765, 345, 102, 40, '#141319')
  line(765, 345, 867, 345, '#7d6b5d', 2)
  line(765, 385, 867, 385, '#7d6b5d', 2)
  const shown = Math.min(5, g.cores)
  for (let i = 0; i < shown; i++) {
    const cx = 782 + i * 16 + (shown === 1 ? 34 : 0),
      cy = 365 + Math.sin(t * 3.5 + i) * 4.5
    glow(cx, cy, 14, '#b87ee888')
    poly('#dcb8fa', cx, cy - 8, cx + 5, cy, cx, cy + 8, cx - 5, cy)
  }
  if (!shown) label('待采集晶核', 816, 365, '#6e646c', 9.5)
  label(`◈ 晶核 ${g.cores}`, 816, 396, g.cores > 0 ? '#dcb8fa' : '#9c8f83', 10.5)
  c.strokeStyle = hovered === 'defense' ? '#e69d38' : '#5c4a3d'
  c.lineWidth = hovered === 'defense' ? 2.2 : 1.4
  c.strokeRect(755, 337, 122, 70)
}
function tray(
  c: C,
  g: Game,
  t: number,
  e?: Encounter,
  hovered = false,
  ui?: CounterUi,
  hasFrame = false,
) {
  const { box, line, poly, label, glow, circle } = brush(c)
  if (!hasFrame) {
    box(0, 331, 900, 89, ink)
    const counterG = c.createLinearGradient(0, 338, 0, 420)
    counterG.addColorStop(0, '#44362d')
    counterG.addColorStop(0.5, '#2b2321')
    counterG.addColorStop(1, '#181416')
    c.fillStyle = counterG
    c.fillRect(0, 338, 900, 82)
    hazardBar(c, 0, 332, 900, 6)
    for (let j = 0; j < 6; j++) line(0, 349 + j * 14, 900, 349 + j * 14, '#141115', 2)
  } else {
    // Soft grounded shadow under the compact recessed steel pass-through tray
    poly('rgba(8, 6, 5, 0.52)', 340, 348, 560, 348, 574, 412, 326, 412)
  }
  const trim =
    e?.kind === 'esper'
      ? e.esper === 'arc'
        ? '#5ec2b0'
        : e.esper === 'fire'
          ? '#d9693b'
          : '#b47ee6'
      : hovered
        ? '#e69d38'
        : '#6e5746'
  const slideY = -(ui?.trayOffset ?? 0) * 16
  const bounce = ui?.trayPulse ? Math.sin(ui.trayPulse * Math.PI) * 4 : 0
  c.save()
  c.translate(0, slideY - bounce)
  // Compact weathered iron pass-through tray (x=336..564, 228px wide)
  poly('#1c1411', 344, 342, 556, 342, 568, 408, 332, 408)
  poly('#3b2e26', 348, 345, 552, 345, 563, 403, 337, 403)
  // Recessed dark steel well
  const wellG = c.createLinearGradient(0, 349, 0, 399)
  wellG.addColorStop(0, '#181311')
  wellG.addColorStop(1, '#261f1b')
  c.fillStyle = wellG
  c.beginPath()
  c.moveTo(354, 349)
  c.lineTo(546, 349)
  c.lineTo(555, 397)
  c.lineTo(345, 397)
  c.closePath()
  c.fill()
  // Subtle rim highlight & brass corner rivets
  c.strokeStyle = trim
  c.lineWidth = hovered || e?.kind === 'esper' ? 2 : 1.3
  c.stroke()
  for (const [rx, ry] of [
    [352, 347],
    [548, 347],
    [343, 400],
    [557, 400],
  ])
    circle(rx, ry, 2, '#8a7360')

  if (!e) {
    if (g.phase === 'stocking') {
      label('递 货 槽 · 清 晨 卸 货', 450, 369, '#b8a287', 11.5)
      label('点左侧货架进货，翻牌开门', 450, 386, '#7d6e5f', 9.5)
    } else if (ui && ui.gapTimer > 0) {
      label(`下位顾客靠近 (${Math.ceil(ui.gapTimer)}s)`, 450, 369, '#7fd9c0', 11.5)
      label('可用工坊加工或按铃叫客', 450, 386, '#8f8476', 9.5)
    } else {
      label('递 货 窗 口 · 备 战 中', 450, 374, '#c7a474', 11.5)
    }
    c.restore()
    return
  }
  const levitate = e.kind === 'esper' && e.esper === 'guide'
  const spread = e.items.length > 2 ? 64 : 78
  e.items.forEach(([i, n], j) => {
    const x = 450 + (j - (e.items.length - 1) / 2) * spread,
      lift = levitate ? 12 + Math.sin(t * 3.8 + j * 1.4) * 5 : 0
    box(x - 28, 376, 56, 8, levitate ? '#a65cff55' : '#0f0c0a99')
    if (levitate) {
      glow(x - 10, 368 - lift * 0.5, 32, '#c77eff66')
      c.strokeStyle = '#dca3ff99'
      c.lineWidth = 1.5
      c.beginPath()
      c.ellipse(x - 10, 380, 22, 5, 0, 0, Math.PI * 2)
      c.stroke()
    }
    c.save()
    c.translate(0, -lift)
    drawItem(c, i, x - 38, 328, 54)
    box(x + 6, 358, 32, 20, '#1a1310')
    box(x + 7, 359, 30, 2, goods[i].color)
    label('×' + n, x + 22, 370, '#f2dfb8', 14)
    c.restore()
  })
  if (ui && ui.scanFlash > 0) {
    const sx = 352 + (1 - ui.scanFlash) * 196
    line(sx, 328, sx, 396, '#69d4c4', 2.5)
    glow(sx, 362, 32, '#69d4c455')
  }
  if (hovered) {
    label('↑ 推盘成交 · ↓ 拉回拒客', 450, 393, '#f0cf8e', 9.5)
  }
  c.restore()
}
function drawEsperAnomaly(c: C, esper: 'arc' | 'fire' | 'guide', t: number) {
  const { box, circle, glow, bolt } = brush(c)
  if (esper === 'arc') {
    box(24, 15, 852, 318, `rgba(65, 165, 255, ${0.06 + 0.04 * Math.sin(t * 16)})`)
    if (Math.sin(t * 12) > -0.2) {
      bolt(24, 52 + ((t * 110) % 180), 86, 124 + Math.sin(t * 9) * 40, t)
      bolt(876, 86 + ((t * 95) % 160), 812, 160 + Math.cos(t * 8) * 35, t + 2.1)
    }
    if (Math.sin(t * 19) > 0.55) bolt(135, 20, 266, 32, t + 0.7)
  } else if (esper === 'fire') {
    const heat = c.createLinearGradient(0, 330, 0, 20)
    heat.addColorStop(0, 'rgba(255, 92, 28, 0.34)')
    heat.addColorStop(0.55, 'rgba(255, 130, 44, 0.11)')
    heat.addColorStop(1, 'rgba(255, 130, 44, 0)')
    c.fillStyle = heat
    c.fillRect(24, 15, 852, 318)
    for (let i = 0; i < 24; i++) {
      const f = (t * 0.45 + i * 0.137) % 1
      const ex = 140 + ((i * 73) % 620) + Math.sin(t * 3 + i) * 18
      const ey = 330 - f * 295
      glow(ex, ey, 16, '#ff6d2455')
      box(ex, ey, 3.5, 6 * (1 - f * 0.4), f > 0.5 ? '#ff8b38' : '#ffe27a')
    }
  } else {
    box(24, 15, 852, 318, 'rgba(130, 62, 220, 0.11)')
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.42 + i * 0.25) % 1
      c.strokeStyle = `rgba(218, 154, 255, ${(1 - p) * 0.55})`
      c.lineWidth = 2.2
      c.beginPath()
      c.arc(450, 175, 45 + p * 280, 0, Math.PI * 2)
      c.stroke()
    }
    for (let i = 0; i < 12; i++) {
      const a = t * 0.7 + i * 0.52,
        r = 165 + Math.sin(t * 2 + i) * 35
      circle(450 + Math.cos(a) * r, 175 + Math.sin(a) * r * 0.52, 2.5, '#e8baff')
    }
  }
}
export function counterRenderer(
  c: C,
  g: Game,
  t: number,
  w: number,
  h: number,
  hovered: PropId | null = null,
  ui?: CounterUi,
) {
  const { box, line, circle, poly, glow, label } = brush(c)
  const x = w / 900,
    y = h / 420,
    s = Math.min(x, y)
  c.translate(g.shake * 13 * Math.sin(t * 140), g.shake * 11 * Math.cos(t * 134))
  c.save()
  c.scale(x, y)
  vista(c, g, t)
  c.restore()
  const e = g.phase === 'day' && !(ui && ui.gapTimer > 0) ? g.queue[0] : undefined
  const esperKind = e?.kind === 'esper' ? e.esper : null
  // Approaching customer silhouette outside the window during arrival gap
  if (g.phase === 'day' && ui && ui.gapTimer > 0 && g.queue.length > 0) {
    const prog = 1 - Math.min(1, ui.gapTimer / 3.2)
    c.save()
    c.scale(x, y)
    const sx = 320 + prog * 130,
      sy = 278 + prog * 12,
      sc = 0.55 + prog * 0.42
    c.translate(sx, sy)
    c.scale(sc, sc)
    circle(0, -34, 14, '#14111b')
    poly('#14111b', -22, -16, 22, -16, 28, 36, -28, 36)
    if (g.queue[0].kind === 'esper') glow(0, -18, 44, '#c77dff55')
    c.restore()
  }
  if (e) {
    c.save()
    c.translate(w / 2 - 450 * s, 335 * y - 335 * s)
    c.scale(s, s)
    portrait(c, e, t)
    c.restore()
  }
  c.scale(x, y)
  if (esperKind) drawEsperAnomaly(c, esperKind, t)
  poly('#d4ffff14', 120, 0, 215, 0, 330, 332, 240, 332)
  poly('#fff2dc14', 225, 0, 242, 0, 356, 332, 340, 332)
  poly('#e0f7ff10', 625, 0, 682, 0, 775, 332, 725, 332)
  if (g.wall < wallMax(g) * 0.7 || g.scorched) {
    if (g.scorched) glow(705, 193, 112, '#180f1bf2')
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7,
        u = 705 + Math.cos(a) * 50,
        v = 193 + Math.sin(a) * 50
      line(705, 193, u, v, g.scorched ? '#ff8541' : '#fff9', 2)
      line(u, v, u + 45 * Math.cos(a + 0.52), v + 42 * Math.sin(a + 0.52), '#fff9', 1)
      line(u, v, u + 22 * Math.cos(a - 0.5), v + 24 * Math.sin(a - 0.5), ink, 1)
    }
  }
  const accent =
    esperKind === 'arc'
      ? '#69d4c4'
      : esperKind === 'fire'
        ? '#e06838'
        : esperKind === 'guide'
          ? '#b87ee8'
          : g.glass
            ? '#5ec2b0'
            : '#c78a3b'
  const frameArt = getArt('counterFrame')
  if (frameArt) {
    c.save()
    c.imageSmoothingEnabled = true
    c.imageSmoothingQuality = 'high'
    c.drawImage(frameArt, 0, 0, 900, 420)
    c.restore()
  }
  for (const side of [0, 1]) {
    c.save()
    if (side) {
      c.translate(900, 0)
      c.scale(-1, 1)
    }
    if (!frameArt) {
      box(-12, -12, 36, 369, ink)
      box(0, 8, 22, 330, '#232630')
    }
    box(22, 8, 3, 330, accent)
    glow(23, 175, 42, accent + '33')
    if (!frameArt) {
      for (let j = 0; j < 7; j++) {
        circle(10, 29 + j * 46, 5, ink)
        circle(10, 28 + j * 46, 2.5, '#8f99a1')
      }
    }
    if (g.glass) {
      glow(32, 176, 140, '#2ef2e252')
      for (let j = 0; j < 10; j++) line(25, 51 + j * 28, 38, 64 + j * 28, accent, 2.5)
    }
    c.restore()
  }
  if (!frameArt) {
    box(0, -10, 900, 24, ink)
    hazardBar(c, 22, 9, 856, 5)
    // Draped overhead power cables & flickering exposed cyber-neon tube
    c.strokeStyle = '#090a10'
    c.lineWidth = 3.5
    c.beginPath()
    c.moveTo(22, 24)
    c.quadraticCurveTo(150, 74, 270, 28)
    c.moveTo(630, 28)
    c.quadraticCurveTo(745, 76, 878, 22)
    c.stroke()
    const neonOn = Math.sin(t * 23) > -0.88
    box(134, 15, 118, 4, neonOn ? '#2ef2e2' : '#1b383a')
    box(648, 15, 118, 4, neonOn ? '#ff3b6b' : '#3a1826')
    if (neonOn) {
      glow(193, 18, 56, '#2ef2e22a')
      glow(707, 18, 56, '#ff3b6b2a')
    }
  }
  // Warm indoor safe-house tungsten lamp pool (25% warm shop glow vs cold wasteland outside)
  const lampOn = g.dryDays < 2 || Math.sin(t * 21) > -0.6
  if (lampOn) {
    glow(450, 290, 330, '#ffb4541c')
    glow(72, 200, 150, '#ffae421a')
  }
  drawCeilingBoard(c, g, t, hovered === 'target', esperKind === 'arc')
  drawShelves(c, g, t, hovered, ui?.highlightShelf, ui?.shelfOrder)
  drawReputationNotes(c, g, t, hovered === 'wall')
  drawDoorSign(c, g, t, hovered === 'sign')
  drawShowcase(c, g, t, hovered === 'showcase')
  drawWorkshop(c, g, t, hovered, ui)
  drawRadar(c, g, t, hovered === 'radar')
  drawControlBox(c, g, t, hovered === 'defense')
  tray(c, g, t, e, hovered === 'tray', ui, !!frameArt)
  // Brass service bell on counter right beside the compact pass-through tray
  if (g.phase === 'day' && ui && ui.gapTimer > 0) {
    box(570, 328, 38, 8, ink)
    c.fillStyle = hovered === 'bell' ? '#f2c16b' : '#c98e36'
    c.beginPath()
    c.arc(589, 328, 14, Math.PI, 0)
    c.fill()
    circle(589, 313, 3.5, '#fae6ad')
    label('叫客', 589, 323, ink, 9)
  }
  drawCounterProps(c, g, t, hovered, ui, e?.kind === 'esper')
  // Animated flying supply crates & coin pops
  if (ui) {
    for (const f of ui.flyItems) {
      if (f.p < 0) continue
      const u = Math.min(1, f.p)
      const fx = f.x0 + (f.x1 - f.x0) * u
      const fy = f.y0 + (f.y1 - f.y0) * u - Math.sin(u * Math.PI) * 78
      drawItem(c, f.item, fx - 22, fy - 22, 44)
    }
    for (const cn of ui.coins) {
      c.save()
      c.globalAlpha = Math.max(0, 1 - cn.p)
      if (cn.text) {
        label(cn.text, cn.x, cn.y, cn.text.startsWith('−') ? '#ff6b8f' : '#ffdf6b', 18)
      } else {
        circle(cn.x, cn.y, 5.5, ink)
        circle(cn.x, cn.y, 4, '#ffce45')
        circle(cn.x - 1, cn.y - 1, 1.5, '#fff6cc')
      }
      c.restore()
    }
  }
  // Cached tactile wasteland paper/rust grain overlay
  const pat = c.createPattern(getGrain(), 'repeat')
  if (pat) {
    c.fillStyle = pat
    c.fillRect(0, 0, 900, 420)
  }
}
export function drawShutter(c: C, w: number, h: number, p: number) {
  const { box, poly, label } = brush(c)
  const bottom = h * Math.min(1, 1.12 * Math.sin(p * Math.PI) ** 2)
  for (let y = bottom - 3; y > -36; y -= 32) {
    box(0, y - 32, w, 33, ink)
    box(0, y - 29, w, 24, metal)
    box(0, y - 29, w, 4, '#657082')
  }
  box(0, bottom - 23, w, 23, ink)
  for (let i = 0; i < w + 50; i += 48)
    poly('#f5ab45', i, bottom - 20, i + 24, bottom - 20, i + 4, bottom - 3, i - 20, bottom - 3)
  box(w / 2 - 113, bottom - h / 2 - 26, 226, 52, ink)
  label('警 戒   /   夜 战', w / 2, bottom - h / 2, '#ffbb53', 21)
}
