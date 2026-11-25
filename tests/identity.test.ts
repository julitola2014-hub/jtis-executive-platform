import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import {
  authenticate,
  requireVerifiedIdentity,
  requireRoles,
  setTokenVerifier,
  resolveIdentityFromTokenUser,
  isPublicApiRoute,
  DEFAULT_VERIFIED_ROLE,
} from '../server/auth/identity';
import { requireExecutiveIngestionAuthority } from '../server/authVisibilityMiddleware';
import { extractAuthSession } from '../server/middleware/auth';

// Three fake JWT-shaped tokens map to three people. The server decides the role; nothing the client sends matters.
const JWT = (n: string) => `aaa.${n}.zzz`;
const TOKENS: Record<string, any> = {
  [JWT('teacher')]: { id: 'uid-teacher', email: 'random.teacher@example.com', emailConfirmed: true, appMetadata: {} },
  [JWT('chair')]: { id: 'uid-chair', email: 'chairman@julitola.edu.ng', emailConfirmed: true, appMetadata: {} },
  [JWT('ed')]: { id: 'uid-ed', email: 'julitola2014@gmail.com', emailConfirmed: true, appMetadata: { role: 'Executive Director' } },
  [JWT('ed-nometa')]: { id: 'uid-ed2', email: 'JULITOLA2014@gmail.com', emailConfirmed: true, appMetadata: {} },
  [JWT('unconfirmed-chair')]: { id: 'uid-fake', email: 'chairman@julitola.edu.ng', emailConfirmed: false, appMetadata: {} },
  [JWT('metarole')]: { id: 'uid-meta', email: 'someone@example.com', emailConfirmed: true, appMetadata: { role: 'Admin Officer' } },
};

let server: http.Server;
let base = '';

