import { fighters } from './fighters'
import { moves, type Skill } from './abilities'
import { type Actor, type Frame, dist, unit, clamp } from './model'

export const can = (a: Actor, s: Skill) =>
  a.energy >= moves[s].cost && !(a.cd[s]! > 0)
export function pose(a: Actor, p: Actor['pose'], seconds: number) {
  a.pose = p
  a.until = seconds
  a.t = 0
}
export function walk(a: Actor, x: number, y: number, speed: number) {
  const v = unit(x, y)
  const p = speed > 110 ? 'sprint' : speed ? 'run' : 'idle'
  if (p !== a.pose) pose(a, p, 0)
  a.vx += (v.x * speed - a.vx) * 0.13
  a.vy += (v.y * speed - a.vy) * 0.13
}
// Soft steering before the curved tree line, hard collision after integration.
export function edge(y: number) {
  return 67 + Math.pow((y - 199) / 100, 2) * 56
}
export function decide(f: Frame, a: Actor, b: Actor, cast: (s: Skill) => void) {
  const def = fighters[a.side],
    d = dist(a, b),
    u = unit(b.x - a.x, b.y - a.y)
  const clone = a.id > 1,
    delicate = a.hp < def.hp * 0.4
  const speed = def.speed * (a.boosted ? 1.33 : 1)
  if (f.time < 2.18) {
    walk(a, u.x, u.y, 80)
    return
  }
  const facing = b.x < a.x ? -1 : 1
  if (a.face !== facing && Math.abs(b.x - a.x) > 5) {
    a.face = facing
    pose(a, 'turn', 0.08)
    return
  }
  const incoming = moves[b.pose as Skill]
  const threat =
    incoming &&
    d < incoming.range + 12 &&
    b.t < incoming.wind + 0.01 &&
    b.t > def.reaction
  const knife = a.side === 0 && f.shots.some((s) => dist(s, a) < 65)
  if (
    !clone &&
    (threat || knife) &&
    a.evade <= 0 &&
    a.seen !== b.pose + b.next + knife
  ) {
    a.seen = b.pose + b.next + knife
    const roll = Math.random()
    if (roll < def.dodge + (delicate ? 0.08 : 0)) {
      let sign = Math.random() < 0.5 ? -1 : 1
      if (
        a.y - u.x * sign * 58 < 111 ||
        a.y - u.x * sign * 58 > 301 ||
        a.x + u.y * sign * 58 < 110 ||
        a.x + u.y * sign * 58 > 530
      )
        sign *= -1
      pose(a, Math.random() < 0.27 ? 'jump' : 'dodge', 0.36)
      a.vx = (u.y * sign - u.x * 0.24) * 210
      a.vy = (-u.x * sign - u.y * 0.24) * 210
      a.evade = 1.45
      f.events.push({
        ...{ x: a.x, y: a.y },
        kind: 'text',
        label: 'DODGE!',
        side: a.side,
        force: 0,
      })
      return
    }
    if (roll < def.dodge + 0.26) {
      pose(a, 'block', 0.45)
      a.evade = 1.1
      return
    }
  }
  if (!threat && !knife) a.seen = ''
  if (!clone && delicate) {
    if (!a.side && !a.boosted) {
      cast('ignite')
      return
    }
    if (!a.ult && (a.side ? d < 180 : d < 100) && a.hp < def.hp * 0.3) {
      cast(a.side ? 'nova' : 'storm')
      return
    }
  }
  if (a.plan <= 0) {
    a.plan = 0.48 + Math.random() * 0.87
    a.strafe = Math.random() < 0.5 ? 1 : -1
    const roll = Math.random()
    a.goal =
      !clone && d < 100 && (a.energy < 14 || roll < (a.side ? 0.25 : 0.12))
        ? 'retreat'
        : roll < (a.side ? 0.57 : 0.27)
          ? 'circle'
          : 'chase'
  }
  const counter = incoming && b.t > incoming.wind
  if (a.think <= 0) {
    a.think = def.reaction + Math.random() * 0.2
    if (!clone) {
      const choices: Skill[] = a.side
        ? ['clones', 'vortex', 'relay', 'blade']
        : ['piston', 'flurry', 'hammer', 'sweep']
      const ready = choices.filter(
        (s) =>
          can(a, s) &&
          (s === 'clones'
            ? d < 166 && f.actors.length < 4
            : d < moves[s].range * 0.94) &&
          (s !== 'blade' || d > 49),
      )
      if (ready.length && Math.random() < (d > 44 ? 0.76 : 0.41)) {
        cast(ready[Math.floor(Math.random() * ready.length)])
        return
      }
    }
    if (d < def.reach && (a.goal !== 'retreat' || counter || clone)) {
      cast(Math.random() < 0.64 ? 'punch' : 'kick')
      return
    }
  }
  let approach =
    d > 125 || counter
      ? 1
      : a.goal === 'retreat'
        ? -1
        : a.goal === 'circle' && d < 85
          ? 0.18
          : 1
  let flank = clone
    ? (a.id % 2 ? 1 : -1) * clamp((d - 26) / 51, 0, 1)
    : a.strafe * (a.goal === 'circle' ? 0.95 : 0.14)
  let dx = u.x * approach - u.y * flank,
    dy = u.y * approach + u.x * flank
  if ((a.x < edge(a.y) + 18 && dx < 0) || (a.x > 622 - edge(a.y) && dx > 0))
    dx *= -1
  if ((a.y < 124 && dy < 0) || (a.y > 287 && dy > 0)) dy *= -1
  walk(
    a,
    dx,
    dy,
    d < 26 && approach === 1 ? 0 : speed * (d > 128 || approach < 0 ? 1.52 : 1),
  )
}
