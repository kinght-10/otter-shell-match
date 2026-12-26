const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '..')
const dir = path.join(root, 'minigame')
const S = require(path.join(dir, 'engine.js'))
const make = require(path.join(dir, 'state.js'))

assert.equal(S.levels.length, 30)
assert.equal(new Set(S.levels.map((l) => JSON.stringify(l.layers))).size, 30)
let data
const io = {
  read: () => data && JSON.parse(data),
  write: (k, val) => {
    data = JSON.stringify(val)
  },
}
let state = make(io)
const lines = ['关卡,名称,牌数,图案种数,层数,开局亮牌,初始种子,5格模拟通关次数,6格模拟通关次数,7格模拟通关次数']

for (let i = 0; i < 30; i++) {
  const l = S.levels[i]
  const d = S.deal(i, l.seed)
  const result = S.compare(d.tiles, l.seed)[1]
  lines.push([i + 1, l.name, d.tiles.length, l.types, l.layers.length, S.open(d.tiles, new Set()).length, l.seed, ...result].join(','))
  for (let j = 0; j <= 100; j++) {
    const { tiles, route } = S.deal(i, j === 0 ? l.seed : j),
      gone = new Set()
    assert(tiles.length % 3 === 0)
    let row = []
    for (const id of route) {
      const t = tiles[id]
      assert(t.kind >= 0 && t.kind < l.types)
      assert(Math.abs(t.x) <= 2.5 && Math.abs(t.y) <= 2)
      assert(S.open(tiles, gone).includes(t))
      gone.add(id)
      row = S.insert(row, t.kind)
      assert(row.length < 5)
    }
    assert.equal(gone.size, tiles.length)
    assert.equal(row.length, 0)
    row = []
    gone.clear()
    for (const id of route.slice(0, j % tiles.length)) {
      gone.add(id)
      row = S.insert(row, tiles[id].kind)
    }
    const left = () =>
      tiles
        .filter((t) => !gone.has(t.id))
        .map((t) => t.kind)
        .sort()
    const before = left()
    S.reshuffle(tiles, gone, row, 111 + j)
    assert.deepEqual(before, left())
  }
  for (const cap of [5, 6, 7]) {
    state.start(i, cap, cap === 5)
    const hidden = state.tiles.find((t) => t.above.length)
    assert.equal(state.take(hidden.id), false)
    if (cap === 6) state.suggest()
    const pathIds = state.route.slice()
    for (const id of pathIds) {
      assert(state.take(id))
      if (state.gone.size === 3) state = make(io)
      assert(!state.lost())
    }
    assert(state.won())
    assert.equal(state.pack.stars[i], cap - 4)
  }
}
assert.equal(state.pack.stars.reduce((a, b) => a + b), 90)
assert.deepEqual(S.insert([0, 1, 1, 2, 3, 3], 1), [0, 2, 3, 3])
assert.equal(S.insert([0, 1, 1, 2, 3, 3], 5).length, 7)

const csvPath = path.join(root, 'docs', 'release', '关卡测试.csv')
fs.writeFileSync(csvPath, '\ufeff' + lines.join('\r\n'))
console.log('30 distinct layouts, 3030 paths and shuffles, 90 saved-state games, 90 stars OK')
