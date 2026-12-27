// 界面层。Sea 的全部规则都在 engine.js 内，可独立运行。
const $ = (q) => document.querySelector(q)
const dialog = $('dialog')
const names = ['扇贝', '海星', '海龟', '螃蟹', '小鲸鱼', '章鱼', '小丑鱼', '漂流瓶', '珍珠']
const defaultSeeds = [13, 1, 53]
const paths = {
  sound:
    '<path d="M3 9v6h4l5 4V5L7 9z" fill="currentColor"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path d="M3 9v6h4l5 4V5L7 9z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
  reset: '<path d="M4 4v6h6M4 10a8.3 8.3 0 1 1 1.2 7"/>',
  help: '<path d="M7.5 8a4.6 4.6 0 1 1 7.4 3.6C13 13 12 13 12 15M12 19.5v.3" stroke-width="3.3"/>',
  lab: '<path d="M8 3h8M10 4v6L4 19q-1 2 2 2h12q3 0 2-2l-6-9V4M8 14q3 1 5 0t4 0"/>',
  undo: '<path d="M11 2 2 10l9 8v-5q8-1 10 7 3-13-10-13z" fill="white" stroke-width="1"/>',
  shuffle:
    '<path d="M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2q2 0 4-3m6-7q2-2 4-2h2m-3-3 3 3-3 3" stroke-width="3"/>',
  tip: '<path d="M9.5 17c0-3-4.5-4-4.5-9a7 7 0 0 1 14 0c0 5-4.5 6-4.5 9Z" fill="#fffbd6" stroke-width="1.8"/><path d="M10 21h4M10 7l2 3 2-3m-2 3v5" stroke="#b76513" stroke-width="1.8"/>',
}
const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none">' +
  paths[k] +
  '</svg>'
const sprite = (k) => '<i aria-hidden="true" class="sprite k' + k + '"></i>'
for (const k of ['reset', 'help', 'lab', 'undo', 'tip', 'shuffle']) {
  const label = { lab: '实验室', undo: '撤回', tip: '提示', shuffle: '洗牌' }[k]
  $('#' + k).innerHTML =
    icon(k) +
    (label ? '<span>' + label + '</span>' : '') +
    (['undo', 'shuffle'].includes(k) ? '<sup>1</sup>' : '')
}
for (let i = 0; i < 34; i++) {
  const star = document.createElement('i')
  star.className = 'spark'
  star.style.cssText =
    'top:' +
    (30 + Math.random() * 43) +
    '%;left:' +
    Math.random() * 99 +
    '%;animation-delay:-' +
    Math.random() * 4 +
    's'
  $('#sky').append(star)
}
const key = 'otter.v1'
function read(k) {
  try {
    return JSON.parse(localStorage.getItem(key + k))
  } catch {
    return null
  }
}
function save(k, v) {
  try {
    localStorage.setItem(key + k, JSON.stringify(v))
  } catch {}
}
let audio,
  bgmMaster,
  bgmBus,
  bgmStarted = false,
  bgmTimer,
  bgmStep = 0,
  bgmMood = 0,
  muted = !!read('mute')
