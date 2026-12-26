// 运行 node scripts/test-web-engine.cjs（无需第三方包）
const assert = require('node:assert/strict')
const path = require('path')
const Sea = require(path.resolve(__dirname, '../web/engine.js'))

for (let level = 0; level < 3; level++) {
  for (let seed = 1; seed <= 1000; seed++) {
    const { tiles, route } = Sea.deal(level, seed)
    assert.equal(tiles.length, [36, 48, 66][level])
    let row = [],
      gone = new Set()
    for (const id of route) {
      const tile = tiles[id]
      assert(Number.isInteger(tile.kind) && tile.kind >= 0 && tile.kind < Sea.levels[level].types)
      assert(Sea.open(tiles, gone).includes(tile))
      gone.add(id)
      row = Sea.insert(row, tile.kind)
      assert(row.length < 5)
      assert.equal((gone.size - row.length) % 3, 0)
    }
    assert.equal(row.length, 0)
    assert.equal(gone.size, tiles.length)
    // 任意步骤洗牌，剩余的图案数量必须守恒。
    gone = new Set()
    const step = seed % tiles.length
    for (const id of route.slice(0, step)) {
      gone.add(id)
      row = Sea.insert(row, tiles[id].kind)
    }
    const remaining = () =>
      tiles
        .filter((t) => !gone.has(t.id))
        .map((t) => t.kind)
        .sort()
    const before = remaining()
    Sea.reshuffle(tiles, gone, row, seed + 1)
    assert.deepEqual(remaining(), before)
  }
}
assert.deepEqual(Sea.insert([1, 2, 2, 3, 4, 4], 2), [1, 3, 4, 4])
assert.equal(Sea.insert([1, 2, 2, 3, 4, 4], 0).length, 7)
console.log('Web 3-level engine: 3000 局通过，含路径、消除、洗牌与满槽边界。')
