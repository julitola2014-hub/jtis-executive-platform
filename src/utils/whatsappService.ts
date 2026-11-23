/**
 * WhatsApp Routing Utility for Julitola International Schools
 * 
 * Provides automated phone number sanitization to the Nigerian international 
 * 234 standard (e.g., 2348035512299) and routing to WhatsApp Web / Desktop 
 * via official universal links (wa.me).
 */

export interface WhatsAppRedirectResult {
  success: boolean;
  url: string;
  sanitizedPhone: string;
  error?: string;
  formattedPhone?: string;
}

export interface PhoneValidationResult {
  isValid: boolean;
  sanitized: string;
  formatted: string;
  error?: string;
}

/**
 * Validates and sanitizes any telephone number into WhatsApp's required 234 standard:
 *  - Strips spaces, dashes, brackets, dots, and non-numeric symbols
 *  - Removes international dial prefixes like '00234' or '+234'
 *  - Strips accidental redundant leading zeros after country code (e.g. +234 0803... -> 234803...)
 *  - Replaces leading local '0' with '234' (e.g. 08035512299 -> 2348035512299)
 *  - Prepends '234' to 10-digit subscriber numbers (e.g. 8035512299 -> 2348035512299)
 *  - Ensures final Nigerian number is exactly 13 digits: 234 + 10-digit subscriber line
 */
export function validateAndSanitizeWhatsAppNumber(phone: string): PhoneValidationResult {
  if (!phone || typeof phone !== 'string' || !phone.trim()) {
    return {
      isValid: false,
      sanitized: '',
      formatted: '',
      error: 'Phone number cannot be blank. Please enter a valid Nigerian phone number (e.g. 0803 551 2299).',
    };
  }

  let cleaned = phone.trim();

  // Strip leading international double-zero if present (e.g. 00234...)
  if (cleaned.startsWith('00')) {
    cleaned = cleaned.substring(2);
  }

  // Strip leading '+'
  if (cleaned.startsWith('+')) {
    cleaned = cleaned.substring(1);
  }

  // Remove common punctuation: spaces, hyphens, parentheses, periods
  cleaned = cleaned.replace(/[\s\-\(\)\.]/g, '');

  // Extract only numeric digits
  const onlyDigits = cleaned.replace(/\D/g, '');

  if (!onlyDigits) {
    return {
      isValid: false,
      sanitized: '',
      formatted: '',
      error: 'No numeric digits found. Please enter a valid phone number containing digits.',
    };
  }

  cleaned = onlyDigits;

  // Handle common typo: user enters +234080... (14 digits starting with 2340)
  if (cleaned.startsWith('2340') && cleaned.length === 14) {
    cleaned = '234' + cleaned.substring(4);
  }

  // Handle 11-digit local Nigerian numbers starting with 0: (e.g. 080..., 070..., 090..., 091..., 081...)
  if (cleaned.startsWith('0') && cleaned.length === 11) {
    cleaned = '234' + cleaned.substring(1);
  }

  // Handle 10-digit subscriber numbers missing both 0 and 234 (e.g. 8035512299 or 701...)
  if (cleaned.length === 10 && /^[789]/.test(cleaned)) {
    cleaned = '234' + cleaned;
  }

  // Standard Nigerian 234 format: must be 234 followed by exactly 10 digits (13 digits total)
  if (cleaned.startsWith('234')) {
    if (cleaned.length < 13) {
      return {
        isValid: false,
        sanitized: cleaned,
        formatted: `+${cleaned}`,
        error: `Incomplete telephone number (${cleaned.length} digits). Standard Nigerian numbers require 13 digits in 234 format (e.g. +234 803 551 2299).`,
      };
    }

    if (cleaned.length > 13) {
      return {
        isValid: false,
        sanitized: cleaned,
        formatted: `+${cleaned}`,
        error: `Phone number is too long (${cleaned.length} digits). Expected a 13-digit Nigerian number (234 followed by 10 digits).`,
      };
    }

    // Ensure subscriber portion starts with valid Nigerian mobile/telecom prefix (7, 8, 9, or standard carrier)
    const subscriberFirstDigit = cleaned.charAt(3);
    if (!['7', '8', '9', '1', '2'].includes(subscriberFirstDigit)) {
      return {
        isValid: false,
        sanitized: cleaned,
        formatted: `+${cleaned}`,
        error: `Unrecognized Nigerian mobile prefix (234${subscriberFirstDigit}...). Expected mobile prefixes start with 7, 8, or 9 (e.g. 080, 081, 070, 090, 091).`,
      };
    }

    const formatted = formatWhatsAppDisplay(cleaned);
    return {
      isValid: true,
      sanitized: cleaned,
      formatted,
    };
  }

  // Allow general international numbers with 10 to 15 digits if not Nigerian
  if (cleaned.length >= 10 && cleaned.length <= 15) {
    return {
      isValid: true,
      sanitized: cleaned,
      formatted: `+${cleaned}`,
    };
  }

  return {
    isValid: false,
    sanitized: cleaned,
    formatted: `+${cleaned}`,
    error: `Invalid phone number length (${cleaned.length} digits). Please enter an 11-digit Nigerian number (e.g. 0803 551 2299) or international 234 format.`,
  };
}