const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12)
const bgmSongs = [
  {
    tempo: 320,
    melody: [
      76, 0, 79, 81, 79, 0, 76, 72, 74, 0, 79, 76, 74, 0, 0, 0,
      72, 0, 76, 79, 81, 0, 79, 76, 77, 0, 76, 74, 72, 0, 74, 0,
    ],
    chords: [
      [48, 55, 64],
      [43, 50, 59],
      [45, 52, 60],
      [41, 48, 57],
    ],
  },
  {
    tempo: 305,
    melody: [
      78, 0, 81, 83, 81, 0, 78, 74, 76, 0, 81, 78, 76, 0, 0, 0,
      74, 0, 78, 81, 83, 0, 81, 78, 79, 0, 78, 76, 74, 0, 76, 0,
    ],
    chords: [
      [50, 57, 66],
      [45, 52, 61],
      [47, 54, 62],
      [43, 50, 59],
    ],
  },
  {
    tempo: 380,
    melody: [
      71, 0, 74, 76, 79, 0, 76, 74, 72, 0, 76, 74, 71, 0, 0, 0,
      74, 0, 76, 79, 81, 0, 79, 76, 74, 0, 71, 74, 71, 0, 0, 0,
    ],
    chords: [
      [40, 47, 55],
      [48, 55, 64],
      [43, 50, 59],
      [50, 57, 66],
    ],
  },
]
function ensureAudio() {
  try {
    audio ||= new AudioContext()
    if (audio.state === 'suspended') audio.resume()
    if (!bgmMaster) {
      bgmMaster = audio.createGain()
      bgmMaster.gain.value = muted || document.hidden ? 0 : 1
      const comp = audio.createDynamicsCompressor()
      comp.threshold.value = -10
      comp.ratio.value = 4
      bgmMaster.connect(comp).connect(audio.destination)
      const filter = audio.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 2600
      bgmBus = audio.createGain()
      bgmBus.gain.value = 0.85
      bgmBus.connect(filter).connect(bgmMaster)
    }
    return true
  } catch {
    return false
  }
}
function syncBgmGain() {
  if (!bgmMaster || !audio) return
  const target = muted || document.hidden ? 0 : 1
  bgmMaster.gain.setTargetAtTime(target, audio.currentTime, 0.05)
}
function playTone(freq, dur, vol, type, dest = bgmBus) {
  if (!audio || !dest) return
  const now = audio.currentTime,
    o = audio.createOscillator(),
    g = audio.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, now)
  g.gain.setValueAtTime(0.0001, now)
  g.gain.linearRampToValueAtTime(vol, now + 0.018)
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur)
  o.connect(g).connect(dest)
  o.start(now)
  o.stop(now + dur + 0.03)
}
function bgmTick() {
  if (muted || document.hidden || !audio || !bgmBus) return
  const song = bgmSongs[bgmMood] || bgmSongs[0],
    pos = bgmStep % 32,
    bar = Math.floor(pos / 8),
    beat = pos % 8,
    chord = song.chords[bar % song.chords.length]
  if (beat === 0) {
    playTone(midiHz(chord[0]), 1.35, 0.11, 'sine')
    playTone(midiHz(chord[2]), 0.95, 0.065, 'triangle')
  } else if (beat === 2) {
    playTone(midiHz(chord[1]), 0.72, 0.07, 'sine')
  } else if (beat === 4) {
    playTone(midiHz(chord[2]), 0.78, 0.075, 'sine')
  } else if (beat === 6) {
    playTone(midiHz(chord[1]), 0.65, 0.06, 'sine')
  }
  const note = song.melody[pos]
  if (note > 0) {
    const f = midiHz(note),
      dur = song.melody[(pos + 1) % 32] === 0 ? 0.92 : 0.48
    playTone(f, dur, 0.16, 'triangle')
    playTone(f * 2, dur * 0.55, 0.038, 'sine')
  }
  bgmStep++
}
function scheduleBgm() {
  clearInterval(bgmTimer)
  const song = bgmSongs[bgmMood] || bgmSongs[0]
  bgmTimer = setInterval(bgmTick, song.tempo)
}
function startBgm() {
  if (bgmStarted || muted || document.hidden || !ensureAudio()) return
  bgmStarted = true
  bgmTick()
  scheduleBgm()
}
document.addEventListener('pointerdown', startBgm, { passive: true })
document.addEventListener('visibilitychange', syncBgmGain)
function soundIcon() {
  const b = $('#sound')
  b.innerHTML = icon(muted ? 'mute' : 'sound')
  b.title = muted ? '打开音效' : '关闭音效'
  b.setAttribute('aria-label', b.title)
}
function pop(freq = 440, d = 0.15) {
  if (muted) return
  try {
    startBgm()
    if (!ensureAudio()) return
    const o = audio.createOscillator(),
      g = audio.createGain(),
      now = audio.currentTime
    o.type = 'triangle'
    o.frequency.setValueAtTime(freq, now)
    o.frequency.exponentialRampToValueAtTime(freq * 1.55, now + d * 0.6)
    g.gain.setValueAtTime(0.0001, now)
    g.gain.exponentialRampToValueAtTime(0.2, now + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, now + d)
    o.connect(g).connect(bgmMaster)
    o.start()
    o.stop(now + d)
  } catch {}
}
$('#sound').onclick = () => {
  muted = !muted
  save('mute', muted)
  soundIcon()
  if (!muted) startBgm()
  syncBgmGain()
  pop()
}
soundIcon()

