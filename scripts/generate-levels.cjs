// 离线选关。版面代码为列数、行数、可选的削角/挖心标记。
const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '..')
const out = path.join(root, 'minigame')
const base = fs
  .readFileSync(path.join(root, 'web', 'engine.js'), 'utf8')
  .replace(/  const levels = [\s\S]*?  \/\/ 固定种子/, '  const levels = require("./levels.js")\n  // 固定种子')
  .replace(
    'let x = i',
    `if(cut===2 && Math.abs(i-(cols-1)/2)<1 && Math.abs(j-(rows-1)/2)<1) continue
          let x = i`,
  )
  .replace('if (cut &&', 'if (cut===1 &&')

fs.writeFileSync(path.join(out, 'engine.js'), base)
const names =
  '浅水湾 贝壳滩 椰林湾 小帆岛 风铃岬 晴浪港 珊瑚礁 海星池 水母湾 海葵园 蓝鲸湾 日光屿 玻璃海 月牙礁 浮光岛 珍珠港 银沙湾 小鱼湾 潮汐桥 落日礁 飞鸟岛 星砂滩 漩涡湾 翡翠港 海螺岛 漂流湾 星光岬 晨雾港 极光海 灯塔岛'.split(
    ' ',
  )
const levels = []
fs.writeFileSync(path.join(out, 'levels.js'), 'module.exports=[]')
const S = require(path.join(out, 'engine.js'))
const patterns = [
  '65', '651', '652', '64', '641', '642', '55', '551', '552', '54', '541', '542',
  '45', '44', '441', '442', '53', '43', '35', '34', '42', '33', '32', '31', '22', '21',
]
const layer = (s) => s.split('').map(Number)
const area = (s) =>
  +s[0] * +s[1] - (s[2] === '1' ? 4 : s[2] === '2' ? (2 - (s[0] % 2)) * (2 - (s[1] % 2)) : 0)
let rng = S.random(777)
function pick(a) {
  return a[Math.floor(rng() * a.length)]
}
const used = new Set()

// 高挑战难度梯度：牌数 42 -> 114，图案 7 -> 9 种，层数 4 -> 8 层
const totals = [
  42, 48, 54, 60, 63, 66, 69, 72, 75, 78,
  81, 84, 84, 87, 87, 90, 90, 93, 93, 96,
  99, 99, 102, 102, 105, 105, 108, 108, 111, 114,
]
const typeCurve = [
  7, 8, 8, 8, 9, 9, 9, 9, 9, 9,
  9, 9, 9, 9, 9, 9, 9, 9, 9, 9,
  9, 9, 9, 9, 9, 9, 9, 9, 9, 9,
]
const layerCounts = [
  4, 4, 5, 5, 5, 5, 5, 6, 6, 6,
  6, 6, 6, 6, 7, 7, 7, 7, 7, 7,
  7, 7, 7, 8, 8, 8, 8, 8, 8, 8,
]
const targetWins = [
  66, 56, 48, 42, 36, 32, 29, 26, 24, 22,
  20, 18, 17, 15, 14, 13, 12, 11, 10, 9,
  8, 8, 7, 6, 6, 5, 5, 4, 4, 3,
]

for (let i = 0; i < 30; i++) {
  const name = names[i],
    types = typeCurve[i],
    total = totals[i],
    z = layerCounts[i],
    target = targetWins[i]
  let best = null
  for (let j = 0; j < 24000; j++) {
    let layout = Array.from({ length: z }, () => pick(patterns)).sort((a, b) => area(b) - area(a))
    if (
      layout.reduce((a, v) => a + area(v), 0) !== total ||
      used.has(layout.join()) ||
      new Set(layout).size < Math.min(z, 5)
    )
      continue
    if (
      !layout[0].startsWith('6') ||
      area(layout[z - 1]) < 2 ||
      layout.slice(1).some((v, k) => v[0] % 2 === layout[k][0] % 2 && v[1] % 2 === layout[k][1] % 2)
    )
      continue
    const seed = 2000 * (i + 1) + j
    const l = { name, types, layers: layout.map(layer), seed }
    S.levels[i] = l
    const { tiles } = S.deal(i, seed)
    if (tiles.length !== total) throw new Error(layout)
    const n = S.open(tiles, new Set()).length
    const maxOpen = i < 3 ? 13 : i < 10 ? 11 : 9
    if (n > maxOpen || n < 2) continue
    const wins = S.compare(tiles, seed, 25)[1][2] * 4
    const targetOpen = Math.max(3, 11 - i * 0.28)
    const cost = Math.abs(wins - target) + Math.abs(n - targetOpen) * 0.9
    if (!best || cost < best.cost) best = { l, cost, n, layout, wins }
    if (cost < 3.5) break
  }
  if (!best) throw new Error('no layout ' + i)
  used.add(best.layout.join())
  levels.push(best.l)
  S.levels[i] = best.l
  console.log(
    i + 1,
    name,
    total,
    types + '种',
    z + '层',
    '亮' + best.n,
    S.compare(S.deal(i, best.l.seed).tiles, best.l.seed)[1].join('/'),
  )
}
fs.writeFileSync(
  path.join(out, 'levels.js'),
  '// 对应关卡从底层到顶层，每层为 [列, 行, 可选形状]。1 削角，2 挖心。\nmodule.exports = ' +
    JSON.stringify(levels, null, 2),
)
