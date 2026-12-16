/**
 * mailer.js — 寄信介面
 *
 * 規定：對外寄信只能走 AI@thinkbigtw.com 既有管道（TB 本機 send_report_html.py）。
 * Worker 不直接寄信，只把信件放進 KV 佇列 `outbox:<id>`（TTL 1 天），由 TB 本機的
 * 佇列消化程式（下一版，見 README）拉下來用 send_report_html.py 寄出並刪除。
 *
 * 測試環境用 memoryMailer，信件只留在記憶體給測試讀。
 */

export function kvOutboxMailer(kv) {
  return {
    name: 'kv-outbox',
    async send({ kind, to, subject, text, ttlSeconds = 86400 }) {
      const id = `${Date.now()}-${crypto.randomUUID()}`;
      await kv.put(`outbox:${id}`, JSON.stringify({ kind, to, subject, text, createdAt: new Date().toISOString() }), {
        expirationTtl: Math.max(60, ttlSeconds),
      });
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
