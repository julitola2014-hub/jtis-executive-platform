import { test, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { sendTermiiSms, getTermiiServerConfig, setTermiiFetch, toTermiiNumber } from '../server/services/termiiClient';
import { dispatchCrisisSmsAlert } from '../server/services/smsGateway';

const KEYS = ['TERMII_API_KEY', 'VITE_TERMII_API_KEY', 'SMS_ED_NUMBER', 'SMS_CHAIRMAN_NUMBER', 'SMS_PROPRIETRESS_NUMBER', 'ED_MOBILE_PHONE', 'CHAIRMAN_MOBILE_PHONE', 'PROPRIETRESS_MOBILE_PHONE'];
beforeEach(() => { for (const k of KEYS) delete process.env[k]; setTermiiFetch(null); });
after(() => setTermiiFetch(null));

test('no key configured: NOT_CONFIGURED, and nothing is sent', async () => {
  let calls = 0;
  setTermiiFetch(async () => { calls++; return { ok: true, status: 200, json: async () => ({}) }; });
  const r = await sendTermiiSms({ to: '2348031234567', sms: 'hi' });
  assert.equal(r.status, 'NOT_CONFIGURED');
  assert.equal(calls, 0);
});

test('placeholder key counts as not configured', () => {
  process.env.TERMII_API_KEY = 'MY_TERMII_API_KEY';
  assert.equal(getTermiiServerConfig().isConfigured, false);
});

test('accepted by Termii: SENT (never DELIVERED), with the message id; the key is in the request body only', async () => {
  process.env.TERMII_API_KEY = 'real-looking-key-123456';
  let seen: any;
  setTermiiFetch(async (url, init) => { seen = { url, body: JSON.parse(init.body) }; return { ok: true, status: 200, json: async () => ({ code: 'ok', message_id: 'm-1', message: 'Successfully Sent' }) }; });
  const r = await sendTermiiSms({ to: '2348031234567', sms: 'hi' });
  assert.equal(r.status, 'SENT');
  assert.equal(r.messageId, 'm-1');
  assert.equal(seen.body.api_key, 'real-looking-key-123456');
  assert.equal(seen.body.to, '2348031234567');
});

test('Termii rejection and network failure are FAILED, not success', async () => {
  process.env.TERMII_API_KEY = 'real-looking-key-123456';
  setTermiiFetch(async () => ({ ok: false, status: 400, json: async () => ({ message: 'Insufficient balance' }) }));
  const bad = await sendTermiiSms({ to: '2348031234567', sms: 'hi' });
  assert.equal(bad.status, 'FAILED');
  assert.match(bad.error!, /Insufficient balance/);
  setTermiiFetch(async () => { throw new Error('ECONNRESET'); });
  assert.equal((await sendTermiiSms({ to: '2348031234567', sms: 'hi' })).status, 'FAILED');
});

test('crisis alert logs the TRUE status per recipient: SENT only when Termii accepted, never a fake DELIVERED', async () => {
  process.env.TERMII_API_KEY = 'real-looking-key-123456';
  // (Digits like 1234567 are rejected by the gateway's placeholder safeguard, so use realistic-looking numbers.)
  process.env.SMS_ED_NUMBER = '08037265418';
  process.env.SMS_CHAIRMAN_NUMBER = '08024817365';
  process.env.SMS_PROPRIETRESS_NUMBER = '08051938274';
  const sentTo: string[] = [];
  setTermiiFetch(async (_u, init) => {
    const b = JSON.parse(init.body); sentTo.push(b.to);
    return b.to === '2348024817365'
      ? { ok: false, status: 400, json: async () => ({ message: 'Invalid number' }) }
      : { ok: true, status: 200, json: async () => ({ code: 'ok', message_id: `m-${b.to}` }) };
  });
  const logs = await dispatchCrisisSmsAlert({ title: 'Bus fault', department: 'Fleet', breachedVariable: 'Brake test', severity: 'CRITICAL' });
  assert.ok(logs.length >= 1);
  assert.ok(logs.every((l) => l.status !== 'DELIVERED'), 'nothing may claim DELIVERED without a delivery receipt');
  const byPhone = Object.fromEntries(logs.map((l) => [l.phoneNumber, l.status]));
  assert.equal(byPhone['08024817365'], 'FAILED');
  assert.equal(byPhone['08037265418'], 'SENT');
  assert.ok(sentTo.every((n) => /^234\d{10}$/.test(n)), 'numbers are sent to Termii in international format');
  assert.equal(sentTo.length, logs.filter((l) => l.status !== 'SUPPRESSED_PLACEHOLDER').length, 'one real transmission per valid recipient');
});

test('crisis alert with no key: NOT_CONFIGURED, not DELIVERED', async () => {
  process.env.SMS_ED_NUMBER = '08037265418';
  const logs = await dispatchCrisisSmsAlert({ title: 'x', department: 'y', breachedVariable: 'z' });
  assert.ok(logs.length >= 1);
  assert.ok(logs.every((l) => ['NOT_CONFIGURED', 'SUPPRESSED_PLACEHOLDER'].includes(l.status)));
});

test('toTermiiNumber: every common Nigerian format becomes 234XXXXXXXXXX', () => {
  for (const n of ['08037265418', '+2348037265418', '2348037265418', '8037265418', '0803 726 5418', '+234 (0) 803 726 5418', '002348037265418']) {
    assert.equal(toTermiiNumber(n), '2348037265418', n);
  }
});
