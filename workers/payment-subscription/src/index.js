/**
 * Think BIG 付款 Worker：綠界 AIO
 *
 * 路由掛在與 online-sign 同一個網域的 /pay/*（online-sign 是 /sign/*），所以合約頁可直接嵌入
 * /pay/embed.js、呼叫 /pay/api/*，不需要 CORS。所有狀態放在單一 Durable Object（強一致、可交易），
 * 到期作廢與回呼重送用 DO alarm。
 *
 * 端點與介面規格見 README 與 src/intake.js、src/app.js 檔頭。
 */
import { DurableObject } from 'cloudflare:workers';
import { createApp } from './app.js';

export class PaymentDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // env 包含 Cloudflare Worker secrets；createApp 在 prod 缺憑證時立即報錯。
    this.app = createApp({ store: ctx.storage, env });
  }
  async fetch(req) {
    return this.app.handle(req);
  }
  async alarm() {
    await this.app.sweep();
  }
}

export default {
  async fetch(req, env) {
    const p = new URL(req.url).pathname;
    if (!p.startsWith('/pay/')) return new Response('not found', { status: 404 });
    const stub = env.PAYMENTS.get(env.PAYMENTS.idFromName('global'));
    return stub.fetch(req);
  },
};
