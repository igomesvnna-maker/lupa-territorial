'use strict';
/** Servidor HTTP (sem dependencias): serve /public e a API /api/*. */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { openDb } = require('./db');
const { getState, getStates, ipeadataStatus } = require('./service');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

function send(res, status, body, headers = {}) {
  const isObj = typeof body === 'object' && !Buffer.isBuffer(body);
  res.writeHead(status, { 'Content-Type': isObj ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff', ...headers });
  res.end(isObj ? JSON.stringify(body) : body);
}

function createServer(db) {
  const inflight = new Map(); // evita coletas duplicadas simultaneas da mesma UF
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      if (req.method !== 'GET') return send(res, 405, { error: 'Método não permitido' });

      if (url.pathname === '/api/health') {
        const row = await db.get('SELECT COUNT(*) AS n FROM municipalities');
        return send(res, 200, { ok: true, db: db.dialect, municipalitiesInDb: Number(row.n) });
      }
      if (url.pathname === '/api/states') return send(res, 200, await getStates());
      if (url.pathname === '/api/ipeadata') return send(res, 200, await ipeadataStatus());

      const m = url.pathname.match(/^\/api\/state\/(\d{2})$/);
      if (m) {
        const opts = { refresh: url.searchParams.get('refresh') === '1', forceFallback: url.searchParams.get('forceFallback') === '1' };
        const key = `${m[1]}:${opts.refresh}:${opts.forceFallback}`;
        if (!inflight.has(key)) inflight.set(key, getState(db, m[1], opts).finally(() => inflight.delete(key)));
        return send(res, 200, await inflight.get(key), { 'Cache-Control': 'no-store' });
      }
      if (url.pathname.startsWith('/api/')) return send(res, 404, { error: 'Rota não encontrada' });

      // arquivos estaticos
      let rel = decodeURIComponent(url.pathname);
      if (rel === '/') rel = '/index.html';
      const file = path.normalize(path.join(PUBLIC_DIR, rel));
      if (!file.startsWith(PUBLIC_DIR + path.sep)) return send(res, 403, 'Proibido');
      if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return send(res, 404, 'Não encontrado');
      return send(res, 200, fs.readFileSync(file), { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    } catch (e) {
      console.error(e);
      return send(res, 500, { error: 'Erro interno' });
    }
  });
}

async function main() {
  const db = await openDb();
  const port = Number(process.env.PORT || 3000);
  createServer(db).listen(port, () => console.log(`Lupa Territorial em http://localhost:${port} (banco: ${db.dialect})`));
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
module.exports = { createServer };
