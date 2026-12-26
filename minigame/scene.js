// 30 关差异化海洋主题背景绘制模块（纯 Canvas 2D，零额外图片体积）。
const THEMES = [
  // 1-5: 浅滩晴海
  { mood: 'day', usePortrait: true, sky: ['#3da6ec', '#9ae4ff'], sea: ['#07a5dc', '#3fdcd8', '#aef5e6'], sand: ['#ffdfa4', '#ffe9c6'], fx: 'sun' },
  { mood: 'day', sky: ['#ff9eb5', '#ffe1c6'], sea: ['#16b5d8', '#68e4d8', '#c6f7e8'], sand: ['#ffe2bd', '#fff0d8'], fx: 'shells' },
  { mood: 'day', sky: ['#2e9ae8', '#8ce3ff'], sea: ['#0098c9', '#2fd4c6', '#9cf2df'], sand: ['#fbd997', '#ffe8be'], fx: 'palms' },
  { mood: 'day', sky: ['#3c9ee8', '#a8ebff'], sea: ['#0d8fd0', '#3bcbe0', '#a9f0ec'], sand: ['#fae0ab', '#ffecd0'], fx: 'sails' },
  { mood: 'day', sky: ['#4caee8', '#bfefff'], sea: ['#129ad8', '#52d6e4', '#b8f4f0'], sand: ['#f8dfb0', '#ffeed4'], fx: 'cliff' },
  // 6-11: 珊瑚礁与深蓝秘境
  { mood: 'coral', sky: ['#278be0', '#84d8ff'], sea: ['#067ec4', '#26c2d6', '#8dece2'], sand: ['#f8d9a0', '#ffe9c2'], fx: 'harbor' },
  { mood: 'coral', sky: ['#29a3d9', '#9beae8'], sea: ['#048fb0', '#1fc7b6', '#88f0d8'], sand: ['#f5d8a6', '#fce9c8'], fx: 'coral' },
  { mood: 'coral', sky: ['#42b8e0', '#b4f3ef'], sea: ['#0e9ec4', '#39d8ce', '#a2f5e6'], sand: ['#fbdca8', '#ffedd0'], fx: 'starfish' },
  { mood: 'twilight', sky: ['#2b4c94', '#6d8fd1'], sea: ['#154a8a', '#2680b8', '#68c8d8'], sand: ['#c9c2d8', '#dfd9ea'], fx: 'jelly' },
  { mood: 'coral', sky: ['#1f91b8', '#83dfdb'], sea: ['#087796', '#1fb2a8', '#7be4d0'], sand: ['#ecd6ab', '#f8e9ca'], fx: 'kelp' },
  { mood: 'coral', sky: ['#1e6fb8', '#7ac7f0'], sea: ['#0a5596', '#188dc4', '#6ad4e6'], sand: ['#dcd4ba', '#efe8d4'], fx: 'whale' },
  // 12-20: 日照、黄昏与潮汐
  { mood: 'day', sky: ['#3b93e0', '#ffe3a3'], sea: ['#0e92c8', '#42cfe0', '#b6f3e4'], sand: ['#ffdfa0', '#ffedc6'], fx: 'sunbeam' },
  { mood: 'day', sky: ['#5ec7e8', '#d2f8f5'], sea: ['#23b5cc', '#6de6de', '#c9fbf2'], sand: ['#f9e7c5', '#fff4df'], fx: 'glass' },
  { mood: 'twilight', sky: ['#1f3366', '#5c72ad'], sea: ['#14386e', '#28649e', '#65a8cc'], sand: ['#b6bcd1', '#d2d6e4'], fx: 'crescent' },
  { mood: 'day', sky: ['#479fe6', '#c2e8ff'], sea: ['#1490ce', '#48cce4', '#b4f2ee'], sand: ['#f9dfb2', '#ffeed4'], fx: 'glint' },
  { mood: 'sunset', sky: ['#7f78b8', '#f7c3d4'], sea: ['#357ea8', '#6ab8cc', '#bce6e6'], sand: ['#f4dcd0', '#fcede4'], fx: 'pearl' },
  { mood: 'twilight', sky: ['#51769e', '#b6d0e2'], sea: ['#2e668e', '#5fa0bd', '#b5dce6'], sand: ['#dde4e8', '#eef3f5'], fx: 'silver' },
  { mood: 'coral', sky: ['#2d9fe0', '#96e6f5'], sea: ['#098ec2', '#2ec9d4', '#98f0e4'], sand: ['#f7dca8', '#ffedd0'], fx: 'fish' },
  { mood: 'sunset', sky: ['#4c6aa8', '#c8a6d6'], sea: ['#255c96', '#4a90bc', '#98d2df'], sand: ['#dfcfc8', '#f0e4de'], fx: 'bridge' },
  { mood: 'sunset', sky: ['#c94c5b', '#ffba6b'], sea: ['#85486e', '#d6746a', '#f5b884'], sand: ['#e8b384', '#f7d2ab'], fx: 'sunset' },
  // 21-30: 星空、翡翠、极光与灯塔夜景
  { mood: 'sunset', sky: ['#4d88cf', '#f7c89c'], sea: ['#1d74a8', '#4cb4c8', '#b0e6dc'], sand: ['#f2d5a7', '#fce8c8'], fx: 'birds' },
  { mood: 'night', sky: ['#15234d', '#3a4f8a'], sea: ['#0f2d61', '#1f5a91', '#4ea8c8'], sand: ['#8da4c2', '#b3c6dc'], fx: 'stardust' },
  { mood: 'coral', sky: ['#1d5e85', '#68b8cc'], sea: ['#0b4b6e', '#17829c', '#5cc4cc'], sand: ['#c6cdb8', '#e0e4d4'], fx: 'vortex' },
  { mood: 'coral', sky: ['#1f7a7c', '#7ad9c4'], sea: ['#096864', '#1ba392', '#7be3ca'], sand: ['#e2d9b0', '#f4edd0'], fx: 'emerald' },
  { mood: 'sunset', sky: ['#d97b66', '#ffd29e'], sea: ['#5c688a', '#8c9eb5', '#d9cbb8'], sand: ['#edd0a8', '#fae5c8'], fx: 'conch' },
  { mood: 'sunset', sky: ['#5e6d94', '#dfb59c'], sea: ['#2f5e7d', '#5893a8', '#aed2d6'], sand: ['#dec7ac', '#efe0cc'], fx: 'drift' },
  { mood: 'night', sky: ['#0d193d', '#2b3e78'], sea: ['#0b2554', '#194d84', '#468eb8'], sand: ['#889cb8', '#aebfd4'], fx: 'meteor' },
  { mood: 'twilight', sky: ['#777ca8', '#d4cce3'], sea: ['#4e7296', '#7fa8be', '#c7dfe6'], sand: ['#dfd9de', '#f0ecf0'], fx: 'mist' },
  { mood: 'aurora', sky: ['#0a1633', '#1d3661'], sea: ['#0a284f', '#15547a', '#3ea6ad'], sand: ['#7e9eb2', '#a8c4d1'], fx: 'aurora' },
  { mood: 'night', sky: ['#0c1c42', '#24457a'], sea: ['#0a2b5c', '#18548a', '#4893bd'], sand: ['#94a3b8', '#bcc8d8'], fx: 'lighthouse' },
]

