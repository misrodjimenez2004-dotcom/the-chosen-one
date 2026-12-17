import { fighters } from './fighters'
import { type Effect, type Actor, clamp } from './model'
import { rush, moves, type Skill } from './abilities'
import { segment } from './sprites'
type C = CanvasRenderingContext2D
const tau = 2 * Math.PI
export function label(
  c: C,
  text: string,
  x: number,
  y: number,
  size: number,
  color = 'white',
) {
  c.font = size + 'px "Press Start 2P"'
  c.textAlign = 'center'
  c.lineJoin = 'round'
  c.lineWidth = Math.ceil(size / 4)
  c.strokeStyle = '#1a1126'
  c.strokeText(text, x, y)
  c.fillStyle = color
  c.fillText(text, x, y)
}
function ring(
  c: C,
  x: number,
  y: number,
  r: number,
  h: number,
  col: string,
  w = 1,
) {
  c.beginPath()
  c.ellipse(x, y, r, h, 0, 0, tau)
  c.strokeStyle = col
  c.lineWidth = w
  c.stroke()
}
export class Effects {
  parts: {
    x: number
    y: number
    vx: number
    vy: number
    life: number
    ttl: number
    color: string
    size: number
    kind: string
  }[] = []
  signs: (Effect & { life: number })[] = []
  shake = 0
  spawn(
    x: number,
    y: number,
    vx: number,
    vy: number,
    ttl: number,
    color: string,
    size: number,
    kind = '',
  ) {
    this.parts.push({ x, y, vx, vy, life: ttl, ttl, color, size, kind })
  }
  add(e: Effect) {
    const { x, y, kind, force, side } = e
    if (kind === 'hit' && force > 0)
      this.spawn(
        x,
        y - 18,
        0,
        0,
        0.105,
        '#fff9af',
        force === 2 ? 24 : 14,
        'flash',
      )
    if (kind === 'burst') {
      this.shake = force * 3
      this.spawn(x, y, 0, 0, 0.42, fighters[side].color, force * 50, 'wave')
    }
    if (kind === 'hit' || kind === 'text') {
      const nearby = this.signs.filter(
        (s) =>
          Math.abs(s.x - x) < 34 && Math.abs(s.y - y) < 40 && s.kind === kind,
      )
      if (nearby.length >= 2)
        this.signs.splice(this.signs.indexOf(nearby[0]), 1)
      this.signs.push({
        ...e,
        x:
          x +
          (nearby.length
            ? nearby.at(-1)!.x <= x
              ? 16
              : -16
            : Math.random() * 18 - 9),
        life: 0.56,
      })
    }
    if (kind === 'smoke')
      for (let i = 0; i < 18; i++)
        this.spawn(
          x,
          y - 18,
          Math.random() * 125 - 62,
          Math.random() * 120 - 80,
          0.25 + Math.random() * 0.36,
          i % 2 ? '#fffaf2' : '#c5c1da',
          12,
          'puff',
        )
    if (kind === 'hit' || kind === 'burst')
      for (let i = 0; i < (kind === 'hit' ? 8 : 32); i++) {
        let v = Math.random() * tau,
          s = (90 + Math.random() * 120) * (force || 1)
        this.spawn(
          x,
          y - 18,
          Math.cos(v) * s,
          Math.sin(v) * s,
          0.1 + Math.random() * 0.16,
          ['#fffce3', '#ffe649', fighters[side].color][i % 3],
          2,
          'spark',
        )
      }
  }
  trail(a: Actor) {
    if (Math.hypot(a.vx, a.vy) > 53) {
      this.spawn(
        a.x,
        a.y,
        -a.vx * 0.19 + Math.random() * 20,
        -a.vy * 0.2 - 28,
        0.34,
        Math.random() > 0.3 ? '#ffe8a2' : '#669b29',
        4,
        'puff',
      )
      if (a.pose === 'dodge' || Math.hypot(a.vx, a.vy) > 165)
        this.spawn(
          a.x,
          a.y - 32 * Math.random(),
          -a.vx * 0.7,
          -a.vy * 0.7,
          0.14,
          a.boosted ? '#ff9456' : 'white',
          1,
          'spark',
        )
    }
    if (rush(a.pose)) {
      if (a.hits === 0 && Math.hypot(a.vx, a.vy) > 170)
        this.spawn(
          a.x,
          a.y - 20,
          -a.vx * 0.42,
          -a.vy * 0.42,
          0.23,
          '#47f5ff',
          5,
          'spark',
        )
      else
        this.spawn(
          a.x + Math.random() * 52 - 26,
          a.y,
          0,
          -Math.random() * 40,
          0.4,
          '#74d9ff',
          2,
        )
    }
    if (a.boosted || a.pose === 'ignite')
      this.spawn(
        a.x + Math.random() * 32 - 16,
        a.y - 5,
        Math.random() * 48 - 24,
        -74,
        0.54,
        '#fff3e4',
        6,
        'puff',
      )
  }
  draw(c: C, dt: number, minY: number) {
    this.shake = Math.max(0, this.shake - dt * 23)
    for (const p of this.parts) {
      p.life -= dt
      if (p.life < 0) continue
      p.x += p.vx * dt
      p.y += p.vy * dt
      const k = p.life / p.ttl,
        r = p.size * k
      c.globalAlpha = Math.min(1, k * 1.6)
      if (p.kind === 'flash') {
        for (let j = 0; j < 8; j++) {
          const a = (j * tau) / 8 + 0.3,
            d = r * (j % 2 ? 0.6 : 1)
          segment(
            c,
            p.x,
            p.y,
            p.x + d * Math.cos(a),
            p.y + d * Math.sin(a),
            3,
            p.color,
          )
        }
        c.fillStyle = 'white'
        c.fillRect(p.x - r / 4, p.y - r / 4, r * 0.5, r * 0.5)
      } else if (p.kind === 'wave') {
        const radius = (1 - k * k) * p.size
        ring(c, p.x, p.y, radius, radius * 0.42, p.color, 7 * k)
        ring(c, p.x, p.y, radius * 0.94, radius * 0.39, 'white', 3 * k)
      } else if (p.kind === 'spark')
        segment(
          c,
          p.x,
          p.y,
          p.x - p.vx * 0.055 * k,
          p.y - p.vy * 0.055 * k,
          p.size,
          p.color,
        )
      else {
        c.fillStyle = p.color
        c.globalAlpha = k * 0.79
        c.fillRect(
          Math.round(p.x - r),
          Math.round(p.y - r * 0.6),
          Math.ceil(r * 2),
          Math.ceil(r * 1.2),
        )
        c.fillRect(
          Math.round(p.x - r * 0.6),
          Math.round(p.y - r),
          Math.ceil(r * 1.2),
          Math.ceil(r * 2),
        )
      }
    }
    this.parts = this.parts.filter((p) => p.life > 0)
    for (const e of this.signs) {
      e.life -= dt
      c.globalAlpha = clamp(e.life * 5, 0, 1)
      const text = e.kind === 'text'
      label(
        c,
        e.label,
        e.x,
        Math.max(
          minY + (text ? 15 : 27),
          e.y - (text ? 66 : 46) - (0.63 - e.life) * 32,
        ),
        text ? 7 : e.force === 2 ? 12 : 9,
        text ? '#ffe268' : e.force === 2 ? '#ffac54' : 'white',
      )
    }
    this.signs = this.signs.filter((e) => e.life > 0)
    c.globalAlpha = 1
  }
}
export function orb(c: C, a: Actor, t: number) {
  if (!rush(a.pose)) return
  const k = Math.min(1, (a.t / moves[a.pose as Skill].wind) * 1.3),
    size = (a.pose === 'nova' ? 26 : 12) * k
  const x = a.x + a.face * (11 + size * 0.7),
    y = a.y - 23
  if (a.hits) return
  c.save()
  c.globalCompositeOperation = 'lighter'
  const g = c.createRadialGradient(x, y, 0, x, y, size * 2 + 0.01)
  g.addColorStop(0, '#eaffff')
  g.addColorStop(0.5, '#008eff')
  g.addColorStop(1, '#00157300')
  c.fillStyle = g
  c.fillRect(x - size * 2, y - size * 2, size * 4 + 1, size * 4 + 1)
  c.restore()
  for (let i = 0; i < 28; i++) {
    const v = t * 12 + (i * tau) / 28,
      r = size * (1 + 0.45 * Math.cos(v * 3 + t * 14))
    c.fillStyle = i % 2 ? '#45faff' : 'white'
    c.fillRect(x + Math.cos(v) * r, y + Math.sin(v) * r, 2, 2)
  }
  ring(c, x, y, size, size, '#2ef5ff', 2)
  ring(c, x, y, size * 0.8, size * 0.8, 'white', 1)
}
