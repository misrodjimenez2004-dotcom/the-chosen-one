import test from 'node:test'
import assert from 'node:assert/strict'
import { Battle } from '../src/battle'
import { fighters } from '../src/fighters'
import { Ledger, validBet } from '../server/wallet'
import { dist } from '../src/model'

test('bet validation, guest persistence and atomic settlement', () => {
  const ledger = new Ledger(':memory:')
  const a = ledger.login(null),
    b = ledger.login(null)
  assert.equal(ledger.login(a.key).id, a.id)
  assert.equal(ledger.coins(a.id), 1000)
  for (const n of [0, NaN, -5, 1.3, Infinity, '10', 1001])
    assert(!validBet(0, n, 1000))
  assert(!validBet(2, 50, 1000))
  assert(ledger.place('room', a.id, { side: 0, amount: 100 }))
  assert(!ledger.place('room', a.id, { side: 1, amount: 100 }))
  assert(ledger.place('room', b.id, { side: 1, amount: 140 }))
  assert.equal(ledger.coins(a.id), 900)
  ledger.settle('room', 0)
  assert.equal(ledger.coins(a.id), 1100)
  assert.equal(ledger.coins(b.id), 860)
  assert.deepEqual(ledger.stats(), [1, 0])
  ledger.db.close()
})
test('damage uses defense, block, invulnerability, hit stop, and KO clamps', (t) => {
  t.mock.method(Math, 'random', () => 0.9)
  const g = new Battle(),
    [a, b] = g.actors
  g.hit(a, b, 'punch')
  assert.equal(b.hp, fighters[1].hp - 10)
  b.pose = 'block'
  g.hit(a, b, 'punch')
  assert.equal(b.hp, fighters[1].hp - 12)
  b.pose = 'dodge'
  g.hit(a, b, 'storm')
  assert.equal(g.misses, 1)
  assert.equal(b.hp, fighters[1].hp - 12)
  b.pose = 'idle'
  b.hp = 3
  g.hit(a, b, 'hammer')
  assert.equal(g.freeze, 3)
  assert.equal(b.hp, 0)
  assert.equal(g.winner, 0)
})
test('clones flank, take reduced attack roles and expire in smoke', () => {
  const g = new Battle(),
    [a, b] = g.actors
  g.time = 3
  g.summon(b, 2)
  const [c, d] = g.actors.slice(2)
  for (let i = 0; i < 10; i++) g.step()
  assert(c.vx !== d.vx && c.vy !== d.vy)
  g.hit(c, a, 'punch')
  assert(fighters[0].hp - a.hp < 7)
  c.life = 0
  g.step()
  assert(!g.actors.includes(c))
  assert(g.events.some((e) => e.kind === 'smoke'))
})
test('fights reach both outcomes and use transformations, misses, and specials', (t) => {
  let seed = 408
  t.mock.method(
    Math,
    'random',
    () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
  )
  const wins = [0, 0],
    used = new Set<string>()
  let total = 0,
    boosted = 0
  for (let round = 0; round < 80; round++) {
    const g = new Battle()
    let transforms = 0
    while (g.winner === null && g.time < 150) {
      g.step()
      if (g.time < 0) assert.equal(g.actors[0].x, 136)
      if (g.time > 2.1 && g.time < 2.14)
        assert(dist(g.actors[0], g.actors[1]) < 103)
      for (const e of g.events)
        if (e.kind === 'special') {
          used.add(e.label)
          if (e.label === 'Overdrive') {
            transforms++
            assert(g.actors[0].hp <= fighters[0].hp * 0.4)
          }
        }
      assert(g.actors.length <= 6 && g.shots.length < 8)
    }
    assert(g.winner !== null)
    wins[g.winner]++
    total += g.time
    assert(g.misses > 0)
    assert(transforms <= 1)
    if (g.actors[0].boosted) boosted++
  }
  console.log({ wins, average: total / 80, boosted })
  assert(wins.every((n) => n > 0))
  assert.equal(used.size, 11)
  assert(total / 80 > 30 && total / 80 < 60)
  assert(boosted > 50)
})
