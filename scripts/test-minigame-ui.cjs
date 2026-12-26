const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const url = require('url')

const root = path.resolve(__dirname, '..')
const tmpDir = path.join(root, 'tmp')
fs.mkdirSync(tmpDir, { recursive: true })

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      hasTouch: true,
      offline: true,
    })
    let errors = []
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e)
    })
    await page.goto(url.pathToFileURL(path.join(tmpDir, 'test30.html')).href)
    await page.waitForFunction(() => window.debug && debug.getState().ready === 2, null, { timeout: 3000 })
    const snap = async (name) => page.screenshot({ path: path.join(tmpDir, name + '.png') })
    const tap = async (x, y) => {
      const a = await page.evaluate(() => {
        const { left, top, scale } = debug.getState()
        return { left, top, scale }
      })
      await page.touchscreen.tap(x * a.scale + a.left, y * a.scale + a.top)
      await page.waitForTimeout(240)
    }
    const state = () =>
      page.evaluate(() => [
        debug.getState().modal,
        debug.st.game.l,
        debug.st.gone.size,
        debug.st.game.cap,
        debug.st.game.coach,
      ])
    await snap('screen1')
    await tap(191, 30)
    await snap('screen2')
    await tap(319, 542)
    await tap(193, 406)
    assert.deepEqual(await state(), ['', 29, 0, 7, false])
    await snap('screen3')
    await tap(250, 716)
    await snap('screen4')
    await tap(179, 282)
    await tap(183, 541)
    assert.deepEqual(await state(), ['', 29, 0, 5, true])
    await snap('screen5')
    async function optimal() {
      const coords = await page.evaluate(() => {
        let s = debug.st,
          t = s.tiles[s.route[s.gone.size]]
        return [195 + 60 * t.x, 333 + 60 * t.y]
      })
      await tap(...coords)
    }
    await optimal()
    await page.reload()
    await page.waitForTimeout(400)
    assert.deepEqual(await state(), ['', 29, 1, 5, true])
    await tap(75, 666)
    assert.deepEqual(await state(), ['', 29, 0, 5, true])
    await tap(300, 670)
    assert.deepEqual(await state(), ['', 29, 0, 5, false])
    await tap(198, 720)
    await page.evaluate(() => debug.start(0))
    const total0 = await page.evaluate(() => debug.st.tiles.length)
    for (let i = 0; i < total0; i++) await optimal()
    assert.deepEqual(await state(), ['result', 0, total0, 7, false])
    await snap('screen6')
    await tap(173, 385)
    assert.deepEqual(await state(), ['', 1, 0, 7, false])
    await page.evaluate(() => debug.start(0, 5))
    const pickedKinds = new Set()
    for (let step = 0; step < 5; step++) {
      const xy = await page.evaluate((used) => {
        const list = debug.st.open()
        const t = list.find((v) => !used.includes(v.kind)) || list[0]
        return { x: 195 + 60 * t.x, y: 333 + 60 * t.y, k: t.kind }
      }, Array.from(pickedKinds))
      pickedKinds.add(xy.k)
      await tap(xy.x, xy.y)
    }
    assert.deepEqual(await state(), ['result', 0, 5, 5, false])
    await tap(202, 391)
    assert.deepEqual(await state(), ['', 0, 4, 5, false])
    await page.setViewportSize({ width: 320, height: 568 })
    await page.waitForTimeout(400)
    await snap('screen7')
    assert.deepEqual(errors, [])
    console.log('Minigame 30-level UI passed')
  } finally {
    await browser.close()
  }
})()
