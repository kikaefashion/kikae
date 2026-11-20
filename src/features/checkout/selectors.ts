import type { Address } from '@/api/endpoints/address';
import { normalizeNigerianPhone } from '@/utils/phone';

/** Display phone: `+234XXXXXXXXXX`, falling back to the comma-less raw value. */
export function formatAddressPhone(phone: string | null | undefined): string {
  if (!phone) return '';
  return normalizeNigerianPhone(phone) ?? phone.replace(',', '');
}

/**
 * Outbound phone format: the legacy `234,XXXXXXXXXX` the old app's PhoneInput
 * sent (calling code + comma + local digits) — not the `+234` E.164 form.
 */
export function toLegacyPhone(normalized: string): string {
  const digits = normalized.replace(/\D/g, '');
  return `${digits.slice(0, 3)},${digits.slice(3)}`;
}

/** Normalizes a forgiving phone input and returns the legacy outbound format. */
export function formatPhoneForSubmit(input: string): string | null {
  const normalized = normalizeNigerianPhone(input);
  return normalized ? toLegacyPhone(normalized) : null;
}

/** The default address (isDefault is already coerced to boolean), else the first. */
export function preselectDefaultAddress(addresses: Address[]): Address | null {
  return addresses.find((address) => address.isDefault) ?? addresses[0] ?? null;
}
