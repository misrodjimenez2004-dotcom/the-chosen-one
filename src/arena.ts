import { Camera } from './camera'
import { Effects, orb, label } from './effects'
import { drawActor, segment } from './sprites'
import { spawn, type Frame, type Actor } from './model'
import { logo } from './logo'
import { fighters } from './fighters'
const map = new Image()
const bg = document.createElement('canvas')
bg.width = 640
bg.height = 360
map.onload = () => {
  const ctx = bg.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(map, 0, 0, 640, 360)
}
map.src = '/grove.png'
const title = logo()
const home = [spawn(0, 0, 146, 249), spawn(1, 1, 494, 249)]
const grass = Array.from({ length: 228 }, () => {
  const x = Math.random() * 540 + 50,
    y = Math.random() * 200 + 106
  return { x, y }
}).filter(
  (p) => Math.hypot((p.x - 320) / 225, (p.y - 198) / 67) > 1 && p.y > 119,
)
export class Arena {
  camera = new Camera()
  fx = new Effects()
  banner = ''
  color = ''
  life = 0
  ghosts: { actor: Actor; life: number }[] = []
  constructor(public c: CanvasRenderingContext2D) {
    c.imageSmoothingEnabled = false
  }
  render(f: Frame | null, t: number, dt: number, menu: boolean) {
    const c = this.c,
      cam = this.camera,
      actors = f?.actors || home
    if (f) cam.update(f, dt)
    const portrait = menu && innerWidth <= innerHeight
    if (menu) {
      home[0].x = portrait ? 209 : 146
      home[1].x = 640 - home[0].x
      for (const a of home) a.y = portrait ? 308 : 249
    }
    c.save()
    if (portrait) c.clearRect(0, 0, 640, 360)
    else {
      c.fillStyle = '#23562b'
      c.fillRect(0, 0, 640, 360)
      if (f) {
        c.translate(
          320 + (Math.random() - 0.5) * this.fx.shake,
          180 + (Math.random() - 0.5) * this.fx.shake,
        )
        c.scale(cam.zoom, cam.zoom)
        c.translate(-cam.x, -cam.y)
      }
      c.drawImage(bg, 0, 0)
      for (const { x, y } of grass) {
        const wave = Math.round(Math.sin(t * 3 + x * 0.09 + y * 0.04))
        const bend = actors.some(
          (a) => Math.abs(a.x - x) < 15 && Math.abs(a.y - y) < 7,
        )
          ? 3
          : 0
        segment(c, x, y, x + wave + bend, y - 3 + bend, 1, '#79ac26')
        segment(c, x + 1, y, x + 2 + wave + bend, y - 2 + bend, 1, '#dced57')
      }
      for (let i = 0; i < 5; i++) {
        const x = 87 + i * 112 + Math.sin(t * 0.8 + i) * 20,
          y = 195 + Math.sin(t * 0.6 + i * 2) * 81 + Math.cos(t * 4) * 4
        const w = 1 + Math.round(Math.abs(Math.sin(t * 12 + i)) * 2)
        c.fillStyle = '#423053'
        c.fillRect(x, y, 1, 4)
        c.fillStyle = ['#fffbd7', '#ff8bdc', '#61edff'][i % 3]
        c.fillRect(x - w, y, w, 3)
        c.fillRect(x + 1, y, w, 3)
      }
    }
    for (const a of actors) {
      c.fillStyle = '#32152b57'
      c.beginPath()
      c.ellipse(a.x, a.y, portrait ? 49 : menu ? 37 : 17, menu ? 8 : 4, 0, 0, 7)
      c.fill()
    }
    for (const g of this.ghosts) {
      c.globalAlpha = (0.35 * g.life) / 0.18
      drawActor(c, g.actor, t)
      g.life -= dt
    }
    c.globalAlpha = 1
    this.ghosts = this.ghosts.filter((g) => g.life > 0)
    for (const a of [...actors].sort((a, b) => a.y - b.y)) {
      if (f && dt > 0 && Math.random() < dt * 38) {
        this.fx.trail(a)
        if (
          a.pose === 'dodge' ||
          Math.hypot(a.vx, a.vy) > 200 ||
          (a.boosted && a.pose === 'sprint')
        )
          this.ghosts.push({ actor: { ...a }, life: 0.18 })
      }
      if (a.pose === 'ignite' || a.pose === 'storm' || a.pose === 'nova') {
        const color = a.side ? '#79f5ff' : '#fff075'
        for (let n = 0; n < 12; n++) {
          const q = (n * 0.365 + t * 2) % 1,
            x = a.x + Math.cos(n * 2.7 + t) * 29,
            y = a.y - q * 38
          segment(c, x, y, x + 1, y - 4, 1, color)
        }
      }
      if (a.id > 1) c.globalAlpha = 0.72
      drawActor(c, a, t, portrait ? 2.66 : menu ? 2 : 1)
      c.globalAlpha = 1
      orb(c, a, t)
      if (a.id < 2 && !menu && actors.length > 2) {
        const x = a.x,
          y = a.y - a.z - 54
        for (let i = 0; i < 4; i++) {
          c.fillStyle = fighters[a.side].color
          c.fillRect(x - 4 + i, y + i, 8 - 2 * i, 1)
        }
      }
    }
    if (f)
      for (const p of f.shots) {
        segment(
          c,
          p.x,
          p.y - 17,
          p.x - p.vx * 0.08,
          p.y - 17 - p.vy * 0.08,
          2,
          '#e4fbffad',
        )
        c.save()
        c.translate(p.x, p.y - 17)
        c.rotate(t * 23)
        for (let i = 0; i < 4; i++) {
          c.rotate(Math.PI / 2)
          segment(c, 0, 0, 7, 2, 4, '#201830')
          segment(c, 0, 0, 7, 2, 2, '#e9fbff')
        }
        c.restore()
      }
    this.fx.draw(c, dt, cam.y - 112 / cam.zoom)
    for (let i = 0; i < 29; i++) {
      const x = (i * 123 + t * 17 + 10 * Math.cos(t + i)) % 650,
        y = (i * 83 + t * 13 + 6 * Math.sin(i + t)) % 368
      c.fillStyle = i % 3 ? '#fff998' : '#95ce29'
      c.globalAlpha = 0.6 + 0.35 * Math.sin(t * 3 + i)
      c.fillRect(x, y, 3, 2)
      c.fillRect(x + 2, y - Math.sin(t * 3 + i) * 2, 2, 2)
    }
    c.restore()
    if (menu) {
      c.drawImage(title, 91, 24)
      for (const [x, y] of [
        [105, 77],
        [520, 115],
        [309, 44],
        [455, 74],
      ]) {
        let w = Math.round(2 + Math.cos(t * 4 + x) * 2)
        c.fillStyle = '#fffde4'
        c.fillRect(x - w * 2, y - 1, w * 4, 2)
        c.fillRect(x - 1, y - w * 2, 2, w * 4)
        c.fillRect(x - 2, y - 2, 4, 4)
      }
    } else if (f) {
      if (f.time < 0.64) {
        const n = f.time < 0 ? Math.min(3, Math.ceil(-f.time)) : 'FIGHT!'
        label(
          c,
          String(n),
          320,
          193,
          Math.round(38 + Math.max(0, 1 - ((f.time + 3.1) % 1) * 5) * 8),
          '#ffe25c',
        )
      } else if (this.life > 0) {
        this.life -= dt
        const k = Math.min(1, Math.max(0, this.life * 5)),
          half = this.banner.length * 5 + 21
        const y = 64
        c.save()
        c.globalAlpha = k
        c.translate(320 + Math.min(0, (1.05 - this.life) * 440), y)
        for (let i = -10; i <= 10; i++) {
          c.fillStyle = Math.abs(i) === 10 ? this.color : '#19132be0'
          c.fillRect(-half - i * 0.68, i, half * 2, 1)
          if (Math.abs(i) < 8) {
            c.fillStyle = this.color
            c.fillRect(half + 3 - i * 0.68, i, 4, 1)
            c.fillRect(-half - 8 - i * 0.68, i, 4, 1)
          }
        }
        label(c, this.banner.toUpperCase() + '!', 0, 5, 10, this.color)
        c.restore()
      }
    }
  }
}
