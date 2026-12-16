/**
 * mailer.js — 寄信介面
 *
 * 對外寄信只走 AI@thinkbigtw.com 既有管道（TB 本機 send_report_html.py）。
 * Worker 不直接寄信，只把信件寫進 Durable Object 的 `outbox:` 佇列；
 * TB 本機用 POST /pay/api/admin/outbox/drain（Bearer ADMIN_TOKEN）拉下來寄出。
 */

export function storeOutboxMailer(store) {
  return {
    name: 'store-outbox',
    async send({ kind, to, subject, text }) {
      const id = `${Date.now()}-${crypto.randomUUID()}`;
      await store.put(`outbox:${id}`, { kind, to, subject, text, createdAt: new Date().toISOString() });
      return { queued: true, id };
    },
  };
}

export function memoryMailer() {
  const sent = [];
  return {
    name: 'memory',
    sent,
    async send(msg) {
      sent.push(msg);
      return { queued: true, id: String(sent.length) };
    },
  };
}
