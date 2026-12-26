import { test, expect, type Page } from '@playwright/test'

const card = (id: string) => '[data-game="' + id + '"] .cover'
const start = async (page: Page, id: string) => {
  await page.click(card(id))
  await page.click('#start')
  await expect(page.locator('#stage')).toBeVisible()
}
const ready = async (page: Page) => {
  await page.click('#ready')
  await expect(page.locator('#stage')).toBeVisible()
}
const tapCell = (page: Page, i: number) => page.tap('[data-cell="' + i + '"]')
const state = (page: Page, id: string) =>
  page.evaluate((id) => JSON.parse(localStorage.getItem('passplay.matches3')!)[id], id)
async function swipe(page: Page, x: number, y: number, dx: number, dy: number) {
  const box = (await page.locator('canvas').boundingBox())!
  const pt = (a: number, b: number) =>
    [box.x + (a * box.width) / 360, box.y + (b * box.width) / 360] as const
  await page.mouse.move(...pt(x, y))
  await page.mouse.down()
  await page.mouse.move(...pt(x + dx, y + dy), { steps: 7 })
  await page.mouse.up()
}
const warnings = new WeakMap<Page, string[]>()
test.beforeEach(async ({ page }) => {
  const errors: string[] = []
  warnings.set(page, errors)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(res.url())
  })
  await page.goto('./')
  await expect(page.locator('article')).toHaveCount(24)
})
test.afterEach(async ({ page }) => {
  expect(warnings.get(page)).toEqual([])
})
test('all covers, launch, instructions, back, compact screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await expect
    .poll(() =>
      page
        .locator('.cover img')
        .evaluateAll((ims) => ims.every((im) => (im as HTMLImageElement).naturalWidth > 0)),
    )
    .toBe(true)
  const ids = await page.locator('article').evaluateAll((els) => els.map((a) => a.dataset.game!))
  for (const id of ids) {
    await start(page, id)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), id).toBeLessThanOrEqual(320)
    await page.click('#help')
    await page.click('#ok')
    await page.click('#back')
  }
  await expect(page.locator('.cover small')).toHaveCount(24)
})
test('profile, favorites, filters, sound, search and random', async ({ page }) => {
  await page.tap('#players')
  await page.fill('#name0', 'Ace')
  await page.locator('.faces').first().locator('button').nth(2).tap()
  await page.tap('form .primary')
  await page.tap('#sound')
  await page.tap('[data-game="tanks"] .fav')
  await page.reload()
  await expect(page.locator('#sound')).toHaveAccessibleName('Enable sound')
  await expect(page.locator('#players')).toContainText('Ace')
  await page.getByText('Favorites', { exact: true }).tap()
  await expect(page.locator('article')).toHaveCount(1)
  await page.tap('#random')
  await expect(page.locator('#modalTitle')).toHaveText('Tanks')
  await page.tap('#close')
  await page.fill('input[type=search]', 'chess')
  await expect(page.locator('.empty')).toBeVisible()
  await page.tap('#reset')
  await page.fill('input[type=search]', 'chess')
  await expect(page.locator('article')).toHaveCount(1)
})
test('four in a row, handoff, saved game, victory, rematch', async ({ page }) => {
  await start(page, 'four')
  for (let i = 0; i < 7; i++) {
    await tapCell(page, i % 2)
    if (i === 6) break
    await expect(page.locator('#stage')).toHaveCount(0, { timeout: 2000 })
    if (i === 1) {
      await page.reload()
      await page.click(card('four'))
      await page.click('#resume')
    }
    await ready(page)
  }
  await expect(page.locator('.result h1')).toContainText('Player 1 wins')
  await page.click('#again')
  await expect(page.locator('.piece')).toHaveCount(0)
  await page.click('#back')
  await page.click('#history')
  await expect(page.locator('.record')).toHaveCount(1)
})
test('private fleet, hand, secret question', async ({ page }) => {
  await start(page, 'fleet')
  for (let i = 0; i < 2; i++) {
    await page.tap('#mix')
    await page.tap('#lock')
    await expect(page.locator('.ship')).toHaveCount(0)
    await ready(page)
  }
  await expect(page.locator('.ship')).toHaveCount(0)
  await page.tap('#toggle')
  await expect(page.locator('.ship')).toHaveCount(12)
  await page.tap('#toggle')
  await page.tap('.sea button')
  await ready(page)
  await page.click('#back')
  await start(page, 'eights')
  const hand = page.locator('.hand button:enabled')
  if (!(await hand.count())) await page.tap('#draw')
  if (await hand.count()) await hand.first().tap()
  else await page.tap('#draw')
  if (await page.locator('.row button:not(#draw)').count())
    await page.locator('.row button').first().tap()
  await expect(page.locator('.hand')).toHaveCount(0)
  await ready(page)
  await page.click('#back')
  await start(page, 'questions')
  await page.fill('.secret input', 'Zebra')
  await page.tap('.secret button')
  await expect(page.locator('body')).not.toContainText('Zebra')
  await ready(page)
  await page.fill('.secret input', 'Zebra?')
  await page.tap('.secret button')
  await ready(page)
  await page.getByText('Guessed it!').tap()
  await expect(page.locator('.result')).toContainText('Player 2 wins!')
})
test('board moves and checkmate', async ({ page }) => {
  await start(page, 'chess')
  for (const [a, b] of [
    [53, 45],
    [12, 28],
    [54, 38],
    [3, 39],
  ]) {
    await tapCell(page, a)
    await tapCell(page, b)
    if (b !== 39) await ready(page)
  }
  await expect(page.locator('.result')).toContainText('Checkmate')
  await page.click('#home')
  await start(page, 'checkers')
  await tapCell(page, 40)
  await tapCell(page, 33)
  await ready(page)
  await page.click('#back')
  await start(page, 'reversi')
  await tapCell(page, 19)
  await ready(page)
  await expect(page.locator('.piece.side0')).toHaveCount(4)
  await page.click('#back')
  await start(page, 'boxes')
  await page.tap('.edge')
  await ready(page)
  await page.click('#back')
  await start(page, 'mancala')
  await page.locator('.pit').nth(10).tap()
  await expect(page.locator('#info')).toContainText('Go again')
  await page.click('#back')
  await start(page, 'gomoku')
  await tapCell(page, 10)
  await ready(page)
  await page.click('#back')
  await start(page, 'flood')
  await page.locator('.row button:enabled').first().tap()
  await ready(page)
})
test('word puzzle scoring, duplicate rejection and timer', async ({ page }) => {
  await start(page, 'scramble')
  await page.click('.wordStart button')
  const indices = await page.locator('.letters button').evaluateAll(async (els) => {
    const a = els.map((b) => b.textContent!)
    const words = (await (await fetch('./words.txt')).text()).toUpperCase().split(/\s+/)
    const w = words.find((w) => w.length === 6 && [...w].sort().join('') === [...a].sort().join(''))!
    return [...w].map((l) => {
      const i = a.indexOf(l)
      a[i] = ''
      return i
    })
  })
  for (let j = 0; j < 2; j++) {
    for (const i of indices) await page.locator('.letters button').nth(i).tap()
    await page.tap('#send')
  }
  expect((await state(page, 'scramble')).score[0]).toBe(1000)
  await page.click('#back')
  for (const id of ['tiles', 'trail']) {
    await start(page, id)
    await page.click('.wordStart button')
    const tiles = page.locator('.letters button')
    await expect(tiles).toHaveCount(id === 'trail' ? 16 : 12)
    expect((await tiles.allTextContents()).every((t) => /^[A-Z]{1,2}$/.test(t))).toBe(true)
    await page.locator('.letters button').first().tap()
    await expect(page.locator('.letters .chosen')).toHaveCount(1)
    if (id === 'trail') {
      await tiles.nth(1).tap()
      await expect(page.locator('.trace')).toHaveCount(1)
      await tiles.nth(14).tap()
      await expect(page.locator('.chosen')).toHaveCount(2)
      await page.tap('#send')
      await expect(page.locator('.chosen')).toHaveCount(0)
    }
    await page.click('#back')
  }
})
test('projectiles and target scoring', async ({ page }) => {
  await start(page, 'pong')
  await swipe(page, 180, 450, 0, -159)
  await expect(page.locator('#info')).toContainText('2 of 2')
  expect((await state(page, 'pong')).score[0]).toBe(1)
  await swipe(page, 180, 450, 0, -220)
  await ready(page)
  await page.click('#back')
  await start(page, 'hoops')
  await page.tap('#tipoff')
  await swipe(page, 180, 450, 0, -190)
  await expect.poll(async () => (await state(page, 'hoops')).score[0]).toBe(1)
  await page.click('#back')
  await start(page, 'tanks')
  await page.tap('#fire')
  await ready(page)
  await page.click('#back')
  for (const id of ['archery', 'darts']) {
    await start(page, id)
    for (let i = 0; i < 3; i++) {
      await page.tap('canvas')
      await page.waitForTimeout(1100)
    }
    await ready(page)
    await page.click('#back')
  }
})
test('billiards, putting and sliding', async ({ page }) => {
  for (const id of ['pool', 'nine', 'golf', 'shuffle', 'ice']) {
    await start(page, id)
    await page.tap('#shoot')
    await expect
      .poll(
        async () => {
          const m = await state(page, id)
          return m.turn > 1 || m.state.shots > 0 || m.state.balls.some((b: any) => b.dead)
        },
        { timeout: 9000, message: id },
      )
      .toBeTruthy()
    await page.click('#back')
  }
})
