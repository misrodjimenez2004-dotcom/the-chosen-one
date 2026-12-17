import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-precise-memory-info'],
})
const page = await browser.newPage({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
})
page.on('pageerror', (e) => {
  throw e
})
await page.goto('http://localhost:3000')
const session = await page.context().newCDPSession(page)
async function measure() {
  await session.send('HeapProfiler.collectGarbage')
  return session.send('Runtime.getHeapUsage')
}
await page.tap('#quick')
await page.waitForTimeout(6100)
console.log('Start', await measure())
console.log(
  'Frames per second',
  await page.evaluate(async () => {
    let last = performance.now(),
      n = 0
    return new Promise((resolve) => {
      function f() {
        n++
        if (performance.now() - last > 5000) resolve(n / 5)
        else requestAnimationFrame(f)
      }
      f()
    })
  }),
)
await page.screenshot({ path: '../battle.png' })
for (let i = 0; i < 32; i++) await page.tap('#restart')
console.log('32 restarts', await measure())
await page.tap('#leave')
await page.waitForTimeout(500)
console.log('Return to menu', await measure())
await browser.close()
