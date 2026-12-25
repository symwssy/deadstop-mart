// High-res punk-wasteland neon panorama for the start screen.
import { getArt, preloadCounterArt } from './art/assets'

export function titleArt(canvas: HTMLCanvasElement) {
  canvas.width = 1440
  canvas.height = 800
  const c = canvas.getContext('2d')!
  preloadCounterArt()
  const hero = getArt('titleHero', () => titleArt(canvas))
  if (hero) {
    // Cover-crop 16:9 hero illustration cleanly into 1440x800 (1.8:1)
    const sw = hero.naturalWidth,
      sh = hero.naturalHeight
    const scale = Math.max(1440 / sw, 800 / sh)
    const dw = sw * scale,
      dh = sh * scale
    c.clearRect(0, 0, 1440, 800)
    c.imageSmoothingEnabled = true
    c.imageSmoothingQuality = 'high'
    c.drawImage(hero, (1440 - dw) / 2, (800 - dh) / 2, dw, dh)
    return
  }
  c.save()
  c.scale(2, 2) // logical 720x400 coordinate space at 2x crisp vector resolution
  let seed = 3238
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647

  const box = (x: number, y: number, w: number, h: number, col: string) => {
    c.fillStyle = col
    c.fillRect(x, y, w, h)
  }
  const line = (x: number, y: number, X: number, Y: number, color: string, t = 1.5) => {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(X, Y)
    c.strokeStyle = color
    c.lineWidth = t
    c.stroke()
  }
  const poly = (col: string, ...pts: number[]) => {
    c.fillStyle = col
    c.beginPath()
    c.moveTo(pts[0], pts[1])
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1])
    c.closePath()
    c.fill()
  }
  const grad = (y: number, h: number, colors: string[]) => {
    const g = c.createLinearGradient(0, y, 0, y + h)
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
    c.fillStyle = g
    c.fillRect(0, y, 720, h)
  }
  const glow = (x: number, y: number, r: number, col: string) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, col)
    g.addColorStop(1, col.slice(0, 7) + '00')
    c.fillStyle = g
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }

  const ink = '#090a12',
    dark = '#161421',
    amber = '#ffae19',
    light = '#fff3b8',
    magenta = '#ff2e7a',
    cyan = '#2ef2e2',
    rust = '#c94328'

  // Toxic cyber-wasteland dust storm sky
  grad(0, 260, ['#0c091a', '#2b1433', '#6e1e3d', '#c4422c', '#ff8c38'])
  glow(478, 114, 185, '#ff4d3d66')
  glow(478, 114, 95, '#ffae19cc')

  // Sliced retro-punk wasteland sun
  c.save()
  c.beginPath()
  c.arc(478, 114, 46, 0, Math.PI * 2)
  c.clip()
  const sunG = c.createLinearGradient(0, 68, 0, 160)
  sunG.addColorStop(0, '#fff3b0')
  sunG.addColorStop(0.55, '#ff9d36')
  sunG.addColorStop(1, '#ff2e7a')
  c.fillStyle = sunG
  c.fillRect(430, 66, 96, 96)
  c.fillStyle = '#3b1530'
  for (let sy = 122; sy < 160; sy += 7) c.fillRect(430, sy, 96, (sy - 118) * 0.085)
  c.restore()

  // Drifting smog & smoke plumes
  for (let i = 0; i < 42; i++) {
    const x = rnd() * 760 - 40,
      y = 18 + rnd() * 135
    poly(
      y < 75 ? 'rgba(35, 16, 48, 0.34)' : 'rgba(255, 86, 62, 0.16)',
      x,
      y,
      x + 48 + rnd() * 65,
      y - 5,
      x + 95 + rnd() * 45,
      y + 2,
      x + 15,
      y + 7,
    )
  }

  // Three parallax ruined megacity / refinery layers with neon beacons
  for (let n = 0; n < 3; n++) {
    const color = ['#5b213a', '#351932', '#171122'][n]
    for (let x = 0; x < 720; ) {
      const w = Math.floor(14 + rnd() * 34),
        y = 148 + n * 25 - rnd() * 54 + (x > 400 && x < 540 ? 22 : 0)
      box(x, y, w, 260 - y, color)
      box(x + 3, y - 5, w * 0.45, 7, color)
      if (rnd() < 0.5) {
        line(x + w * 0.35, y - 22, x + w * 0.35, y, color, 1.3)
        box(x + w * 0.35 - 1, y - 23, 2.5, 2.5, rnd() < 0.5 ? magenta : cyan)
      }
      // Neon vertical accent strips on towers
      if (n === 2 && rnd() < 0.32) {
        const nc = rnd() < 0.5 ? cyan : magenta
        box(x + 2, y + 6, 1.5, Math.min(44, 240 - y), nc + 'aa')
      }
      for (let j = 0; j < 20; j++)
        if (rnd() < 0.4)
          box(
            x + 3 + Math.floor((rnd() * (w - 6)) / 5) * 5,
            y + 7 + Math.floor(rnd() * 14) * 7,
            2.5,
            3.5,
            rnd() < 0.18 ? cyan + 'bb' : rnd() < 0.36 ? amber + 'aa' : '#09071066',
          )
      x += w + 3
    }
  }

  // Cracked wasteland highway ground
  grad(245, 155, ['#31182c', '#161221', '#08090f'])
  for (let i = 0; i < 420; i++)
    box(rnd() * 720, 246 + rnd() * 155, 4 + rnd() * 30, 1, rnd() < 0.5 ? '#06070d66' : '#ff6b4a16')

  // Perspective neon-lit road markings
  poly('#ffae19cc', 142, 396, 151, 396, 421, 260, 418, 260)
  poly('#ffae1988', 180, 398, 186, 398, 424, 260, 422, 260)

  // Utility poles & sagging power cables
  function pole(x: number, y: number) {
    box(x, y, 5, 264 - y, ink)
    box(x + 4, y, 1.5, 245 - y, '#ff5c4455')
    for (const q of [8, 22]) {
      box(x - 17, y + q, 38, 3, ink)
      for (let j = -13; j <= 18; j += 10) box(x + j, y + q - 5, 3, 7, ink)
    }
    line(x - 15, y + 10, x, y + 25, ink, 2)
    box(x - 6, y + 25, 8, 15, ink)
  }
  function wire(x: number, y: number, X: number, Y: number, dip: number) {
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo((x + X) / 2, (y + Y) / 2 + dip, X, Y)
    c.strokeStyle = ink
    c.lineWidth = 1.3
    c.stroke()
  }
  pole(367, 95)
  pole(304, 38)
  pole(679, 3)
  for (let j = 0; j < 3; j++) {
    wire(308, 42 + j * 7, 686, 6 + j * 8, 48 + j * 6)
    wire(369, 99 + j * 6, 677, 13 + j * 7, 35 + j * 4)
    wire(287, 44 + j * 8, 368, 98 + j * 7, 18)
  }

  // Towering punk-neon highway pylon sign
  box(402, 131, 6, 136, ink)
  box(425, 136, 5, 128, ink)
  for (let j = 0; j < 6; j++) line(406, 161 + j * 16, 426, 177 + j * 16, '#2a2235', 2)
  box(383, 105, 66, 57, ink)
  box(386, 108, 60, 51, magenta)
  box(389, 111, 54, 45, '#190d1e')
  const letters = (s: string, x: number, y: number, size: number, col: string) => {
    c.font = '900 ' + size + 'px Consolas, monospace'
    c.fillStyle = col
    c.textAlign = 'center'
    c.fillText(s, x, y)
  }
  glow(416, 132, 68, '#ff2e7a66')
  c.shadowColor = magenta
  c.shadowBlur = 10
  letters('24H', 416, 135, 24, '#ffd4e6')
  c.shadowColor = amber
  letters('MART', 416, 149, 11, amber)
  c.shadowBlur = 0
  box(391, 163, 50, 14, ink)
  line(399, 170, 432, 170, cyan, 2.2)
  line(426, 166, 432, 170, cyan, 2.2)
  line(426, 174, 432, 170, cyan, 2.2)

  // Fortified bunker storefront roof, vents & radio tower
  box(535, 125, 53, 22, dark)
  box(533, 123, 57, 4, ink)
  for (let i = 0; i < 5; i++) box(543, 129 + i * 3, 36, 1.2, '#4a3d52')
  line(620, 82, 620, 140, ink, 2.5)
  line(620, 90, 608, 143, ink, 2)
  line(620, 90, 636, 143, ink, 2)
  for (let i = 0; i < 4; i++) {
    box(613, 95 + i * 6, 17, 1.2, ink)
    line(612, 106 + i * 8, 628, 114 + i * 8, ink, 1.2)
  }
  box(618, 80, 4, 4, magenta)
  glow(620, 82, 18, '#ff2e7acc')

  // Perspective bunker walls with corrugated iron & neon piping
  for (let x = 436; x < 720; x++) {
    const side = x < 496,
      d = side ? 496 - x : x - 496
    const y = 137 + d * (side ? 0.41 : -0.073),
      base = 283 + d * (side ? -0.48 : -0.031)
    box(x, y, 1.4, base - y, side ? '#1a1826' : '#2c2030')
    box(x, y, 1.4, 35, ink)
    box(x, y + 4, 1.4, 2.5, side ? '#a12a4f' : magenta)
    box(x, y + 10, 1.4, 11, side ? '#5e2336' : '#852236')
    box(x, y + 22, 1.4, 4, amber)
    box(x, y + 28, 1.4, 2.5, side ? '#1d7e85' : cyan)
    box(x, y + 34, 1.4, 4, '#080b14')
    box(x, base - 12, 1.4, 12, ink)
    box(x, base - 14, 1.4, 2, rust)
    if (side && x % 7 === 0) box(x, y + 41, 1, base - y - 56, '#0d0d16')
  }

  // Main neon cyberpunk fascia sign
  box(514, 130, 166, 33, ink)
  box(517, 132, 160, 29, '#171022')
  c.shadowColor = cyan
  c.shadowBlur = 12
  letters('DEADSTOP', 577, 154, 22, cyan)
  c.shadowColor = magenta
  letters('24H', 652, 154, 21, '#ff5c93')
  c.shadowBlur = 0

  // Armored illuminated shopfront windows
  for (let i = 0; i < 5; i++) {
    const x = 507 + i * 37,
      y = 183 - i * 3
    box(x - 4, y - 3, 38, 85, ink)
    const winG = c.createLinearGradient(x, y, x, y + 78)
    winG.addColorStop(0, '#ffe89c')
    winG.addColorStop(0.45, '#ff8e38')
    winG.addColorStop(1, '#5e2330')
    c.fillStyle = winG
    c.fillRect(x, y, 32, 78)
    for (let j = 0; j < 4; j++) box(x, 207 + j * 13, 32, 3.5, '#3b1a25')
    // Steel riot mesh bars over glass
    box(x, y + 13, 32, 2.5, ink)
    box(x + 14, y, 2.5, 77, '#241720')
    line(x + 2, y + 38, x + 29, y + 5, '#ffffff44', 3)
    glow(x + 15, 215, 65, '#ff862e42')
  }

  // Armored airlock entrance
  box(570, 182, 48, 92, ink)
  box(573, 185, 42, 83, '#ffae19')
  box(574, 200, 40, 68, '#54232c')
  for (let i = 0; i < 6; i++) box(574, 203 + i * 9, 40, 3, '#c44b2c')
  box(593, 186, 3, 83, ink)
  box(579, 214, 30, 13, '#0b1924')
  c.shadowColor = cyan
  c.shadowBlur = 6
  letters('OPEN', 594, 224, 10, cyan)
  c.shadowBlur = 0

  // Vertical cyber-cyan neon pillars
  for (const x of [497, 689]) {
    box(x, 174, 6, 107, ink)
    box(x, 174, 2.5, 106, cyan)
    glow(x, 220, 52, '#2ef2e24d')
  }

  // Hazard bollards
  for (const x of [523, 554, 638, 668]) {
    box(x, 254, 5, 29, ink)
    box(x, 253, 5, 13, amber)
    box(x, 257, 5, 4, ink)
  }

  // Wet-asphalt cyber-neon reflections (cyan, magenta, amber)
  for (const [x, color] of [
    [414, magenta],
    [500, cyan],
    [535, amber],
    [578, '#ff6838'],
    [611, amber],
    [656, magenta],
    [687, cyan],
  ] as const) {
    glow(x, 298, 62, color + '44')
    for (let i = 0; i < 65; i++) {
      const y = rnd() * 104
      box(
        x + (rnd() - 0.5) * (24 + y * 0.32),
        291 + y,
        3 + rnd() * 20,
        1.2,
        color + (y < 30 ? '7a' : y < 68 ? '3d' : '1e'),
      )
    }
  }

  // Mad-Max armored supply war-rig
  poly(ink, 322, 266, 342, 245, 414, 245, 416, 239, 490, 239, 490, 301, 322, 301)
  box(419, 244, 66, 42, '#323c47')
  box(422, 248, 60, 32, '#1e2530')
  for (let x = 427; x < 481; x += 7) box(x, 248, 2, 32, '#3a4654')
  // Hazard band along truck flank
  box(419, 280, 66, 5, amber)
  for (let x = 421; x < 480; x += 10) box(x, 280, 4, 5, ink)
  box(418, 241, 68, 2.5, rust)
  box(345, 248, 64, 2.5, amber)
  box(346, 252, 44, 16, '#753336')
  box(350, 254, 39, 13, '#1f1a2d')
  box(394, 252, 17, 16, '#502832')
  box(324, 272, 90, 20, '#242c36')
  box(329, 274, 49, 14, '#0c101b')
  box(320, 290, 94, 6, '#5a636e')
  // Spiked ram bumper
  for (const sx of [320, 326, 332]) poly('#c2ced9', sx, 290, sx - 5, 293, sx, 296)
  for (const x of [342, 389, 462]) {
    c.fillStyle = ink
    c.beginPath()
    c.arc(x + 9, 302, 11, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#4e4752'
    c.beginPath()
    c.arc(x + 9, 302, 5, 0, Math.PI * 2)
    c.fill()
  }
  // Blazing twin headlights + volumetric cones
  for (const x of [330, 371]) {
    poly('rgba(255, 198, 92, 0.16)', x, 279, x - 95, 260, x - 95, 312)
    box(x, 278, 9, 4.5, light)
    glow(x + 4, 280, 30, '#ffae19bb')
  }
  // Medical/Supply cross stencil on cargo box
  box(452, 255, 6, 18, cyan)
  box(446, 261, 18, 6, cyan)

  // Foreground jagged scrap silhouette & floating punk embers
  for (let i = 0; i < 110; i++) {
    const x = 250 + rnd() * 490,
      y = 400 - ((x - 504) / 42) ** 2
    line(x, y, x + rnd() * 14 - 7, y - rnd() * 22, ink, 2)
    box(x, y, 8, 55, ink)
  }
  for (let i = 0; i < 75; i++) {
    const x = rnd() * 720,
      y = 120 + rnd() * 275,
      col = i % 4 === 0 ? cyan : i % 3 === 0 ? magenta : '#ffae19'
    box(x, y, 1.6, 1.6, col)
    glow(x, y, 6, col + '55')
  }
  c.restore()
}
