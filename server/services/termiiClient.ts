/**
 * Server-side Termii SMS client. The API key never leaves the server (no VITE_ variable, no client-supplied key).
 *
 * Statuses are honest:
 *   SENT            Termii accepted the message for delivery. This is NOT a handset delivery receipt.
 *   FAILED          Network error, non-2xx response, or Termii rejected it.
 *   NOT_CONFIGURED  No usable TERMII_API_KEY on the server. Nothing was sent.
 * "DELIVERED" is reserved for a real delivery receipt (Termii DLR webhook), which is not implemented yet.
 */
export type TermiiStatus = 'SENT' | 'FAILED' | 'NOT_CONFIGURED';

export interface TermiiSendResult {
  status: TermiiStatus;
  httpStatus?: number;
  messageId?: string;
  providerMessage?: string;
  error?: string;
  raw?: any;
}

const TERMII_SEND_URL = 'https://api.ng.termii.com/api/sms/send';
const TERMII_BULK_URL = 'https://api.ng.termii.com/api/sms/send/bulk';

type FetchLike = (url: string, init?: any) => Promise<{ ok: boolean; status: number; json: () => Promise<any> }>;
let fetchImpl: FetchLike = (url, init) => fetch(url, init) as any;
/** Test hook. Pass null to restore the real fetch. */
export function setTermiiFetch(f: FetchLike | null) {
  fetchImpl = f || ((url, init) => fetch(url, init) as any);
}

export function getTermiiServerConfig(): { apiKey: string; senderId: string; isConfigured: boolean } {
  let apiKey = (process.env.TERMII_API_KEY || '').trim();
  if (!apiKey && process.env.VITE_TERMII_API_KEY) {
    // Legacy name. A VITE_ variable can be inlined into the browser bundle, so rename it to TERMII_API_KEY.
    console.warn('[Termii] VITE_TERMII_API_KEY is deprecated: rename it to TERMII_API_KEY (VITE_ variables can leak into the client bundle).');
    apiKey = process.env.VITE_TERMII_API_KEY.trim();
  }
  const senderId = (process.env.TERMII_SENDER_ID || process.env.VITE_TERMII_SENDER_ID || 'JuliTola').trim();
  const isConfigured = Boolean(apiKey) && apiKey !== 'MY_TERMII_API_KEY' && !apiKey.includes('YOUR_') && apiKey.length >= 8;
  return { apiKey, senderId, isConfigured };
}

async function post(url: string, body: Record<string, any>): Promise<TermiiSendResult> {
  const { apiKey, isConfigured } = getTermiiServerConfig();
  if (!isConfigured) {
    return { status: 'NOT_CONFIGURED', error: 'TERMII_API_KEY is not configured on the server; nothing was sent.' };
  }
  try {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, api_key: apiKey }),
    });
    let data: any = {};
    try { data = await res.json(); } catch { /* non-JSON body */ }
    const accepted = res.ok && (data?.code === 'ok' || Boolean(data?.message_id) || /success/i.test(String(data?.message || '')));
    return {
      status: accepted ? 'SENT' : 'FAILED',
      httpStatus: res.status,
      messageId: data?.message_id ? String(data.message_id) : undefined,
      providerMessage: data?.message ? String(data.message) : undefined,
      error: accepted ? undefined : String(data?.message || data?.error || `Termii responded with HTTP ${res.status}`),
      raw: data,
    };
  } catch (err: any) {
    return { status: 'FAILED', error: err?.message || 'Network error contacting Termii' };
  }
}

/** Termii wants international format without "+" or leading zeros (2348031234567). Accepts 0803…, +234803…, 234803…, 803…. */
export function toTermiiNumber(raw: string): string {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('2340')) d = '234' + d.slice(4); // "+234 (0) 803…" form
  if (d.startsWith('234')) return d;
  if (d.startsWith('0')) return '234' + d.slice(1);
  if (d.length === 10) return '234' + d;
  return d;
}

export function sendTermiiSms(p: { to: string; sms: string; channel?: string; type?: string }): Promise<TermiiSendResult> {
  const { senderId } = getTermiiServerConfig();
  return post(TERMII_SEND_URL, { to: toTermiiNumber(p.to), from: senderId, sms: p.sms, type: p.type || 'plain', channel: p.channel || 'generic' });
}

export function sendTermiiBulk(p: { to: string[]; sms: string; channel?: string; type?: string }): Promise<TermiiSendResult> {
  const { senderId } = getTermiiServerConfig();
  if (p.to.length === 1) return sendTermiiSms({ to: p.to[0], sms: p.sms, channel: p.channel, type: p.type });
  return post(TERMII_BULK_URL, { to: p.to.map(toTermiiNumber), from: senderId, sms: p.sms, type: p.type || 'plain', channel: p.channel || 'generic' });
}
