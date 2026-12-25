import { brush } from './brush'
const ink = '#0b0c12'

export function equipmentArt(c: CanvasRenderingContext2D) {
  const { box, glow, line, bolt, circle, poly } = brush(c)
  return function equipment(k: number, x: number, y: number, t: number) {
    c.save()
    c.translate(x, y)
    // Heavy contact shadow
    c.fillStyle = 'rgba(5, 6, 12, 0.58)'
    c.beginPath()
    c.ellipse(3, 18, 28, 10, 0, 0, Math.PI * 2)
    c.fill()

    if (k < 5) {
      const neon = ['#2ef2e2', '#ff3b6b', '#ffae19', '#ff642e', '#d16bff'][k]
      const bodyGrad = c.createLinearGradient(-22, -18, 22, 20)
      bodyGrad.addColorStop(0, '#505a68')
      bodyGrad.addColorStop(0.5, '#2b313d')
      bodyGrad.addColorStop(1, '#171a22')

      // Chamfered armored mounting chassis
      poly(ink, -24, -13, -15, -20, 17, -20, 24, -12, 24, 14, 16, 22, -16, 22, -24, 14)
      poly(
        '#323946',
        -21,
        -11,
        -13,
        -17,
        15,
        -17,
        21,
        -10,
        21,
        12,
        14,
        19,
        -14,
        19,
        -21,
        12,
      )
      // Corner steel bolts & hazard trim
      for (const [bx, by] of [
        [-16, -12],
        [15, -12],
        [-16, 13],
        [15, 13],
      ]) {
        circle(bx, by, 3, ink)
        circle(bx - 0.5, by - 0.5, 1.4, '#a6b4c2')
      }
      box(-14, 14, 28, 3, neon)

      if (k === 4) {
        // Tesla-punk Arc Coil
        glow(0, -6, 48, '#b84bff88')
        for (let j = 0; j < 4; j++) {
          const rw = 28 - j * 3.5,
            ry = 8 - j * 7
          box(-rw / 2 - 1, ry - 1, rw + 2, 6, ink)
          box(-rw / 2, ry, rw, 4, j % 2 ? '#c77dff' : '#2ef2e2')
        }
        circle(0, -17, 10, ink)
        circle(0, -17, 7, '#d16bff')
        circle(-2, -19, 3, '#ffffff')
        bolt(0, -17, 15 * Math.sin(t * 9), -28 + Math.cos(t * 7) * 5, t)
        if (Math.sin(t * 6) > 0) bolt(0, -17, -14 * Math.cos(t * 11), -24, t + 1.1)
      } else {
        // Rotating armored turret cupola
        circle(0, 0, 17, ink)
        c.fillStyle = bodyGrad
        c.beginPath()
        c.arc(0, 0, 14, 0, Math.PI * 2)
        c.fill()
        // Neon accent ring
        c.strokeStyle = neon
        c.lineWidth = 2.2
        c.beginPath()
        c.arc(0, 0, 10, -Math.PI * 0.75, Math.PI * 0.75)
        c.stroke()

        // Weapon barrels
        for (const dy of k === 2 ? [-6, 6] : [0]) {
          const end = [30, 41, 24, 27][k]
          box(2, dy - 5.5, end, 11, ink)
          const barrel = c.createLinearGradient(0, dy - 4, 0, dy + 4)
          barrel.addColorStop(0, '#b5c2ce')
          barrel.addColorStop(0.5, '#586472')
          barrel.addColorStop(1, '#242934')
          c.fillStyle = barrel
          c.fillRect(4, dy - 3.5, end - 5, 7)
          // Muzzle brake
          box(end - 3, dy - 6.5, 7, 13, ink)
          box(end - 2, dy - 5, 5, 10, k === 3 ? '#ff5d2e' : '#3a4250')
          box(end - 1, dy - 2, 3, 4, neon)
        }
        // Optic sensor / ammo housing
        box(-11, -8, 10, 16, ink)
        box(-9, -6, 6, 12, '#1c242e')
        box(-8, -4, 4, 8, neon)
        glow(-6, 0, 11, neon + '66')

        if (k === 1) {
          // Sniper rail laser sight
          line(14, -8, 44, -8, '#ff3b6b99', 1.6)
          box(0, -11, 17, 4.5, '#ff3b6b')
        }
        if (k === 3) {
          // Flamethrower dual fuel canisters + pilot flame
          box(-20, -11, 9, 22, ink)
          box(-18, -9, 5, 18, '#e04a26')
          box(-18, -2, 5, 4, '#ffae19')
          glow(31, 0, 16, '#ff7b33cc')
          circle(30, 0, 3.5, '#fff0a6')
        }
      }
    } else if (k < 7) {
      // Barricade: k===5 scrap-welded spike wood, k===6 bolted hazard steel wall
      poly(ink, -16, -32, 18, -32, 21, -24, 21, 24, 18, 32, -16, 32)
      for (let j = -28; j < 29; j += 10) {
        box(-13, j, 30, 9, k === 5 ? '#8e4d2e' : '#536172')
        box(-12, j, 4, 8, k === 5 ? '#d9894e' : '#a7bacb')
        box(10, j + 2, 5, 5, k === 5 ? '#4a2617' : '#262e3a')
        circle(12, j + 4, 1.5, ink)
      }
      // Diagonal industrial hazard cross-bars
      for (const j of [-22, 14]) {
        box(-17, j, 38, 9, ink)
        c.save()
        c.beginPath()
        c.rect(-15, j + 1, 34, 7)
        c.clip()
        box(-15, j + 1, 34, 7, '#ffae19')
        for (let i = -22; i < 26; i += 10) line(i, j, i - 6, j + 9, '#12121a', 4)
        c.restore()
      }
      // Front scrap spikes on steel barricade
      if (k === 6) {
        for (const sy of [-15, 0, 15]) poly('#cfd8e2', 19, sy - 4, 28, sy, 19, sy + 4)
      }
    } else if (k === 7) {
      // Coiled razor barbed wire with metallic glints
      for (const py of [-22, 0, 22]) {
        circle(-14, py, 3.5, ink)
        circle(14, py, 3.5, ink)
      }
      for (let i = -24; i <= 22; i += 11) {
        line(-18, i, 18, i + 10, '#2a303c', 5)
        line(-18, i, 18, i + 10, '#c6d6e2', 2.4)
        line(18, i, -18, i + 10, '#78899a', 2.4)
        circle(0, i + 5, 2.2, '#ffae19')
      }
    } else if (k === 9) {
      // Heavy Mortar: cast-iron baseplate + angled artillery tube + brass shells
      poly(ink, -24, -12, 22, -12, 24, 18, -24, 18)
      poly('#3a2f28', -21, -9, 19, -9, 21, 15, -21, 15)
      box(-16, 10, 32, 4, '#e69d38')
      c.save()
      c.rotate(-0.55)
      box(-12, -11, 36, 20, ink)
      box(-9, -8, 30, 14, '#5e534a')
      box(14, -10, 8, 18, '#e69d38')
      c.restore()
      circle(-12, 2, 7, ink)
      circle(-12, 2, 4, '#c78a3b')
    } else if (k === 10) {
      // Cryo Tower: liquid-nitrogen tank + frost emitter coils
      poly(ink, -22, -12, 22, -12, 24, 16, -24, 16)
      poly('#233238', -19, -9, 19, -9, 21, 13, -21, 13)
      glow(0, -8, 42, '#7ce8ff66')
      for (let j = 0; j < 3; j++) {
        const w = 26 - j * 4,
          ry = 6 - j * 8
        box(-w / 2 - 1, ry - 1, w + 2, 6, ink)
        box(-w / 2, ry, w, 4, j % 2 ? '#b6f6ff' : '#5ec2b0')
      }
      circle(0, -16, 9, ink)
      circle(0, -16, 6, '#8cecff')
      circle(-2, -18, 2.5, '#ffffff')
    } else {
      // Punk-wasteland proximity landmine with pulsing crimson LED
      circle(0, 0, 19, ink)
      circle(0, 0, 16, '#4c4138')
      c.strokeStyle = '#ffae19'
      c.lineWidth = 2.5
      c.setLineDash([5, 4])
      c.beginPath()
      c.arc(0, 0, 12.5, 0, Math.PI * 2)
      c.stroke()
      c.setLineDash([])
      circle(0, 0, 9, '#1d1c24')
      const pulse = 0.6 + 0.4 * Math.sin(t * 9)
      glow(0, 0, 22 + pulse * 10, '#ff2e63aa')
      circle(0, 0, 4.5, pulse > 0.7 ? '#ff85a2' : '#ff2e63')
    }
    c.restore()
  }
}
