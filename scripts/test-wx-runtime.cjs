const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '../minigame')
const crt = require(path.join(root, 'project.config.json'))
assert.equal(crt.compileType, 'game')
assert.equal(require(path.join(root, 'game.json')).deviceOrientation, 'portrait')

const mem = {},
  handlers = {}
let width = 390,
  height = 844,
  canvas,
  context
const labels = []
context = new Proxy(
  {
    fillText(label, x, y) {
      labels.push({ label, x: x * this.a + this.e, y: y * this.d + this.f })
    },
    createLinearGradient() {
      return { addColorStop() {} }
    },
    setTransform(a, b, c, d, e, f) {
      Object.assign(this, { a, b, c, d, e, f })
    },
  },
  { get: (o, k) => (k in o ? o[k] : () => {}) },
)
canvas = { getContext: () => context }
global.requestAnimationFrame = (f) => setTimeout(f, 17)
global.wx = {
  getStorageSync: (k) => mem[k],
  setStorageSync: (k, d) => {
    mem[k] = JSON.parse(JSON.stringify(d))
  },
  createCanvas: () => canvas,
  createImage: () => ({
    set src(file) {
      assert(fs.existsSync(path.join(root, file)))
      this.onload()
    },
  }),
  getWindowInfo: () => ({
    windowWidth: width,
    windowHeight: height,
    pixelRatio: 3,
    safeArea: { top: 43, bottom: height - 28 },
  }),
  getMenuButtonBoundingClientRect: () => ({ bottom: 84 }),
  onTouchEnd: (f) => (handlers.touch = f),
  onWindowResize: (f) => (handlers.resize = f),
  onHide: (f) => (handlers.hide = f),
  onShow: (f) => (handlers.show = f),
}
require(path.join(root, 'game.js'))

function tap(label) {
  let v = labels.filter((x) => x.label === label).pop()
  assert(v, 'missing label ' + label)
  labels.length = 0
  handlers.touch({ changedTouches: [{ clientX: v.x / 3, clientY: v.y / 3 }] })
}
for (let [w, h] of [
  [390, 844],
  [320, 568],
  [360, 740],
  [430, 932],
  [768, 1024],
]) {
  width = w
  height = h
  labels.length = 0
  handlers.resize()
  assert(labels.length > 10)
  assert(labels.every((t) => t.x > 0 && t.x < w * 3 && t.y > 84 * 3 && t.y < (h - 28) * 3))
  tap('选关')
  tap('30')
  tap('开始挑战')
  tap('实验室')
  tap('5 格')
  tap('跟着解法练习')
  assert.equal(mem['otter30-v1'].run.l, 29)
  assert.equal(mem['otter30-v1'].run.coach, true)
  handlers.hide()
  handlers.show()
  tap('选关')
  tap('1')
  tap('开始挑战')
}
console.log('5 viewport sizes with simulated safe areas/menu button: OK')
