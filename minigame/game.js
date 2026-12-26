// 微信主画布和触摸事件。无网络请求，进度只写设备存储。
const S = require('./engine.js')
const createState = require('./state.js')
const { drawScene, getTheme } = require('./scene.js')
const createAudio = require('./audio.js')
const st = createState({
  read: (k) => wx.getStorageSync(k),
  write: (k, v) => wx.setStorageSync(k, v),
})
const audio = createAudio(() => wx.createWebAudioContext())
audio.setMuted(st.pack.muted)
audio.setMood(getTheme(st.game.l).mood)
const surface = wx.createCanvas(),
  c = surface.getContext('2d')
const shell = wx.createImage(),
  bg = wx.createImage()
const names = ['扇贝', '海星', '海龟', '螃蟹', '鲸鱼', '章鱼', '小丑鱼', '漂流瓶', '珍珠']
let width,
  height,
  dpr,
  scale,
  left,
  top,
  ready = 0,
  hits = [],
  modal = st.done() ? 'result' : '',
  mark = -1,
  notice = '',
  timer,
  fx = null,
  cap = 7,
  sim = null
function resize() {
  const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
  width = info.windowWidth
  height = info.windowHeight
  dpr = Math.min(3, info.pixelRatio || 1)
  const inset = info.safeArea || { top: 0, bottom: height }
  let header = inset.top || 0
  try {
    const menu = wx.getMenuButtonBoundingClientRect()
    if (menu.bottom > 0 && menu.bottom < height / 4) header = Math.max(header, menu.bottom + 4)
  } catch (_) {}
  const room = Math.min(height, inset.bottom || height) - header
  scale = Math.min(width / 390, room / 744)
  left = (width - 390 * scale) / 2
  top = header + (room - 744 * scale) / 2
  surface.width = Math.round(width * dpr)
  surface.height = Math.round(height * dpr)
  draw()
}
function sound(kind, pos) {
  audio.sfx(kind, pos)
}
const ink = '#144d78'
function box(x, y, w, h, r, fill, stroke = '', size = 1.6) {
  r = Math.min(w / 2, h / 2, r)
  c.beginPath()
  c.moveTo(x + r, y)
  c.arcTo(x + w, y, x + w, y + h, r)
  c.arcTo(x + w, y + h, x, y + h, r)
  c.arcTo(x, y + h, x, y, r)
  c.arcTo(x, y, x + w, y, r)
  c.closePath()
  c.fillStyle = fill
  c.fill()
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = size
    c.stroke()
  }
}
function fade(y, h, a, b) {
  const g = c.createLinearGradient(0, y, 0, y + h)
  g.addColorStop(0, a)
  g.addColorStop(1, b)
  return g
}
function text(str, x, y, size, color = ink, edge = '', align = 'center', bold = true) {
  c.textAlign = align
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  c.font = (bold ? 'bold ' : '') + size + 'px "PingFang SC","Microsoft YaHei",sans-serif'
  if (edge) {
    c.strokeStyle = edge
    c.lineWidth = Math.max(2, size * 0.16)
    c.strokeText(str, x, y)
  }
  c.fillStyle = color
  c.fillText(str, x, y)
}
function sprite(k, x, y, w) {
  const sx = [11, 419, 829][k % 3],
    sy = [14, 405, 823][Math.floor(k / 3)]
  c.drawImage(shell, sx, sy, 407, 406, x - w / 2, y - w / 2, w, w)
}
function star(x, y, r, lit) {
  c.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i * 0.2 - 0.5) * Math.PI,
      d = i % 2 ? r * 0.5 : r
    c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d)
  }
  c.closePath()
  c.fillStyle = lit ? '#ffc431' : '#c3d6d8'
  c.fill()
  c.lineWidth = 1
  c.strokeStyle = lit ? '#dd871d' : '#afc3cb'
  c.stroke()
}
function hit(x, y, w, h, fn) {
  if (fn) hits.push({ x, y, w, h, fn })
}
const colors = [
  ['#ffffff', '#d7f4ff', '#76c6ee', '#1d699b', ink],
  ['#fff08c', '#ffb22c', '#ee8422', '#af561e', '#803f12'],
  ['#93edfd', '#27adf2', '#1083d0', '#125c99', '#fff'],
  ['#a8ee79', '#40c88e', '#129866', '#166747', '#fff'],
  ['#f6f4e9', '#e3e1d4', '#c6c8c2', '#849596', '#738489'],
]
function button(label, x, y, w, h, fn, p = 0, size = 15) {
  const [a, b, d, e, f] = colors[fn ? p : 4],
    r = Math.min(15, h / 2)
  box(x, y + 3, w, h, r, d, e)
  box(x, y, w, h, r, fade(y, h, a, b), e)
  text(label, x + w / 2, y + h / 2 + 1, size, f, p === 2 || p === 3 ? e : '')
  hit(x, y, w, h + 3, fn)
}
function card(k, x, y, w, blocked, glow) {
  const r = w * 0.19
  if (glow) box(x - 3, y - 4, w + 6, w + 8, r + 3, '#ffdf34', '#fffda4', 3)
  box(x, y + 4, w, w - 4, r, '#eda955', '#894326', 1.4)
  box(x, y, w, w - 4, r, fade(y, w, '#fffff9', '#fff1ba'), '#92502b', 1.25)
  sprite(k, x + w / 2, y + w * 0.46, w * 0.82)
  if (blocked) box(x - 0.8, y - 0.5, w + 1.6, w + 1, r, 'rgba(31,55,85,0.53)')
}
function tell(s) {
  clearTimeout(timer)
  notice = s
  timer = setTimeout(() => {
    notice = ''
    draw()
  }, 1550)
}
function close() {
  modal = st.done() ? 'result' : ''
  draw()
}
function start(l, slots = 7, guide = false, seed = S.levels[l].seed) {
  st.start(l, slots, guide, seed)
  audio.setMood(getTheme(l).mood)
  modal = ''
  notice = ''
  mark = -1
  fx = null
  draw()
}
function lab() {
  const g = st.game
  cap = g.cap
  sim = S.compare(S.deal(g.l, g.seed).tiles, g.seed)
  modal = 'lab'
  draw()
}
function undo() {
  if (st.undo()) {
    mark = -1
    modal = ''
    tell('已撤回上一步')
    sound('undo')
    draw()
  }
}
function take(t, x, y) {
  const g = st.game,
    old = g.row,
    pos = old.includes(t.kind) ? old.lastIndexOf(t.kind) + 1 : old.length
  if (!st.take(t.id)) return
  const triple = g.row.length < old.length
  mark = -1
  notice = ''
  if (triple) tell(names[t.kind] + ' × 3   消除成功！')
  sound(triple ? 'match' : 'pick', pos)
  fx = { x, y, k: t.kind, old, slot: 195 + (pos - (g.cap - 1) / 2) * 48, t0: Date.now(), triple }
  animate()
}
function animate() {
  if (!fx) return
  if (Date.now() - fx.t0 > 175) {
    fx = null
    if (st.done()) {
      modal = 'result'
      sound(st.won() ? 'win' : 'lose')
    }
  }
  draw()
  if (fx) requestAnimationFrame(animate)
}
function board() {
  const g = st.game,
    l = S.levels[g.l]
  sprite(1, 28, 30, 36)
  text('海獭', 70, 30, 23, '#fff', ink)
  text('拾贝', 117, 30, 23, '#ffef81', ink)
  button('选关', 162, 13, 67, 32, () => {
    modal = 'map'
    draw()
  })
  button('重开', 237, 13, 63, 32, () => {
    modal = 'reset'
    draw()
  })
  button('玩法', 308, 13, 66, 32, () => {
    modal = 'help'
    draw()
  })
  text('第 ' + (g.l + 1) + ' 关 · ' + l.name, 195, 86, 25, 'white', ink)
  box(85, 114, 220, 23, 12, '#1c709b', '#fffdda', 2.4)
  const value = (st.groups() * 3) / st.tiles.length
  if (value > 0) box(86, 115, 218 * value, 21, 11, fade(115, 21, '#ffef7e', '#ffa825'))
  sprite(0, 85, 125, 37)
  text(st.groups() + ' / ' + st.tiles.length / 3 + ' 组', 197, 126, 14, 'white', ink)
  const legal = new Set(st.open().map((t) => t.id))
  for (const t of st.tiles) {
    if (st.gone.has(t.id)) continue
    const x = 195 + t.x * 60 - 28.5,
      y = 333 + t.y * 60 - 28.5
    const active = legal.has(t.id)
    card(
      t.kind,
      x,
      y,
      57,
      !active,
      active && (g.coach ? st.route[st.gone.size] === t.id : mark === t.id),
    )
    if (active) hit(x - 1, y - 1, 59, 59, () => take(t, x, y))
  }
  const free = g.cap - g.row.length
  const message =
    notice ||
    (g.coach
      ? '跟练中 · 依次点击发光的牌'
      : free === 1
        ? '最后一格！请优先凑齐三张'
        : free === 2
          ? '还剩两格，优先消掉已有的对子'
          : '点击亮牌，集齐 3 个相同图案消除')
  const bw = Math.max(208, Math.min(368, message.length * 14 + 40))
  box(195 - bw / 2, 506, bw, 30, 15, 'rgba(4,85,117,.83)')
  text(message, 195, 522, 14, '#fff')
  const w = g.cap * 48 + 17
  box(195 - w / 2, 557, w, 65, 14, '#db8440', '#8d4421', 2)
  box(195 - w / 2, 552, w, 65, 14, fade(552, 65, '#ffe699', '#ffb54c'), '#924725', 2)
  const row = fx ? fx.old : g.row
  for (let i = 0; i < g.cap; i++) {
    const x = 195 + (i - (g.cap - 1) / 2) * 48 - 22
    box(
      x,
      562,
      44,
      45,
      8,
      fade(562, 45, '#ac5b2d', '#de9549'),
      !fx && free === 1 && i === g.cap - 1 ? '#fffccb' : '#a4552b',
      2,
    )
    if (i < row.length) card(row[i], x, 561, 44, false, false)
  }
  button('撤回 ' + g.undo, 30, 646, 102, 43, g.prev && g.undo ? undo : null, 2, 17)
  button(
    '提 示',
    144,
    646,
    102,
    43,
    () => {
      mark = st.suggest()
      sound('tip')
      tell(mark < 0 ? '这步会满槽，请尝试撤回或重开' : '试试这张' + names[st.tiles[mark].kind])
      draw()
    },
    1,
    17,
  )
  button(
    '洗牌 ' + g.mix,
    258,
    646,
    102,
    43,
    g.mix
      ? () => {
          st.mix()
          mark = -1
          sound('shuffle')
          tell('已洗牌，收集槽保持不变')
          draw()
        }
      : null,
    3,
    17,
  )
  button(
    st.pack.muted ? '音效关' : '音效开',
    96,
    705,
    84,
    28,
    () => {
      st.pack.muted = !st.pack.muted
      st.save()
      audio.setMuted(st.pack.muted)
      sound('toggle')
      draw()
    },
    0,
    13,
  )
  button('实验室', 210, 705, 84, 28, lab, 0, 13)
  if (fx) {
    const p = Math.min(1, (Date.now() - fx.t0) / 175),
      x = fx.x + 28 + (fx.slot - fx.x - 28) * p,
      y = fx.y + 28 + (584 - fx.y - 28) * p - 34 * Math.sin(p * Math.PI)
    sprite(fx.k, x, y, 49 - 9 * p)
    if (fx.triple && p > 0.5)
      for (let n = 0; n < 6; n++)
        star(x + Math.cos(n * 1.047) * 34, y + Math.sin(n * 1.047) * 34, 6, true)
  }
}
function panel(title, h) {
  hits = []
  const y = (744 - h) / 2
  box(17, y + 6, 356, h, 24, '#e48941', '#85451f', 2)
  box(17, y, 356, h, 24, fade(y, h, '#fffff9', '#fff3cc'), '#a65a24', 2)
  text(title, 195, y + 36, 22)
  if (modal !== 'result') button('×', 323, y + 16, 34, 31, close, 0, 22)
  return y
}
let choice = st.game.l
function panels() {
  const g = st.game,
    l = S.levels[g.l]
  if (modal === 'map') {
    const y = panel('拾贝航线', 566)
    text(
      '已通关 ' +
        st.pack.stars.filter(Boolean).length +
        ' / 30     星星 ' +
        st.pack.stars.reduce((a, b) => a + b, 0) +
        ' / 90',
      195,
      y + 73,
      15,
    )
    for (let i = 0; i < 30; i++) {
      const x = 37 + (i % 5) * 64,
        b = y + 101 + Math.floor(i / 5) * 65
      button(
        '',
        x,
        b,
        56,
        53,
        () => {
          if (i === g.l && !st.done()) close()
          else {
            choice = i
            modal = 'choose'
            draw()
          }
        },
        i === g.l ? 1 : 0,
      )
      text(String(i + 1), x + 28, b + 18, 18)
      for (let s = 0; s < 3; s++) star(x + 14 + s * 14, b + 39, 6.2, st.pack.stars[i] > s)
    }
    text('点击关卡查看详情，所有关卡均可挑战', 195, y + 512, 14)
    text('现在位于第 ' + (g.l + 1) + ' 关 · ' + l.name, 195, y + 539, 14)
  } else if (modal === 'choose') {
    const a = S.levels[choice],
      y = panel('第 ' + (choice + 1) + ' 关 · ' + a.name, 293)
    text(
      S.deal(choice, a.seed).tiles.length +
        ' 张牌   ' +
        a.types +
        ' 种图案   ' +
        a.layers.length +
        ' 层',
      195,
      y + 83,
      16,
    )
    text('切换关卡会替换本局，已获星星保留', 195, y + 122, 14)
    button('开始挑战', 53, y + 158, 284, 42, () => start(choice), 1, 17)
    button('返回选关', 53, y + 220, 284, 40, () => {
      modal = 'map'
      draw()
    })
  } else if (modal === 'reset') {
    const y = panel('重新开始？', 278)
    text('重置本局道具和进度，保留通关记录', 195, y + 80, 14)
    button('重玩同一局', 54, y + 117, 282, 46, () => start(g.l, g.cap, g.coach, g.seed), 1, 17)
    button('换一副牌', 54, y + 190, 282, 46, () =>
      start(g.l, g.cap, false, 1 + Math.floor(Math.random() * 999999)),
    )
  } else if (modal === 'help') {
    const y = panel('拾贝指南', 490)
    for (let i = -1; i <= 1; i++) sprite(0, 195 + i * 62, y + 101, 53)
    const lines = [
      '取走亮牌，露出下方的图案。',
      '三个相同图案会自动消除，清空即可过关。',
      '最后一格凑齐三张仍能继续，否则满槽。',
      '每局可撤回、洗牌各一次，提示不限次。',
      '洗牌后不能撤回之前的操作。',
      '想看完整解法？打开下方的「实验室」。',
    ]
    lines.forEach((line, i) => text(line, 195, y + 159 + i * 32, 14))
    text('三星 · 不借助道具和提示通关', 195, y + 363, 15, '#a15817')
    text('二星 · 使用辅助通关　 一星 · 跟练通关', 195, y + 390, 14, '#a15817')
    button('开始拾贝', 55, y + 421, 280, 43, close, 1, 17)
  } else if (modal === 'lab') {
    const y = panel('拾贝实验室', 516)
    text(l.name + ' · 牌局 #' + g.seed, 195, y + 77, 15)
    text('同一副牌，模拟 100 次能赢几次？', 195, y + 119, 16)
    ;['槽位', '随机点选', '优先凑三'].forEach((s, i) => text(s, 92, y + 166 + i * 38, 14))
    for (let i = 0; i < 3; i++) {
      const x = 178 + i * 67
      button(
        i + 5 + ' 格',
        x - 27,
        y + 147,
        55,
        31,
        () => {
          cap = i + 5
          draw()
        },
        cap === i + 5 ? 1 : 0,
        14,
      )
      sim.forEach((r, j) => text(String(r[i]), x, y + 205 + j * 38, 16))
    }
    text('仅为程序模拟，未使用道具，不代表真人胜率。', 195, y + 283, 13)
    text('重新开局会覆盖当前进度，保留星星。', 195, y + 315, 14)
    button(
      '用 ' + cap + ' 格重新挑战',
      50,
      y + 347,
      290,
      44,
      () => start(g.l, cap, false, g.seed),
      1,
      17,
    )
    button('跟着解法练习', 50, y + 411, 290, 42, () => start(g.l, cap, true, g.seed))
    text('练习时点其他牌，可自由接着玩。', 195, y + 481, 13)
  } else if (modal === 'result') {
    const won = st.won(),
      all = st.pack.stars.every(Boolean),
      y = panel(won ? (all ? '三十关全部通关！' : '拾贝成功！') : '收集槽满了', 470)
    if (won)
      for (let i = 0; i < 3; i++) star(135 + i * 60, y + 104, i === 1 ? 30 : 25, st.score() > i)
    else sprite(5, 195, y + 102, 68)
    text(
      '第 ' +
        (g.l + 1) +
        ' 关 · ' +
        l.name +
        '    已消除 ' +
        st.groups() +
        ' / ' +
        st.tiles.length / 3 +
        ' 组',
      195,
      y + 167,
      15,
    )
    text('最多占用 ' + g.peak + ' 格　使用提示 ' + g.hints + ' 次', 195, y + 197, 14)
    const retry = () => start(g.l, g.cap, g.coach, g.seed)
    const map = () => {
      modal = 'map'
      draw()
    }
    if (won)
      button(
        g.l < 29 ? '下一关 · ' + S.levels[g.l + 1].name : '查看全部关卡',
        49,
        y + 229,
        292,
        43,
        g.l < 29 ? () => start(g.l + 1, g.cap) : map,
        1,
        17,
      )
    else
      button(
        g.undo && g.prev ? '撤回一步，继续玩' : '再试一次',
        49,
        y + 229,
        292,
        43,
        g.undo && g.prev ? undo : retry,
        1,
        17,
      )
    button(
      won || g.undo ? '重玩同一局' : '换一副牌',
      49,
      y + 289,
      292,
      41,
      won || g.undo
        ? retry
        : () => start(g.l, g.cap, false, 1 + Math.floor(Math.random() * 999999)),
    )
    button('跟练与实验室', 49, y + 345, 292, 40, lab)
    button(
      won && g.l === 29 ? '返回第一关' : '选择关卡',
      49,
      y + 401,
      292,
      40,
      won && g.l === 29 ? () => start(0) : map,
    )
  }
}
function draw() {
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.fillStyle = '#80e4ef'
  c.fillRect(0, 0, width, height)
  if (ready !== 2) {
    text(ready < 0 ? '素材加载失败，请重新打开' : '正在前往浅水湾…', width / 2, height / 2, 16)
    return
  }
  drawScene(c, st.game.l, width, height, bg)
  c.setTransform(dpr * scale, 0, 0, dpr * scale, left * dpr, top * dpr)
  hits = []
  board()
  if (modal) {
    c.fillStyle = 'rgba(7,49,82,0.52)'
    c.fillRect(-left / scale, -top / scale, width / scale, height / scale)
    panels()
  }
}
function touch(ev) {
  audio.unlock()
  if (fx || ready !== 2) return
  const p = ev.changedTouches[0],
    x = (p.clientX - left) / scale,
    y = (p.clientY - top) / scale
  for (let i = hits.length - 1; i >= 0; i--) {
    const a = hits[i]
    if (x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h) {
      a.fn()
      return
    }
  }
}
resize()
wx.onTouchEnd(touch)
wx.onWindowResize(resize)
wx.onHide(() => {
  st.save()
  audio.pause()
  if (fx) {
    fx = null
    if (st.done()) modal = 'result'
  }
})
wx.onShow(() => {
  audio.resume()
  resize()
})
for (const [img, file] of [
  [shell, 'treasures.png'],
  [bg, 'portrait.png'],
]) {
  img.onload = () => {
    ready++
    draw()
  }
  img.onerror = () => {
    ready = -10
    draw()
  }
  img.src = file
}
