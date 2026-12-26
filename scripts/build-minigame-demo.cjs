const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '..')
const src = path.join(root, 'minigame')
const isTest = process.argv[2] === 'test'
const outDir = path.join(root, isTest ? 'tmp' : 'dist')
fs.mkdirSync(outDir, { recursive: true })

const read = (name) => fs.readFileSync(path.join(src, name), 'utf8')
const atlas = Object.fromEntries(
  ['portrait.png', 'treasures.png'].map((k) => [
    k,
    'data:image/png;base64,' + fs.readFileSync(path.join(src, k)).toString('base64'),
  ]),
)
const code = ['levels.js', 'engine.js', 'state.js', 'scene.js', 'audio.js', 'game.js']
  .map(
    (n) =>
      'modules["./' +
      n +
      '"]=function(module,require){\n' +
      read(n) +
      '\n' +
      (n === 'game.js' && isTest
        ? 'window.debug={st,draw,start,getState:()=>({hits,modal,scale,top,left,fx,ready})}'
        : '') +
      '\n}',
  )
  .join('\n')

const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>海獭拾贝 · 30 关</title>
<style>*{margin:0;box-sizing:border-box}body{height:100dvh;overflow:hidden;background:linear-gradient(#389de6,#83dcfc 13%,#029fd9 14%,#44e4e4 55%,#adf8e6 79%,#ffdb9f 85%,#ffe1ba);display:grid;place-items:center}canvas{width:min(100vw,56dvh);height:100dvh;touch-action:none;box-shadow:0 0 34px #07365335}</style>
<canvas aria-label="海獭拾贝三十关"></canvas>
<script>
const atlas=${JSON.stringify(atlas)},canvas=document.querySelector('canvas')
const wx={
 createCanvas:()=>canvas,
 createImage(){const im=new Image(),desc=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');Object.defineProperty(im,'src',{set(x){desc.set.call(im,atlas[x])}});return im},
 getWindowInfo:()=>({windowWidth:canvas.clientWidth,windowHeight:canvas.clientHeight,pixelRatio:window.devicePixelRatio}),
 getStorageSync:k=>JSON.parse(localStorage.getItem(k)),setStorageSync:(k,v)=>localStorage.setItem(k,JSON.stringify(v)),
 createWebAudioContext:()=>new AudioContext(),
 onTouchEnd:fn=>canvas.addEventListener('pointerup',e=>{const rect=canvas.getBoundingClientRect();fn({changedTouches:[{clientX:e.clientX-rect.left,clientY:e.clientY-rect.top}]})}),
 onWindowResize:fn=>window.addEventListener('resize',fn),onShow:fn=>{window.addEventListener('pageshow',fn);document.addEventListener('visibilitychange',()=>{if(!document.hidden)fn()})},onHide:fn=>{window.addEventListener('pagehide',fn);document.addEventListener('visibilitychange',()=>{if(document.hidden)fn()})}
}
const modules={},cache={}
function load(k){if(!cache[k]){let m=cache[k]={exports:{}};modules[k](m,load)}return cache[k].exports}
${code}
load('./game.js')
</script></html>`

const outFile = path.join(outDir, isTest ? 'test30.html' : '海獭拾贝-30关试玩.html')
fs.writeFileSync(outFile, html)
console.log('Built:', path.relative(root, outFile))
