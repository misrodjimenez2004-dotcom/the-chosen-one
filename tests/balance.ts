import { Battle } from '../src/battle'
let total = 0,
  w = 0,
  over = 0,
  max = 0,
  act: Record<string, number> = {},
  boost = 0
for (let i = 0; i < 150; i++) {
  let b = new Battle()
  while (b.time < 120 && b.winner === null) {
    b.step()
    for (let e of b.events)
      if (e.kind === 'special') act[e.label] = (act[e.label] || 0) + 1
  }
  w += b.winner || 0
  boost += Number(b.actors[0].boosted)
  over += Number(b.time > 60)
  total += b.time
  max = Math.max(max, b.time)
}
console.log(total / 150, w, over, max, act, boost)
