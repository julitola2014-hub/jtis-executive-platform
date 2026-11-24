/**
 * Termii SMS Gateway Service for Julitola International Schools
 * 
 * Provides automated SMS delivery for Nigerian telephone numbers
 * utilizing Termii's API (https://termii.com) with intelligent normalization,
 * bulk dispatch, personalized staff welcome automation, and graceful simulation fallback.
 */

export interface TermiiOptions {
  channel?: 'generic' | 'dnd';
  senderId?: string;
  type?: 'plain' | 'unicode';
}

export interface TermiiSMSResponse {
  success: boolean;
  messageId?: string;
  code?: string;
  message: string;
  simulated: boolean;
  recipientCount: number;
  validRecipients: string[];
  invalidRecipients: string[];
  rawResponse?: any;
}

import { appFetch } from './apiResolution';

export interface StaffWelcomeRecipient {
  name: string;
  phone: string;
  formattedPhone: string | null;
  message: string;
  success: boolean;
  simulated: boolean;
  messageId?: string;
  error?: string;
}

export interface StaffWelcomeBatchResult {
  success: boolean;
  totalAttempted: number;
  totalSent: number;
  simulated: boolean;
  message: string;
  recipients: StaffWelcomeRecipient[];
}

/**
 * Normalizes any Nigerian telephone format into Termii's required international standard:
 * Country code '234' followed by the 10-digit subscriber number without '+' sign or leading zero.
 * 
 * Examples:
 *  - "+234 803 551 2299"  -> "2348035512299"
 *  - "08035512299"        -> "2348035512299"
 *  - "8035512299"         -> "2348035512299"
 *  - "2348035512299"      -> "2348035512299"
 */
export function formatNigerianPhoneNumber(phone: string): string | null {
  if (!phone) return null;

  // Strip spaces, dashes, parentheses, dots
  let cleaned = phone.trim().replace(/[\s\-\(\)\.]/g, '');

  // Strip leading plus if present
  if (cleaned.startsWith('+')) {
    cleaned = cleaned.substring(1);
  }

  // "+234 (0) 803 ..." keeps a trunk 0 after the country code: drop it (2340803... -> 234803...)
  if (cleaned.startsWith('2340') && cleaned.length === 14) {
    cleaned = '234' + cleaned.substring(4);
  }

  // If starts with leading zero (e.g., 080..., 070..., 090..., 091...)
  if (cleaned.startsWith('0') && cleaned.length >= 11) {
    cleaned = '234' + cleaned.substring(1);
  }

  // If 10 digits without leading zero or country code (e.g., 8035512299)
  if (cleaned.length === 10 && /^[789]/.test(cleaned)) {
    cleaned = '234' + cleaned;
  }

  // Standard Nigerian international format with 234 prefix should be 13 digits
  if (cleaned.startsWith('234') && cleaned.length === 13) {
    return cleaned;
  }

  // Generic international fallback (between 10 and 15 digits)
  if (cleaned.length >= 10 && cleaned.length <= 15 && /^\d+$/.test(cleaned)) {
    return cleaned;
  }

  return null;
}

/**
 * Asks the SERVER whether the Termii gateway is configured. The browser never sees the API key
 * (it used to read VITE_TERMII_API_KEY, which was inlined into the public bundle).
 */
export async function fetchSmsGatewayStatus(): Promise<{ isConfigured: boolean }> {
  try {
    const res = await appFetch('/api/sms/status');
    if (!res.ok) return { isConfigured: false };
    const data = await res.json();
    return { isConfigured: Boolean(data?.configured) };
  } catch {
    return { isConfigured: false };
  }
}

/**
 * Sends bulk SMS to a list of telephone numbers using Termii's Bulk SMS API.
 * 
 * @param telephones List of raw or formatted telephone numbers
 * @param message The SMS text body to deliver
 * @param options Additional options (channel, senderId, type)
 */
