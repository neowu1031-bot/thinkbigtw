// node --test workers/newebpay-subscription/test
// 金鑰為藍新《信用卡定期定額技術串接手冊》NDNP-1.0.4 第 4.1 節公開範例值（非 TB 金鑰）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildQuery, aesEncryptHex, decryptPeriodResult, sanitizeProdDesc, buildPeriodParams, newMerOrderNo } from '../src/providers/newebpay.js';

const KEY = 'IaWudQJsuOT994cpHRWzv7Ge67yC1cE3';
const IV = 'C1dLm3nxZRVlmBSP';
const fx = (n) => fs.readFileSync(new URL(`./fixtures/${n}`, import.meta.url), 'utf8').trim();

test('KAT：請求加密與手冊 4.1 範例逐 byte 相同', async () => {
  const q = buildQuery({
    RespondType: 'JSON', TimeStamp: '1700033460', Version: '1.5', LangType: 'zh-Tw', MerOrderNo: 'myorder1700033460',
    ProdDesc: 'Test commssion', PeriodAmt: '10', PeriodType: 'M', PeriodPoint: '05', PeriodStartType: '2', PeriodTimes: '12',
    PayerEmail: 'test@neweb.com.tw', PaymentInfo: 'Y', OrderInfo: 'N', EmailModify: '1',
    NotifyURL: 'https://webhook.site/b728e917-1bf7-478b-b0f9-73b56aeb44e0',
  });
  assert.equal(await aesEncryptHex(q, KEY, IV), fx('manual-postdata.hex'));
});

test('KAT：手冊 4.2 範例 Period 解密並正規化', async () => {
  const r = await decryptPeriodResult(fx('manual-period.hex'), KEY, IV);
  assert.equal(r.status, 'SUCCESS');
  assert.equal(r.kind, 'created');
  assert.equal(r.ok, true);
  assert.equal(r.merchantId, 'TEK1682407426');
  assert.equal(r.merOrderNo, 'myorder1700033460');
  assert.equal(r.tradeNo, '23111515321368339');
  assert.equal(r.periodNo, 'P231115153213aMDNWZ');
  assert.equal(r.amount, 10);
  assert.equal(r.totalTimes, 12);
  assert.equal(r.message, '委託單成立，且首次授權成功');
});

test('竄改密文或換金鑰 → DECRYPT_FAILED', async () => {
  const hex = fx('manual-period.hex');
  const flipped = hex.slice(0, -2) + ((parseInt(hex.slice(-2), 16) ^ 0x01).toString(16).padStart(2, '0'));
  await assert.rejects(decryptPeriodResult(flipped, KEY, IV), { code: 'DECRYPT_FAILED' });
  await assert.rejects(decryptPeriodResult(hex, 'x'.repeat(32), IV), (e) => ['DECRYPT_FAILED', 'BAD_JSON'].includes(e.code));
  await assert.rejects(decryptPeriodResult('zz', KEY, IV), { code: 'BAD_HEX' });
  await assert.rejects(decryptPeriodResult('', KEY, IV), { code: 'BAD_HEX' });
});

test('ProdDesc 特殊符號轉全形、MerOrderNo 格式', () => {
  assert.equal(sanitizeProdDesc('AI 方案(月費)-A&B'), 'AI 方案（月費）－A＆B');
  const n = newMerOrderNo();
  assert.match(n, /^TB\d{14}[0-9a-f]{10}$/);
  assert.ok(n.length <= 30);
  assert.throws(() => buildPeriodParams({ merOrderNo: 'bad-no', periodAmt: 1, periodType: 'M', periodTimes: 1 }), { code: 'BAD_ORDER' });
  assert.throws(() => buildPeriodParams({ merOrderNo: 'A1', periodAmt: 0, periodType: 'M', periodTimes: 1 }), { code: 'BAD_AMT' });
});
