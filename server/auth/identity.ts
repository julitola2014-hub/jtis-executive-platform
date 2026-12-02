/**
 * Single source of truth for "who is calling" on the Express server.
 *
 * Rules (decided in Phase 1):
 *  - The server is the ONLY authority on identity and role.
 *  - Identity comes from a Supabase access token (JWT) that the server verifies itself,
 *    or from a valid server-to-server automation API key (n8n).
 *  - Nothing the client sends (x-user-* headers, ?role=, ?bypass=, ?preview=, body.userRole, "Bearer <role>")
 *    is ever believed. Those inputs are scrubbed and then overwritten with the verified values so that
 *    legacy route code that still reads the old headers receives trustworthy data.
 *  - No identity means no access: there is no default role.
 */
import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { createClient } from '@supabase/supabase-js';
import { ROLE_CREDENTIALS } from '../../src/data/authCredentials.js';
import { verifyApiKey, AUTOMATION_ROLE } from '../authVisibilityMiddleware.js';

export interface VerifiedIdentity {
  /** Directory user id when the account matches the staff directory, otherwise the Supabase user id. */
  userId: string;
  authUserId: string;
  email: string;
  name: string;
  role: string;
  department: string;
  source: 'supabase' | 'automation';
}

export interface VerifiedTokenUser {
  id: string;
  email?: string | null;
  emailConfirmed: boolean;
  appMetadata?: Record<string, any>;
  userMetadata?: Record<string, any>;
}

export type TokenVerifier = (token: string) => Promise<VerifiedTokenUser | null>;

/** Role assigned to a verified account that is not in the directory and has no app_metadata.role. Least privilege. */
export const DEFAULT_VERIFIED_ROLE = 'Staff';

const SPOOFABLE_HEADERS = [
  'x-user-role', 'x-role', 'x-user-id', 'x-user-name', 'x-user-email', 'x-user-department',
  'x-preview-mode', 'x-governance-scope', 'x-institution-scope', 'x-total-students-scope',
  'x-total-staff-scope', 'x-bypass-auth', 'role',
];
const SPOOFABLE_QUERY_KEYS = ['bypass', 'preview', 'global', 'userRole', 'userId', 'userDepartment', 'apiKey', 'api_key'];

/** Streams opened by EventSource cannot send an Authorization header, so these paths (only) may carry ?access_token=. */
const QUERY_TOKEN_PATHS = new Set(['/api/realtime/stream', '/api/events', '/api/broadcast/stream']);

/** Routes reachable without identity: the public website form and a health probe. Everything else needs a verified caller. */
export function isPublicApiRoute(method: string, rawPath: string): boolean {
  const path = rawPath.split('?')[0].replace(/\/+$/, '') || '/';
  const m = method.toUpperCase();
  if (m === 'GET' && path === '/api/health') return true;
  if (m === 'POST' && ['/api/public/submit', '/api/forms', '/api/forms/submit', '/api/form-submission', '/api/form-submission/submit'].includes(path)) return true;
  return false;
}

// ---------------------------------------------------------------------------------------------
// Token verification (Supabase)
// ---------------------------------------------------------------------------------------------
let overrideVerifier: TokenVerifier | null = null;
/** Test hook. Pass null to restore the real verifier. */
export function setTokenVerifier(v: TokenVerifier | null) {
  overrideVerifier = v;
  cache.clear();
}

const cache = new Map<string, { exp: number; user: VerifiedTokenUser | null }>();
const CACHE_MS = 60_000;
let serverClient: ReturnType<typeof createClient> | null = null;

function getServerClient() {
  if (serverClient) return serverClient;
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  serverClient = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return serverClient;
}

async function verifyWithSupabase(token: string): Promise<VerifiedTokenUser | null> {
  const client = getServerClient();
  if (!client) {
    console.error('[auth] SUPABASE_URL / SUPABASE_ANON_KEY are not configured: every authenticated request will be refused.');
    return null;
  }
  const { data, error } = await client.auth.getUser(token);
  if (error || !data?.user) return null;
  const u = data.user;
  return {
    id: u.id,
    email: u.email,
    emailConfirmed: Boolean(u.email_confirmed_at || (u as any).confirmed_at),
    appMetadata: u.app_metadata || {},
    userMetadata: u.user_metadata || {},
  };
}

export async function verifyAccessToken(token: string): Promise<VerifiedTokenUser | null> {
  const key = crypto.createHash('sha256').update(token).digest('hex');
  const hit = cache.get(key);
  if (hit && hit.exp > Date.now()) return hit.user;
  let user: VerifiedTokenUser | null = null;
  try {
    user = await (overrideVerifier || verifyWithSupabase)(token);
  } catch (err: any) {
    console.error('[auth] token verification failed:', err?.message || err);
    user = null;
  }
  if (cache.size > 2000) cache.clear();
  cache.set(key, { exp: Date.now() + (user ? CACHE_MS : 5_000), user });
  return user;
}

