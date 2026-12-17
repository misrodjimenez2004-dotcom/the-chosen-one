export interface Move {
  name: string
  wind: number
  hits: number
  interval: number
  recover: number
  range: number
  damage: number
  push: number
  cost: number
  cooldown: number
}
function move(
  name: string,
  wind: number,
  recover: number,
  range: number,
  damage: number,
  push: number,
  cost = 0,
  cooldown = 0,
  hits = 1,
  interval = 0,
): Move {
  return {
    name,
    wind,
    recover,
    range,
    damage,
    push,
    cost,
    cooldown,
    hits,
    interval,
  }
}
export const moves = {
  punch: move('', 0.17, 0.25, 38, 10, 52),
  kick: move('', 0.25, 0.34, 44, 14, 119),
  piston: move('Meteor Fist', 0.32, 0.49, 119, 22, 195, 13, 3.3),
  flurry: move('Crimson Rush', 0.34, 0.54, 85, 6, 168, 21, 5.5, 6, 0.105),
  hammer: move('Twin Cannon', 0.59, 0.68, 103, 38, 428, 22, 6.4),
  sweep: move('Scythe Kick', 0.38, 0.56, 94, 24, 254, 17, 4.8),
  ignite: move('Overdrive', 0.94, 0.15, 0, 0, 0),
  storm: move('Inferno Barrage', 0.5, 0.72, 128, 5, 510, 0, 0, 14, 0.066),
  clones: move('Mirror Legion', 0.45, 0.29, 0, 0, 0, 25, 9),
  blade: move('Star Blade', 0.28, 0.46, 300, 17, 86, 10, 3.1),
  vortex: move('Azure Spiral', 0.69, 0.62, 162, 39, 362, 22, 5.8),
  relay: move('Sky Relay', 0.42, 0.52, 95, 8, 296, 27, 8, 5, 0.19),
  nova: move('Celestial Nova', 1.13, 0.84, 224, 85, 534),
}
export type Skill = keyof typeof moves
export type Pose =
  | Skill
  | 'idle'
  | 'run'
  | 'sprint'
  | 'turn'
  | 'jump'
  | 'dodge'
  | 'block'
  | 'hurt'
  | 'fall'
  | 'rise'
  | 'win'
  | 'lose'
export const rush = (a: Pose) => a === 'vortex' || a === 'nova'
export function duration(m: Move) {
  return m.wind + (m.hits - 1) * m.interval + m.recover
}
