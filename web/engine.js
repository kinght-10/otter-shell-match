// 纯规则层。坐标以一张牌的宽度为单位，原点在牌阵中心。
const Sea = (() => {
  const levels = [
    {
      name: '浅水湾',
      types: 6,
      layers: [
        [2, 2],
        [6, 5, 1],
        [3, 2],
      ],
    },
    {
      name: '珊瑚礁',
      types: 8,
      layers: [
        [6, 4],
        [5, 3],
        [4, 2],
        [1, 1],
      ],
    },
    {
      name: '灯塔岛',
      types: 9,
      layers: [
        [6, 5, 1],
        [5, 4],
        [4, 3],
        [3, 2],
        [2, 1],
      ],
    },
  ]
  // 固定种子让两次试验用完全相同的牌阵。
  function random(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      return seed / 4294967296
    }
  }
  function mix(a, rng) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }
  function layout(level) {
    const tiles = []
    levels[level].layers.forEach(([cols, rows, cut], z) => {
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          if (cut && (i === 0 || i === cols - 1) && (j === 0 || j === rows - 1)) continue
          let x = i - (cols - 1) / 2,
            y = j - (rows - 1) / 2
          if (level === 0 && !z) {
            x *= 4.1
            y *= 3.1
          }
          tiles.push({ id: tiles.length, x, y, z })
        }
    })
    // 只要上方任意一张牌仍然与它重叠，这张牌就不可点。
    for (const a of tiles)
      a.above = tiles
        .filter((b) => b.z > a.z && Math.abs(b.x - a.x) < 0.96 && Math.abs(b.y - a.y) < 0.96)
        .map((b) => b.id)
    return tiles
  }
  const open = (tiles, gone) =>
    tiles.filter((t) => !gone.has(t.id) && t.above.every((id) => gone.has(id)))
  const count = (row, k) => row.filter((v) => v === k).length
  function insert(row, k) {
    const next = row.slice(),
      i = next.lastIndexOf(k)
    next.splice(i < 0 ? next.length : i + 1, 0, k)
    // 先消除，后判满。最后一个格子也可以凑成三张。
    return count(next, k) === 3 ? next.filter((v) => v !== k) : next
  }
  // 先走出一条合法路径，再沿路径写入图案。三种槽位共用同一副牌。
  function deal(level, seed) {
    const rng = random(seed),
      tiles = layout(level),
      gone = new Set(),
      route = []
    const n = levels[level].types,
      bag = []
    while (bag.length < tiles.length / 3)
      bag.push(
        ...mix(
          Array.from({ length: n }, (_, i) => i),
          rng,
        ),
      )
    const groups = mix(bag.slice(0, tiles.length / 3), rng)
    const left = Array(n).fill(0)
    for (const k of groups) left[k] += 3
    let row = []
    while (gone.size < tiles.length) {
      const list = open(tiles, gone),
        t = list[Math.floor(rng() * list.length)]
      // 路径中最多暂存四张。如果已到四张而没有对子，下一张就无法安全消除。
      let choices = left
        .map((_, k) => k)
        .filter(
          (k) =>
            left[k] > 0 &&
            (row.length < 3 ||
              count(row, k) === 2 ||
              (row.length === 3 && (row.includes(k) || row.some((v) => count(row, v) === 2)))),
        )
      const k = choices[Math.floor(rng() * choices.length)]
      t.kind = k
      left[k]--
      row = insert(row, k)
      gone.add(t.id)
      route.push(t.id)
    }
    return { tiles, route }
  }
  // 洗牌不动收集槽，优先在可取位置配好已有的对子及单张。
  function reshuffle(tiles, gone, row, seed) {
    const rng = random(seed),
      used = new Set(gone),
      pool = tiles.filter((t) => !gone.has(t.id)).map((t) => t.kind)
    const seq = []
    for (const k of [...new Set(row)].sort((a, b) => count(row, b) - count(row, a))) {
      for (let i = count(row, k); i < 3; i++) {
        seq.push(k)
        pool.splice(pool.indexOf(k), 1)
      }
    }
    mix(pool, rng)
    for (const k of seq.concat(pool)) {
      const options = open(tiles, used),
        t = options[Math.floor(rng() * options.length)]
      t.kind = k
      used.add(t.id)
    }
  }
  // 只根据可见牌提出建议，不偷看底牌。相同得分时随机选择。
  function advise(options, row, rng) {
    let best = -1,
      pick
    const visible = Array(9).fill(0)
    for (const t of options) visible[t.kind]++
    for (const t of options) {
      const held = count(row, t.kind)
      const score =
        (held + visible[t.kind] >= 3 ? 10 : 0) + held * 3 + Number(visible[t.kind] > 1) + rng()
      if (score > best) {
        best = score
        pick = t
      }
    }
    return pick
  }
  // 同一牌局以不同平局顺序重复，记录峰值即可一次比较多个容量。
  function compare(tiles, seed, tries = 100) {
    return [false, true].map((smart) => {
      const wins = [0, 0, 0]
      for (let i = 0; i < tries; i++) {
        const rng = random(seed + i * 7937),
          gone = new Set()
        let row = [],
          peak = 0
        while (gone.size < tiles.length) {
          const list = open(tiles, gone)
          const t = smart ? advise(list, row, rng) : list[Math.floor(rng() * list.length)]
          gone.add(t.id)
          row = insert(row, t.kind)
          peak = Math.max(peak, row.length)
          if (peak >= 8) break
        }
        ;[5, 6, 7].forEach((cap, j) => {
          if (peak < cap) wins[j]++
        })
      }
      return wins
    })
  }
  return { levels, deal, open, insert, advise, reshuffle, random, compare }
})()
if (typeof module !== 'undefined') module.exports = Sea
