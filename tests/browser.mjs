import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
const pages = await Promise.all(
  [0, 1, 2].map(async (i) => {
    const p = await browser.newPage({
      viewport: { width: 844, height: 390 },
      hasTouch: true,
    })
    p.on('pageerror', (e) => console.log('page error', i, e))
    p.setDefaultTimeout(10000)
    await p.goto('http://localhost:3000')
    return p
  }),
)
const [a, b, c] = pages
async function shot(page, name) {
  await page.screenshot({ path: '../' + name + '.png' })
}
async function local() {
  await c.setViewportSize({ width: 390, height: 844 })
  await shot(c, 'phone')
  await c.setViewportSize({ width: 844, height: 390 })
  await c.tap('#quick')
  await c.tap('#pause')
  await c.waitForTimeout(400)
  await c.tap('#pause')
  await c.tap('#restart')
  await c.tap('#speeds button:last-child')
  await c.waitForTimeout(4100)
  await shot(c, 'inside')
  console.log(
    'frame stats',
    await c.evaluate(async () => {
      let t = performance.now(),
        n = 0
      return new Promise((resolve) => {
        function f() {
          n++
          if (performance.now() - t > 2500)
            resolve([n / 2.5, performance.memory.usedJSHeapSize])
          else requestAnimationFrame(f)
        }
        f()
      })
    }),
  )
  await c.waitForSelector('#again', { timeout: 110000 })
  await c.tap('#again')
  await c.waitForSelector('#pause')
  await c.tap('#leave')
  console.log('local rematch passed')
}
async function rooms() {
  await a.tap('#multi')
  await a.tap('#create')
  const h = await a.waitForSelector('h2:has-text("Room ")')
  const code = (await h.textContent()).slice(-5)
  console.log(code)
  await b.tap('#multi')
  await b.fill('#code', code)
  await b.tap('#join')
  await b.waitForSelector('#pick0')
  await a.tap('#begin')
  await a.tap('#pick0')
  await a.tap('#submitBet')
  await b.tap('#pick1')
  await b.tap('#submitBet')
  await b.waitForSelector('p:has-text("Locked")')
  await shot(a, 'room')
  console.log('bets locked')
  await a.waitForSelector('#hud', { timeout: 28000 })
  await a.waitForTimeout(9500)
  await shot(b, 'net')
  await a.waitForSelector('h2:has-text("wins!")', { timeout: 130000 })
  await b.waitForSelector('h2:has-text("wins!")')
  assert.equal(await a.textContent('h2'), await b.textContent('h2'))
  const balances = await Promise.all([a, b].map((p) => p.textContent('#coins')))
  console.log(await a.textContent('h2'), balances)
  assert.deepEqual(balances.sort(), ['1,100', '900'])
  await a.tap('#begin')
  await b.waitForSelector('#submitBet')
  console.log('room rematch passed')
}
try {
  await Promise.all([local(), rooms()])
} catch (e) {
  console.log(await a.textContent('#panel'))
  throw e
} finally {
  await browser.close()
}
