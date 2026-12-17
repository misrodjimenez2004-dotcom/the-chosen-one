import { fighters, type Side } from './fighters'
import type { Pose, Skill } from './abilities'
export type Point = { x: number; y: number }
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const clamp = (n: number, l: number, h: number) =>
  Math.max(l, Math.min(n, h))
export const unit = (x: number, y: number) => {
  let d = Math.hypot(x, y) || 1
  return { x: x / d, y: y / d }
}
export function spawn(
  side: Side,
  id: number = side,
  x = side ? 504 : 136,
  y = side ? 277 : 123,
) {
  return {
    id,
    side,
    x,
    y,
    vx: 0,
    vy: 0,
    z: 0,
    face: side ? -1 : 1,
    hp: id > 1 ? 19 : Number(fighters[side].hp),
    energy: 80,
    pose: 'idle' as Pose,
    t: 0,
    until: 0,
    dx: side ? -1 : 1,
    dy: 0,
    next: 0,
    hits: 0,
    cd: {} as Partial<Record<Skill, number>>,
    boosted: false,
    ult: false,
    life: 8,
    think: 0,
    strafe: 1,
    plan: 0,
    goal: '',
    combo: 0,
    last: -1,
    evade: 0,
    seen: '',
    chain: 0,
  }
}
export type Actor = ReturnType<typeof spawn>
export type Shot = Point & { vx: number; vy: number; life: number }
export type Effect = Point & {
  kind: string
  label: string
  side: Side
  force: number
}
export interface Frame {
  time: number
  actors: Actor[]
  shots: Shot[]
  winner: Side | null
  events: Effect[]
}
