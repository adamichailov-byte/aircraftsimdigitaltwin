const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')

const html = fs.readFileSync(path.join(__dirname, 'CabinAtlas.html'),'utf8')
function createPreview(aiHandler) {
 const page = aiHandler ? html.replace('<meta charset','<meta name="atlas-ai" content="local"><meta charset') : html
 return http.createServer((req, res) => {
  if (aiHandler) {
    res.setHeader('X-Frame-Options','DENY')
    if (req.url === '/api/ai') return aiHandler(req,res)
  }
  const files = {
    '/publisher': 'tests/publisher.html',
    '/receipt.json': 'data/status/receipt.json',
    '/snapshot.json': 'data/status/snapshot.json'
  }
  if (Object.hasOwn(files,req.url)) {
    res.writeHead(200, {'Content-Type':req.url === '/publisher' ? 'text/html; charset=utf-8' : 'application/json'})
    res.end(fs.readFileSync(path.join(__dirname,files[req.url])))
    return
  }
  if (!['/', '/index.html', '/cabin-atlas/', '/cabin-atlas/index.html'].includes(req.url)) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
  res.end(page)
 })
}
const server=createPreview()
if(require.main===module)server.listen(5174, '127.0.0.1', () => console.log('Cabin Atlas at http://127.0.0.1:5174/'))
module.exports=server
module.exports.createPreview=createPreview
