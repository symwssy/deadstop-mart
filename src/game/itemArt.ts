// High-res vector punk-wasteland supply illustrations (shared across shelf, tray & order UI).
const sprites: HTMLCanvasElement[] = []
const SIZE = 128

function drawRivet(c: CanvasRenderingContext2D, x: number, y: number) {
  c.fillStyle = '#0c0d14'
  c.beginPath()
  c.arc(x, y, 3.2, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = '#9aa4b2'
  c.beginPath()
  c.arc(x - 0.7, y - 0.7, 1.4, 0, Math.PI * 2)
  c.fill()
}

function roundRect(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  c.beginPath()
  c.moveTo(x + r, y)
  c.lineTo(x + w - r, y)
  c.lineTo(x + w, y + r)
  c.lineTo(x + w, y + h - r)
  c.lineTo(x + w - r, y + h)
  c.lineTo(x + r, y + h)
  c.lineTo(x, y + h - r)
  c.lineTo(x, y + r)
  c.closePath()
}

function sprite(i: number) {
  if (sprites[i]) return sprites[i]
  const tile = document.createElement('canvas')
  tile.width = tile.height = SIZE
  const c = tile.getContext('2d')!
  const ink = '#0b0c12'
  c.lineJoin = 'round'
  c.lineCap = 'round'

  // Subtle dark industrial drop shadow
  c.fillStyle = 'rgba(5, 6, 12, 0.55)'
  c.beginPath()
  c.ellipse(64, 114, 42, 8, 0, 0, Math.PI * 2)
  c.fill()

  switch (i) {
    case 0: {
      // Wasteland ration canister: weathered rust-orange metal tin + hazard stripe + chrome lid
      const body = c.createLinearGradient(24, 0, 104, 0)
      body.addColorStop(0, '#5a1e16')
      body.addColorStop(0.28, '#e35624')
      body.addColorStop(0.62, '#ff8e3c')
      body.addColorStop(1, '#4c1b18')
      roundRect(c, 26, 26, 76, 84, 7)
      c.fillStyle = body
      c.fill()
      c.lineWidth = 4.5
      c.strokeStyle = ink
      c.stroke()

      // Hazard stripe band
      c.save()
      c.beginPath()
      c.rect(28, 44, 72, 16)
      c.clip()
      c.fillStyle = '#ffae19'
      c.fillRect(28, 44, 72, 16)
      c.fillStyle = '#14131c'
      for (let x = 16; x < 116; x += 16) {
        c.beginPath()
        c.moveTo(x, 44)
        c.lineTo(x + 8, 44)
        c.lineTo(x, 60)
        c.lineTo(x - 8, 60)
        c.closePath()
        c.fill()
      }
      c.restore()
      c.strokeStyle = ink
      c.lineWidth = 3
      c.strokeRect(27, 44, 74, 16)

      // Dark stencil label plate
      roundRect(c, 34, 66, 60, 28, 4)
      c.fillStyle = '#18141c'
      c.fill()
      c.strokeStyle = '#ffae19'
      c.lineWidth = 2
      c.stroke()
      c.fillStyle = '#fff0d0'
      c.font = '900 17px Consolas, monospace'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText('MRE-7', 64, 81)

      // Top & bottom metallic rims
      const rim = c.createLinearGradient(20, 0, 108, 0)
      rim.addColorStop(0, '#444b57')
      rim.addColorStop(0.35, '#cfd8e3')
      rim.addColorStop(0.7, '#7d8896')
      rim.addColorStop(1, '#2c323c')
      for (const y of [19, 101]) {
        roundRect(c, 21, y, 86, 12, 4)
        c.fillStyle = rim
        c.fill()
        c.lineWidth = 4
        c.strokeStyle = ink
        c.stroke()
      }
      // Pull-ring tab
      c.strokeStyle = '#e8f1f8'
      c.lineWidth = 3.5
      c.beginPath()
      c.ellipse(64, 18, 12, 5, -0.1, 0, Math.PI * 2)
      c.stroke()
      // Specular metallic scratch
      c.fillStyle = 'rgba(255,245,215,0.28)'
      c.fillRect(36, 32, 7, 68)
      break
    }
    case 1: {
      // Pressurized cyber-wasteland hydro flask with glowing cyan level strip
      // Cap & valve
      roundRect(c, 46, 10, 36, 16, 4)
      c.fillStyle = '#1f4e78'
      c.fill()
      c.lineWidth = 4
      c.strokeStyle = ink
      c.stroke()
      c.fillStyle = '#2ef2e2'
      c.fillRect(52, 15, 24, 4)

      // Neck collar
      roundRect(c, 42, 25, 44, 12, 3)
      c.fillStyle = '#607082'
      c.fill()
      c.stroke()

      // Armored flask body
      const flask = c.createLinearGradient(28, 0, 100, 0)
      flask.addColorStop(0, '#132a42')
      flask.addColorStop(0.3, '#2678a8')
      flask.addColorStop(0.55, '#59d2f2')
      flask.addColorStop(1, '#102438')
      roundRect(c, 28, 36, 72, 76, 12)
      c.fillStyle = flask
      c.fill()
      c.lineWidth = 4.5
      c.strokeStyle = ink
      c.stroke()

      // Armored side ribs
      c.fillStyle = '#1a222d'
      c.fillRect(28, 52, 12, 42)
      c.fillRect(88, 52, 12, 42)
      c.strokeStyle = ink
      c.lineWidth = 3
      c.strokeRect(28, 52, 12, 42)
      c.strokeRect(88, 52, 12, 42)

      // Glowing neon-cyan purity gauge window
      roundRect(c, 46, 48, 36, 50, 5)
      c.fillStyle = '#091a24'
      c.fill()
      c.strokeStyle = '#2ef2e2'
      c.lineWidth = 2.2
      c.stroke()

      // Glowing water drop icon inside gauge
      c.shadowColor = '#2ef2e2'
      c.shadowBlur = 10
      c.fillStyle = '#5ffbf1'
      c.beginPath()
      c.moveTo(64, 56)
      c.quadraticCurveTo(78, 74, 74, 83)
      c.arc(64, 82, 10, 0.1, Math.PI - 0.1)
      c.quadraticCurveTo(50, 74, 64, 56)
      c.closePath()
      c.fill()
      c.shadowBlur = 0

      // Specular glass highlight
      c.fillStyle = 'rgba(220,255,255,0.38)'
      c.fillRect(36, 42, 6, 62)
      break
    }
    case 2: {
      // Tactical hardcase med-kit with neon emerald cross & latches
      // Handle
      c.strokeStyle = ink
      c.lineWidth = 10
      c.beginPath()
      c.moveTo(44, 34)
      c.lineTo(48, 18)
      c.lineTo(80, 18)
      c.lineTo(84, 34)
      c.stroke()
      c.strokeStyle = '#7b8c96'
      c.lineWidth = 4.5
      c.stroke()

      // Armored case body
      const med = c.createLinearGradient(14, 30, 114, 110)
      med.addColorStop(0, '#2a6f62')
      med.addColorStop(0.5, '#194847')
      med.addColorStop(1, '#10282c')
      roundRect(c, 12, 32, 104, 78, 9)
      c.fillStyle = med
      c.fill()
      c.lineWidth = 4.5
      c.strokeStyle = ink
      c.stroke()

      // Lid seam + steel latches
      c.strokeStyle = '#0b161b'
      c.lineWidth = 4
      c.beginPath()
      c.moveTo(14, 52)
      c.lineTo(114, 52)
      c.stroke()
      for (const x of [24, 90]) {
        roundRect(c, x, 43, 14, 19, 2)
        c.fillStyle = '#c5d0d6'
        c.fill()
        c.lineWidth = 3
        c.strokeStyle = ink
        c.stroke()
      }

      // Recessed dark emblem plate + neon green/white med cross
      roundRect(c, 40, 58, 48, 42, 5)
      c.fillStyle = '#0c1c1e'
      c.fill()
      c.strokeStyle = '#2ef2e2'
      c.lineWidth = 2
      c.stroke()
      c.shadowColor = '#3cffb8'
      c.shadowBlur = 10
      c.fillStyle = '#68ffca'
      c.fillRect(58, 64, 12, 30)
      c.fillRect(49, 73, 30, 12)
      c.shadowBlur = 0

      drawRivet(c, 22, 40)
      drawRivet(c, 106, 40)
      drawRivet(c, 22, 100)
      drawRivet(c, 106, 100)
      break
    }
    case 3: {
      // Heavy military-punk steel ammo box with brass cartridges & hazard bars
      const crate = c.createLinearGradient(14, 30, 114, 112)
      crate.addColorStop(0, '#6c6838')
      crate.addColorStop(0.5, '#46472c')
      crate.addColorStop(1, '#25281c')
      roundRect(c, 14, 42, 100, 68, 5)
      c.fillStyle = crate
      c.fill()
      c.lineWidth = 4.5
      c.strokeStyle = ink
      c.stroke()

      // Heavy overhanging lid
      const lid = c.createLinearGradient(10, 24, 118, 46)
      lid.addColorStop(0, '#968f48')
      lid.addColorStop(1, '#4f4e2c')
      roundRect(c, 10, 26, 108, 22, 4)
      c.fillStyle = lid
      c.fill()
      c.stroke()

      // Reinforced vertical steel straps
      for (const x of [24, 92]) {
        c.fillStyle = '#333942'
        c.fillRect(x, 28, 12, 80)
        c.lineWidth = 3
        c.strokeRect(x, 28, 12, 80)
      }

      // Dark center bay with 3 gleaming brass shells
      roundRect(c, 41, 56, 46, 44, 4)
      c.fillStyle = '#14151c'
      c.fill()
      c.strokeStyle = '#ffae19'
      c.lineWidth = 2
      c.stroke()
      for (const bx of [50, 64, 78]) {
        const brass = c.createLinearGradient(bx - 5, 0, bx + 5, 0)
        brass.addColorStop(0, '#8d5b18')
        brass.addColorStop(0.45, '#ffe885')
        brass.addColorStop(1, '#704512')
        c.fillStyle = brass
        c.fillRect(bx - 4, 70, 8, 23)
        c.beginPath()
        c.moveTo(bx - 4, 70)
        c.quadraticCurveTo(bx, 59, bx + 4, 70)
        c.fillStyle = '#ff9838'
        c.fill()
        c.strokeStyle = ink
        c.lineWidth = 2
        c.strokeRect(bx - 4, 70, 8, 23)
      }
      // Yellow hazard ticks on lid
      c.fillStyle = '#ffae19'
      c.fillRect(42, 33, 44, 7)
      break
    }
    case 4: {
      // Cyber-punk faceted neon-magenta luxury crystal flacon
      // Crown cap
      roundRect(c, 44, 12, 40, 18, 4)
      c.fillStyle = '#361a4f'
      c.fill()
      c.lineWidth = 4
      c.strokeStyle = ink
      c.stroke()
      c.fillStyle = '#ff46a2'
      c.fillRect(49, 17, 30, 6)

      // Gold collar
      const gold = c.createLinearGradient(46, 0, 82, 0)
      gold.addColorStop(0, '#9c631c')
      gold.addColorStop(0.5, '#ffe58a')
      gold.addColorStop(1, '#754412')
      roundRect(c, 48, 30, 32, 13, 2)
      c.fillStyle = gold
      c.fill()
      c.stroke()

      // Faceted hexagonal crystal body
      c.shadowColor = '#ff2e93'
      c.shadowBlur = 16
      c.beginPath()
      c.moveTo(38, 44)
      c.lineTo(90, 44)
      c.lineTo(106, 72)
      c.lineTo(90, 110)
      c.lineTo(38, 110)
      c.lineTo(22, 72)
      c.closePath()
      const gem = c.createLinearGradient(22, 44, 106, 110)
      gem.addColorStop(0, '#ff5ec4')
      gem.addColorStop(0.45, '#b84bff')
      gem.addColorStop(1, '#3d1766')
      c.fillStyle = gem
      c.fill()
      c.shadowBlur = 0
      c.lineWidth = 4.5
      c.strokeStyle = ink
      c.stroke()

      // Inner crystal diamond facets
      c.fillStyle = 'rgba(255, 220, 255, 0.35)'
      c.beginPath()
      c.moveTo(64, 52)
      c.lineTo(86, 74)
      c.lineTo(64, 98)
      c.lineTo(42, 74)
      c.closePath()
      c.fill()
      c.fillStyle = '#fff5ff'
      c.beginPath()
      c.moveTo(64, 58)
      c.lineTo(74, 74)
      c.lineTo(64, 86)
      c.lineTo(54, 74)
      c.closePath()
      c.fill()
      break
    }
    default: {
      // Welded scrap armor plates, rivets & rust streaks
      for (let j = 0; j < 3; j++) {
        const x = 14 + j * 11,
          y = 76 - j * 22
        const steel = c.createLinearGradient(x, y, x + 78, y + 28)
        steel.addColorStop(0, '#96a4b4')
        steel.addColorStop(0.5, '#596370')
        steel.addColorStop(1, '#353a45')
        roundRect(c, x, y, 78, 28, 3)
        c.fillStyle = steel
        c.fill()
        c.lineWidth = 4
        c.strokeStyle = ink
        c.stroke()
        // Rust oxide patch
        c.fillStyle = 'rgba(186, 72, 34, 0.58)'
        c.fillRect(x + 42, y + 6, 22, 13)
        drawRivet(c, x + 10, y + 14)
        drawRivet(c, x + 68, y + 14)
        // Bright steel bevel
        c.fillStyle = 'rgba(255,255,255,0.28)'
        c.fillRect(x + 4, y + 3, 70, 3)
      }
      break
    }
  }
  return (sprites[i] = tile)
}

export function drawItem(
  c: CanvasRenderingContext2D,
  i: number,
  x: number,
  y: number,
  size: number,
) {
  c.save()
  c.imageSmoothingEnabled = true
  c.imageSmoothingQuality = 'high'
  c.drawImage(sprite(i), x, y, size, size)
  c.restore()
}
