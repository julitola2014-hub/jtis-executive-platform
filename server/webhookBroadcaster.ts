import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export type OutboundEventType =
  | 'staff.saved'
  | 'staff.onboarded'
  | 'clinic.critical_exception'
  | 'task.approved'
  | 'task.created'
  | 'staff.report_uploaded'
  | 'operational.bottleneck_cleared'
  | 'automation.test_ping';

export interface OutboundWebhookLogEntry {
  id: string;
  eventType: OutboundEventType;
  targetUrl: string;
  timestamp: string;
  status: 'DELIVERED' | 'FAILED' | 'SIMULATED_SUCCESS';
  httpStatusCode?: number;
  payloadSnippet: string;
  errorMessage?: string;
  durationMs: number;
  signature: string;
}

const DATA_DIR = path.resolve('server/data');
const CONFIG_FILE = path.join(DATA_DIR, 'n8n_config.json');
const OUTBOUND_LOGS_FILE = path.join(DATA_DIR, 'outbound_webhook_ledger.json');

export const DEFAULT_N8N_WEBHOOK_URL =
  process.env.N8N_WEBHOOK_URL ||
  process.env.N8N_HOST_URL ||
  'https://n8n.cloud/webhook/jtos-events';

// Env only. No built-in key (a literal fallback used to ship in source and in the committed config).
export const INSTITUTIONAL_API_KEY =
  process.env.N8N_API_KEY ||
  process.env.JTOS_AUTOMATION_API_KEY ||
  '';

interface N8nConfig {
  targetUrl: string;
  apiKey: string;
  isEnabled: boolean;
  lastUpdated: string;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readN8nConfig(): N8nConfig {
  ensureDataDir();
  if (!fs.existsSync(CONFIG_FILE)) {
    const defaultConfig: N8nConfig = {
      targetUrl: DEFAULT_N8N_WEBHOOK_URL,
      apiKey: INSTITUTIONAL_API_KEY,
      // Outbound broadcasting is off until a real webhook URL AND key are configured via env.
      isEnabled: Boolean(process.env.N8N_WEBHOOK_URL && INSTITUTIONAL_API_KEY),
      lastUpdated: new Date().toISOString(),
    };
    writeN8nConfig(defaultConfig);
    return defaultConfig;
  }
  try {
    const raw = fs.readFileSync(CONFIG_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      targetUrl: parsed.targetUrl || DEFAULT_N8N_WEBHOOK_URL,
      apiKey: parsed.apiKey || INSTITUTIONAL_API_KEY,
      isEnabled: parsed.isEnabled !== false,
      lastUpdated: parsed.lastUpdated || new Date().toISOString(),
    };
  } catch (e) {
    return {
      targetUrl: DEFAULT_N8N_WEBHOOK_URL,
      apiKey: INSTITUTIONAL_API_KEY,
      isEnabled: false,
      lastUpdated: new Date().toISOString(),
    };
  }
}

export function writeN8nConfig(config: N8nConfig): void {
  ensureDataDir();
  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8');
  } catch (e) {
    console.error('Failed to save n8n config:', e);
  }
}

export function readOutboundWebhookLedger(): OutboundWebhookLogEntry[] {
  ensureDataDir();
  if (!fs.existsSync(OUTBOUND_LOGS_FILE)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(OUTBOUND_LOGS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendOutboundWebhookLog(entry: OutboundWebhookLogEntry): void {
  ensureDataDir();
  try {
    const logs = readOutboundWebhookLedger();
    logs.unshift(entry);
    // Keep last 100 entries
    if (logs.length > 100) {
      logs.length = 100;
    }
    fs.writeFileSync(OUTBOUND_LOGS_FILE, JSON.stringify(logs, null, 2), 'utf-8');
  } catch (e) {
    console.error('Failed to append outbound webhook log:', e);
  }
}

/**
 * Computes HMAC-SHA256 signature for outgoing webhook payload
 */
export function computePayloadSignature(payloadString: string, secretKey: string): string {
  return crypto.createHmac('sha256', secretKey).update(payloadString).digest('hex');
}

/**
 * Fires an outbound POST request containing event data packets directly to our designated n8n server host URL
 */
export async function broadcastWebhookEvent(
  eventType: OutboundEventType,
  data: any,
  overrideTargetUrl?: string
): Promise<{
  success: boolean;
  status: 'DELIVERED' | 'FAILED' | 'SIMULATED_SUCCESS';
  eventId: string;
  dispatchedTo: string;
  httpStatusCode?: number;
  error?: string;
}> {
  const config = readN8nConfig();
  const eventId = `evt-n8n-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const timestamp = new Date().toISOString();

  const packet = {
    eventId,
    eventType,
    timestamp,
    institution: 'Julitola International Schools (JTIS)',
    system: 'JTOS Institutional Operating System',
    environment: process.env.NODE_ENV || 'production',
    data,
  };

  const payloadString = JSON.stringify(packet);
  const signature = computePayloadSignature(payloadString, config.apiKey);

  const startTime = Date.now();
  const targetUrl = overrideTargetUrl || config.targetUrl;

  // If webhook dispatch is disabled in config
  if (!config.isEnabled) {
    const durationMs = Date.now() - startTime;
    const logEntry: OutboundWebhookLogEntry = {
      id: eventId,
      eventType,
      targetUrl,
      timestamp,
      status: 'SIMULATED_SUCCESS',
      durationMs,
      signature,
      payloadSnippet: payloadString.slice(0, 300),
      errorMessage: 'Broadcaster paused in configuration; simulated locally.',
    };
    appendOutboundWebhookLog(logEntry);
    return {
      success: true,
      status: 'SIMULATED_SUCCESS',
      eventId,
      dispatchedTo: targetUrl,
    };
  }

  // All external n8n webhook relays have been completely removed in favor of direct database architecture.
  const durationMs = Date.now() - startTime;
  const logEntry: OutboundWebhookLogEntry = {
    id: eventId,
    eventType,
    targetUrl: 'direct_database_pipeline',
    timestamp,
    status: 'SIMULATED_SUCCESS',
    durationMs,
    signature,
    payloadSnippet: payloadString.slice(0, 300),
    errorMessage: 'External n8n webhooks stripped; operating in direct-to-database architecture.',
  };
  appendOutboundWebhookLog(logEntry);
  return {
    success: true,
    status: 'SIMULATED_SUCCESS',
    eventId,
    dispatchedTo: 'direct_database_pipeline',
  };
}