export async function sendBulkStaffSMS(
  telephones: string[],
  message: string,
  options?: TermiiOptions
): Promise<TermiiSMSResponse> {
  const channel = options?.channel || 'generic';
  const type = options?.type || 'plain';

  // Normalize telephone numbers
  const validRecipients: string[] = [];
  const invalidRecipients: string[] = [];

  for (const tel of telephones) {
    const formatted = formatNigerianPhoneNumber(tel);
    if (formatted) {
      if (!validRecipients.includes(formatted)) {
        validRecipients.push(formatted);
      }
    } else if (tel && tel.trim()) {
      invalidRecipients.push(tel.trim());
    }
  }

  if (validRecipients.length === 0) {
    return {
      success: false,
      message: 'No valid Nigerian telephone numbers provided for SMS delivery.',
      simulated: false,
      recipientCount: 0,
      validRecipients: [],
      invalidRecipients,
    };
  }

  // All sending goes through the server (/api/sms/bulk). The server holds the Termii key, decides whether the
  // gateway is live or simulated, enforces who may send, and reports the real outcome.
  try {
    const res = await appFetch('/api/sms/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: validRecipients, sms: message, channel, type }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      return {
        success: data.success ?? true,
        messageId: data.messageId || data.message_id || `tmi_${Date.now()}`,
        code: data.code || '200',
        message: data.message || `Dispatched to ${validRecipients.length} recipients via Termii.`,
        simulated: Boolean(data.simulated),
        recipientCount: validRecipients.length,
        validRecipients,
        invalidRecipients,
        rawResponse: data,
      };
    }
    return {
      success: false,
      code: String(res.status),
      message: data.error || data.message || `SMS gateway error (HTTP ${res.status}).`,
      simulated: false,
      recipientCount: 0,
      validRecipients,
      invalidRecipients,
      rawResponse: data,
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Could not reach the SMS gateway: ${err?.message || 'check your connection'}`,
      simulated: false,
      recipientCount: 0,
      validRecipients,
      invalidRecipients,
    };
  }
}

/**
 * Automates sending personalized welcome SMS messages to newly imported staff members:
 * e.g., "Welcome [Name] to the Julitola International Schools Portal. Your account is active."
 * 
 * @param staffMembers Array of staff items containing name and phone
 * @param customTemplate Optional custom message template where [Name] will be replaced
 */
export async function sendStaffWelcomeSMS(
  staffMembers: Array<{ fullName?: string; name?: string; phone: string; email?: string }>,
  customTemplate?: string
): Promise<StaffWelcomeBatchResult> {
  const template = customTemplate || 'Welcome [Name] to the Julitola International Schools (JTIS) Portal powered by JTOS. Your account is active.';
  const recipients: StaffWelcomeRecipient[] = [];
  let totalSent = 0;

  for (const staff of staffMembers) {
    const rawName = (staff.fullName || staff.name || 'Staff Member').trim();
    const rawPhone = (staff.phone || '').trim();
    const formattedPhone = formatNigerianPhoneNumber(rawPhone);
    const personalizedMessage = template.replace(/\[Name\]/g, rawName);

    if (!formattedPhone) {
      recipients.push({
        name: rawName,
        phone: rawPhone,
        formattedPhone: null,
        message: personalizedMessage,
        success: false,
        simulated: false,
        error: 'Invalid or missing telephone number',
      });
      continue;
    }

    try {
      const res = await sendBulkStaffSMS([formattedPhone], personalizedMessage);
      if (res.success) {
        totalSent++;
        recipients.push({
          name: rawName,
          phone: rawPhone,
          formattedPhone,
          message: personalizedMessage,
          success: true,
          simulated: res.simulated,
          messageId: res.messageId,
        });
      } else {
        recipients.push({
          name: rawName,
          phone: rawPhone,
          formattedPhone,
          message: personalizedMessage,
          success: false,
          simulated: res.simulated,
          error: res.message,
        });
      }
    } catch (err: any) {
      recipients.push({
        name: rawName,
        phone: rawPhone,
        formattedPhone,
        message: personalizedMessage,
        success: false,
        simulated: false,
        error: err?.message || 'Dispatch error',
      });
    }
  }

  const allSuccess = recipients.length > 0 && totalSent === recipients.filter((r) => r.formattedPhone).length;
  const simulated = recipients.some((r) => r.simulated);

  return {
    success: allSuccess || totalSent > 0,
    totalAttempted: staffMembers.length,
    totalSent,
    simulated,
    message: simulated
      ? `Simulated automated welcome SMS for ${totalSent} staff phone numbers (Termii API key pending in secret settings).`
      : `Dispatched automated welcome SMS to ${totalSent} of ${staffMembers.length} staff members via Termii.`,
    recipients,
  };
}

/**
 * Convenience helper to send a single SMS to one staff recipient.
 */
export async function sendSingleStaffSMS(
  telephone: string,
  message: string,
  options?: TermiiOptions
): Promise<TermiiSMSResponse> {
  return sendBulkStaffSMS([telephone], message, options);
}

// Re-export WhatsApp Router Utilities
export {
  sendWhatsAppRedirect,
  sanitizeWhatsAppNumber,
  formatWhatsAppDisplay,
  getWhatsAppUrl,
  type WhatsAppRedirectResult,
} from './whatsappService';

