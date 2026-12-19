// Demo/test sitesi: kurgusal "BulutDepo" sözleşme sayfaları. node demo-site/serve.mjs → http://localhost:4321
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4321);
http.createServer((req, res) => {
  const name = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
  const file = path.join(dir, path.normalize(name));
  if (!file.startsWith(dir) || !file.endsWith('.html') || !fs.existsSync(file)) { res.writeHead(404); return res.end('yok'); }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`demo sitesi: http://localhost:${PORT}`));
