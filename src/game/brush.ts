type C = CanvasRenderingContext2D
export function brush(c: C) {
  function box(x: number, y: number, w: number, h: number, k: string) {
    c.fillStyle = k
    c.fillRect(x, y, w, h)
  }
  function circle(x: number, y: number, r: number, k: string) {
    c.beginPath()
    c.arc(x, y, r, 0, 2 * Math.PI)
    c.fillStyle = k
    c.fill()
  }
  function line(x: number, y: number, u: number, v: number, k: string, t = 2) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.strokeStyle = k
    c.lineWidth = t
    c.stroke()
  }
  function label(s: string, x: number, y: number, k: string, size = 13) {
    c.font = '900 ' + size + 'px "Microsoft YaHei",sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = k
    c.fillText(s, x, y)
  }
  function glow(x: number, y: number, r: number, k: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, k)
    g.addColorStop(1, k.slice(0, 7) + '00')
    c.fillStyle = g
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
  }

  function poly(color: string, ...pts: number[]) {
    c.fillStyle = color
    c.beginPath()
    c.moveTo(pts[0], pts[1])
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1])
    c.closePath()
    c.fill()
  }
  function bolt(x: number, y: number, u: number, v: number, t: number) {
    const n = Math.max(5, Math.ceil(Math.hypot(u - x, v - y) / 12))
    c.beginPath()
    c.moveTo(x, y)
    for (let i = 1; i < n; i++)
      c.lineTo(
        x + ((u - x) * i) / n + Math.sin(i * 42 + t * 56) * 7,
        y + ((v - y) * i) / n + Math.cos(i * 16 + t * 45) * 6,
      )
    c.lineTo(u, v)
    for (const [k, w] of [
      ['#755fff55', 10],
      ['#599aff', 4],
      ['#f7faff', 1.6],
    ] as const) {
      c.strokeStyle = k
      c.lineWidth = w
      c.stroke()
    }
  }
  return { poly, bolt, box, circle, line, label, glow }
}
