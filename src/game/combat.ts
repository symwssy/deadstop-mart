import { axes, covers, depth, row, rowOf, track } from './field'
import { centers, laneOf, mount, repair, splitWall } from './plan'
import {
  blockedByCrate,
  getNightTerrain,
  resetNightTerrain,
  terrainAt,
  terrainMap,
} from './regions'
import type { Game, Enemy, Point } from './types'
import { coilOrigin, strikeText, wallY, zombies, venues } from './config'
import { capacity, wallMax, random, sound, fx, trading } from './rules'
export function growth(g: Game) {
  return (
    (venues[g.venue].base + 4 * g.stay + g.traffic * 1.1) *
    (g.perks.includes(3) ? 1.2 : 1) *
    (g.event === 3 ? 0.5 : 1)
  )
}
export const tonight = (g: Game) => g.heat + (trading(g) || g.phase === 'shutter' ? growth(g) : 0)
export const tier = (heat: number) => 1 + [25, 50, 80, 115].filter((n) => heat >= n).length
export function forecast(g: Game) {
  const heat = tonight(g),
    l = tier(heat)
  let count = Math.min(
    115,
    Math.round((3 + heat * 0.19 + g.stay * 1.3) * (g.event === 4 ? 1.25 : 1)),
  )
  if (g.boon === 'shroud') count = Math.max(1, Math.round(count * 0.7))
  const wave: number[] = []
  for (let i = 1; i <= count; i++) {
    const kind =
      (l >= 4 || g.venue === 2 || g.venue === 4) && i % 7 === 0
        ? 3
        : (l >= 3 || g.venue >= 3) && i % (g.venue === 3 ? 4 : 6) === 0
          ? 2
          : (l >= 2 || g.venue === 1 || g.venue === 4) && i % 3 === 0
            ? 1
            : 0
    wave.push(g.day >= 3 && i % 13 === 0 && i % 7 !== 0 ? 4 : kind)
  }
  if (g.strike === 'runners') wave.unshift(1, 1, 1, 1)
  return wave
}
export function prepWarnings(g: Game) {
  const list: string[] = []
  if (g.field.filter((u) => u.kind === 3 && !u.fuel).length > g.supplies[0])
    list.push('喷火器缺燃油')
  if (g.turret === 0 && !g.coil && !g.field.some((u) => u.kind < 5 || u.kind >= 9))
    list.push('尚未架设自动炮台或电弧线圈，今晚将缺少自动火力')
  if (g.wall < wallMax(g)) list.push(`防线耐久仅 ${g.wall}/${wallMax(g)}，建议先修复加固`)
  if (g.store < 120) list.push(`店体受损（${g.store}/120），建议先维修`)
  if ((g.turret > 0 || g.field.some((u) => u.kind < 3)) && g.stock[3] === 0)
    list.push('炮台弹药为 0，今晚将降级为低伤备用火力')
  if (g.strike) list.push('今晚异能报复：' + strikeText[g.strike])
  return list
}
export function night(g: Game) {
  resetNightTerrain(g)
  g.air = false
  g.aidUsed = false
  g.aidTime = 0
  for (const u of g.field) {
    u.fresh = false
    u.cd = 0
  }
  g.wave = forecast(g)
  g.heat = tonight(g)
  g.phase = 'night'
  g.elapsed = 0
  g.duration = 16 + 2 * tier(g.heat)
  g.spawned = g.patch = g.bottle = g.turretCd = g.acidJam = g.coilCd = 0
  g.burn = (g.boon === 'ember' ? 8 : 0) + (g.support[3] ? 6 : 0)
  g.empTimer = g.strike === 'emp' ? (g.support[4] ? 3 : 6) : 0
  g.shield = (g.barrier ? 60 : 0) + (g.support[0] ? 25 : 0)
  sound(g, 'alarm')
}
export function skill(g: Game, key: 'q' | 'e') {
  if (g.phase !== 'night') return false
  if (key === 'q') {
    if (g.patch > 0 || g.scrap < 15 || g.wall >= wallMax(g)) return false
    g.scrap -= 15
    g.patch = 8
    repair(g, 90)
    fx(g, 450, wallY, '紧急加固', '#68ffcf')
    sound(g, 'trade')
  } else {
    if (g.bottle > 0 || g.cash < 40) return false
    g.cash -= 40
    g.bottle = 12
    g.burn = Math.max(5, g.burn)
    sound(g, 'fire')
  }
  return true
}
function hit(g: Game, z: Enemy, amount: number, bullet = false) {
  if (z.hp <= 0) return
  z.hp -= amount
  if (bullet) {
    z.y += z.kind === 2 ? 2 : 6
    z.flash = 0.12
    fx(g, z.x, z.y - 14, '−' + Math.round(amount), '#fff1be')
  }
  if (z.hp <= 0) {
    if (z.kind === 4) blast(g, z)
    const loot =
      (1 + Math.floor(random(g) * 3)) * (g.event === 4 ? 1.5 : 1) * (g.venue === 3 ? 2 : 1)
    g.scrap += loot
    g.loot += loot
    g.kills++
    g.todayKills++
    if (random(g) < 0.18) {
      const i = Math.floor(random(g) * 4)
      g.stock[i] = Math.min(capacity(g), g.stock[i] + 1)
    }
    fx(g, z.x, z.y, '✦', '#c6ed84')
    sound(g, 'kill')
  }
}
function ammo(g: Game) {
  if (g.stock[3] <= 0) return false
  g.stock[3]--
  return true
}
const damage = (g: Game) => (g.perks.includes(4) ? 1.25 : 1)

