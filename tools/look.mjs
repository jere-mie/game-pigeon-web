import { chromium } from 'playwright'
const b = await chromium.launch()
const page = await b.newPage()
page.on('pageerror', (e) => console.log(e))
page.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text())
})
await page.goto(process.env.PLAY_URL ?? 'http://localhost:4173/game-pigeon-web/')
for (const [width, height] of [
  [1440, 1000],
  [390, 844],
]) {
  await page.setViewportSize({ width, height })
  await page.waitForTimeout(300)
  await page.screenshot({ path: '.source/home' + width + '.png' })
}
for (const id of process.argv.slice(2)) {
  await page.locator('[data-game="' + id + '"] .cover').click()
  await page.locator('#start').click()
  await page.waitForTimeout(350)
  await page.screenshot({ path: '.source/' + id + '.png' })
  await page.locator('#back').click()
}
await b.close()
