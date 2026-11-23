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
 * Retrieves Termii configuration from environment variables.
 */
export function getTermiiConfig() {
  const env = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : ({} as any);
  const apiKey = (env.VITE_TERMII_API_KEY || '').trim();
  const senderId = (env.VITE_TERMII_SENDER_ID || 'JuliTola').trim();

  const isConfigured = Boolean(
    apiKey &&
    apiKey !== 'MY_TERMII_API_KEY' &&
    !apiKey.includes('YOUR_') &&
    apiKey.length >= 8
  );

  return {
    apiKey,
    senderId: senderId || 'JuliTola',
    isConfigured,
  };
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
  const { apiKey, senderId: defaultSender, isConfigured } = getTermiiConfig();
  const senderId = options?.senderId || defaultSender || 'JuliTola';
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
      simulated: !isConfigured,
      recipientCount: 0,
      validRecipients: [],
      invalidRecipients,
    };
  }

  // Simulation Mode if Termii API Key is not yet configured in environment variables
  if (!isConfigured) {
    const simId = `sim_termii_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    console.info(
      `[Termii Gateway Simulation] VITE_TERMII_API_KEY is not set or using placeholder.\n` +
      `Simulating SMS dispatch to ${validRecipients.length} numbers:\n` +
      `Recipients: ${validRecipients.join(', ')}\n` +
      `Sender ID: ${senderId} | Channel: ${channel}\n` +
      `Message: "${message}"`
    );

    return {
      success: true,
      messageId: simId,
      code: 'simulated_ok',
      message: `Termii simulation: SMS successfully broadcast to ${validRecipients.length} phone numbers. (To send live SMS, set your VITE_TERMII_API_KEY in .env).`,
      simulated: true,
      recipientCount: validRecipients.length,
      validRecipients,
      invalidRecipients,
    };
  }

  // Attempt 1: Call local Express backend proxy route to bypass potential browser CORS
  try {
    const proxyRes = await appFetch('/api/sms/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: validRecipients,
        from: senderId,
        sms: message,
        channel,
        type,
        apiKey,
      }),
    });

    if (proxyRes.ok) {
      const data = await proxyRes.json();
      return {
        success: data.success ?? true,
        messageId: data.message_id || data.data?.message_id || `tmi_${Date.now()}`,
        code: data.code || '200',
        message: data.message || `Dispatched to ${validRecipients.length} recipients via Termii.`,
        simulated: data.simulated ?? false,
        recipientCount: validRecipients.length,
        validRecipients,
        invalidRecipients,
        rawResponse: data,
      };
    }
  } catch (proxyErr) {
    console.warn('Backend proxy /api/sms/bulk unreachable, trying direct Termii API fetch:', proxyErr);
  }

  // Attempt 2: Direct call to Termii API endpoint (https://api.ng.termii.com)
  try {
    const isSingle = validRecipients.length === 1;
    const url = isSingle
      ? 'https://api.ng.termii.com/api/sms/send'
      : 'https://api.ng.termii.com/api/sms/send/bulk';

    const payload = isSingle
      ? {
          to: validRecipients[0],
          from: senderId,
          sms: message,
          type,
          channel,
          api_key: apiKey,
        }
      : {
          to: validRecipients,
          from: senderId,
          sms: message,
          type,
          channel,
          api_key: apiKey,
        };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json().catch(() => ({}));

    if (response.ok && (result.code === 'ok' || result.message_id || result.status === 200 || result.message?.toLowerCase().includes('success'))) {
      return {
        success: true,
        messageId: result.message_id || `tmi_${Date.now()}`,
        code: result.code || 'ok',
        message: result.message || `Successfully sent via Termii to ${validRecipients.length} recipients.`,
        simulated: false,
        recipientCount: validRecipients.length,
        validRecipients,
        invalidRecipients,
        rawResponse: result,
      };
    } else {
      const errorMsg = result.message || result.error || response.statusText || 'Termii SMS API error';
      console.error('Termii API responded with error:', result);
      return {
        success: false,
        code: String(response.status),
        message: `Termii dispatch failed: ${errorMsg}`,
        simulated: false,
        recipientCount: 0,
        validRecipients,
        invalidRecipients,
        rawResponse: result,
      };
    }
  } catch (directErr: any) {
    console.error('Failed to communicate with Termii API:', directErr);
    return {
      success: false,
      message: `Network error connecting to Termii: ${directErr?.message || 'Check internet connection and CORS settings'}`,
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
  const { isConfigured } = getTermiiConfig();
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
        simulated: !isConfigured,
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
        simulated: !isConfigured,
        error: err?.message || 'Dispatch error',
      });
    }
  }

  const allSuccess = recipients.length > 0 && totalSent === recipients.filter((r) => r.formattedPhone).length;
  const simulated = !isConfigured || recipients.some((r) => r.simulated);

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

