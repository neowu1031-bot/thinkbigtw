/**
 * input-mask.test.js
 * Node.js 內建 test runner（node --test）
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { detectSecret, maskPII, SECRET_WARNING, _luhn, _looksLikeSafe } from './input-mask.js';

// ──────────────────────────────────────────────
// detectSecret
// ──────────────────────────────────────────────

describe('detectSecret', () => {

  // ── OpenAI / Anthropic API key (sk-) ──
  it('detects sk- API key', () => {
    assert.deepEqual(detectSecret('my key is sk-proj-abcdefghijklmnopqrstuvwxyz123456').found, true);
  });
  it('detects sk-ant- key', () => {
    assert.deepEqual(detectSecret('Bearer sk-ant-api03-xxxxxxxxxxx_yyy-zzzzzzzzzAA').found, true);
  });
  it('detects sk- immediately after Chinese text', () => {
    assert.deepEqual(detectSecret('這是我的金鑰sk-proj-xxxxxyyyyzzzz12345678').found, true);
  });
  it('detects full-width sk－ after NFKC normalize', () => {
    // ｓｋ－ becomes sk-
    assert.deepEqual(detectSecret('ｓｋ－ｐｒｏｊ－xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx').found, true);
  });
  it('does NOT match short sk- (< 20 chars after prefix)', () => {
    assert.deepEqual(detectSecret('sk-short').found, false);
  });
  it('does NOT match sk- embedded in longer word', () => {
    // "task-" prefix ⇒ [t][a] before sk → lookbehind fires
    // but "task-proj-xxx" has [k] before sk → no match
    assert.deepEqual(detectSecret('task-not-a-key').found, false);
  });

  // ── GitHub tokens ──
  it('detects ghp_ token', () => {
    assert.deepEqual(detectSecret('token: ghp_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa').found, true);
  });
  it('detects gho_ token', () => {
    assert.deepEqual(detectSecret('gho_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx').found, true);
  });
  it('does NOT match gh_ (short / unknown prefix)', () => {
    assert.deepEqual(detectSecret('gh_short').found, false);
  });

  // ── AWS ──
  it('detects AKIA key', () => {
    assert.deepEqual(detectSecret('AWS key AKIAIOSFODNN7EXAMPLE is bad').found, true);
  });
  it('does NOT match AKIA followed by extra chars (lookahead)', () => {
    assert.deepEqual(detectSecret('AKIAIOSFODNN7EXAMPLEX').found, false);
  });

  // ── Bearer token ──
  it('detects explicit Bearer token', () => {
    assert.deepEqual(detectSecret('Authorization: Bearer eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9').found, true);
  });
  it('does NOT match short Bearer value (< 20 chars)', () => {
    assert.deepEqual(detectSecret('Bearer shorttoken').found, false);
  });
  it('does NOT match Bearer example in prose', () => {
    assert.deepEqual(detectSecret('Bearer Token 是一種常見的認證方式').found, false);
  });

  // ── Multi-line / split paste ──
  it('detects key pasted with surrounding text', () => {
    const text = '幫我測試這個\nsk-ant-api03-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\n還有這個';
    assert.deepEqual(detectSecret(text).found, true);
  });

  // ── Negative cases ──
  it('does NOT match regular message', () => {
    assert.deepEqual(detectSecret('請問你們有哪些方案？').found, false);
  });
  it('does NOT match order number', () => {
    assert.deepEqual(detectSecret('訂單編號 TB-20261224-001234 已收到').found, false);
  });
  it('does NOT match price', () => {
    assert.deepEqual(detectSecret('方案費用 NT$52,600 含稅').found, false);
  });
  it('returns false for empty string', () => {
    assert.deepEqual(detectSecret('').found, false);
  });
  it('returns false for null/undefined', () => {
    assert.deepEqual(detectSecret(null).found, false);
    assert.deepEqual(detectSecret(undefined).found, false);
  });

  // ── SECRET_WARNING ──
  it('SECRET_WARNING contains 金鑰 and 撤銷', () => {
    assert.ok(SECRET_WARNING.includes('金鑰'));
    assert.ok(SECRET_WARNING.includes('撤銷'));
  });
});

// ──────────────────────────────────────────────
// _luhn
// ──────────────────────────────────────────────

describe('_luhn', () => {
  it('valid Visa test card 4111111111111111', () => {
    assert.equal(_luhn('4111111111111111'), true);
  });
  it('valid Mastercard test card 5500005555555559', () => {
    assert.equal(_luhn('5500005555555559'), true);
  });
  it('invalid number 4111111111111112', () => {
    assert.equal(_luhn('4111111111111112'), false);
  });
  it('phone number 0908898903 fails Luhn', () => {
    assert.equal(_luhn('0908898903'), false);
  });
});

// ──────────────────────────────────────────────
// _looksLikeSafe
// ──────────────────────────────────────────────

describe('_looksLikeSafe', () => {
  it('09 phone (10 digits) is safe', () => {
    assert.equal(_looksLikeSafe('0908898903'), true);
  });
  it('date-prefixed 14-digit sequence is safe', () => {
    assert.equal(_looksLikeSafe('20261224001234'), true);
  });
  it('16-digit Visa test number is NOT safe', () => {
    assert.equal(_looksLikeSafe('4111111111111111'), false);
  });
});

// ──────────────────────────────────────────────
// maskPII
// ──────────────────────────────────────────────

describe('maskPII', () => {

  // ── 身分證 ──
  it('masks Taiwan ID in plain message', () => {
    const result = maskPII('我的身分證是 A123456789 謝謝');
    assert.ok(result.includes('[已遮蔽：身分證]'));
    assert.ok(!result.includes('A123456789'));
  });
  it('masks lowercase ID', () => {
    const result = maskPII('id: a223456789');
    assert.ok(result.includes('[已遮蔽：身分證]'));
  });
  it('masks ID immediately after Chinese', () => {
    const result = maskPII('我的身分證A223456789你好');
    assert.ok(result.includes('[已遮蔽：身分證]'));
  });
  it('does NOT mask ID embedded in longer number', () => {
    // A123456789 followed by digits → not masked (lookahead)
    const result = maskPII('A1234567890');
    assert.ok(!result.includes('[已遮蔽：身分證]'));
  });
  it('does NOT mask plausible order number TB-20261224001', () => {
    // B2 matches pattern [B][2]\d{8} only if followed by 8 digits
    // TB-20261224001 has T before B, so B is at position 1, preceded by T (alpha) → lookbehind fires, no match
    const result = maskPII('訂單 TB-20261224001234 完成');
    assert.ok(!result.includes('[已遮蔽：身分證]'));
  });

  // ── 信用卡 ──
  it('masks Visa test card 4111111111111111', () => {
    const result = maskPII('信用卡 4111111111111111 刷卡');
    assert.ok(result.includes('[已遮蔽：付款資訊]'));
    assert.ok(!result.includes('4111111111111111'));
  });
  it('masks card with spaces 4111 1111 1111 1111', () => {
    const result = maskPII('卡號：4111 1111 1111 1111');
    assert.ok(result.includes('[已遮蔽：付款資訊]'));
  });
  it('masks card with dashes 4111-1111-1111-1111', () => {
    const result = maskPII('4111-1111-1111-1111 是我的卡');
    assert.ok(result.includes('[已遮蔽：付款資訊]'));
  });
  it('does NOT mask phone number 0908898903', () => {
    // phone is 10 digits, not in 13–19 range
    const result = maskPII('電話 0908898903');
    assert.ok(!result.includes('[已遮蔽：付款資訊]'));
    assert.ok(result.includes('0908898903'));
  });
  it('does NOT mask email (email not in scope)', () => {
    const result = maskPII('信箱 user@example.com 請聯絡');
    assert.ok(result.includes('user@example.com'));
  });
  it('does NOT mask date 20261224', () => {
    const result = maskPII('日期 20261224 訂單');
    assert.ok(!result.includes('[已遮蔽：付款資訊]'));
  });
  it('does NOT mask price NT$52600', () => {
    const result = maskPII('費用 NT$52600 含稅');
    assert.ok(!result.includes('[已遮蔽：付款資訊]'));
    assert.ok(result.includes('52600'));
  });
  it('does NOT mask Luhn-failing 16-digit sequence', () => {
    const result = maskPII('序號 4111111111111112');
    assert.ok(!result.includes('[已遮蔽：付款資訊]'));
  });

  // ── 全形字元 ──
  it('handles full-width digits in ID after normalize', () => {
    // Ａ１２３４５６７８９ after NFKC → A123456789
    const result = maskPII('Ａ１２３４５６７８９');
    assert.ok(result.includes('[已遮蔽：身分證]'));
  });

  // ── 多項同時 ──
  it('masks both ID and card in same message', () => {
    const result = maskPII('身分證 A223456789 卡號 4111111111111111');
    assert.ok(result.includes('[已遮蔽：身分證]'));
    assert.ok(result.includes('[已遮蔽：付款資訊]'));
  });

  // ── 傳回原值 ──
  it('returns original text unchanged when no PII', () => {
    // No PII → original text returned as-is, full-width punctuation preserved
    const msg = '請問你們方案費用是多少？';
    assert.equal(maskPII(msg), msg);
  });
  it('returns non-string as-is', () => {
    assert.equal(maskPII(null), null);
  });
});
