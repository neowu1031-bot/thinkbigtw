// 本機模擬綠界（只聽 127.0.0.1:8790）＋假 online-sign 回呼收件（/cb）。只供 wrangler dev 實跑用。
import http from 'node:http';
import { createMockGateway } from '../test/mock-ecpay-gateway.js';
import { hmacHex } from '../src/intake.js';

const WORKER = 'http://127.0.0.1:8789';
const callbacks = [];
const gw = createMockGateway({
  merchantId: 'mock-merchant', hashKey: 'mock-key-0000000', hashIV: 'mock-iv-00000000', base: 'http://127.0.0.1:8790',
  deliver: (url, init) => {
    if (!String(url).startsWith(WORKER + '/')) throw new Error('deliver only to local worker');
    return fetch(url, init);
  },
});
http.createServer(async (rq, rs) => {
  const chunks = [];
  for await (const c of rq) chunks.push(c);
  const body = Buffer.concat(chunks);
  const url = `http://127.0.0.1:8790${rq.url}`;
  if (rq.url === '/cb') {
    const ts = rq.headers['x-tb-timestamp'];
    const ok = rq.headers['x-tb-signature'] === (await hmacHex('local-dev-link-secret', `cb.${ts}.${body}`));
    callbacks.push({ okSig: ok, body: JSON.parse(body) });
    rs.writeHead(ok ? 200 : 401).end('ok');
    return;
  }
  if (rq.url === '/callbacks') { rs.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(callbacks)); return; }
  if (rq.url === '/calls') { rs.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(gw.calls)); return; }
  const res = await gw.handle(new Request(url, { method: rq.method, headers: rq.headers, body: ['GET', 'HEAD'].includes(rq.method) ? undefined : body }));
  rs.writeHead(res.status, Object.fromEntries(res.headers)).end(Buffer.from(await res.arrayBuffer()));
}).listen(8790, '127.0.0.1', () => console.log('mock ecpay on 127.0.0.1:8790'));
