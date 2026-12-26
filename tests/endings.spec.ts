import { test, expect, type Page } from '@playwright/test'

// Load short, reproducible endgame positions through the same storage path used by Resume.
async function resume(page: Page, id: string, state: Record<string, unknown>, scores = [0, 0], p = 0) {
  await page.evaluate(
    ({ id, state, scores, p }) => {
      const m = { id, mode: 0, p, score: scores, state, turn: 12, msg: 'Last turn' }
      localStorage.setItem('passplay.matches3', JSON.stringify({ [id]: m }))
    },
    { id, state, scores, p },
  )
  await page.reload()
  await page.click('[data-game="' + id + '"] .cover')
  await page.click('#resume')
  await page.click('#ready')
}
async function win(page: Page, who = 'Player 1') {
  await expect(page.locator('.result h1')).toContainText(who + ' wins!')
  await page.click('#home')
  await expect(page.locator('.cover small')).toHaveCount(0)
}
test.beforeEach(async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Position checks run once, interaction tests run on all engines')
  await page.goto('./')
})
const ball = (id: number, x: number, y: number) => ({ id, x, y, vx: 0, vy: 0, dead: false })
test('winning the 8 and 9, losing on early 8, golf and sliding pucks', async ({ page }) => {
  for (const id of ['pool', 'nine', 'poolEarly']) {
    await resume(page, id === 'nine' ? id : 'pool', {
      balls: [
        ball(0, 140, 270),
        ball(id === 'nine' ? 9 : 8, 239, 270),
        ...(id === 'poolEarly' ? [ball(4, 130, 380)] : []),
      ],
      groups: [0, 1],
      hole: 0,
    })
    const rect = (await page.locator('canvas').boundingBox())!
    await page.mouse.click(rect.x + rect.width * 0.84, rect.y + rect.height * 0.5)
    await page.click('#shoot')
    await win(page, id === 'poolEarly' ? 'Player 2' : 'Player 1')
  }
  await resume(
    page,
    'golf',
    { hole: 2, shots: 2, done: [false, true], golfers: [ball(0, 180, 145), ball(0, 180, 450)] },
    [5, 10],
  )
  await page.click('#shoot')
  await win(page)
  for (const id of ['ice', 'shuffle']) {
    await resume(page, id, { hole: 0, played: 7, balls: [], groups: [-1, -1] })
    await page.click('#shoot')
    await win(page)
  }
})
test('final captures and filled boards', async ({ page }) => {
  const checkers = Array(64).fill(-1)
  checkers[40] = 0
  checkers[33] = 1
  await resume(page, 'checkers', { b: checkers, quiet: 0, last: -1 })
  await page.tap('[data-cell="40"]')
  await page.tap('[data-cell="26"]')
  await win(page)
  const discs = Array(64).fill(0)
  discs[0] = -1
  discs[1] = 1
  await resume(page, 'reversi', { b: discs, last: 1 })
  await page.tap('[data-cell="0"]')
  await win(page)
  await resume(page, 'mancala', { b: [0, 0, 0, 0, 0, 1, 26, 1, 0, 0, 0, 0, 0, 20] }, [26, 20])
  await page.tap('.pit:enabled')
  await win(page)
  const stones = Array(121).fill(-1)
  stones.fill(0, 0, 4)
  await resume(page, 'gomoku', { b: stones, w: 11, h: 11, last: 3 })
  await page.tap('[data-cell="4"]')
  await win(page)
  const edges = Array(24).fill(0)
  edges[0] = -1
  await resume(page, 'boxes', { n: 3, edges, claims: [-1, 0, 1, 0, 0, 1, 1, 0, 1], last: 10 }, [4, 4])
  await page.tap('.edge')
  await win(page)
  const own = [...Array(40).fill(1), -1, ...Array(40).fill(0)]
  await resume(page, 'flood', { n: 9, b: own.map((i) => (i < 0 ? 2 : i)), c: [0, 1], own })
  await page.click('[aria-label="Color 3"]')
  await win(page)
})
test('hidden games and timed endings', async ({ page }) => {
  await resume(page, 'fleet', { n: 8, setup: 2, ships: [[[0, 1]], [[2, 3]]], shots: [[2], []] })
  await page.tap('[aria-label="D1"]')
  await win(page)
  await resume(page, 'eights', {
    deck: [],
    hands: [[30], [19, 8]],
    discard: [3],
    suit: 3,
    drawn: false,
    stalls: 0,
  })
  await page.tap('.hand button')
  await win(page)
  for (const id of ['trail', 'scramble', 'tiles']) {
    await resume(
      page,
      id,
      { tiles: ['A', 'T', 'E'], started: true, ms: 500, found: [['ATE'], []] },
      [100, 0],
      1,
    )
    await page.click('.wordStart button:enabled')
    await win(page)
  }
  await resume(
    page,
    'hoops',
    { hits: [[], []], ms: 500, starts: true, shots: 0, targets: [], hit: [[], []] },
    [1, 0],
    1,
  )
  await page.click('#tipoff')
  await win(page)
})
test('final shots in sports', async ({ page }) => {
  await resume(
    page,
    'archery',
    {
      hits: [
        { x: 180, y: 182 },
        { x: 180, y: 190 },
      ],
      wind: 0,
      totals: [101, 101],
      round: 0,
      before: 101,
    },
    [0, 19],
    1,
  )
  await page.tap('canvas')
  await win(page, 'Player 2')
  await resume(page, 'tanks', {
    turn: 19,
    ground: Array(361).fill(362),
    hp: [100, 1],
    wind: 0,
    a: [0.7, 0.7],
    power: [74, 74],
  })
  await page.click('#fire')
  await win(page)
  await resume(page, 'pong', {
    targets: [{ x: 180, y: 218 }],
    hit: [[], []],
    shots: 0,
    starts: false,
    ms: 0,
  })
  const box = (await page.locator('canvas').boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.83)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.535)
  await page.mouse.up()
  await win(page)
  // Freeze the initial sway at +10px, then drag it up to the bull.
  await page.clock.install()
  await page.clock.pauseAt(new Date(Date.now() + 1000))
  await resume(page, 'darts', { hits: [], wind: 0, round: 0, totals: [50, 101], before: 50 })
  const rect = (await page.locator('canvas').boundingBox())!
  await page.mouse.move(rect.x + 180, rect.y + 300)
  await page.mouse.down()
  await page.mouse.move(rect.x + 180, rect.y + 300 - (8 * rect.height) / 472)
  await page.mouse.up()
  await page.clock.runFor(1250)
  await page.clock.resume()
  await win(page)
})