function getTheme(level) {
  return THEMES[level % THEMES.length]
}

function prng(seed) {
  let s = (seed * 2654435761 + 1013904223) >>> 0
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0
    return s / 4294967296
  }
}

function gradY(c, y0, y1, stops) {
  const g = c.createLinearGradient(0, y0, 0, y1)
  stops.forEach(([p, col]) => g.addColorStop(p, col))
  return g
}

function drawCloud(c, x, y, s, alpha) {
  c.save()
  c.fillStyle = `rgba(255,253,246,${alpha})`
  c.beginPath()
  c.arc(x, y, s * 0.42, 0, Math.PI * 2)
  c.arc(x + s * 0.36, y - s * 0.1, s * 0.5, 0, Math.PI * 2)
  c.arc(x + s * 0.78, y, s * 0.38, 0, Math.PI * 2)
  c.fill()
  c.restore()
}

function drawStars(c, w, h, rng, count) {
  c.save()
  for (let i = 0; i < count; i++) {
    const x = rng() * w
    const y = rng() * h * 0.21
    const r = 0.7 + rng() * 1.5
    c.fillStyle = `rgba(255,252,232,${0.4 + rng() * 0.55})`
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
}

function drawSailboat(c, x, y, s, tint) {
  c.save()
  c.fillStyle = tint || 'rgba(255,252,245,0.88)'
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(x, y - s * 1.35)
  c.lineTo(x + s * 0.78, y - s * 0.18)
  c.closePath()
  c.fill()
  c.fillStyle = 'rgba(130,72,44,0.75)'
  c.beginPath()
  c.moveTo(x - s * 0.5, y)
  c.lineTo(x + s * 0.9, y)
  c.lineTo(x + s * 0.65, y + s * 0.26)
  c.lineTo(x - s * 0.3, y + s * 0.26)
  c.closePath()
  c.fill()
  c.restore()
}

function drawIsland(c, x, y, w, h, col) {
  c.save()
  c.fillStyle = col
  c.beginPath()
  c.moveTo(x - w / 2, y)
  c.quadraticCurveTo(x - w * 0.12, y - h, x + w * 0.15, y - h * 0.72)
  c.quadraticCurveTo(x + w * 0.38, y - h * 0.35, x + w / 2, y)
  c.closePath()
  c.fill()
  c.restore()
}

function drawScene(c, level, width, height, portraitImg) {
  const theme = getTheme(level)
  if (theme.usePortrait && portraitImg) {
    const bw = Math.min(width, Math.max(height * 0.58, 390))
    c.drawImage(portraitImg, (width - bw) / 2, 0, bw, height)
    return
  }

  const rng = prng(level + 7)
  const horizon = height * 0.21
  const shoreY = height * 0.85

  // 1. Sky
  c.fillStyle = gradY(c, 0, horizon, [
    [0, theme.sky[0]],
    [1, theme.sky[1]],
  ])
  c.fillRect(0, 0, width, horizon + 2)

  // 2. Celestial / Sky FX
  if (theme.mood === 'night' || theme.mood === 'aurora' || theme.fx === 'crescent') {
    drawStars(c, width, height, rng, theme.mood === 'night' ? 42 : 28)
  }
  if (theme.fx === 'aurora') {
    c.save()
    const bands = [
      ['rgba(78,255,196,0.34)', 0.06],
      ['rgba(96,216,255,0.26)', 0.11],
      ['rgba(176,120,255,0.24)', 0.14],
    ]
    bands.forEach(([col, fy], idx) => {
      c.fillStyle = col
      c.beginPath()
      c.moveTo(0, height * (fy + 0.04))
      c.bezierCurveTo(
        width * 0.28,
        height * (fy - 0.05 + idx * 0.01),
        width * 0.65,
        height * (fy + 0.07),
        width,
        height * (fy - 0.01),
      )
      c.lineTo(width, height * (fy + 0.06))
      c.bezierCurveTo(
        width * 0.65,
        height * (fy + 0.12),
        width * 0.28,
        height * (fy + 0.01),
        0,
        height * (fy + 0.09),
      )
      c.closePath()
      c.fill()
    })
    c.restore()
  } else if (theme.fx === 'sunset' || theme.fx === 'sunbeam' || theme.fx === 'conch') {
    const sx = theme.fx === 'sunset' ? width * 0.78 : width * 0.2
    const sy = theme.fx === 'sunset' ? horizon - 10 : horizon * 0.52
    c.save()
    c.fillStyle = 'rgba(255,240,175,0.25)'
    c.beginPath()
    c.arc(sx, sy, 48, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = theme.fx === 'sunset' ? '#ffd068' : '#fff6c2'
    c.beginPath()
    c.arc(sx, sy, 23, 0, Math.PI * 2)
    c.fill()
    c.restore()
  } else if (theme.fx === 'crescent' || theme.fx === 'lighthouse' || theme.fx === 'stardust') {
    const mx = width * 0.82
    const my = horizon * 0.48
    c.save()
    c.fillStyle = '#fff8cf'
    c.beginPath()
    c.arc(mx, my, 17, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = theme.sky[0]
    c.beginPath()
    c.arc(mx + 7, my - 3, 15, 0, Math.PI * 2)
    c.fill()
    c.restore()
  }

  if (theme.fx === 'meteor') {
    c.save()
    c.strokeStyle = 'rgba(255,252,224,0.85)'
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(width * 0.74, height * 0.05)
    c.lineTo(width * 0.52, height * 0.13)
    c.stroke()
    c.restore()
  }

  // Soft clouds for daytime / sunset / twilight
  if (theme.mood !== 'night' && theme.mood !== 'aurora') {
    const cloudAlpha = theme.mood === 'sunset' ? 0.38 : 0.62
    drawCloud(c, width * (0.1 + rng() * 0.14), horizon * (0.35 + rng() * 0.25), 22 + rng() * 10, cloudAlpha)
    drawCloud(c, width * (0.68 + rng() * 0.18), horizon * (0.3 + rng() * 0.28), 20 + rng() * 12, cloudAlpha)
  }

  // 3. Horizon Landmarks (kept at sides / horizon so center remains clean)
  const islandCol =
    theme.mood === 'night' || theme.mood === 'aurora'
      ? 'rgba(18,46,84,0.82)'
      : theme.mood === 'sunset'
        ? 'rgba(116,66,94,0.68)'
        : 'rgba(56,144,158,0.52)'
  drawIsland(c, width * 0.14, horizon + 2, width * 0.34, 28 + (level % 3) * 8, islandCol)
  if (level % 2 === 1) {
    drawIsland(c, width * 0.87, horizon + 2, width * 0.28, 22 + (level % 4) * 5, islandCol)
  }

  if (theme.fx === 'lighthouse') {
    const lx = width * 0.15
    const ly = horizon - 18
    c.save()
    // Sweeping warm light beam
    c.fillStyle = 'rgba(255,244,174,0.18)'
    c.beginPath()
    c.moveTo(lx, ly - 24)
    c.lineTo(width * 0.96, horizon - 55)
    c.lineTo(width * 0.96, horizon + 30)
    c.closePath()
    c.fill()
    // Tower
    c.fillStyle = '#f6f2e8'
    c.fillRect(lx - 5, ly - 24, 10, 26)
    c.fillStyle = '#e05347'
    c.fillRect(lx - 5, ly - 16, 10, 6)
    c.fillRect(lx - 6, ly - 28, 12, 4)
    c.fillStyle = '#ffe97d'
    c.beginPath()
    c.arc(lx, ly - 24, 4.5, 0, Math.PI * 2)
    c.fill()
    c.restore()
  } else if (theme.fx === 'sails') {
    drawSailboat(c, width * 0.78, horizon + 4, 16)
    drawSailboat(c, width * 0.88, horizon + 12, 11)
  } else if (theme.fx === 'bridge') {
    c.save()
    c.strokeStyle = 'rgba(84,68,118,0.55)'
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(0, horizon - 4)
    c.lineTo(width, horizon - 4)
    c.stroke()
    for (let i = 0; i < 6; i++) {
      const bx = (i + 0.5) * (width / 6)
      c.beginPath()
      c.arc(bx, horizon + 4, width / 14, Math.PI, 0)
      c.stroke()
    }
    c.restore()
  } else if (theme.fx === 'birds') {
    c.save()
    c.strokeStyle = 'rgba(72,96,128,0.58)'
    c.lineWidth = 1.6
    ;[
      [0.64, 0.08],
      [0.72, 0.11],
      [0.8, 0.07],
      [0.76, 0.14],
    ].forEach(([fx, fy]) => {
      const bx = width * fx,
        by = height * fy
      c.beginPath()
      c.moveTo(bx - 7, by + 2)
      c.quadraticCurveTo(bx - 3, by - 4, bx, by)
      c.quadraticCurveTo(bx + 3, by - 4, bx + 7, by + 2)
      c.stroke()
    })
    c.restore()
  } else if (theme.fx === 'palms') {
    c.save()
    c.strokeStyle = 'rgba(28,116,96,0.42)'
    c.lineWidth = 3.5
    ;[
      [0, 1],
      [width, -1],
    ].forEach(([px, dir]) => {
      for (let k = 0; k < 4; k++) {
        c.beginPath()
        c.moveTo(px, height * 0.03)
        c.quadraticCurveTo(px + dir * (38 + k * 14), height * (0.01 + k * 0.018), px + dir * (66 + k * 12), height * (0.06 + k * 0.025))
        c.stroke()
      }
    })
    c.restore()
  }

  // 4. Open Ocean (calm middle zone for crisp tile readability)
  c.fillStyle = gradY(c, horizon, shoreY, [
    [0, theme.sea[0]],
    [0.52, theme.sea[1]],
    [1, theme.sea[2]],
  ])
  c.fillRect(0, horizon, width, shoreY - horizon + 4)

  // Subtle horizon shimmer / sunset reflection
  if (theme.fx === 'sunset') {
    c.save()
    for (let i = 0; i < 8; i++) {
      const ry = horizon + 10 + i * 16
      const rw = 44 - i * 3.5
      c.fillStyle = `rgba(255,222,140,${0.32 - i * 0.03})`
      c.fillRect(width * 0.78 - rw / 2, ry, rw, 3.5)
    }
    c.restore()
  } else if (theme.fx === 'aurora') {
    c.save()
    c.fillStyle = 'rgba(92,255,212,0.1)'
    c.fillRect(0, horizon + 6, width, (shoreY - horizon) * 0.25)
    c.restore()
  } else if (theme.fx === 'mist') {
    c.save()
    for (let i = 0; i < 3; i++) {
      c.fillStyle = `rgba(244,242,255,${0.2 - i * 0.04})`
      c.fillRect(0, horizon - 10 + i * 24, width, 16)
    }
    c.restore()
  }

  // Subtle themed water accents (very low opacity so board stays clean)
  c.save()
  if (theme.fx === 'whale') {
    c.fillStyle = 'rgba(12,68,118,0.28)'
    const wx = width * 0.82,
      wy = horizon + 44
    c.beginPath()
    c.moveTo(wx, wy + 10)
    c.quadraticCurveTo(wx - 16, wy - 14, wx - 28, wy - 8)
    c.quadraticCurveTo(wx - 10, wy - 2, wx, wy - 4)
    c.quadraticCurveTo(wx + 10, wy - 2, wx + 26, wy - 12)
    c.quadraticCurveTo(wx + 14, wy - 14, wx, wy + 10)
    c.fill()
  } else if (theme.fx === 'jelly') {
    ;[
      [0.12, 0.34, 16],
      [0.88, 0.42, 14],
      [0.1, 0.68, 12],
    ].forEach(([fx, fy, r]) => {
      const jx = width * fx,
        jy = height * fy
      c.fillStyle = 'rgba(180,235,255,0.22)'
      c.beginPath()
      c.arc(jx, jy, r, Math.PI, 0)
      c.fill()
      c.strokeStyle = 'rgba(180,235,255,0.18)'
      c.lineWidth = 1.2
      for (let t = -1; t <= 1; t++) {
        c.beginPath()
        c.moveTo(jx + t * r * 0.45, jy)
        c.quadraticCurveTo(jx + t * r * 0.6, jy + r * 0.8, jx + t * r * 0.3, jy + r * 1.4)
        c.stroke()
      }
    })
  } else if (theme.fx === 'vortex') {
    c.strokeStyle = 'rgba(170,248,255,0.14)'
    c.lineWidth = 2
    for (let r = 54; r <= 154; r += 25) {
      c.beginPath()
      c.ellipse(width / 2, height * 0.49, r, r * 0.56, 0, 0, Math.PI * 1.65)
      c.stroke()
    }
  } else if (theme.fx === 'fish') {
    c.fillStyle = 'rgba(255,255,255,0.18)'
    ;[
      [0.12, 0.32],
      [0.17, 0.35],
      [0.84, 0.64],
      [0.89, 0.67],
    ].forEach(([fx, fy]) => {
      const x = width * fx,
        y = height * fy
      c.beginPath()
      c.ellipse(x, y, 10, 4.5, 0, 0, Math.PI * 2)
      c.fill()
    })
  }

  // Gentle water ripples
  c.strokeStyle =
    theme.mood === 'night' || theme.mood === 'aurora'
      ? 'rgba(185,235,255,0.16)'
      : 'rgba(255,255,255,0.22)'
  c.lineWidth = 1.5
  for (let i = 0; i < 12; i++) {
    const rx = width * (0.08 + rng() * 0.84)
    const ry = horizon + 18 + rng() * (shoreY - horizon - 38)
    const rw = 16 + rng() * 24
    c.beginPath()
    c.moveTo(rx - rw / 2, ry)
    c.quadraticCurveTo(rx, ry - 2.5, rx + rw / 2, ry)
    c.stroke()
  }
  c.restore()

  // 5. Sandy Beach & Scalloped Surf Foam
  c.fillStyle = gradY(c, shoreY, height, [
    [0, theme.sand[0]],
    [1, theme.sand[1]],
  ])
  c.fillRect(0, shoreY, width, height - shoreY)

  c.save()
  c.fillStyle =
    theme.mood === 'night' || theme.mood === 'aurora'
      ? 'rgba(205,236,255,0.42)'
      : 'rgba(255,255,255,0.72)'
  c.beginPath()
  c.moveTo(0, shoreY)
  const waves = 6
  for (let i = 0; i < waves; i++) {
    const x1 = (i + 0.5) * (width / waves)
    const x2 = (i + 1) * (width / waves)
    c.quadraticCurveTo(x1, shoreY + 11, x2, shoreY)
  }
  c.lineTo(width, shoreY - 5)
  c.lineTo(0, shoreY - 5)
  c.closePath()
  c.fill()

  // Corner beach accents (shells / stardust / pebbles)
  if (theme.fx === 'stardust') {
    for (let i = 0; i < 24; i++) {
      c.fillStyle = `rgba(110,235,255,${0.35 + rng() * 0.5})`
      c.beginPath()
      c.arc(rng() * width, shoreY + 4 + rng() * (height - shoreY - 12), 1.4 + rng() * 1.8, 0, Math.PI * 2)
      c.fill()
    }
  } else {
    const dotColors =
      theme.fx === 'coral' || theme.fx === 'shells'
        ? ['rgba(255,146,165,0.55)', 'rgba(255,204,108,0.55)', 'rgba(130,214,204,0.55)']
        : ['rgba(255,255,255,0.45)', 'rgba(218,166,118,0.42)']
    for (let i = 0; i < 10; i++) {
      const leftSide = i % 2 === 0
      const px = leftSide ? width * (0.04 + rng() * 0.22) : width * (0.74 + rng() * 0.22)
      const py = shoreY + 12 + rng() * Math.max(18, height - shoreY - 22)
      c.fillStyle = dotColors[i % dotColors.length]
      c.beginPath()
      c.arc(px, py, 3 + rng() * 3.5, 0, Math.PI * 2)
      c.fill()
    }
  }
  c.restore()
}

module.exports = { drawScene, getTheme, THEMES }
