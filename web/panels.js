// 操作面板与实验室。结算后保留盘面，直到玩家选择下一步。
function panel(title, body, iconId) {
  $('#close').hidden = done()
  $('article').innerHTML =
    (iconId == null ? '' : sprite(iconId)) + '<h2 id="title">' + title + '</h2>' + body
  dialog.showModal()
  dialog.scrollTop = 0
}
dialog.oncancel = (e) => {
  if (done()) e.preventDefault()
}
dialog.onclick = (e) => {
  if (e.target === dialog && !done()) {
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dialog.close()
  }
}
const action = (id, label, primary = false) =>
  '<button id="' + id + '" class="' + (primary ? 'primary' : '') + '">' + label + '</button>'
function retry() {
  start(game.level, game.cap, game.seed, game.coach)
}
function nextSeed() {
  return 1 + Math.floor(Math.random() * 999999)
}
function result() {
  const last = game.level === 2
  panel(
    won() ? (last ? '灯塔岛通关！' : '拾贝成功！') : '收集槽满了',
    '<p>' +
      levelName(game.level) +
      ' · 已消除 ' +
      matched() +
      ' / ' +
      total() +
      ' 组</p>' +
      '<p>最多占用 ' +
      game.peak +
      ' 格　使用提示 ' +
      game.hints +
      ' 次</p>' +
      (won()
        ? action('next', last ? '新一轮 · 浅水湾' : '下一关 · ' + levelName(game.level + 1), true)
        : (game.undo && game.prev ? action('saveMe', '撤回一步，继续玩', true) : '') +
          '<p>试试先凑齐一组，再拿新图案。</p>') +
      action('retry', '重玩同一局', !won() && !game.undo) +
      action('experiment', '进入实验室'),
    won() ? 1 : 5,
  )
  if (won())
    $('#next').onclick = () =>
      start(last ? 0 : game.level + 1, game.cap, last ? nextSeed() : defaultSeeds[game.level + 1])
  if ($('#saveMe')) $('#saveMe').onclick = undo
  $('#retry').onclick = retry
  $('#experiment').onclick = lab
}
$('#reset').onclick = () => {
  if (locked) return
  panel(
    '重新开始？',
    '<p>当前关会重新计数，撤回和洗牌各恢复一次。</p>' +
      action('retry', '重玩同一局', true) +
      action('fresh', '换一副牌'),
    4,
  )
  $('#retry').onclick = retry
  $('#fresh').onclick = () => start(game.level, game.cap, nextSeed())
}
$('#help').onclick = () => {
  if (locked) return
  panel(
    '怎么玩？',
    '<div class="demo">' +
      sprite(0).repeat(3) +
      '<b>＝ 消除 1 组</b></div>' +
      '<div class="notes"><p>① 点亮色的牌放进收集槽。移走上面的牌，被盖住的暗牌就会亮起。</p>' +
      '<p>② 相同图案会自动排在一起，凑齐三个就消除。清空全部牌就过关。</p>' +
      '<p>③ 这局有 <b>' +
      game.cap +
      ' 个槽位</b>。最后一格能凑齐三张就安全，否则就会满槽。</p>' +
      '<p>每局可撤回一次、洗牌一次。洗牌只换场上的图案，不能撤回洗牌前的操作。提示不限次，只看亮牌，不保证通关。</p>' +
      '<p>想看一条通关路线？在实验室选「跟着解法练习」。</p></div>' +
      action('ok', '知道了', true),
  )
  $('#ok').onclick = () => dialog.close()
}
function lab() {
  if (locked) return
  const finished = done()
  let l = game.level,
    cap = game.cap
  const cache = {}
  function draw() {
    const seed = l === game.level ? game.seed : defaultSeeds[l]
    const { tiles: sample } = Sea.deal(l, seed)
    const results = (cache[l] ||= Sea.compare(sample, seed))
    const buttons = (arr, selected, key) =>
      '<div class="pick">' +
      arr
        .map(
          (v, i) =>
            '<button data-' +
            key +
            '="' +
            i +
            '" class="' +
            (selected === i ? 'on' : '') +
            '">' +
            v +
            '</button>',
        )
        .join('') +
      '</div>'
    const table = [
      ['拾牌策略', '5 格', '6 格', '7 格'],
      ['随机点选', ...results[0]],
      ['优先凑三', ...results[1]],
    ]
      .map((row, i) => {
        const td = i ? 'td' : 'th'
        return (
          '<tr>' +
          row
            .map(
              (v, j) =>
                '<' + td + ' class="' + (j === cap - 4 ? 'on' : '') + '">' + v + '</' + td + '>',
            )
            .join('') +
          '</tr>'
        )
      })
      .join('')
    panel(
      '拾贝实验室',
      '<h3>关卡</h3>' +
        buttons(
          Sea.levels.map((x) => x.name),
          l,
          'level',
        ) +
        '<small>' +
        sample.length +
        ' 张牌　' +
        Sea.levels[l].types +
        ' 种图案　' +
        Sea.levels[l].layers.length +
        ' 层　牌局 #' +
        seed +
        '</small>' +
        '<h3>收集槽容量</h3>' +
        buttons(['5 格', '6 格', '7 格'], cap - 5, 'cap') +
        '<h3>同一副牌模拟 100 次，能赢几次？</h3><table>' +
        table +
        '</table>' +
        '<small>使用本局初始牌阵，不使用道具。优先凑三只看亮牌和收集槽，同分时随机选。表中是程序模拟的通关次数，不代表真人胜率。</small>' +
        action('play', '按此设置重新开局', true) +
        action('teach', '跟着解法练习') +
        '<small>跟练会从头逐步标出一条可通关路线。点其他牌即可退出引导。开始新局会替换原进度。</small>' +
        (finished ? action('back', '返回结算') : ''),
    )
    document.querySelectorAll('[data-level]').forEach(
      (b) =>
        (b.onclick = () => {
          l = +b.dataset.level
          draw()
        }),
    )
    document.querySelectorAll('[data-cap]').forEach(
      (b) =>
        (b.onclick = () => {
          cap = 5 + Number(b.dataset.cap)
          draw()
        }),
    )
    $('#play').onclick = () => start(l, cap, seed)
    $('#teach').onclick = () => start(l, cap, seed, true)
    if (finished) $('#back').onclick = result
  }
  draw()
}
$('#lab').onclick = lab
const snapshot = read('save')
if (snapshot) start(snapshot.level, snapshot.cap, snapshot.seed, snapshot.coach, snapshot)
else start()
