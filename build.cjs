const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { buildSync } = require('esbuild')

function renderViewer({ instrument = '', minify = true } = {}) {
  const source = file => fs.readFileSync(path.join(__dirname, 'src', file), 'utf8')
  const entry = instrument
    ? { stdin: { contents: source('viewer.js') + '\n' + instrument, resolveDir: path.join(__dirname, 'src') } }
    : { entryPoints: [path.join(__dirname, 'src', 'viewer.js')] }
  const code = buildSync({
    ...entry,
    banner: { js: '"use strict";' },
    bundle: true,
    minify,
    write: false
  }).outputFiles[0].text
  const styles = ['installation.css', 'systems.css', 'atlas.css'].map(source).join('')
  const license = file => 'data:text/plain;charset=utf-8,' +
    encodeURIComponent(fs.readFileSync(path.join(__dirname, file), 'utf8'))

  return source('template.html')
    .replace('</style>', () => styles + '</style>')
    .replace('../data/cpacs/license.txt', license('data/cpacs/license.txt'))
    .replace('node_modules/three/LICENSE', license('node_modules/three/LICENSE'))
    .replace('/*BUNDLE*/', () => code)
}

if (require.main === module) {
  execFileSync(process.env.PYTHON || 'python', ['model/model.py'], { cwd: __dirname, stdio: 'inherit' })
  const html = renderViewer()
  fs.writeFileSync(path.join(__dirname, 'CabinAtlas.html'), html)
  // Keep the original Pages address available for existing bookmarks.
  for (const folder of ['dist', 'dist/cabin-atlas']) {
    const destination = path.join(__dirname, folder)
    fs.mkdirSync(destination, { recursive: true })
    fs.writeFileSync(path.join(destination, 'index.html'), html)
  }
}

module.exports = { renderViewer }
