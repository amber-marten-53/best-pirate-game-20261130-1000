// Local-only static server. No dependencies, compilation, or network services.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./game/',import.meta.url));
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.png':'image/png', '.json':'application/json' };
const port = Number(process.env.PORT ?? 8080);
const server = createServer(async (req,res) => {
  try {
    const url = new URL(req.url ?? '/','http://localhost');
    const path = resolve(root,`.${decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)}`);
    if (!path.startsWith(root.endsWith(sep) ? root : root+sep)) { res.writeHead(403); res.end('Forbidden'); return; }
    if (!(await stat(path)).isFile()) throw new Error('Not a file');
    res.writeHead(200,{ 'Content-Type': types[extname(path)] ?? 'application/octet-stream', 'Cache-Control':'no-store' });
    res.end(await readFile(path));
  } catch {
    res.writeHead(404,{ 'Content-Type':'text/plain' });
    res.end('Not found');
  }
});
server.listen(port,'127.0.0.1',() => console.log(`BRASSWAKE: http://localhost:${port}`));
