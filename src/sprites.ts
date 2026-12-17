import { palettes, hair, face, torso, shoe, fist, ink } from './art'
import { moves, rush, type Skill } from './abilities'
import type { Actor } from './model'
import type { Side } from './fighters'
type C = CanvasRenderingContext2D
function bitmap(pattern: string, side: Side) {
  const rows = pattern.slice(1, -1).split('\n'),
    canvas = document.createElement('canvas')
  canvas.width = Math.max(...rows.map((r) => r.length))
  canvas.height = rows.length
  const c = canvas.getContext('2d')!,
    colors: Record<string, string> = palettes[side]
  rows.forEach((r, y) =>
    [...r].forEach((p, x) => {
      if (colors[p]) {
        c.fillStyle = colors[p]
        c.fillRect(x, y, 1, 1)
      }
    }),
  )
  return canvas
}
const layers = ([0, 1] as Side[]).map((s) => ({
  hair: bitmap(hair[s], s),
  face: bitmap(face, s),
  body: bitmap(torso, s),
  shoe: bitmap(shoe, s),
  hand: bitmap(fist, s),
}))
export function segment(
  c: C,
  x: number,
  y: number,
  X: number,
  Y: number,
  w: number,
  color: string,
) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(X - x), Math.abs(Y - y))))
  c.fillStyle = color
  for (let i = 0; i <= n; i++)
    c.fillRect(
      Math.round(x + ((X - x) * i) / n) - Math.floor(w / 2),
      Math.round(y + ((Y - y) * i) / n) - Math.floor(w / 2),
      w,
      w,
    )
}
export function head(
  c: C,
  s: Side,
  x: number,
  y: number,
  blink = false,
  wind = 0,
) {
  const r = layers[s],
    p = palettes[s]
  c.drawImage(r.face, x - 14, y + 9)
  if (blink) {
    c.fillStyle = p[5]
    c.fillRect(x - 3, y + 17, 8, 4)
    c.fillRect(x + 7, y + 17, 4, 4)
    c.fillStyle = ink
    c.fillRect(x - 2, y + 18, 5, 1)
    c.fillRect(x + 7, y + 18, 4, 1)
  }
  c.drawImage(r.hair, x - 14 - wind, y)
  if (s) {
    segment(c, x - 9, y + 16, x - 9, y + 20, 1, p.G)
    c.fillStyle = p.l
    c.fillRect(x - 10, y + 20, 3, 2)
  }
}
export function portrait(s: Side) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 26
  const c = canvas.getContext('2d')!
  if (s) {
    c.translate(26, 0)
    c.scale(-1, 1)
  }
  c.drawImage(layers[s].body, 6, 21)
  head(c, s, 12, -2)
  return canvas.toDataURL()
}
const round = Math.round
export function drawActor(c: C, a: Actor, t: number, scale = 1) {
  const s = a.side,
    p = palettes[s],
    r = layers[s],
    act = a.pose,
    m = moves[act as Skill]
  const run = act === 'run' || act === 'sprint',
    dash =
      act === 'sprint' || act === 'dodge' || (rush(act) && a.t > m.wind - 0.16)
  const tick = (Math.floor((run ? a.t : t) * (dash ? 22 : 16)) * Math.PI) / 4
  const cycle = run ? Math.sin(tick) : 0
  const breathe = round(Math.sin(t * 4.4 + a.id * 2))
  const coil =
    act === 'ignite' || act === 'block' || act === 'rise' || act === 'lose'
  const kick = act === 'kick' || act === 'sweep'
  const strike =
    act === 'punch' ||
    act === 'hammer' ||
    act === 'piston' ||
    act === 'storm' ||
    act === 'flurry' ||
    act === 'blade' ||
    act === 'relay'
  const progress = m ? a.t - m.wind : 0
  const swing =
    kick || strike
      ? progress < -0.14
        ? -0.24
        : progress < 0
          ? 1 + progress / 0.14
          : progress < (m.hits - 1) * m.interval
            ? 1
            : Math.max(0, 1 - (progress - (m.hits - 1) * m.interval) / 0.21)
      : 0
  const power = act === 'flurry' || act === 'storm',
    hurt = act === 'hurt' || act === 'fall'
  let hip = round(
    -14 + (run ? Math.abs(cycle) * 2 : coil ? 5 : dash ? 4 : breathe),
  )
  let lean = round(
    dash
      ? 7
      : run
        ? 4
        : hurt
          ? -5
          : act === 'lose'
            ? 6
            : act === 'turn'
              ? -2
              : strike
                ? swing * 5
                : 0,
  )
  c.save()
  c.translate(round(a.x), round(a.y - a.z))
  c.scale(a.face * scale, scale)
  if (act === 'turn') c.scale(0.6 + 0.4 * Math.abs(Math.cos(a.t * 38)), 1)
  if (act === 'win')
    c.translate(0, -Math.abs(Math.sin(a.t * 5.6)) * Math.max(0, 16 - 9 * a.t))
  if (act === 'dodge') c.rotate(-0.36 * Math.sin(a.t * 8.72))
  if (act === 'fall' || (act === 'lose' && a.t > 0.38)) {
    c.translate(-7, -3)
    c.rotate((-Math.min(1, a.t * 4) * Math.PI) / 2)
    c.translate(0, 12)
  }
  function line(
    x: number,
    y: number,
    X: number,
    Y: number,
    w: number,
    col: string,
  ) {
    segment(c, x, y, X, Y, w, col)
  }
  function leg(front: boolean) {
    const d = front ? 1 : -1,
      step = d * cycle
    let x = round(d * 7 + step * 8),
      y = round(-6 - Math.max(0, -step) * 7)
    if (run) {
      x = round(step * 12)
      y = round(-5 - Math.max(0, -step) * 9)
    }
    if (act === 'jump' || hurt) y -= front ? 8 : 3
    if (act === 'dodge') {
      x = front ? 11 : -14
      y = front ? -7 : -4
    }
    const high = kick && front
    if (high) {
      x = round(8 + swing * (act === 'kick' ? 19 : Math.abs(a.dx) * 72))
      y = round(-6 + swing * (act === 'kick' ? -15 : a.dy * 69 - 12))
    }
    if (act === 'sweep' && front && swing > 0) {
      const angle =
        Math.atan2(a.dy, Math.abs(a.dx)) +
        Math.max(-1, Math.min(1, progress * 6))
      x = round(8 + Math.cos(angle) * 80 * swing)
      y = round(-6 + swing * (Math.sin(angle) * 80 - 12))
      for (let j = 1; j < 10; j++) {
        const arc = angle - j * 0.062
        line(
          x,
          y,
          round(8 + Math.cos(arc) * 80 * swing),
          round(-6 + swing * (Math.sin(arc) * 80 - 12)),
          1,
          '#fff6bb',
        )
      }
    }
    const kx = high ? x * 0.6 : (x + 6) * 0.6,
      ky = high ? y - 2 : hip + 4
    for (let pass = 0; pass < 3; pass++) {
      const col = pass === 0 ? ink : pass === 1 ? p.d : p.e
      line(d * 3, hip, kx, ky, 10 - pass * 2, col)
      line(kx, ky, x, y, 8 - pass * 2, col)
    }
    c.drawImage(r.shoe, x - 5, y - 2)
  }
  leg(false)
  leg(true)
  const hx = lean,
    hy = hip - 33
  // Cloth tails
  for (let j = 0; j < 2; j++) {
    const x = hx - 8,
      y = hy + (s ? 24 : 13),
      end = x - (dash ? 28 : 16) - j * 5
    const wave = round(Math.sin(t * 8 + j) * 2)
    for (let i = 0; i < 3; i++) {
      const col = [ink, s ? p.b : p.b, s ? p.h : p.h][i]
      line(x, y, x - 9, y - 2 + j * 4, 6 - i * 2, col)
      line(x - 9, y - 2 + j * 4, end, y + wave + j * 6 - 4, 5 - i * 2, col)
    }
  }
  function arm(front: boolean) {
    let x = front ? -10 : 15,
      y = hip + (front ? -5 : -10)
    if (run) {
      x = round((front ? -1 : 1) * cycle * 14)
      y = hip - 6 + round(x * -0.35)
    }
    if (dash) {
      x = front ? -14 : 17
      y = hip - 5
    }
    if (coil) {
      x = front ? 5 : 12
      y = hip - (act === 'ignite' ? 2 : 14)
    }
    if (act === 'block') {
      x = front ? 7 : 14
      y = hip - (front ? 17 : 12)
    }
    if (act === 'ignite') {
      x = (front ? -1 : 1) * (13 - 5 * Math.sin(a.t * 5))
      y = hip - 4 - 12 * a.t
    }
    if (act === 'win') {
      x = front ? -12 : 13
      y = hip - 27 + 2 * breathe
    }
    if (act === 'clones' || act === 'relay' || rush(act)) {
      x = front ? 9 : 13
      y = hip - 9
    }
    if (hurt) {
      x = front ? -16 : 9
      y = hip - 4
    }
    let stretch = false
    if (strike && (!front || power || act === 'hammer')) {
      const ext = power
        ? progress >= 0 && progress < (m.hits - 1) * m.interval
          ? 0.73 +
            0.27 *
              Math.cos(
                (progress * 2 * Math.PI) / m.interval + (front ? Math.PI : 0),
              )
          : swing
        : swing
      const len =
        act === 'blade' || act === 'punch' || act === 'relay'
          ? 19
          : m.range - 14
      stretch = len > 20
      x = round(ext < 0 ? -12 : 8 + Math.abs(a.dx) * len * ext)
      y = round(
        hip -
          6 +
          ext * (a.dy * len - 1) +
          (front ? 4 : -3) +
          (power ? Math.sin(a.t * 44) * 6 : 0),
      )
    }
    if (power && progress > 0 && progress < (m.hits - 1) * m.interval) {
      for (let j = 1; j < 3; j++) {
        const q = 0.3 + j * 0.21 + 0.18 * Math.sin(t * 47 + j)
        const tx = round(7 + Math.abs(a.dx) * m.range * q),
          ty = round(hip - 9 + a.dy * m.range * q + (front ? 1 : -1) * (j * 6))
        c.save()
        c.globalAlpha = 0.42
        line(4, hip - 7, tx, ty, 4, j === 1 ? '#fff293' : '#ff7021')
        c.drawImage(r.hand, tx - 3, ty - 3)
        c.restore()
      }
    }
    const ax = hx + (front ? -5 : 6),
      ay = hip - 9
    const ex = stretch ? (ax + x) * 0.5 : (x + ax) * 0.5 - 3,
      ey = stretch ? (ay + y) * 0.5 : Math.max(y, ay) + 4
    for (let i = 0; i < 3; i++) {
      const col = [ink, s ? p.a : p[2], s ? p.c : p[4]][i]
      line(ax, ay, ex, ey, 7 - 2 * i, col)
      line(ex, ey, x, y, 7 - 2 * i, col)
    }
    line(x - 1, y + 1, x, y, 9, ink)
    line(x - 1, y + 1, x, y, 7, p.a)
    line(x - 2, y + 3, x + 1, y + 3, 2, p.G)
    c.drawImage(r.hand, x - 3, y - 5)
  }
  arm(false)
  c.drawImage(r.body, round(lean * 0.5) - 8, hip - 12)
  if (s) {
    line(hx - 7, hip - 10, hx + 7, hip - 10, 6, ink)
    line(hx - 7, hip - 11, hx + 7, hip - 11, 4, p.b)
    line(hx - 6, hip - 12, hx + 5, hip - 12, 2, p.h)
  }
  head(
    c,
    s,
    hx,
    hy + (run ? round(cycle) : 0),
    hurt || act === 'lose' || (t + a.id) % 4 < 0.11,
    dash ? 2 : run ? 1 : 0,
  )
  arm(true)
  c.restore()
}
