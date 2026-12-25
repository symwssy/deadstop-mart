import type { Sound } from './types'
let ctx: AudioContext | undefined
export function unlock() {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
  } catch {
    /* Sound is optional. */
  }
}
const notes: Record<Sound, number[]> = {
  electric: [1700, 760, 250],
  esper: [210, 315, 420],
  cash: [830, 1250],
  trade: [550, 730, 960],
  gun: [175],
  impact: [92],
  kill: [320],
  alarm: [310, 225, 310],
  win: [392, 523, 659, 784, 1046],
  lose: [300, 225, 130, 65],
  fire: [150, 115],
  click: [590],
}
export function play(name: Sound) {
  const a = ctx
  if (!a || a.state !== 'running') return
  const sharp = ['gun', 'impact', 'fire', 'kill', 'electric'].includes(name)
  notes[name].forEach((f, i) => {
    const o = a.createOscillator(),
      gain = a.createGain(),
      t = a.currentTime + i * 0.095
    o.type = sharp ? 'sawtooth' : name === 'alarm' ? 'triangle' : 'sine'
    o.frequency.setValueAtTime(f, t)
    if (sharp) o.frequency.exponentialRampToValueAtTime(32, t + 0.09)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(sharp ? 0.045 : 0.085, t + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + (sharp ? 0.12 : 0.28))
    o.connect(gain).connect(a.destination)
    o.start(t)
    o.stop(t + 0.3)
  })
}
