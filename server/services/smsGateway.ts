import dotenv from 'dotenv';
import { sendTermiiSms } from './termiiClient.js';
dotenv.config();

export interface EmergencyRecipient {
  name: string;
  role: string;
  destinationEnvVar: string;
  phoneNumber: string;
  carrier: string;
  isConfigured: boolean;
  status: 'ACTIVE_ROUTED' | 'PENDING_REAL_ASSIGNMENT' | 'SUPPRESSED';
}

export interface SmsDispatchLog {
  recipientName: string;
  role: string;
  phoneNumber: string;
  carrier: string;
  /** SENT = accepted by Termii (not a handset receipt). DELIVERED is reserved for a real delivery receipt. */
  status: 'SENT' | 'FAILED' | 'NOT_CONFIGURED' | 'DELIVERED' | 'SUPPRESSED_PLACEHOLDER' | 'QUEUED' | 'TRANSMITTING';
  messageId: string;
  timestamp: string;
  payloadText: string;
  safeguardNote?: string;
  providerMessageId?: string;
}

/**
 * Validation safeguard: Check if a phone number is a valid carrier endpoint
 * and strictly reject any placeholder characters, dummy templates, or demo strings.
 */
export function validateDestinationPhone(phone?: string | null): {
  isValid: boolean;
  sanitized: string;
  reason?: string;
} {
  if (!phone || typeof phone !== 'string') {
    return { isValid: false, sanitized: '', reason: 'Phone number is empty or undefined' };
  }

  const trimmed = phone.trim();

  // Pattern detection for known dummy/template numbers and placeholder strings
  const forbiddenPatterns = [
    '555 0191',
    '555 0100',
    '555 0188',
    '5550191',
    '5550100',
    '5550188',
    '555-01',
    '555 01',
    '555',
    '0000',
    '123456',
    'placeholder',
    'template',
    'dummy',
    'test',
    'xxxx',
  ];

  const lower = trimmed.toLowerCase();
  for (const pattern of forbiddenPatterns) {
    if (lower.includes(pattern)) {
      return {
        isValid: false,
        sanitized: trimmed,
        reason: `Destination phone contains template/placeholder pattern "${pattern}"`,
      };
    }
  }

  // Strip spaces, dashes, parentheses to check numerical digits
  const digitOnly = trimmed.replace(/\D/g, '');
  if (digitOnly.length < 10) {
    return {
      isValid: false,
      sanitized: trimmed,
      reason: `Phone number digits length (${digitOnly.length}) is below valid telecom threshold`,
    };
  }

  return { isValid: true, sanitized: trimmed };
}

/**
 * Pull dynamic emergency routing directives strictly mapped to production environment variables.
 * Absolutely no hardcoded dummy numbers.
 */
export function getEmergencyRoutingDirectives(): EmergencyRecipient[] {
  // 1. Executive Director Destination: process.env.SMS_ED_NUMBER (or ED_MOBILE_PHONE)
  const edRawPhone = process.env.SMS_ED_NUMBER || process.env.ED_MOBILE_PHONE || '';
  const edValidation = validateDestinationPhone(edRawPhone);

  // 2. Chairman Destination: process.env.SMS_CHAIRMAN_NUMBER (or CHAIRMAN_MOBILE_PHONE)
  const chairmanRawPhone = process.env.SMS_CHAIRMAN_NUMBER || process.env.CHAIRMAN_MOBILE_PHONE || '';
  const chairmanValidation = validateDestinationPhone(chairmanRawPhone);

  // 3. Proprietress Destination: process.env.SMS_PROPRIETRESS_NUMBER (or PROPRIETRESS_MOBILE_PHONE)
  const proprietressRawPhone = process.env.SMS_PROPRIETRESS_NUMBER || process.env.PROPRIETRESS_MOBILE_PHONE || '';
  const proprietressValidation = validateDestinationPhone(proprietressRawPhone);

  // Dynamic names (or fallback to real assigned institutional leaders)
  const edName = process.env.ED_NAME || 'Oluwaseun Bamidele';
  const chairmanName =
    process.env.SMS_CHAIRMAN_NAME ||
    process.env.REACT_APP_CHAIRMAN_NAME ||
    process.env.VITE_CHAIRMAN_NAME ||
    process.env.CHAIRMAN_NAME ||
    '';
  const proprietressName =
    process.env.SMS_PROPRIETRESS_NAME ||
    process.env.REACT_APP_PROPRIETRESS_NAME ||
    process.env.VITE_PROPRIETRESS_NAME ||
    process.env.PROPRIETRESS_NAME ||
    '';

  return [
    {
      name: edName,
      role: 'Executive Director',
      destinationEnvVar: 'SMS_ED_NUMBER',
      phoneNumber: edValidation.isValid ? edValidation.sanitized : '',
      carrier: 'MTN-NIGERIA-CORP',
      isConfigured: edValidation.isValid,
      status: edValidation.isValid ? 'ACTIVE_ROUTED' : 'PENDING_REAL_ASSIGNMENT',
    },
    {
      name: chairmanName || 'Chairman of the Board',
      role: 'Chairman of the Board',
      destinationEnvVar: 'SMS_CHAIRMAN_NUMBER',
      phoneNumber: chairmanValidation.isValid ? chairmanValidation.sanitized : '',
      carrier: 'AIRTEL-ENTERPRISE',
      isConfigured: chairmanValidation.isValid,
      status: chairmanValidation.isValid ? 'ACTIVE_ROUTED' : 'PENDING_REAL_ASSIGNMENT',
    },
    {
      name: proprietressName || 'Proprietress & Trustee',
      role: 'Proprietress & Trustee',
      destinationEnvVar: 'SMS_PROPRIETRESS_NUMBER',
      phoneNumber: proprietressValidation.isValid ? proprietressValidation.sanitized : '',
      carrier: 'GLO-EXECUTIVE',
      isConfigured: proprietressValidation.isValid,
      status: proprietressValidation.isValid ? 'ACTIVE_ROUTED' : 'PENDING_REAL_ASSIGNMENT',
    },
  ];
}

