const { chromium } = require('playwright-core')
const path = require('path')
const url = require('url')
const assert = require('node:assert/strict')

const root = path.resolve(__dirname, '..')

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const context = await browser.newContext({
      offline: true,
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    })
    const page = await context.newPage(),
      errors = []
    page.setDefaultTimeout(3000)
    page.on('pageerror', (e) => errors.push(e.message))
    for (const dir of ['dist', 'web']) {
      await page.goto(url.pathToFileURL(path.join(root, dir, '学习手册.html')).href)
      assert(await page.evaluate(() => document.images[0].naturalWidth > 0))
      for (let i = 0; i < 3; i++) await page.tap('#step')
      assert.equal(await page.innerText('#status'), '已占用 4 / 7 格')
      await page.tap('#size')
      await page.tap('#step')
      assert.equal(await page.innerText('#status'), '已占用 5 / 5 格')
      await page.tap('.go')
      await page.waitForSelector('.tile')
      await page.tap('.tile:enabled')
      await page.waitForTimeout(370)
      assert.equal(await page.locator('.piece').count(), 1)
      await page.tap('#lab')
      await page.tap('[data-level="1"]')
      assert((await page.innerText('table')).includes('70'))
      await page.tap('#play')
      await page.waitForTimeout(300)
      assert.equal(await page.locator('.tile').count(), 48)
    }
    assert.deepEqual(errors, [])
    console.log('Offline checks passed')
  } finally {
    await browser.close()
  }
})()
