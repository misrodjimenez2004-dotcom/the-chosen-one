import { decide, pose, edge } from './ai'
import { fighters, type Side } from './fighters'
import { moves, rush, duration, type Skill } from './abilities'
import {
  spawn,
  unit,
  dist,
  clamp,
  type Frame,
  type Actor,
  type Shot,
  type Effect,
  type Point,
} from './model'
export const dt = 1 / 60
export class Battle implements Frame {
  time = -3.1
  actors = [spawn(0), spawn(1)]
  shots: Shot[] = []
  events: Effect[] = []
  winner: Side | null = null
  freeze = 0
  serial = 2
  misses = 0
  fx(p: Point, kind: string, side: Side, label = '', force = 0) {
    this.events.push({ x: p.x, y: p.y, kind, side, label, force })
  }
  summon(a: Actor, count: number, assist = false) {
    for (let i = 0; i < count && this.actors.length < 6; i++) {
      const c = spawn(
        1,
        this.serial++,
        a.x + (i % 2 ? -1 : 1) * (19 + i * 7),
        a.y + (i - 1) * 16,
      )
      c.face = a.face
      c.life = assist ? 1.55 : 6 + Math.random() * 3
      if (assist) pose(c, 'clones', 1.3)
      this.actors.push(c)
      this.fx(c, 'smoke', 1)
    }
  }
  cast(a: Actor, b: Actor, s: Skill) {
    const m = moves[s],
      u = unit(b.x + b.vx * 0.12 - a.x, b.y + b.vy * 0.12 - a.y)
    pose(a, s, duration(m))
    a.face = u.x < 0 ? -1 : 1
    a.dx = u.x
    a.dy = u.y
    a.hits = 0
    a.next = m.wind
    a.cd[s] = m.cooldown
    a.energy -= m.cost
    a.seen = ''
    if (m.name) this.fx(a, 'special', a.side, m.name)
    if (s === 'storm' || s === 'nova') a.ult = true
    if (s === 'nova') {
      if (this.actors.length < 6) this.summon(a, 1, true)
      else {
        const helper = this.actors[2]
        helper.x = a.x - a.face * 18
        helper.y = a.y
        helper.life = 1.55
        pose(helper, 'clones', 1.3)
      }
    }
    if (s === 'relay') this.summon(a, 2)
  }
  hit(a: Actor, b: Actor, s: Skill, last = true) {
    const m = moves[s],
      block = b.pose === 'block',
      clone = a.id > 1
    if (
      b.hp <= 0 ||
      b.pose === 'dodge' ||
      b.pose === 'jump' ||
      b.pose === 'rise' ||
      b.pose === 'fall' ||
      b.pose === 'ignite'
    ) {
      this.misses++
      return
    }
    const crit = !block && Math.random() < 0.1
    const heavy = !block && last && m.push > 180
    const damage = Math.round(
      (m.damage + (s === 'storm' && last ? 24 : 0)) *
        fighters[a.side].power *
        (a.boosted ? 1.17 : 1) *
        (clone ? 0.37 : 1) *
        (crit ? 1.5 : 1) *
        (block ? 0.22 : 1) *
        (1 - fighters[b.side].defense),
    )
    b.hp = Math.max(0, b.hp - damage)
    a.combo = this.time - a.last < 0.74 ? a.combo + 1 : 1
    a.last = this.time
    this.fx(b, 'hit', a.side, String(damage), heavy ? 2 : block ? 0 : 1)
    if (block || crit || a.combo % 5 === 0)
      this.fx(
        b,
        'text',
        a.side,
        block ? 'BLOCK!' : crit ? 'CRITICAL!' : a.combo + ' HIT COMBO!',
      )
    const u = unit(b.x - a.x, b.y - a.y),
      power = (last ? m.push : 17) * (block ? 0.2 : clone ? 0.5 : 1)
    const armored = rush(b.pose) || b.pose === 'storm' || b.pose === 'relay'
    if (!block && (!armored || heavy) && (!clone || Math.random() < 0.22)) {
      pose(
        b,
        heavy && power > 270 ? 'fall' : 'hurt',
        heavy ? 0.45 : last ? 0.17 : 0.11,
      )
      b.vx = u.x * power
      b.vy = u.y * power
    }
    if (heavy && b.id < 2) {
      this.freeze = 3
      this.fx(b, 'burst', a.side, '', s === 'nova' || s === 'storm' ? 2 : 1)
    }
    if (b.hp === 0 && b.id < 2) {
      this.winner = a.side
      for (const c of this.actors) {
        pose(c, c.side === a.side ? 'win' : 'lose', Infinity)
        c.z = 0
        c.vx = c.vy = 0
      }
      this.shots = []
    }
  }
  attack(a: Actor, b: Actor, s: Skill) {
    const m = moves[s]
    if (rush(s) && a.t > m.wind - 0.16 && a.hits === 0) {
      a.vx = a.dx * 350
      a.vy = a.dy * 350
      if (
        a.t >= m.wind &&
        dist(a, b) > 41 &&
        a.t < m.wind + m.range / 350 - 0.15
      )
        return
    }
    if (a.t < a.next || a.hits >= m.hits) return
    a.hits++
    a.next += m.interval
    if (s === 'ignite') {
      a.boosted = true
      this.fx(a, 'burst', 0, '', 1)
      return
    }
    if (s === 'clones') {
      if (a.id < 2) this.summon(a, 2 + Math.floor(Math.random() * 3))
      return
    }
    if (s === 'blade') {
      this.shots.push({
        x: a.x,
        y: a.y,
        vx: a.dx * 242,
        vy: a.dy * 242,
        life: 1.5,
      })
      return
    }
    if (s === 'relay') {
      const c = this.actors[2 + (a.hits % 2)]
      if (c && dist(a, b) < m.range) {
        this.fx(c, 'smoke', 1)
        c.x = b.x + (a.hits % 2 ? -25 : 25)
        c.y = b.y + 5
        c.face = c.x > b.x ? -1 : 1
        pose(c, 'kick', 0.34)
        c.t = 0.18
        c.hits = 1
      }
    }
    const x = b.x - a.x,
      y = b.y - a.y
    const connects =
      dist(a, b) <= (rush(s) ? 48 : m.range) &&
      (s === 'sweep' ||
        s === 'relay' ||
        (Math.abs(x * a.dy - y * a.dx) < (m.hits > 1 ? 36 : 24) &&
          x * a.dx + y * a.dy >= -9))
    if (a.side === 0) {
      for (const c of this.actors.slice(2)) {
        if (
          dist(a, c) < m.range &&
          (s === 'sweep' ||
            ((c.x - a.x) * a.dx + (c.y - a.y) * a.dy > 0 &&
              Math.abs((c.x - a.x) * a.dy - (c.y - a.y) * a.dx) < 25))
        )
          this.hit(a, c, s, a.hits === m.hits)
      }
    }
    if (connects) {
      this.hit(a, b, s, a.hits === m.hits)
      if (s === 'relay' && a.hits < m.hits && b.pose === 'hurt') {
        b.z = 18
        b.until = 0.21
      }
    } else this.misses++
  }
  step() {
    this.events = []
    if (this.freeze > 0) {
      this.freeze--
      return
    }
    if (this.winner !== null) {
      for (const a of this.actors) a.t += dt
      return
    }
    this.time += dt
    if (this.time < 0) {
      for (const a of this.actors) a.t += dt
      return
    }
    for (const a of [...this.actors]) {
      if (a.hp <= 0) continue
      const b = this.actors[1 - a.side]
      a.t += dt * (a.boosted && moves[a.pose as Skill] ? 1.26 : 1)
      a.life -= dt
      a.energy = Math.min(100, a.energy + dt * 6)
      a.evade -= dt
      a.think -= dt
      a.plan -= dt
      for (const s of Object.keys(a.cd) as Skill[]) a.cd[s]! -= dt
      if (a.until > 0 && a.t >= a.until) {
        if (a.pose === 'fall') pose(a, 'rise', 0.23)
        else if (
          (a.pose === 'punch' || a.pose === 'kick') &&
          dist(a, b) < 38 &&
          a.chain < 2 &&
          Math.random() < (a.side ? 0.4 : 0.7)
        ) {
          a.chain++
          this.cast(a, b, a.pose === 'kick' ? 'punch' : 'kick')
        } else {
          a.until = 0
          a.chain = 0
          pose(a, 'idle', 0)
        }
      }
      if (!a.until) decide(this, a, b, (s) => this.cast(a, b, s))
      else {
        if (a.pose !== 'dodge' && a.pose !== 'jump') {
          const friction = a.pose === 'hurt' || a.pose === 'fall' ? 0.954 : 0.77
          a.vx *= friction
          a.vy *= friction
        }
        if (moves[a.pose as Skill]) this.attack(a, b, a.pose as Skill)
      }
      if (this.winner !== null) return
      a.z =
        a.pose === 'jump'
          ? 31 * Math.sin((Math.PI * a.t) / 0.36)
          : a.pose === 'fall'
            ? 19 * Math.sin((Math.PI * a.t) / 0.45)
            : a.pose === 'hurt'
              ? a.z * 0.97
              : 0
      a.x += a.vx * dt
      a.y += a.vy * dt
      for (const c of this.actors)
        if (c !== a && dist(a, c) < 21 && a.z < 5) {
          const u = unit(a.x - c.x, a.y - c.y)
          a.x += u.x * 1.45
          a.y += u.y * 1.45
        }
      a.y = clamp(a.y, 110, 303)
      a.x = clamp(a.x, edge(a.y), 640 - edge(a.y))
    }
    this.actors = this.actors.filter((a) => {
      if (a.id < 2 || (a.hp > 0 && a.life > 0)) return true
      this.fx(a, 'smoke', 1)
      return false
    })
    this.shots = this.shots.filter((p) => {
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.life -= dt
      const b = this.actors[0]
      if (dist(p, b) < 16) {
        this.hit(this.actors[1], b, 'blade')
        return false
      }
      if (p.life <= 0) this.misses++
      return p.life > 0
    })
  }
}