let game,
  tiles,
  gone,
  route,
  buttons,
  locked = false,
  notice
const won = () => gone.size === tiles.length
const lost = () => game.row.length >= game.cap
const done = () => won() || lost()
const levelName = (l) => Sea.levels[l].name
const total = () => tiles.length / 3
const matched = () => (gone.size - game.row.length) / 3
const persist = () => save('save', { ...game, gone: [...gone], kinds: tiles.map((t) => t.kind) })
function start(level = 0, cap = 7, seed = defaultSeeds[level], coach = false, resume = null) {
  dialog.close()
  if (!Sea.levels[level]) level = 0
  let deal = Sea.deal(level, seed)
  const types = Sea.levels[level].types
  const ok =
    resume &&
    Array.isArray(resume.kinds) &&
    resume.kinds.length === deal.tiles.length &&
    resume.kinds.every((k) => Number.isInteger(k) && k >= 0 && k < types) &&
    Array.isArray(resume.gone) &&
    resume.gone.every((id) => Number.isInteger(id) && id >= 0 && id < deal.tiles.length) &&
    Array.isArray(resume.row) &&
    resume.row.every((k) => Number.isInteger(k) && k >= 0 && k < types)
  if (resume && !ok) {
    resume = null
    seed = defaultSeeds[level]
    deal = Sea.deal(level, seed)
  }
  tiles = deal.tiles
  route = deal.route
  game = resume || {
    level,
    cap,
    seed,
    coach,
    row: [],
    undo: 1,
    shuffle: 1,
    prev: null,
    peak: 0,
    hints: 0,
  }
  gone = new Set(resume?.gone)
  if (resume) tiles.forEach((t) => (t.kind = resume.kinds[t.id]))
  buttons = tiles.map((t) => {
    const b = document.createElement('button')
    b.className = 'tile'
    b.dataset.id = t.id
    b.style.cssText = '--x0:' + t.x + ';--y0:' + t.y + ';z-index:' + (t.z + 1)
    b.onclick = () => take(t)
    return b
  })
  $('#board').replaceChildren(...buttons)
  document.body.dataset.theme = String(level)
  if (bgmMood !== level) {
    bgmMood = level
    bgmStep = 0
    if (bgmStarted) scheduleBgm()
  }
  $('#stage').innerHTML =
    '第 <b>' + (level + 1) + '</b> 关 <small>· ' + levelName(level) + '</small>'
  render()
  if (done()) result()
}
function explain(msg) {
  clearTimeout(notice)
  const space = game.cap - game.row.length
  const guide = game.coach
    ? '跟练中 · 点击发光的牌'
    : space === 1
      ? '最后一格！凑成三张才能继续'
      : space === 2
        ? '还剩两格，优先消掉已有的对子'
        : '点击亮牌，集齐 <b>3</b> 个相同图案消除'
  $('#guide').innerHTML = '<span>' + (msg || guide) + '</span>'
  if (msg) notice = setTimeout(() => explain(), 1750)
}
function render() {
  const playable = Sea.open(tiles, gone)
  tiles.forEach((t) => {
    const b = buttons[t.id]
    b.hidden = gone.has(t.id)
    b.disabled = !playable.includes(t)
    if (b.dataset.kind !== String(t.kind)) {
      b.dataset.kind = t.kind
      b.innerHTML = sprite(t.kind)
      b.setAttribute('aria-label', names[t.kind])
    }
    b.classList.toggle('mark', game.coach && t.id === route[gone.size])
  })
  $('#bar').style.width = (matched() / total()) * 100 + '%'
  $('#score').textContent = matched() + ' / ' + total()
  $('#tray').innerHTML = Array.from(
    { length: game.cap },
    (_, i) =>
      '<div class="slot">' +
      (i < game.row.length
        ? '<div class="piece" aria-label="' +
          names[game.row[i]] +
          '">' +
          sprite(game.row[i]) +
          '</div>'
        : '') +
      '</div>',
  ).join('')
  $('#tray').classList.toggle('danger', game.row.length === game.cap - 1)
  for (const k of ['undo', 'shuffle']) {
    $('#' + k).disabled = !game[k] || (k === 'undo' && !game.prev) || won()
    $('#' + k + ' sup').textContent = game[k]
  }
  explain()
  persist()
}
function burst(node) {
  const r = node.getBoundingClientRect()
  for (let i = 0; i < 15; i++) {
    const dot = document.createElement('div'),
      a = i * 2.4,
      d = r.width * (0.5 + Math.random())
    dot.style.cssText =
      'position:fixed;z-index:24;pointer-events:none;border-radius:50%;width:10px;height:10px;left:' +
      (r.x + r.width / 2) +
      'px;top:' +
      (r.y + r.height / 2) +
      'px;background:' +
      ['#ffd531', '#ff82a1', '#62fdf8', '#fff'][i % 4]
    document.body.append(dot)
    dot.animate(
      [
        { opacity: 1 },
        {
          transform: 'translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px) scale(.35)',
          opacity: 0,
        },
      ],
      { duration: 410, easing: 'ease-out' },
    ).onfinish = () => dot.remove()
  }
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
// 输入锁保证飞行动画期间，快速点击不会重复取牌或打开旧状态的弹窗。
async function take(t) {
  if (locked || done() || buttons[t.id].disabled || gone.has(t.id)) return
  locked = true
  const k = t.kind,
    prev = game.row,
    after = Sea.insert(prev, k),
    triple = after.length < prev.length
  const idx = prev.includes(k) ? prev.lastIndexOf(k) + 1 : prev.length
  const node = buttons[t.id],
    slot = $('#tray').children[idx]
  const a = node.getBoundingClientRect(),
    b = slot.getBoundingClientRect()
  game.prev = { id: t.id, row: prev, coach: game.coach }
  if (route[gone.size] !== t.id) game.coach = false
  gone.add(t.id)
  game.row = after
  game.peak = Math.max(game.peak, after.length)
  persist()
  pop(360 + idx * 45)
  node.classList.remove('mark')
  if (!reduced) {
    node.style.zIndex = 20
    await node.animate(
      [
        { transform: 'scale(1)' },
        {
          transform:
            'translate(' +
            (b.x - a.x + (b.width - a.width) / 2) +
            'px,' +
            (b.y - a.y + (b.height - a.height) / 2) +
            'px) scale(.8)',
        },
      ],
      { duration: 160, easing: 'ease-in' },
    ).finished
    node.style.zIndex = t.z + 1
  }
  if (triple) {
    pop(750, 0.26)
    if (!reduced) burst(slot)
  }
  render()
  if (triple && !won()) explain(names[k] + ' × 3　消除成功！')
  locked = false
  if (done()) result()
}
function undo() {
  if (locked || !game.undo || !game.prev || won()) return
  dialog.close()
  gone.delete(game.prev.id)
  game.row = game.prev.row
  game.coach = game.prev.coach
  game.prev = null
  game.undo = 0
  render()
  pop(280)
  explain('已撤回上一步')
}
$('#undo').onclick = undo
$('#shuffle').onclick = () => {
  if (locked || !game.shuffle || done()) return
  Sea.reshuffle(tiles, gone, game.row, game.seed + gone.size + 107)
  game.shuffle = 0
  game.prev = null
  game.coach = false
  render()
  pop(510)
  if (!reduced)
    for (const b of buttons)
      if (!b.hidden)
        b.animate([{ transform: 'scale(.4) rotate(20deg)' }, { transform: 'none' }], 260)
  explain('已洗牌，收集槽保持不变')
}
$('#tip').onclick = () => {
  if (locked || done()) return
  const list = Sea.open(tiles, gone)
  const t = game.coach
    ? tiles[route[gone.size]]
    : Sea.advise(list, game.row, Sea.random(game.seed + gone.size))
  if (Sea.insert(game.row, t.kind).length >= game.cap) {
    explain(game.shuffle ? '下一步会满槽，试试洗牌或撤回' : '下一步会满槽，请撤回或重试')
    return
  }
  game.hints++
  persist()
  buttons.forEach((b) => b.classList.remove('mark'))
  buttons[t.id].classList.add('mark')
  explain('试试这张' + names[t.kind])
  pop(620)
}