// ---------------------------------------------------------------------------------------------
// Role resolution (server-side only)
// ---------------------------------------------------------------------------------------------
/**
 * Order of trust:
 *  1. app_metadata.role. Only the Supabase service role can write it, users cannot edit it.
 *  2. The staff directory, matched on the VERIFIED, CONFIRMED email. (Disable public sign-ups in Supabase so
 *     nobody can register a staff address; the confirmed-email check is a second line of defence.)
 *  3. DEFAULT_VERIFIED_ROLE (least privilege).
 */
export function resolveIdentityFromTokenUser(u: VerifiedTokenUser): VerifiedIdentity {
  const email = String(u.email || '').trim().toLowerCase();
  const meta = u.appMetadata || {};
  const dir = u.emailConfirmed && email ? ROLE_CREDENTIALS.find((c) => c.email.toLowerCase() === email) : undefined;
  const role = String(meta.role || dir?.role || DEFAULT_VERIFIED_ROLE).trim() || DEFAULT_VERIFIED_ROLE;
  return {
    userId: String(meta.directory_id || dir?.id || u.id),
    authUserId: u.id,
    email,
    name: String(dir?.name || meta.name || u.userMetadata?.full_name || u.userMetadata?.name || email || 'Staff Member'),
    role,
    department: String(meta.department || dir?.department || ''),
    source: 'supabase',
  };
}

// ---------------------------------------------------------------------------------------------
// Express middleware
// ---------------------------------------------------------------------------------------------
declare module 'express-serve-static-core' {
  interface Request {
    verifiedIdentity?: VerifiedIdentity | null;
  }
}

function bearerToken(req: Request): string {
  const h = String(req.headers['authorization'] || '');
  const m = /^Bearer\s+(.+)$/i.exec(h);
  const t = (m?.[1] || '').trim();
  // A real JWT has two dots. Legacy "Bearer Chairman" style values are ignored, never treated as a role.
  if (t.split('.').length === 3) return t;
  const path = req.originalUrl.split('?')[0];
  const q = typeof req.query?.access_token === 'string' ? req.query.access_token : '';
  if (QUERY_TOKEN_PATHS.has(path) && q.split('.').length === 3) return q;
  return '';
}

function automationKey(req: Request): string {
  const v = req.headers['x-api-key'] || req.headers['x-automation-key'];
  return Array.isArray(v) ? v[0] : String(v || '');
}

/** Scrubs client-supplied identity, verifies credentials, then stamps verified values onto the request. Never rejects. */
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const apiKey = automationKey(req);
  const token = bearerToken(req);

  for (const h of SPOOFABLE_HEADERS) delete req.headers[h];
  if (req.query) for (const k of SPOOFABLE_QUERY_KEYS) delete (req.query as any)[k];

  let identity: VerifiedIdentity | null = null;
  try {
    if (apiKey && verifyApiKey(apiKey).valid) {
      identity = {
        userId: 'svc-automation', authUserId: 'svc-automation', email: '', name: AUTOMATION_ROLE,
        role: AUTOMATION_ROLE, department: 'Operations & Automation Perimeter', source: 'automation',
      };
      (req as any).isAutomation = true;
    } else if (token) {
      const user = await verifyAccessToken(token);
      if (user) identity = resolveIdentityFromTokenUser(user);
    }
  } catch (err) {
    console.error('[auth] authenticate error:', err);
  }

  req.verifiedIdentity = identity;
  if (identity) {
    req.headers['x-user-role'] = identity.role;
    req.headers['x-user-id'] = identity.userId;
    req.headers['x-user-name'] = identity.name;
    req.headers['x-user-email'] = identity.email;
    req.headers['x-user-department'] = identity.department;
    (req as any).userRole = identity.role;
    (req as any).userId = identity.userId;
  }
  next();
}

/** Global gate: refuse any /api request that has no verified identity, except the explicit public allowlist. */
export function requireVerifiedIdentity(req: Request, res: Response, next: NextFunction) {
  if (req.verifiedIdentity) return next();
  if (isPublicApiRoute(req.method, req.originalUrl)) return next();
  return res.status(401).json({ success: false, error: 'Authentication required.', code: 'AUTH_REQUIRED' });
}

export function getVerifiedIdentity(req: Request): VerifiedIdentity | null {
  return req.verifiedIdentity || null;
}

/** Route-level role guard. Compares against the VERIFIED role, case-insensitively. */
export function requireRoles(allowed: readonly string[]) {
  const set = new Set(allowed.map((r) => r.toLowerCase()));
  return (req: Request, res: Response, next: NextFunction) => {
    const id = req.verifiedIdentity;
    if (!id) return res.status(401).json({ success: false, error: 'Authentication required.', code: 'AUTH_REQUIRED' });
    if (!set.has(id.role.toLowerCase())) {
      return res.status(403).json({ success: false, error: `Role "${id.role}" is not authorized for this action.`, code: 'ROLE_NOT_AUTHORIZED' });
    }
    next();
  };
}