before(async () => {
  setTokenVerifier(async (t) => TOKENS[t] || null);
  const app = express();
  app.use(express.json());
  app.use('/api', authenticate, requireVerifiedIdentity);
  app.get('/api/health', (_q, r) => r.json({ ok: true }));
  app.post('/api/forms/submit', (_q, r) => r.json({ ok: true }));
  app.get('/api/whoami', (req, res) => {
    const s = extractAuthSession(req);
    res.json({ role: s.role, overseer: s.isTopTierOverseer, bypass: s.bypassIsolation, headerRole: req.headers['x-user-role'], q: req.query });
  });
  app.post('/api/top-only', requireRoles(['Chairman']), (_q, r) => r.json({ ok: true }));
  app.post('/api/ingest', requireExecutiveIngestionAuthority, (_q, r) => r.json({ ok: true }));
  await new Promise<void>((res) => (server = app.listen(0, res)));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => {
  setTokenVerifier(null);
  server.close();
});

const call = (path: string, init: RequestInit = {}) => fetch(base + path, init);
const bearer = (t: string, extra: Record<string, string> = {}) => ({ headers: { Authorization: `Bearer ${t}`, ...extra } });

test('no identity: protected routes return 401 (there is no default role any more)', async () => {
  assert.equal((await call('/api/whoami')).status, 401);
  assert.equal((await call('/api/whoami?bypass=true&preview=true')).status, 401);
  assert.equal((await call('/api/whoami', { headers: { 'x-user-role': 'Chairman' } })).status, 401);
  assert.equal((await call('/api/whoami', { headers: { Authorization: 'Bearer Chairman' } })).status, 401);
});

test('public allowlist: health and the website form work without a session, nothing else does', async () => {
  assert.equal((await call('/api/health')).status, 200);
  assert.equal((await call('/api/forms/submit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status, 200);
  assert.equal(isPublicApiRoute('GET', '/api/students'), false);
  assert.equal(isPublicApiRoute('POST', '/api/sms/send'), false);
});

test('a forged JWT is rejected', async () => {
  assert.equal((await call('/api/whoami', bearer('not.a.real-token'))).status, 401);
});

test('verified teacher is a non-privileged "Staff" and cannot spoof Chairman with headers or query flags', async () => {
  const r = await call('/api/whoami?bypass=true&preview=true&global=true&userRole=Chairman', bearer(JWT('teacher'), {
    'x-user-role': 'Chairman', 'x-preview-mode': 'true', 'x-governance-scope': 'GLOBAL_INSTITUTIONAL_BYPASS',
  }));
  assert.equal(r.status, 200);
  const j: any = await r.json();
  assert.equal(j.role, DEFAULT_VERIFIED_ROLE);
  assert.equal(j.overseer, false);
  assert.equal(j.bypass, false);
  assert.equal(j.headerRole, DEFAULT_VERIFIED_ROLE, 'legacy readers see the verified role, not the forged one');
  assert.deepEqual(j.q, {}, 'identity/scope query flags are scrubbed');
});

test('directory role is applied only for a verified, CONFIRMED email', async () => {
  const ok: any = await (await call('/api/whoami', bearer(JWT('chair')))).json();
  assert.equal(ok.role, 'Chairman');
  assert.equal(ok.overseer, true);
  const fake: any = await (await call('/api/whoami', bearer(JWT('unconfirmed-chair')))).json();
  assert.equal(fake.role, DEFAULT_VERIFIED_ROLE, 'an unconfirmed address must not inherit the Chairman role');
});

test('the Executive Director account resolves to the directory entry (usr-director) with or without app_metadata', () => {
  for (const t of ['ed', 'ed-nometa']) {
    const id = resolveIdentityFromTokenUser(TOKENS[JWT(t)]);
    assert.equal(id.role, 'Executive Director');
    assert.equal(id.userId, 'usr-director');
    assert.equal(id.email, 'julitola2014@gmail.com');
  }
});

test('app_metadata.role is trusted (only the service role can write it)', async () => {
  const j: any = await (await call('/api/whoami', bearer(JWT('metarole')))).json();
  assert.equal(j.role, 'Admin Officer');
});

test('requireRoles uses the verified role', async () => {
  assert.equal((await call('/api/top-only', { method: 'POST', ...bearer(JWT('teacher'), { 'x-user-role': 'Chairman' }) })).status, 403);
  assert.equal((await call('/api/top-only', { method: 'POST', ...bearer(JWT('chair')) })).status, 200);
});

test('ingestion authority: unknown callers are no longer defaulted to "Admin Officer"', async () => {
  assert.equal((await call('/api/ingest', { method: 'POST', ...bearer(JWT('teacher'), { 'x-user-role': 'Admin Officer' }) })).status, 403);
  assert.equal((await call('/api/ingest', { method: 'POST', ...bearer(JWT('metarole')) })).status, 200);
});

test('automation: no key configured means no automation access; a configured key works; the old literals do not', async () => {
  delete process.env.AUTOMATION_API_KEY; delete process.env.N8N_API_KEY; delete process.env.JTOS_AUTOMATION_API_KEY;
  for (const k of ['jtos_n8n_sec_9f8b4e72a1d6c8e3', 'jtos_live_sec_prod_n8n_77a9c2']) {
    assert.equal((await call('/api/whoami', { headers: { 'x-api-key': k } })).status, 401, `legacy key ${k.slice(0, 12)}… must be dead`);
  }
  process.env.AUTOMATION_API_KEY = 'test-automation-key-0123456789';
  assert.equal((await call('/api/whoami?apiKey=test-automation-key-0123456789')).status, 401, 'query-string keys are not accepted');
  const ok = await call('/api/whoami', { headers: { 'x-api-key': 'test-automation-key-0123456789' } });
  assert.equal(ok.status, 200);
  delete process.env.AUTOMATION_API_KEY;
});

test('resolveIdentityFromTokenUser: unknown verified account gets least privilege', () => {
  const id = resolveIdentityFromTokenUser({ id: 'u1', email: 'nobody@example.com', emailConfirmed: true });
  assert.equal(id.role, DEFAULT_VERIFIED_ROLE);
});
