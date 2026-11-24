import { supabase } from '../supabaseClient';
/**
 * Application Network & API Path Routing Resolution Utility
 * 
 * Internal preview connector script for Google AI Studio workspace & preview iframe environments.
 * Pulls from the same cross-account query criteria defined in `server/middleware/auth.ts` to ensure
 * that requests in both builder preview and executive live view execute under the global institutional
 * database scope rather than dropping back to isolated or mock 14-student parameters.
 * Both builder preview and executive live view strictly bind to our live school registries (301 students, 63 staff).
 */

/**
 * Top-tier institutional overseer roles that possess whole-institution governance purview.
 * Synchronized strictly with server/middleware/auth.ts
 */
export const TOP_TIER_OVERSEER_ROLES = [
  'chairman',
  'executive director',
  'executive director (ed)',
  'director',
  'ed',
  'proprietress',
  'board chairman',
] as const;

/**
 * Official institutional registry baselines for Julitola International Schools (JTIS)
 */
export const OFFICIAL_REGISTRY_STUDENTS_COUNT = 301;
export const OFFICIAL_REGISTRY_STAFF_COUNT = 63;

export interface PreviewAuthContext {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: string;
  department: string;
  isTopTierOverseer: boolean;
  isExecutive: boolean;
  isHOD: boolean;
  bypassIsolation: boolean;
  governanceScope: 'GLOBAL_INSTITUTIONAL_BYPASS' | 'USER_ROLE_ISOLATED';
  institutionScope: 'GLOBAL_REGISTRIES_LIVE';
  totalStudentsScope: number;
  totalStaffScope: number;
  isPreviewEnvironment: boolean;
}

/**
 * Strictly evaluates if a user role belongs to a top-level institutional overseer
 */
export function isTopTierOverseer(role?: string | null): boolean {
  if (!role) return false;
  const normalized = role.toLowerCase().trim();
  return TOP_TIER_OVERSEER_ROLES.some(
    (topRole) =>
      normalized === topRole ||
      normalized.includes('chairman') ||
      normalized.includes('executive director') ||
      normalized === 'ed' ||
      normalized === 'director' ||
      normalized === 'proprietress'
  );
}

/**
 * Evaluates whether an authenticated user context possesses whole-institution governance purview
 */
export function isGlobalInstitutionalScope(authContext: {
  bypassIsolation?: boolean;
  isTopTierOverseer?: boolean;
  isPreviewEnvironment?: boolean;
}): boolean {
  return Boolean(
    authContext.bypassIsolation ||
    authContext.isTopTierOverseer ||
    authContext.isPreviewEnvironment
  );
}

/**
 * Detects whether the current execution context is inside Google AI Studio workspace preview,
 * an embedded iframe, or a Cloud Run preview deployment.
 */
/**
 * DEPRECATED. This used to return true on localhost, inside iframes and on *.run.app hosts, which made the whole app
 * behave as a preview with an automatic Chairman identity. Identity now comes only from a verified Supabase session
 * (checked again by the server), so there is no "preview" mode. Kept so existing dashboards still compile;
 * always false.
 */
export function isGoogleAiStudioPreview(): boolean {
  return false;
}

export function getApiBaseUrl(): string {
  // In browser context, window.location.origin reliably gives the current application host
  if (typeof window !== 'undefined' && window.location && window.location.origin) {
    return window.location.origin;
  }
  return '';
}

/** Resolves a relative API route to an absolute URL on the running application host. No identity or scope params are attached. */
export function resolveApiUrl(path: string): string {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  return `${getApiBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Current Supabase access token, or null when signed out. Refreshed automatically by supabase-js. */
export async function getAccessToken(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || null;
  } catch {
    return null;
  }
}

/** API routes that work without a session (must match isPublicApiRoute in server/auth/identity.ts). */
function isPublicClientRoute(path: string, method: string): boolean {
  const p = path.split('?')[0].replace(/\/+$/, '');
  const m = method.toUpperCase();
  if (m === 'GET' && p === '/api/health') return true;
  return m === 'POST' && ['/api/public/submit', '/api/forms', '/api/forms/submit', '/api/form-submission', '/api/form-submission/submit'].includes(p);
}

/**
 * Authenticated fetch for the app's own API. Sends the Supabase access token as a Bearer token and NOTHING else about
 * identity: no role, user id, preview or bypass headers/params. The server verifies the token and decides the role.
 * When there is no session the request is not sent (it would be refused with 401 anyway).
 */
export async function appFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : (input as Request).url;
  const url = typeof input === 'string' || input instanceof URL ? resolveApiUrl(rawUrl) : rawUrl;
  const method = (init?.method || (typeof input !== 'string' && !(input instanceof URL) ? (input as Request).method : 'GET') || 'GET');
  const path = url.replace(/^https?:\/\/[^/]+/i, '');

  const headers = new Headers(init?.headers || (typeof input !== 'string' && !(input instanceof URL) ? (input as Request).headers : undefined));
  // Never let callers smuggle identity: these are ignored by the server anyway, so do not send them.
  for (const h of ['x-user-role', 'x-role', 'x-user-id', 'x-user-name', 'x-user-email', 'x-user-department', 'x-preview-mode', 'x-governance-scope', 'x-institution-scope']) headers.delete(h);

  const token = await getAccessToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  } else if (!isPublicClientRoute(path, method)) {
    return new Response(JSON.stringify({ success: false, error: 'Not signed in.', code: 'AUTH_REQUIRED' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return fetch(url, { ...init, headers });
}

/**
 * EventSource cannot send an Authorization header, so live streams carry the token as ?access_token= (accepted by the
 * server for the stream routes only). Returns null when signed out.
 */
export async function openAuthenticatedEventSource(path: string): Promise<EventSource | null> {
  const token = await getAccessToken();
  if (!token) return null;
  const sep = path.includes('?') ? '&' : '?';
  return new EventSource(resolveApiUrl(`${path}${sep}access_token=${encodeURIComponent(token)}`));
}

/** Downloads a protected API file (PDF, export) with the Bearer token, then hands it to the browser as a normal download. */
export async function downloadAuthenticatedFile(path: string, fallbackName = 'download'): Promise<void> {
  const res = await appFetch(path);
  if (!res.ok) {
    let msg = `Download failed (HTTP ${res.status}).`;
    try { msg = (await res.json())?.error || msg; } catch { /* not JSON */ }
    throw new Error(msg);
  }
  const blob = await res.blob();
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  const name = match ? decodeURIComponent(match[1]) : fallbackName;
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
}
