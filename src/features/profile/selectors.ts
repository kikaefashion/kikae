import type { EditProfileInput } from '@/api/endpoints/account';
import type { CurrentUser } from '@/api/endpoints/current-user';
import {
  normalizeNigerianPhone,
  normalizeNigerianPhoneForSubmit,
} from '@/utils/phone';

import type { AccountFormValues } from './account-schema';

/** Local 10-digit display value for the `+234` `PhoneInput` prefix. */
export function displayPhone(phone: string | null | undefined): string {
  if (!phone) return '';
  const normalized = normalizeNigerianPhone(phone);
  // `normalizeNigerianPhone` returns `+234XXXXXXXXXX`; drop the 4-char `+234`.
  return normalized ? normalized.slice(4) : phone.replace(/\D/g, '');
}

/**
 * Returns only the editable fields whose value differs from the current user.
 * The phone is normalized to the outbound `234,XXXXXXXXXX` format; an unset dob
 * (`""`) becomes `null` so it is never sent as the backend's `1970-01-01`
 * sentinel.
 */
export function changedProfileFields(
  current: CurrentUser,
  values: AccountFormValues,
): EditProfileInput {
  const out: EditProfileInput = {};

  if (values.fname.trim() !== current.fname) {
    out.fname = values.fname.trim();
  }
  if (values.lname.trim() !== current.lname) {
    out.lname = values.lname.trim();
  }

  const phone = normalizeNigerianPhoneForSubmit(values.phone);
  if (phone && phone !== current.phone) {
    out.phone = phone;
  }

  const dob = values.dob.trim() ? values.dob.trim() : null;
  if (dob !== (current.dob ?? null)) {
    out.dob = dob;
  }

  return out;
}
