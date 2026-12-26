const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '..')
const src = path.join(root, 'web')
const out = path.join(root, 'dist')
fs.mkdirSync(out, { recursive: true })

const read = (name) => fs.readFileSync(path.join(src, name), 'utf8')
const inline = (html) =>
  html
    .replace(/<link rel="stylesheet" href="game.css">/, () => '<style>' + read('game.css') + '</style>')
    .replace(/<script src="(.*?\.js)"><\/script>/g, (_, name) => '<script>\n' + read(name) + '\n</script>')
    .replace(
      /url\((?:["']?)(\w+\.png)["']?\)/g,
      (_, name) =>
        'url(data:image/png;base64,' + fs.readFileSync(path.join(src, name)).toString('base64') + ')',
    )

const guide = read('guide.html')
const snap = path.join(root, 'tmp', '1366.png')
if (fs.existsSync(snap)) fs.copyFileSync(snap, path.join(src, 'preview.png'))

fs.writeFileSync(path.join(out, '海獭拾贝.html'), inline(read('index.html')))
fs.writeFileSync(path.join(src, '学习手册.html'), guide.replace('海獭拾贝.html', 'index.html'))
fs.writeFileSync(
  path.join(out, '学习手册.html'),
  inline(guide).replace(
    'src="preview.png"',
    'src="data:image/png;base64,' + fs.readFileSync(path.join(src, 'preview.png')).toString('base64') + '"',
  ),
)
console.log('Built: dist/海獭拾贝.html, dist/学习手册.html, web/学习手册.html')
