import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 4265 } })
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
  })
  p.on('pageerror', (e) => {
    throw e
  })
  await p.goto('http://127.0.0.1:4265/')
  await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, {
    timeout: 9000,
  })
  await p.context().setOffline(true)
  await p.reload()
  await p.tap('#quick')
  await p.tap('#speeds button:first-child')
  await p.waitForTimeout(1400)
  await p.tap('#pause')
  assert.equal(await p.getAttribute('#pause', 'aria-label'), 'Resume battle')
  await p.tap('#pause')
  await p.tap('#speeds button:nth-child(2)')
  await p.waitForTimeout(3500)
  assert.notEqual(await p.textContent('#timer b'), '00:00')
  await p.screenshot({ path: '../offline.png' })
  console.log('Offline Quick Fight, pause and speed controls passed')
} finally {
  await browser.close()
  server.httpServer.close()
}
