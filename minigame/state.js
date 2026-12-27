// 纯状态机。所有进度只保存在本地，换关前由界面明确提示。
const S = require('./engine.js')
function makeGame(storage) {
  const key = 'otter30-v1'
  let pack
  try {
    pack = storage.read(key)
  } catch (_) {}
  if (!pack || !Array.isArray(pack.stars) || pack.stars.length !== 30)
    pack = { stars: Array(30).fill(0), muted: false }
  let game, tiles, route, gone
  function save() {
    pack.run = { ...game, removed: Array.from(gone), kinds: tiles.map((t) => t.kind) }
    try {
      storage.write(key, pack)
    } catch (_) {
      return false
    }
    return true
  }
  function validResume(r, tileCount, types) {
    return !!(
      r &&
      Array.isArray(r.kinds) &&
      r.kinds.length === tileCount &&
      r.kinds.every((k) => Number.isInteger(k) && k >= 0 && k < types) &&
      Array.isArray(r.removed) &&
      r.removed.every((id) => Number.isInteger(id) && id >= 0 && id < tileCount) &&
      Array.isArray(r.row) &&
      r.row.every((k) => Number.isInteger(k) && k >= 0 && k < types)
    )
  }
  function start(l, cap = 7, coach = false, seed = S.levels[l].seed, resume = null) {
    let d = S.deal(l, seed)
    if (resume && !validResume(resume, d.tiles.length, S.levels[l].types)) {
      resume = null
      seed = S.levels[l].seed
      d = S.deal(l, seed)
    }
    tiles = d.tiles
    route = d.route
    game = resume || {
      l,
      seed,
      cap,
      coach,
      row: [],
      undo: 1,
      mix: 1,
      prev: null,
      peak: 0,
      hints: 0,
      trained: coach,
    }
    gone = new Set(resume ? resume.removed : [])
    if (resume) tiles.forEach((t) => (t.kind = resume.kinds[t.id]))
    save()
  }
  const open = () => S.open(tiles, gone)
  const won = () => gone.size === tiles.length
  const lost = () => game.row.length >= game.cap
  const done = () => won() || lost()
  const groups = () => (gone.size - game.row.length) / 3
  const score = () => (game.trained ? 1 : !game.hints && game.undo && game.mix ? 3 : 2)
  function take(id) {
    if (done() || !open().some((t) => t.id === id)) return false
    game.prev = { id, row: game.row, coach: game.coach }
    if (route[gone.size] !== id) game.coach = false
    gone.add(id)
    game.row = S.insert(game.row, tiles[id].kind)
    game.peak = Math.max(game.peak, game.row.length)
    if (won()) pack.stars[game.l] = Math.max(pack.stars[game.l], score())
    save()
    return true
  }
  function undo() {
    if (!game.undo || !game.prev || won()) return false
    gone.delete(game.prev.id)
    game.row = game.prev.row
    game.coach = game.prev.coach
    game.prev = null
    game.undo = 0
    save()
    return true
  }
  function mix() {
    if (!game.mix || done()) return false
    S.reshuffle(tiles, gone, game.row, game.seed + gone.size + 107)
    game.mix = 0
    game.prev = null
    game.coach = false
    save()
    return true
  }
  function suggest() {
    if (done()) return -1
    if (game.coach) return route[gone.size]
    const t = S.advise(open(), game.row, S.random(game.seed + gone.size))
    if (S.insert(game.row, t.kind).length >= game.cap) return -1
    game.hints++
    save()
    return t.id
  }
  const r = pack.run
  try {
    if (
      r &&
      S.levels[r.l] &&
      Array.isArray(r.removed) &&
      Array.isArray(r.row) &&
      [5, 6, 7].includes(r.cap)
    )
      start(r.l, r.cap, r.coach, r.seed, r)
    else start(0)
  } catch (_) {
    start(0)
  }
  return {
    get game() {
      return game
    },
    get tiles() {
      return tiles
    },
    get gone() {
      return gone
    },
    get route() {
      return route
    },
    pack,
    start,
    save,
    open,
    won,
    lost,
    done,
    groups,
    score,
    take,
    undo,
    mix,
    suggest,
  }
}
module.exports = makeGame