/**
 * Dispatch an emergency crisis SMS alert to the configured executive governance endpoints.
 * Safeguard: Automatically aborts payload delivery if recipient phone fails validation.
 */
export async function dispatchCrisisSmsAlert(params: {
  title: string;
  department: string;
  breachedVariable: string;
  severity?: 'HIGH' | 'CRITICAL';
}): Promise<SmsDispatchLog[]> {
  const directives = getEmergencyRoutingDirectives();
  const now = new Date();
  const timestampStr = now.toISOString();
  const dispatches: SmsDispatchLog[] = [];

  for (let idx = 0; idx < directives.length; idx++) {
    const recipient = directives[idx];
    const msgId = `SMS-NIG-${now.getTime()}-${idx + 1}`;
    const payloadText = `[CRISIS CODE-RED ALERT] JULITOLA INTERNATIONAL SCHOOLS: ${params.title.toUpperCase()}. Var: ${params.breachedVariable}. Dept: ${params.department}. Immediate Executive dual sign-off protocol activated. Timestamp: ${now.toLocaleTimeString('en-GB')}.`;

    const validation = validateDestinationPhone(recipient.phoneNumber);

    if (!validation.isValid) {
      console.warn(
        `[SMS Gateway Safeguard] Suppressed SMS transmission for ${recipient.role} (${recipient.name}). Reason: ${validation.reason}. Target destination env: ${recipient.destinationEnvVar}. No automated payload transmitted.`
      );

      dispatches.push({
        recipientName: recipient.name || 'Position Pending Real Assignment',
        role: recipient.role,
        phoneNumber: recipient.phoneNumber || 'NOT_CONFIGURED',
        carrier: recipient.carrier,
        status: 'SUPPRESSED_PLACEHOLDER',
        messageId: msgId,
        timestamp: timestampStr,
        payloadText,
        safeguardNote: `Delivery aborted: ${validation.reason}. Ensure ${recipient.destinationEnvVar} is set to a verified carrier number.`,
      });
      continue;
    }

    // Real transmission through the server-side Termii gateway. The status reflects what actually happened.
    const result = await sendTermiiSms({ to: validation.sanitized, sms: payloadText, channel: 'generic' });
    console.log(`[SMS Gateway] ${recipient.role} -> ${validation.sanitized}: ${result.status}${result.error ? ` (${result.error})` : ''}`);

    dispatches.push({
      recipientName: recipient.name,
      role: recipient.role,
      phoneNumber: validation.sanitized,
      carrier: recipient.carrier,
      status: result.status,
      messageId: result.messageId || msgId,
      providerMessageId: result.messageId,
      timestamp: timestampStr,
      payloadText,
      safeguardNote: result.status === 'SENT' ? undefined : result.error,
    });
  }

  return dispatches;
}
