/**
 * store.js — 儲存介面
 *
 * 正式：Durable Object 的 ctx.storage（單一實例、強一致、可交易），見 index.js PaymentDO。
 * 測試：memoryStore()，介面相同（get/put/delete/list({prefix})/getAlarm/setAlarm）。
 */
export function memoryStore() {
  const m = new Map();
  let alarm = null;
  const clone = (v) => (v === undefined ? undefined : structuredClone(v));
  return {
    m,
    async get(k) { return clone(m.get(k)); },
    async put(k, v) { m.set(k, clone(v)); },
    async delete(k) { return m.delete(k); },
    async list({ prefix = '' } = {}) {
      return new Map([...m.entries()].filter(([k]) => k.startsWith(prefix)).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, clone(v)]));
    },
    async transaction(fn) {
      const before = new Map([...m].map(([k, v]) => [k, clone(v)]));
      const alarmBefore = alarm;
      try {
        return await fn();
      } catch (e) {
        m.clear();
        for (const [k, v] of before) m.set(k, v);
        alarm = alarmBefore;
        throw e;
      }
    },
    async getAlarm() { return alarm; },
    async setAlarm(t) { alarm = typeof t === 'number' ? t : t.getTime(); },
    async deleteAlarm() { alarm = null; },
  };
}