export function combat(g: Game, dt: number) {
  const nt = getNightTerrain(g)
  if (g.wall !== g.fronts[0] + g.fronts[1] + g.fronts[2]) g.fronts = splitWall(g.wall)
  if (g.spawned < g.wave.length && g.elapsed >= (g.spawned * (g.duration - 6)) / g.wave.length) {
    const kind = g.wave[g.spawned++]
    let spawnRow = track(g, g.spawned - 1)
    let spawnY = 555
    // Metro vent ambush: every 3rd runner emerges from cell 20 (row 2, col 4)
    if (g.venue === 1 && kind === 1) {
      nt.runners++
      if (nt.runners % 3 === 0) {
        spawnRow = 2
        spawnY = depth(20)
        fx(g, axes[2], spawnY, '井口突袭', '#2ef2e2')
      }
    }
    const x = axes[spawnRow] + random(g) * 12 - 6
    g.enemies.push({
      id: ++g.id,
      x,
      y: spawnY,
      kind,
      hp: zombies[kind].hp,
      lane: Math.min(730, Math.max(170, x)),
      attack: 0.15,
      flash: 0,
    })
  }
  // Dead Plaza neon power surge every 8s: overcharges one row + spawns 1 runner
  if (g.venue === 4) {
    const pIdx = Math.floor(g.elapsed / 8)
    if (pIdx > nt.pulseIdx) {
      nt.pulseIdx = pIdx
      const pRow = (pIdx + g.day) % 5
      const px = axes[pRow]
      g.enemies.push({
        id: ++g.id,
        x: px,
        y: 555,
        kind: 1,
        hp: zombies[1].hp,
        lane: px,
        attack: 0.15,
        flash: 0,
      })
      fx(g, px, 510, '霓虹过载', '#ff47a3')
      sound(g, 'electric')
    }
  }
  // Tick active gas-station pump fire zones
  nt.fires = nt.fires.filter((f) => (f.life -= dt) > 0)
  for (const k of [
    'aidTime',
    'patch',
    'bottle',
    'burn',
    'acidJam',
    'empTimer',
    'coilCd',
    'turretCd',
  ] as const)
    g[k] = g[k] <= dt + 1e-8 ? 0 : g[k] - dt

  if (g.aidTime && g.boon === 'overcharge') {
    g.turretCd = Math.max(0, g.turretCd - dt)
    g.acidJam = g.empTimer = 0
  }
  fieldFire(g, dt)
  if (g.coil && !g.coilCd && g.enemies.length) {
    let from: Point = coilOrigin
    const targets = g.enemies.filter((z) => z.hp > 0)
    for (let i = 0; i < 3 && targets.length; i++) {
      const distance = (z: Enemy) => Math.hypot(z.x - from.x, z.y - from.y)
      targets.sort((a, b) => distance(a) - distance(b))
      const z = targets.shift()!
      fx(g, from.x, from.y, 'arc', '#97bcff', z)
      hit(g, z, 22)
      from = z
    }
    sound(g, 'electric')
    g.coilCd = 2.5
  }
  if (!g.turretCd && !g.acidJam && !g.empTimer && g.turret) {
    const over = g.boon === 'overcharge'
    for (let i = 0; i < g.turret; i++) {
      const x = mount(g, i),
        mode = g.priorities[i],
        gun = g.weapons[i]
      const score = (z: Enemy) => {
        const favored =
          mode === 1 ? z.kind === 2 : mode === 2 ? z.kind === 3 : mode === 3 ? z.kind === 1 : false
        return (
          (mode === 4 ? z.hp * 12 : 0) +
          (favored ? -900 : 0) +
          (laneOf(z.lane) === g.positions[i] ? 0 : 135) +
          Math.hypot(x - z.x, wallY - z.y)
        )
      }
      const z = g.enemies.filter((z) => z.hp > 0).sort((a, b) => score(a) - score(b))[0]
      if (!z) break
      g.angles[i] = Math.atan2(z.y - wallY, z.x - x)
      fx(g, x, wallY, '', over ? '#7fd6ff' : '#ffae56', z)
      const live = (mode !== 5 || z.kind >= 2 || z.y < wallY + 70) && ammo(g)
      const power = (live ? 50 : 16) * (1 + g.gun * 0.25) * damage(g) * (over ? 1.35 : 1)
      const factor =
        gun === 1
          ? z.kind === 2
            ? 2.1
            : z.kind === 3
              ? 1.25
              : 0.58
          : gun === 2
            ? z.kind === 2
              ? 0.32
              : 0.68
            : 1
      if (gun === 2)
        for (const other of g.enemies) {
          if (other !== z && Math.hypot(other.x - z.x, other.y - z.y) < 135)
            hit(g, other, power * (other.kind === 2 ? 0.2 : 0.65))
        }
      hit(g, z, power * factor, true)
      sound(g, over ? 'electric' : 'gun')
      g.turretCd = (over ? 0.53 : 0.72) / (g.support[1] ? 1.2 : 1)
    }
  }
  for (const z of g.enemies) {
    if (z.hp <= 0) continue
    const info = zombies[z.kind],
      acid = z.kind === 3,
      near = z.y < wallY + 66
    z.flash = Math.max(0, z.flash - dt)
    if (g.aidTime && g.boon === 'shroud') continue
    z.attack -= dt
    const r = rowOf(z.lane),
      col = Math.max(0, Math.min(7, Math.round((z.y - depth(0)) / 22))),
      tile = terrainAt(g.venue, r * 8 + col)
    let slowed = false
    // Gas Station fuel pump detonation on zombie proximity (once per pump per night, 3x3 fire, no friendly fire)
    if (g.venue === 0) {
      for (const [key, tk] of Object.entries(terrainMap(0))) {
        const cell = Number(key)
        if (tk !== 'pump' || nt.blown.has(cell)) continue
        if (row(cell) === r && Math.abs(z.y - depth(cell)) <= 16) {
          nt.blown.add(cell)
          nt.fires.push({ cell, life: 3 })
          fx(g, axes[r], depth(cell), '油泵爆燃', '#ff7b2e')
          sound(g, 'fire')
          for (const other of g.enemies) {
            const or = rowOf(other.lane),
              oc = Math.round((other.y - depth(0)) / 22)
            if (Math.abs(or - row(cell)) <= 1 && Math.abs(oc - (cell % 8)) <= 1) hit(g, other, 95)
          }
        }
      }
    }
    for (const f of nt.fires) {
      if (Math.abs(r - row(f.cell)) <= 1 && Math.abs(col - (f.cell % 8)) <= 1) hit(g, z, dt * 35)
    }
    if (z.hp <= 0) continue
    for (const u of g.field) {
      if (u.hp <= 0 || row(u.cell) !== r || Math.abs(z.y - depth(u.cell)) > 11) continue
      if (u.kind === 7) {
        slowed = true
        u.hp -= dt * 9
        hit(g, z, dt * 16)
      }
      if (u.kind === 8) {
        u.hp = 0
        fx(g, z.x, z.y, '爆破', '#ff963e')
        sound(g, 'fire')
        for (const other of g.enemies) if (inRange(u, other)) hit(g, other, 155)
      }
    }
    if (z.hp <= 0) continue
    if (near && g.wire) hit(g, z, dt * 6 * g.wire)
    if (g.burn && z.y < wallY + 130) hit(g, z, dt * 39)
    if (z.hp <= 0) continue
    const obstruction = g.field
      .filter((u) => u.hp > 0 && u.kind < 7 && row(u.cell) === r && depth(u.cell) <= z.y + 1)
      .sort((a, b) => b.cell - a.cell)[0]
    const stop = obstruction ? depth(obstruction.cell) + (acid ? 64 : 10) : wallY + (acid ? 97 : 15)
    if (z.y > stop) {
      const slow =
        (near ? 1 / (1 + 0.38 * g.wire) : 1) *
        (g.boon === 'shroud' ? 0.75 : 1) *
        (tile === 'acid' ? 0.65 : 1)
      z.y = Math.max(stop, z.y - info.speed * dt * slow * (slowed ? 0.4 : 1))
      z.x += (z.lane - z.x) * dt * 2
    } else if (z.attack <= 0) {
      z.attack = acid ? 2 : 1.25
      g.shake = 0.17
      sound(g, 'impact')
      if (obstruction) {
        const y = depth(obstruction.cell)
        if (z.kind === 4) {
          blast(g, z)
          z.hp = 0
        } else {
          obstruction.hp -= info.damage
          if (acid) fx(g, z.x, z.y, '', '#adff4e', { x: z.x, y })
          fx(g, z.x, y, '−' + info.damage, '#ff8460')
        }
        continue
      }
      if (z.kind === 4) {
        blast(g, z)
        z.hp = 0
      }
      if (acid) {
        g.acidJam = g.support[4] ? 0.24 : 0.48
        fx(g, z.x, z.y, '', '#adff4e', { x: z.x, y: wallY })
      }
      const absorbed = Math.min(g.shield, info.damage)
      g.shield -= absorbed
      if (absorbed) fx(g, z.x, wallY - 28, '−' + absorbed, '#73ffff')
      const loss = info.damage - absorbed
      if (!loss) continue
      fx(g, z.x, wallY - 10, '−' + loss, '#ff795f')
      const l = laneOf(z.lane)
      if (g.fronts[l] > 0) {
        const dealt = Math.min(g.fronts[l], loss)
        g.fronts[l] -= dealt
        g.wall -= dealt
        if (!g.fronts[l]) fx(g, centers[l], wallY - 28, '失守', '#ff7455')
        if (!acid && g.perks.includes(1)) hit(g, z, 13)
      } else {
        g.store = Math.max(0, g.store - (l === 1 ? loss : Math.ceil(loss * 0.4)))
        if (l === 1) g.cash = Math.max(0, g.cash - 6)
        if (l === 0) {
          const i = g.stock.indexOf(Math.max(...g.stock))
          g.stock[i] = Math.max(0, g.stock[i] - 1)
        }
        if (l === 2) g.acidJam = Math.max(g.acidJam, g.support[4] ? 0.4 : 0.8)
        if (!g.store) {
          g.field = g.field.filter((u) => u.hp > 0)
          g.phase = 'defeat'
          g.defeatCause = 'horde'
          g.breach = l + 1
          sound(g, 'lose')
          return
        }
      }
    }
  }
  g.field = g.field.filter((u) => u.hp > 0)
  g.enemies = g.enemies.filter((z) => z.hp > 0)
}

