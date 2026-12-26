// 纯 Web Audio 合成音效与背景音模块：轻柔海浪环境音 + 五声音阶治愈背景旋律 + 交互音效。
function createAudio(createCtx) {
  let ctx = null
  let muted = false
  let paused = false
  let started = false
  let mood = 'day'
  let master = null
  let bgmGain = null
  let timer = null
  let step = 0

  const SCALES = {
    day: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5],
    coral: [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66],
    sunset: [349.23, 392.0, 440.0, 523.25, 587.33, 698.46],
    twilight: [440.0, 523.25, 587.33, 659.25, 783.99, 880.0],
    night: [392.0, 440.0, 523.25, 587.33, 659.25, 783.99],
    aurora: [493.88, 587.33, 659.25, 739.99, 880.0, 987.77],
  }
  // 舒缓留白式旋律节奏（-1 为休止符）
  const PATTERN = [0, 2, 4, -1, 3, 2, 1, -1, 0, 3, 5, 4, 2, -1, 1, -1]

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended' && ctx.resume) ctx.resume()
      return true
    }
    try {
      ctx = createCtx()
      if (!ctx) return false
      master = ctx.createGain()
      master.gain.value = muted || paused ? 0 : 1
      master.connect(ctx.destination)
      bgmGain = ctx.createGain()
      bgmGain.gain.value = 0.85
      bgmGain.connect(master)
      return true
    } catch (_) {
      ctx = null
      return false
    }
  }

  function startWaves() {
    if (!ctx || !bgmGain || !ctx.createBuffer || !ctx.createBufferSource) return
    try {
      const rate = ctx.sampleRate || 44100
      const len = rate * 4
      const buf = ctx.createBuffer(1, len, rate)
      const data = buf.getChannelData(0)
      let last = 0
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1
        last = (last + 0.025 * white) / 1.025
        // 首尾淡入淡出确保循环无缝
        const edge = Math.min(1, i / (rate * 0.25), (len - i) / (rate * 0.25))
        data[i] = last * 2.2 * edge
      }
      const src = ctx.createBufferSource()
      src.buffer = buf
      src.loop = true

      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 380

      const waveGain = ctx.createGain()
      waveGain.gain.value = 0.045

      // 慢速海浪潮汐呼吸 LFO（约 7.7 秒一个浪涌周期）
      const lfo = ctx.createOscillator()
      const lfoDepth = ctx.createGain()
      lfo.frequency.value = 0.13
      lfoDepth.gain.value = 0.024
      lfo.connect(lfoDepth)
      lfoDepth.connect(waveGain.gain)

      src.connect(filter)
      filter.connect(waveGain)
      waveGain.connect(bgmGain)
      src.start()
      lfo.start()
    } catch (_) {}
  }

  function playNote(freq, dur, vol, type, delay = 0, dest = master) {
    if (!ctx || !dest) return
    try {
      const t = ctx.currentTime + delay
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = type || 'sine'
      osc.frequency.setValueAtTime(freq, t)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(vol, t + 0.025)
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
      osc.connect(g)
      g.connect(dest)
      osc.start(t)
      osc.stop(t + dur + 0.02)
    } catch (_) {}
  }

  function tick() {
    if (muted || paused || !ctx || !bgmGain) return
    const scale = SCALES[mood] || SCALES.day
    const idx = PATTERN[step++ % PATTERN.length]
    if (idx < 0) return
    const freq = scale[idx % scale.length]
    // 主音（柔和三角波）+ 低八度暖底音
    playNote(freq, 0.85, 0.022, 'triangle', 0, bgmGain)
    if (step % 4 === 1) playNote(freq / 2, 1.35, 0.016, 'sine', 0, bgmGain)
  }

  function startBgm() {
    if (started || muted || paused) return
    if (!ensure()) return
    started = true
    startWaves()
    tick()
    timer = setInterval(tick, 560)
  }

  function syncGain() {
    if (!master || !ctx) return
    try {
      const target = muted || paused ? 0 : 1
      master.gain.setTargetAtTime
        ? master.gain.setTargetAtTime(target, ctx.currentTime, 0.06)
        : (master.gain.value = target)
    } catch (_) {}
  }

  function unlock() {
    if (muted || paused) return
    if (!started) startBgm()
    else ensure()
  }

  function setMuted(v) {
    muted = !!v
    if (!muted && !paused && !started) startBgm()
    syncGain()
  }

  function setMood(m) {
    if (SCALES[m]) mood = m
  }

  function pause() {
    paused = true
    syncGain()
  }

  function resume() {
    paused = false
    if (!muted && started) ensure()
    syncGain()
  }

  function sfx(kind, pos = 0) {
    if (muted || paused) return
    unlock()
    if (!ctx) return
    if (kind === 'pick') {
      playNote(360 + pos * 48, 0.14, 0.06, 'sine')
    } else if (kind === 'match') {
      playNote(523.25, 0.18, 0.06, 'triangle', 0)
      playNote(659.25, 0.2, 0.06, 'triangle', 0.055)
      playNote(783.99, 0.26, 0.065, 'triangle', 0.11)
    } else if (kind === 'undo') {
      playNote(340, 0.12, 0.05, 'sine', 0)
      playNote(260, 0.16, 0.05, 'sine', 0.06)
    } else if (kind === 'shuffle') {
      ;[440, 523.25, 659.25].forEach((f, i) => playNote(f, 0.12, 0.045, 'triangle', i * 0.045))
    } else if (kind === 'tip') {
      playNote(660, 0.16, 0.05, 'sine', 0)
      playNote(880, 0.22, 0.045, 'sine', 0.07)
    } else if (kind === 'win') {
      ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
        playNote(f, 0.32, 0.065, 'triangle', i * 0.09),
      )
    } else if (kind === 'lose') {
      playNote(330, 0.22, 0.055, 'sine', 0)
      playNote(247, 0.34, 0.055, 'sine', 0.14)
    } else if (kind === 'toggle') {
      playNote(520, 0.14, 0.05, 'sine', 0)
    }
  }

  return { unlock, setMuted, setMood, pause, resume, sfx }
}

if (typeof module !== 'undefined') module.exports = createAudio