/**
 * Sanitizes any Nigerian telephone format into WhatsApp's required 234 standard.
 * Returns null if the number is invalid.
 */
export function sanitizeWhatsAppNumber(phone: string): string | null {
  const result = validateAndSanitizeWhatsAppNumber(phone);
  return result.isValid ? result.sanitized : null;
}

/**
 * Formats a sanitized phone number into human-readable Nigerian international format:
 * e.g. "2348035512299" -> "+234 803 551 2299"
 */
export function formatWhatsAppDisplay(phone: string): string {
  if (!phone) return '';
  // Strip non-digits
  const digits = phone.replace(/\D/g, '');

  if (digits.startsWith('234') && digits.length === 13) {
    const prefix = digits.slice(0, 3);
    const network = digits.slice(3, 6);
    const mid = digits.slice(6, 9);
    const last = digits.slice(9);
    return `+${prefix} ${network} ${mid} ${last}`;
  }

  if (digits.length === 11 && digits.startsWith('0')) {
    const network = digits.slice(0, 4);
    const mid = digits.slice(4, 7);
    const last = digits.slice(7);
    return `${network} ${mid} ${last}`;
  }

  return phone.startsWith('+') ? phone : `+${digits}`;
}

/**
 * Generates an official wa.me universal URL for the recipient and message body.
 */
export function getWhatsAppUrl(phone: string, message: string = ''): string | null {
  const sanitized = sanitizeWhatsAppNumber(phone);
  if (!sanitized) return null;

  const trimmedMsg = message ? message.trim() : '';
  const encodedText = trimmedMsg ? encodeURIComponent(trimmedMsg) : '';
  return `https://wa.me/${sanitized}${encodedText ? `?text=${encodedText}` : ''}`;
}

/**
 * Executes a WhatsApp redirect:
 * 1. Sanitizes and validates the provided phone number to the 234 format.
 * 2. URL-encodes the message text.
 * 3. Gracefully launches the WhatsApp Web / App window in a new tab.
 * 4. Catches errors and returns structured result with helpful alert messages.
 */
export function sendWhatsAppRedirect(
  phone: string,
  message: string = '',
  target: string = '_blank',
  options?: { onError?: (errMessage: string) => void; onSuccess?: (result: WhatsAppRedirectResult) => void }
): WhatsAppRedirectResult {
  try {
    const validation = validateAndSanitizeWhatsAppNumber(phone);

    if (!validation.isValid || !validation.sanitized) {
      const errorMsg =
        validation.error ||
        'Invalid phone number. Please enter a valid 11-digit Nigerian telephone number (e.g. 0803 551 2299 or +234 803 551 2299).';

      if (options?.onError) {
        options.onError(errorMsg);
      }

      return {
        success: false,
        url: '',
        sanitizedPhone: validation.sanitized,
        formattedPhone: validation.formatted,
        error: errorMsg,
      };
    }

    const trimmedMsg = message ? message.trim() : '';
    const encodedText = trimmedMsg ? encodeURIComponent(trimmedMsg) : '';
    const url = `https://wa.me/${validation.sanitized}${encodedText ? `?text=${encodedText}` : ''}`;

    if (typeof window !== 'undefined') {
      try {
        const opened = window.open(url, target, 'noopener,noreferrer');
        // Handle popup blockers gracefully
        if (!opened && target === '_blank') {
          const warnMsg =
            'Browser popup blocker may have prevented the tab from opening automatically. Click the generated wa.me link to continue.';
          const result: WhatsAppRedirectResult = {
            success: true,
            url,
            sanitizedPhone: validation.sanitized,
            formattedPhone: validation.formatted,
            error: warnMsg,
          };
          if (options?.onSuccess) options.onSuccess(result);
          return result;
        }
      } catch (winErr: any) {
        const errorMsg = `Unable to launch browser window: ${winErr?.message || 'Access blocked'}. Direct link: ${url}`;
        if (options?.onError) options.onError(errorMsg);
        return {
          success: false,
          url,
          sanitizedPhone: validation.sanitized,
          formattedPhone: validation.formatted,
          error: errorMsg,
        };
      }
    }

    const result: WhatsAppRedirectResult = {
      success: true,
      url,
      sanitizedPhone: validation.sanitized,
      formattedPhone: validation.formatted,
    };

    if (options?.onSuccess) {
      options.onSuccess(result);
    }

    return result;
  } catch (err: any) {
    const errorMsg = `Unexpected error launching WhatsApp redirect: ${err?.message || 'Please check your connection and entry'}`;
    if (options?.onError) options.onError(errorMsg);
    return {
      success: false,
      url: '',
      sanitizedPhone: '',
      error: errorMsg,
    };
  }
}

