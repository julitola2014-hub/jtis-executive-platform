import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatNigerianPhoneNumber } from '../src/utils/smsService';
import {
  validateAndSanitizeWhatsAppNumber,
  getWhatsAppUrl,
  formatWhatsAppDisplay,
} from '../src/utils/whatsappService';

test('SMS: Nigerian numbers normalize to 234XXXXXXXXXX', () => {
  for (const input of ['08031234567', '+2348031234567', '2348031234567', '8031234567', '0803 123 4567']) {
    assert.equal(formatNigerianPhoneNumber(input), '2348031234567', input);
  }
  assert.equal(formatNigerianPhoneNumber('0703-123-4567'), '2347031234567');
});

test('SMS: junk and blanks are rejected', () => {
  assert.equal(formatNigerianPhoneNumber('12345'), null);
  assert.equal(formatNigerianPhoneNumber(''), null);
});

// KNOWN BUG, found during the audit: the common "+234 (0) 803 ..." format keeps the trunk 0 and produces an invalid number.
test('SMS: "+234 (0) 803 123 4567" should normalize to 2348031234567', { todo: 'trunk 0 not stripped: returns 23408031234567' }, () => {
  assert.equal(formatNigerianPhoneNumber('+234 (0) 803 123 4567'), '2348031234567');
});

test('WhatsApp: validation, wa.me link and display format', () => {
  const ok = validateAndSanitizeWhatsAppNumber('08031234567');
  assert.equal(ok.isValid, true);
  assert.equal(ok.sanitized, '2348031234567');
  assert.equal(getWhatsAppUrl('08031234567', 'Hi there'), 'https://wa.me/2348031234567?text=Hi%20there');
  assert.equal(formatWhatsAppDisplay('08031234567'), '0803 123 4567');
});

test('WhatsApp: invalid or blank numbers are refused and produce no link', () => {
  assert.equal(validateAndSanitizeWhatsAppNumber('12345').isValid, false);
  assert.equal(validateAndSanitizeWhatsAppNumber('').isValid, false);
  assert.equal(getWhatsAppUrl('12345', 'x'), null);
});
