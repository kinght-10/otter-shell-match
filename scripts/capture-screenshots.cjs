const { chromium } = require('playwright-core')
const fs = require('fs')
const path = require('path')
const url = require('url')

const root = path.resolve(__dirname, '..')
const tmpDir = path.join(root, 'tmp')
fs.mkdirSync(tmpDir, { recursive: true })

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage()
    page.on('pageerror', (e) => console.error(e))
    const target = process.argv[2]
      ? path.resolve(root, process.argv[2])
      : path.join(root, 'web', 'index.html')
    await page.goto(url.pathToFileURL(target).href)
    await page.waitForTimeout(350)
    for (let [width, height] of [
      [1366, 768],
      [390, 844],
      [768, 1024],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height })
      await page.screenshot({ path: path.join(tmpDir, width + '.png') })
    }
    console.log('Saved screenshots to tmp/')
  } finally {
    await browser.close()
  }
})()