function blast(g: Game, z: Enemy) {
  fx(g, z.x, z.y, '自爆', '#ff684c')
  sound(g, 'fire')
  for (const u of g.field)
    if (Math.abs(row(u.cell) - rowOf(z.lane)) <= 1 && Math.abs(depth(u.cell) - z.y) <= 34)
      u.hp -= 48
}
function inRange(u: Game['field'][number], z: Enemy) {
  return covers(u.kind, u.cell, rowOf(z.lane), Math.round((z.y - depth(0)) / 22))
}
function fieldFire(g: Game, dt: number) {
  const plazaOverRow =
    g.venue === 4 && g.elapsed % 8 < 4 ? (Math.floor(g.elapsed / 8) + g.day) % 5 : -1
  for (const u of g.field) {
    const k = u.kind
    u.cd = Math.max(0, u.cd - dt * (g.aidTime && g.boon === 'overcharge' ? 2 : 1))
    if ((k >= 5 && k < 9) || u.cd || u.hp <= 0 || g.empTimer || g.acidJam) continue
    const targets = g.enemies.filter((z) => {
      if (z.hp <= 0 || !inRange(u, z)) return false
      if ((k === 0 || k === 1 || k === 3) && blockedByCrate(g.venue, u.cell, Math.round((z.y - depth(0)) / 22)))
        return false
      return true
    })
    if (!targets.length) continue
    const priority = (z: Enemy) =>
      z.y - (k === 1 ? (z.kind === 4 ? 600 : z.kind === 2 ? 300 : 0) : 0)
    targets.sort((a, b) => priority(a) - priority(b))
    if (k === 3) {
      if (!u.fuel) {
        if (!g.supplies[0]) continue
        g.supplies[0]--
        u.fuel = 12
      }
      u.fuel--
    }
    const usedAmmo = k === 9 ? (ammo(g) ? (ammo(g), 1) : 0.35) : k < 3 ? (ammo(g) ? 1 : 0.3) : 1
    const scale =
      usedAmmo *
      (g.boon === 'overcharge' ? 1.35 : 1) *
      (1 + g.gun * 0.25) *
      damage(g)
    const tileBoost = terrainAt(g.venue, u.cell) === 'power' ? 1.25 : 1
    const plazaBoost = row(u.cell) === plazaOverRow ? 1.3 : 1
    const baseCd = k === 9 ? 2.4 : k === 10 ? 1.15 : [0.64, 1.45, 1, 0.32, 1.3][k]
    u.cd =
      baseCd /
      (g.support[1] ? 1.2 : 1) /
      (g.boon === 'overcharge' ? 1.35 : 1) /
      tileBoost /
      plazaBoost
    let x = axes[row(u.cell)],
      y = depth(u.cell)
    if (k === 9) {
      // Heavy Mortar: lobbed 3x3 explosive shell bypassing crates
      const primary = targets[0]
      fx(g, x, y, '轰炸', '#ff9b42', primary)
      const pr = rowOf(primary.lane),
        pc = Math.round((primary.y - depth(0)) / 22)
      for (const other of g.enemies) {
        if (other.hp <= 0) continue
        const or = rowOf(other.lane),
          oc = Math.round((other.y - depth(0)) / 22)
        if (Math.abs(or - pr) <= 1 && Math.abs(oc - pc) <= 1) {
          other.flash = 0.16
          hit(g, other, 75 * scale)
        }
      }
      sound(g, 'fire')
    } else if (k === 10) {
      // Cryo Tower: chills & pushes back up to 4 zombies within radius 4
      for (const target of targets.slice(0, 4)) {
        fx(g, x, y, '寒霜', '#7fe6ff', target)
        target.flash = 0.14
        target.y += target.kind === 2 ? 6 : 16
        hit(g, target, 18 * scale)
      }
      sound(g, 'electric')
    } else {
      for (const target of targets.slice(0, k === 4 ? 3 : k < 2 ? 1 : undefined)) {
        fx(g, x, y, k === 4 ? 'arc' : '', k === 3 ? '#ff692e' : '#ffd881', target)
        if (k === 4) {
          x = target.x
          y = target.y
        }
        target.flash = 0.12
        hit(
          g,
          target,
          [44, target.kind === 2 ? 170 : 90, target.kind === 2 ? 16 : 38, 20, 36][k] * scale,
        )
      }
      sound(g, k === 4 ? 'electric' : k === 3 ? 'fire' : 'gun')
    }
  }
}
