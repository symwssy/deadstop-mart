import { equipmentArt } from './equipmentArt'
import { lanes, mount } from './plan'
import { arsenal, row, rowOf, depth, track } from './field'
import { getNightTerrain, terrainMap } from './regions'
import type { Game } from './types'
import { venues, zombies } from './config'
import { forecast, wallMax } from './engine'
import { brush } from './brush'

const ink = '#121824'
const X = (y: number) => 187.5 + ((y - depth(0)) * 95) / 22
const Y = (r: number) => 90 + 80 * r
export function fortressRenderer(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!,
    { box, glow, label, line, circle, bolt, poly } = brush(c)
  function body(
    x: number,
    y: number,
    coat: string,
    hair: string,
    step: number,
    monster = -1,
    kind = 0,
  ) {
    c.save()
    c.translate(x, y)
    c.scale(monster === 2 ? 1.42 : 1, monster === 2 ? 1.35 : 1)
    if (monster === 1) c.rotate(-0.25)
    circle(3, 6, 14, '#17172655')
    box(-9, 5 + step, 7, 10, ink)
    box(3, 6 - step, 7, 10, ink)
    circle(0, 0, 13, ink)
    box(-10, -6, 20, 15, coat)
    box(-1, -5, 3, 14, '#0003')
    for (const n of [-1, 1]) {
      const end = monster >= 0 ? -12 + n * step : 6 + n * step
      line(n * 10, 0, n * 14, end, ink, 8)
      line(n * 10, 0, n * 14, end, coat, 5)
      circle(n * 14, end, 3, hair)
    }
    if (monster < 0) {
      box(-8, 4, 16, 8, '#473533')
      box(-6, 5, 12, 4, '#95734c')
    }
    circle(0, -7, 10, ink)
    circle(0, -7, 8, hair)
    if (monster < 0) {
      box(-7, -8, 14, 6, '#ffbe87')
      box(-4, -7, 2, 2, ink)
      box(3, -7, 2, 2, ink)
      box(-8, -15, 16, 6, coat)
      if (kind === 1) {
        box(-2, -16, 4, 7, '#e33739')
        box(-4, -14, 8, 3, '#e33739')
      }
      if (kind === 2) box(-8, -9, 16, 4, ink)
    } else {
      for (const a of [-4, 3]) box(a, -9, 3, 3, '#ff3932')
      if (monster === 2) {
        box(-10, -15, 20, 6, '#656670')
        box(-11, 0, 22, 4, '#ad502c')
      }
      if (monster === 3) {
        circle(5, 5, 6, '#baff5c')
        circle(-6, 1, 3, '#96ff44')
        glow(4, 4, 26, '#99ff4288')
      }
    }
    c.restore()
  }

  const equipment = equipmentArt(c)
  return (g: Game, t: number) => {
    c.scale(canvas.clientWidth / 1000, canvas.clientHeight / 500)
    const prep = g.phase === 'prep',
      v = venues[g.venue],
      wave = prep ? forecast(g) : g.wave
    // Gritty punk-wasteland asphalt & neon curb apron
    box(0, 0, 1000, 500, prep ? '#221a24' : '#0b0e18')
    const lotG = c.createLinearGradient(140, 50, 1000, 450)
    lotG.addColorStop(0, prep ? '#2f252e' : '#131826')
    lotG.addColorStop(0.5, prep ? '#3a2d33' : '#171a29')
    lotG.addColorStop(1, prep ? '#271e26' : '#0e111d')
    c.fillStyle = lotG
    c.fillRect(140, 50, 860, 400)
    // Oil slicks & rusted asphalt grain
    for (let i = 0; i < 6; i++) {
      glow(240 + i * 130, 115 + ((i * 89) % 270), 68, i % 2 ? '#2ef2e211' : '#ff2e7a10')
    }
    for (let i = 0; i < 420; i++)
      box(
        140 + ((i * 131) % 858),
        50 + ((i * i * 23 + i * 7) % 399),
        2 + (i % 7),
        1.5,
        i % 4 ? '#08091038' : '#ff9f4324',
      )
    for (let i = 0; i < 14; i++) {
      const x = 161 + ((i * 181) % 746),
        y = 68 + ((i * 103) % 348)
      for (let j = 0; j < 5; j++)
        line(
          x + j * 8,
          y + Math.sin(j + i) * 6,
          x + (j + 1) * 8,
          y + Math.sin(j + i + 1) * 6,
          '#090a1288',
          2,
        )
    }
    // Weathered parking bay grid & stenciled lane markers
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 8; j++) box(140 + j * 95, 49 + i * 80, 84, 2.5, '#ffae1958')
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < 5; i++) box(139 + j * 95, 50 + i * 80, 2.5, 14, '#ffae1958')
    for (let r = 0; r < 5; r++) {
      label(`L0${r + 1}`, 160, Y(r) - 24, '#ffae1944', 10)
    }
    // Render unique regional terrain tiles on the 5x8 lot
    const nt = getNightTerrain(g)
    if (g.venue === 5) {
      // Broken Bridge: churning dark ocean on rows 0 & 4 + rusty bridge guardrails
      for (const oy of [50, 370]) {
        const sea = c.createLinearGradient(140, oy, 1000, oy + 80)
        sea.addColorStop(0, '#0a1f30')
        sea.addColorStop(0.5, '#11334d')
        sea.addColorStop(1, '#081826')
        c.fillStyle = sea
        c.fillRect(140, oy, 860, 80)
        for (let wx = 160; wx < 980; wx += 48) {
          line(wx + Math.sin(t * 2 + wx) * 6, oy + 26, wx + 22, oy + 26, '#47f0ff33', 2)
          line(wx - Math.cos(t * 1.7 + wx) * 6, oy + 54, wx + 28, oy + 54, '#47f0ff26', 2)
        }
      }
      for (const ry of [127, 369]) {
        box(140, ry, 860, 5, '#594235')
        for (let rx = 152; rx < 980; rx += 38) box(rx, ry - 2, 8, 9, '#ffae1999')
      }
    }
    for (const [k, tk] of Object.entries(terrainMap(g.venue))) {
      const cell = Number(k),
        tx = X(depth(cell)),
        ty = Y(row(cell))
      if (tk === 'pump') {
        const blown = nt.blown.has(cell)
        if (blown) {
          circle(tx, ty, 24, '#120e12cc')
          circle(tx, ty, 14, '#2a1a16')
        } else {
          box(tx - 18, ty - 24, 36, 48, ink)
          box(tx - 15, ty - 21, 30, 42, '#b83226')
          box(tx - 11, ty - 15, 22, 14, '#161b22')
          box(tx - 15, ty + 10, 30, 7, '#ffae19')
          glow(tx, ty, 30, '#ff682655')
          label('油泵', tx, ty - 8, '#ffda78', 10)
        }
      } else if (tk === 'rubble') {
        poly('#2b262e', tx - 28, ty + 16, tx - 14, ty - 20, tx + 10, ty - 24, tx + 30, ty - 2, tx + 22, ty + 20)
        poly('#544c54', tx - 20, ty + 10, tx - 8, ty - 14, tx + 12, ty - 14, tx + 20, ty + 10)
        line(tx - 24, ty - 6, tx + 22, ty + 8, '#141218', 3)
      } else if (tk === 'vent') {
        box(tx - 24, ty - 22, 48, 44, ink)
        box(tx - 20, ty - 18, 40, 36, '#1b242c')
        for (let gy = -12; gy <= 12; gy += 8) line(tx - 17, ty + gy, tx + 17, ty + gy, '#4e606e', 3)
        glow(tx, ty, 28 + Math.sin(t * 4) * 6, '#2ef2e238')
      } else if (tk === 'acid') {
        glow(tx, ty, 38, '#9dff3b55')
        c.fillStyle = '#53a62399'
        c.beginPath()
        c.ellipse(tx, ty, 34, 24, 0, 0, Math.PI * 2)
        c.fill()
        for (let b = 0; b < 3; b++) {
          const br = 2 + ((t * 4 + b * 1.9) % 4)
          circle(tx - 12 + b * 12, ty + Math.sin(t * 3 + b) * 6, br, '#ccff70aa')
        }
      } else if (tk === 'crate') {
        box(tx - 34, ty - 26, 68, 52, ink)
        box(tx - 31, ty - 23, 62, 46, '#7a3b26')
        for (let sx = -24; sx <= 24; sx += 10) box(tx + sx, ty - 21, 4, 42, '#522518')
        box(tx - 26, ty - 4, 52, 8, '#ffae1988')
      } else if (tk === 'power') {
        box(tx - 26, ty - 24, 52, 48, '#10242c')
        c.strokeStyle = '#2ef2e2'
        c.lineWidth = 2
        c.strokeRect(tx - 25, ty - 23, 50, 46)
        glow(tx, ty, 32, '#2ef2e244')
        label('⚡+25%', tx, ty + 18, '#2ef2e2', 9)
      }
    }
    // Active gas-station 3x3 fire zones
    for (const f of nt.fires) {
      const fx = X(depth(f.cell)),
        fy = Y(row(f.cell))
      glow(fx, fy, 118, '#ff5d1f88')
      for (let j = 0; j < 14; j++)
        glow(
          fx + Math.sin(t * 9 + j * 1.7) * 58,
          fy + Math.cos(t * 8 + j * 2.1) * 58,
          28,
          '#ff9d2e77',
        )
    }
    // Dead Plaza neon power surge row highlight
    if (g.venue === 4 && !prep && g.elapsed % 8 < 4) {
      const pRow = (Math.floor(g.elapsed / 8) + g.day) % 5
      box(140, Y(pRow) - 38, 860, 76, '#ff2e7a22')
      line(140, Y(pRow) - 38, 1000, Y(pRow) - 38, '#ff47a388', 2)
      line(140, Y(pRow) + 38, 1000, Y(pRow) + 38, '#ff47a388', 2)
    }
    // Black-and-yellow hazard strip along bunker apron
    c.save()
    c.beginPath()
    c.rect(136, 50, 9, 400)
    c.clip()
    box(136, 50, 9, 400, '#ffae19')
    for (let y = 36; y < 464; y += 16) line(134, y, 148, y + 10, '#101018', 5)
    c.restore()

    // Top & bottom industrial jersey barriers
    for (let x = 140; x < 980; x += 58)
      for (const y of [39, 452]) {
        box(x, y, 48, 8, '#2b2833')
        box(x + 4, y + 2, 16, 4, '#ffae1966')
      }
    box(0, 0, 1000, 38, ink)
    box(0, 36, 1000, 2, '#2ef2e288')
    box(0, 461, 1000, 39, ink)
    box(0, 461, 1000, 2, '#ff2e7a88')
    label('SEC-07 // ' + v.name, 130, 19, '#2ef2e2', 15)
    label(
      prep
        ? '黄昏布防  //  5×8 战术停车场'
        : 'DAY ' + g.day + '  //  ' + (g.phase === 'summary' ? '黎明清场' : '夜间高危警戒'),
      505,
      19,
      '#ffae19',
      18,
    )
    label('营业 ₵ ' + g.revenue + ' / ' + g.target, 856, 19, '#2ef2e2', 16)
    box(0, 45, 136, 410, ink)
    for (let l = 0; l < 3; l++) {
      const h = l === 1 ? 80 : 160,
        y = [50, 210, 290][l],
        mid = y + h / 2
      box(4, y, 121, h - 3, '#251e29')
      for (let j = 0; j < h - 6; j += 9) box(7, y + j, 114, 3, '#3b3342')
      for (const side of [-1, 1]) {
        box(12, mid + side * (h / 2 - 16), 94, 3.5, l === 1 ? '#ff2e7a' : '#2ef2e2')
        glow(62, mid + side * (h / 2 - 16), 60, l === 1 ? '#ff2e7a33' : '#2ef2e22a')
      }
      box(9, mid - 21, 105, 44, '#0c0d14')
      label(lanes[l], 60, mid - 9, '#fff1d0', 15)
      label(
        g.fronts[l] ? g.fronts[l] + ' / ' + wallMax(g) / 3 : '失守!',
        60,
        mid + 10,
        g.fronts[l] ? '#2ef2e2' : '#ff3b6b',
        14,
      )
      box(126, y, 8, h - 4, '#1b1420')
      box(
        126,
        y,
        8,
        ((h - 4) * g.fronts[l] * 3) / wallMax(g),
        g.fronts[l] < wallMax(g) / 6 ? '#ff3b6b' : '#2ef2e2',
      )
    }
    // Sweeping cyber-wasteland roof searchlights during night combat
    if (!prep) {
      for (const [sy, phase, col] of [
        [105, 0, '#2ef2e22a'],
        [395, 2.2, '#ffae1926'],
      ] as const) {
        c.save()
        c.translate(132, sy)
        c.rotate(Math.sin(t * 0.9 + phase) * 0.28)
        const beam = c.createLinearGradient(0, 0, 560, 0)
        beam.addColorStop(0, col)
        beam.addColorStop(1, '#00000000')
        c.fillStyle = beam
        c.beginPath()
        c.moveTo(0, -10)
        c.lineTo(560, -95)
        c.lineTo(560, 95)
        c.lineTo(0, 10)
        c.closePath()
        c.fill()
        c.restore()
      }
    }
    if (g.shield) line(138, 51, 138, 449, '#bf8bff', 5)
    if (g.wire) for (let j = 50; j < 440; j += 12) line(134, j, 147, j + 11, '#aabbce', 3)
    if (g.coil) equipment(4, 108, 205, t)
    for (let i = 0; i < g.turret; i++) equipment(g.weapons[i], 110, Y(rowOf(mount(g, i))), t)
    if (g.boon === 'shroud') box(140, 50, 860, 400, g.aidTime > 0 ? '#9955ff66' : '#9955ff29')
    if (g.event === 3)
      for (let j = 0; j < 10; j++)
        glow(140 + ((t * 24 + j * 80) % 860), 100 + ((j * 117) % 300), 180, '#cbddee31')
    if (g.burn)
      for (let j = 0; j < 45; j++)
        glow(
          154 + ((j * 31) % 470),
          65 + ((j * 37) % 370),
          32 + 9 * Math.sin(t * 16 + j),
          '#ff632869',
        )
    for (let r = 0; r < 5; r++) {
      const y = Y(r)
      poly('#ffae1955', 871, y - 10, 855, y, 871, y + 10, 863, y + 10, 847, y, 863, y - 10)
      if (prep) {
        const list = wave.filter((_, i) => track(g, i) === r)
        box(902, y - 34, 94, 68, '#121018dd')
        box(902, y - 34, 3, 68, list.length > 3 ? '#ff3b6b' : '#ffae19')
        // Claw-scratch danger marks on busy lanes
        if (list.length >= 2) {
          for (let s = 0; s < Math.min(3, list.length); s++)
            line(880 + s * 6, y - 18, 873 + s * 6, y + 14, '#ff3b6b66', 2)
        }
        label('← ' + list.length + ' 只', 951, y - 17, '#ffe2b4', 15)
        const kinds = [...new Set(list)]
        kinds.forEach((k, i) =>
          label(
            ['行', '疾', '甲', '酸', '爆'][k],
            951 + (i - (kinds.length - 1) / 2) * 16,
            y + 9,
            zombies[k].color,
            15,
          ),
        )
      }
    }
    for (const u of g.field) {
      const x = X(depth(u.cell)),
        y = Y(row(u.cell))
      equipment(u.kind, x, y, t)
      if (u.hp < arsenal[u.kind].hp) {
        box(x - 23, y + 28, 46, 5, ink)
        box(x - 23, y + 28, (46 * u.hp) / arsenal[u.kind].hp, 4, '#ffae60')
      }
    }
    for (const z of g.enemies) {
      const x = X(z.y),
        y = Y(rowOf(z.lane)) + Math.sin(z.id * 2) * 9
      c.save()
      c.translate(x, y)
      c.rotate(-Math.PI / 2)
      c.scale(1.25, 1.25)
      body(
        0,
        0,
        z.flash ? '#fff' : zombies[z.kind].color,
        '#94ac81',
        Math.sin(t * 9 + z.id) * 4,
        z.kind,
      )
      c.restore()
      if (z.kind === 4) {
        glow(x, y, 34, '#ff4022bb')
        label('爆', x, y, '#fff', 15)
      }
      box(x - 18, y - 29, 36, 4, ink)
      box(x - 18, y - 29, (36 * z.hp) / zombies[z.kind].hp, 3, '#fa7554')
    }
    for (const e of g.effects) {
      const x = Math.max(105, X(e.y)),
        y = Y(rowOf(e.x))
      if (e.to) {
        const a = Math.max(110, X(e.to.y)),
          b = Y(rowOf(e.to.x))
        if (e.label === 'arc') bolt(x, y, a, b, t)
        else {
          line(x, y, a, b, e.color, 3)
          glow(x, y, 31, '#ffb452cc')
        }
      } else {
        c.globalAlpha = Math.min(1, e.life * 3)
        if (e.label.includes('爆')) glow(x, y, 115 * (1 - e.life) + 22, '#ff6a24ee')
        label(e.label, x, y - 45 * (1 - e.life), e.color, 17)
        c.globalAlpha = 1
      }
    }
    label(
      '店体 ' +
        g.store +
        '/120     弹药 ' +
        g.stock[3] +
        '     燃油 ' +
        g.supplies[0] +
        '     废料 ' +
        Math.floor(g.scrap),
      257,
      481,
      '#d8e3ee',
      16,
    )
    label(
      prep
        ? '行尸   疾行   重甲   酸液   自爆'
        : '剩余 ' +
            (g.wave.length - g.spawned + g.enemies.length) +
            ' 只    ·    击杀 ' +
            g.todayKills +
            ' 只',
      782,
      481,
      '#ffcb8f',
      16,
    )
  }
}
