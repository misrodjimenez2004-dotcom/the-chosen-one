import { chromium } from 'playwright-core'
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
const p = await b.newPage()
p.on('pageerror', (e) => console.log(e))
p.on('console', (m) => console.log(m.text().slice(0, 120)))
await p.goto('http://localhost:3000/')
async function shot(width, height, name) {
  await p.setViewportSize({ width, height })
  await p.waitForTimeout(450)
  await p.screenshot({ path: '../' + name + '.png' })
}
await shot(1250, 760, 'desk')
await shot(844, 390, 'mobile')
await shot(390, 844, 'port')
await p.click('#quick')
await shot(844, 390, 'count')
await p.waitForTimeout(5800)
await shot(1050, 610, 'match')
await b.close()
