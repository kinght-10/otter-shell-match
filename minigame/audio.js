// 纯 Web Audio 治愈系纯音乐旋律与交互音效模块（无白噪音，无外部音频文件）。
function createAudio(createCtx) {
  let ctx = null
  let muted = false
  let paused = false
  let started = false
  let mood = 'day'
  let master = null
  let bgmGain = null
  let sfxGain = null
  let timer = null
  let step = 0

  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12)

  // 三套 32 步（8 小节）完整纯音乐主题：主旋律（MIDI 音高，0 为休止）+ 4 和弦根音/三音/五音伴奏
  const SONGS = {
    day: {
      tempo: 320,
      // C 大调明亮海风小品：C -> G -> Am -> F -> C -> G -> F -> G
      melody: [
        76, 0, 79, 81, 79, 0, 76, 72,
        74, 0, 79, 76, 74, 0, 0, 0,
        72, 0, 76, 79, 81, 0, 79, 76,
        77, 0, 76, 74, 72, 0, 74, 0,
      ],
      chords: [
        [48, 55, 64],
        [43, 50, 59],
        [45, 52, 60],
        [41, 48, 57],
      ],
    },
    coral: {
      tempo: 305,
      // D 大调轻快珊瑚海小品：D -> A -> Bm -> G
      melody: [
        78, 0, 81, 83, 81, 0, 78, 74,
        76, 0, 81, 78, 76, 0, 0, 0,
        74, 0, 78, 81, 83, 0, 81, 78,
        79, 0, 78, 76, 74, 0, 76, 0,
      ],
      chords: [
        [50, 57, 66],
        [45, 52, 61],
        [47, 54, 62],
        [43, 50, 59],
      ],
    },
    sunset: {
      tempo: 360,
      // F 大调温暖黄昏抒情旋律：F -> C -> Dm -> Bb
      melody: [
        69, 0, 72, 74, 72, 0, 69, 65,
        67, 0, 72, 70, 69, 0, 0, 0,
        74, 0, 72, 69, 70, 0, 69, 67,
        65, 0, 67, 69, 65, 0, 0, 0,
      ],
      chords: [
        [41, 48, 57],
        [48, 55, 64],
        [50, 57, 65],
        [46, 53, 62],
      ],
    },
    twilight: {
      tempo: 370,
      // A 小调静谧星夜八音盒：Am -> F -> C -> G
      melody: [
        76, 0, 72, 74, 76, 0, 79, 0,
        77, 0, 76, 74, 72, 0, 0, 0,
        72, 0, 74, 76, 79, 0, 76, 74,
        71, 0, 74, 76, 74, 0, 0, 0,
      ],
      chords: [
        [45, 52, 60],
        [41, 48, 57],
        [48, 55, 64],
        [43, 50, 59],
      ],
    },
    night: {
      tempo: 380,
      // G 大调 / E 小调灯塔夜曲：Em -> C -> G -> D
      melody: [
        71, 0, 74, 76, 79, 0, 76, 74,
        72, 0, 76, 74, 71, 0, 0, 0,
        74, 0, 76, 79, 81, 0, 79, 76,
        74, 0, 71, 74, 71, 0, 0, 0,
      ],
      chords: [
        [40, 47, 55],
        [48, 55, 64],
        [43, 50, 59],
        [50, 57, 66],
      ],
    },
    aurora: {
      tempo: 375,
      // B 小调空灵极光旋律：Bm -> G -> D -> A
      melody: [
        78, 0, 74, 76, 78, 0, 81, 0,
        79, 0, 78, 76, 74, 0, 0, 0,
        74, 0, 76, 78, 81, 0, 78, 76,
        73, 0, 76, 78, 76, 0, 0, 0,
      ],
      chords: [
        [47, 54, 62],
        [43, 50, 59],
        [50, 57, 66],
        [45, 52, 61],
      ],
    },
  }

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

      // 动态压缩防止多声部叠加削波
      if (ctx.createDynamicsCompressor) {
        const comp = ctx.createDynamicsCompressor()
        comp.threshold.value = -10
        comp.ratio.value = 4
        master.connect(comp)
        comp.connect(ctx.destination)
      } else {
        master.connect(ctx.destination)
      }

      // 柔和低通滤波让旋律音色圆润不刺耳
      const filter = ctx.createBiquadFilter ? ctx.createBiquadFilter() : null
      bgmGain = ctx.createGain()
      bgmGain.gain.value = 0.85
      if (filter) {
        filter.type = 'lowpass'
        filter.frequency.value = 2600
        bgmGain.connect(filter)
        filter.connect(master)
      } else {
        bgmGain.connect(master)
      }

      sfxGain = ctx.createGain()
      sfxGain.gain.value = 1
      sfxGain.connect(master)
      return true
    } catch (_) {
      ctx = null
      return false
    }
  }

  function playTone(freq, dur, vol, type, delay = 0, dest = sfxGain) {
    if (!ctx || !dest) return
    try {
      const t = ctx.currentTime + delay
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = type || 'triangle'
      osc.frequency.setValueAtTime(freq, t)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(vol, t + 0.018)
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
      osc.connect(g)
      g.connect(dest)
      osc.start(t)
      osc.stop(t + dur + 0.03)
    } catch (_) {}
  }

  // 柔和电钢琴 / 八音盒主旋律音色（基音 + 轻柔八度泛音）
  function playBell(midi, dur, vol) {
    const f = hz(midi)
    playTone(f, dur, vol, 'triangle', 0, bgmGain)
    playTone(f * 2, dur * 0.55, vol * 0.24, 'sine', 0, bgmGain)
  }

  function tick() {
    if (muted || paused || !ctx || !bgmGain) return
    const song = SONGS[mood] || SONGS.day
    const pos = step % 32
    const bar = Math.floor(pos / 8)
    const beatInBar = pos % 8
    const chord = song.chords[bar % song.chords.length]

    // 和弦分解伴奏：每小节第 0/2/4/6 拍轻柔铺底
    if (beatInBar === 0) {
      playTone(hz(chord[0]), 1.35, 0.11, 'sine', 0, bgmGain)
      playTone(hz(chord[2]), 0.95, 0.065, 'triangle', 0, bgmGain)
    } else if (beatInBar === 2) {
      playTone(hz(chord[1]), 0.72, 0.07, 'sine', 0, bgmGain)
    } else if (beatInBar === 4) {
      playTone(hz(chord[2]), 0.78, 0.075, 'sine', 0, bgmGain)
    } else if (beatInBar === 6) {
      playTone(hz(chord[1]), 0.65, 0.06, 'sine', 0, bgmGain)
    }

    // 主旋律声部
    const note = song.melody[pos]
    if (note > 0) {
      const nextRest = song.melody[(pos + 1) % 32] === 0
      playBell(note, nextRest ? 0.92 : 0.48, 0.16)
    }
    step++
  }

  function scheduleLoop() {
    if (timer) clearInterval(timer)
    const song = SONGS[mood] || SONGS.day
    timer = setInterval(tick, song.tempo)
  }

  function startBgm() {
    if (started || muted || paused) return
    if (!ensure()) return
    started = true
    tick()
    scheduleLoop()
  }

  function syncGain() {
    if (!master || !ctx) return
    try {
      const target = muted || paused ? 0 : 1
      master.gain.setTargetAtTime
        ? master.gain.setTargetAtTime(target, ctx.currentTime, 0.05)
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
    if (SONGS[m] && mood !== m) {
      mood = m
      step = 0
      if (started) scheduleLoop()
    }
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
      playTone(392 + pos * 52, 0.16, 0.2, 'triangle')
    } else if (kind === 'match') {
      playTone(523.25, 0.2, 0.2, 'triangle', 0)
      playTone(659.25, 0.22, 0.2, 'triangle', 0.055)
      playTone(783.99, 0.3, 0.22, 'triangle', 0.11)
    } else if (kind === 'undo') {
      playTone(349.23, 0.13, 0.18, 'triangle', 0)
      playTone(261.63, 0.18, 0.18, 'triangle', 0.06)
    } else if (kind === 'shuffle') {
      ;[440, 523.25, 659.25, 783.99].forEach((f, i) =>
        playTone(f, 0.14, 0.16, 'triangle', i * 0.04),
      )
    } else if (kind === 'tip') {
      playTone(659.25, 0.16, 0.18, 'sine', 0)
      playTone(987.77, 0.24, 0.18, 'sine', 0.07)
    } else if (kind === 'win') {
      ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
        playTone(f, 0.36, 0.22, 'triangle', i * 0.09),
      )
    } else if (kind === 'lose') {
      playTone(329.63, 0.24, 0.18, 'triangle', 0)
      playTone(246.94, 0.36, 0.18, 'triangle', 0.14)
    } else if (kind === 'toggle') {
      playTone(523.25, 0.15, 0.18, 'triangle', 0)
    }
  }

  return { unlock, setMuted, setMood, pause, resume, sfx }
}

if (typeof module !== 'undefined') module.exports = createAudio
