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
  '65', '651', '64', '641', '55', '551', '54', '541', '45', '44', '441',
  '53', '43', '35', '34', '42', '32', '33', '31', '22', '21', '11',
  '652', '552', '542', '642', '442',
]
const layer = (s) => s.split('').map(Number)
const area = (s) =>
  +s[0] * +s[1] - (s[2] === '1' ? 4 : s[2] === '2' ? (2 - (s[0] % 2)) * (2 - (s[1] % 2)) : 0)
let rng = S.random(123)
function pick(a) {
  return a[Math.floor(rng() * a.length)]
}
const used = new Set()
for (let i = 0; i < 30; i++) {
  const name = names[i],
    types = [
      6, 6, 6, 6, 6, 7, 7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9,
    ][i]
  const total = [
    36, 36, 39, 39, 42, 42, 45, 45, 48, 48, 51, 51, 54, 54, 57, 57, 60, 60, 63, 63, 66, 66, 69, 69,
    72, 72, 75, 78, 81, 84,
  ][i]
  const z = i < 2 ? 3 : i < 9 ? 3 + (i % 2) : i < 18 ? 4 + (i % 3 === 0 ? 1 : 0) : i < 24 ? 5 : 5 + (i % 2)
  let best = null
  for (let j = 0; j < 12000; j++) {
    if (!i && j) break
    let layout = i
      ? Array.from({ length: z }, () => pick(patterns)).sort((a, b) => area(b) - area(a))
      : ['22', '651', '32']
    if (
      layout.reduce((a, v) => a + area(v), 0) !== total ||
      used.has(layout.join()) ||
      new Set(layout).size !== z
    )
      continue
    if (
      i &&
      (!layout[0].startsWith('6') ||
        area(layout[z - 1]) < 2 ||
        layout.slice(1).some((v, k) => v[0] % 2 === layout[k][0] % 2 && v[1] % 2 === layout[k][1] % 2))
    )
      continue
    const seed = i ? 1000 * (i + 1) + j : 303
    const l = { name, types, layers: layout.map(layer), seed }
    S.levels[i] = l
    const { tiles } = S.deal(i, seed)
    if (tiles.length !== total) throw new Error(layout)
    const n = S.open(tiles, new Set()).length
    if (i && (n > 18 || n < 2)) continue
    const target = 96 - i * 2.65
    const wins = S.compare(tiles, seed, 25)[1][2] * 4
    const cost = Math.abs(wins - target) + Math.abs(n - (16 - i * 0.43)) * 0.8
    if (!best || cost < best.cost) best = { l, cost, n, layout, wins }
    if (cost < 3) break
  }
  if (!best) throw new Error('no layout ' + i)
  used.add(best.layout.join())
  levels.push(best.l)
  S.levels[i] = best.l
  console.log(
    i + 1,
    name,
    total,
    best.layout.join(' '),
    best.n,
    S.compare(S.deal(i, best.l.seed).tiles, best.l.seed)[1].join('/'),
  )
}
fs.writeFileSync(
  path.join(out, 'levels.js'),
  '// 对应关卡从底层到顶层，每层为 [列, 行, 可选形状]。1 削角，2 挖心。\nmodule.exports = ' +
    JSON.stringify(levels, null, 2),
)
