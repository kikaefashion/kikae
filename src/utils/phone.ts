/**
 * Normalizes a Nigerian phone number to `+234XXXXXXXXXX`.
 * Forgiving input: leading `0` accepted, spaces/dashes/commas stripped,
 * `+234`/`234` country code accepted. Returns `null` when the input is not a
 * valid 10-digit Nigerian number.
 *
 * NOTE: the backend stores/returns phone as `234,8000000000` (and sometimes
 * `2348000000000`); both parse here.
 */
export function normalizeNigerianPhone(input: string): string | null {
  const digits = input.replace(/\D/g, '');

  let local = digits;
  if (local.startsWith('234') && local.length === 13) {
    local = local.slice(3);
  } else if (local.startsWith('0')) {
    local = local.slice(1);
  }

  if (local.length !== 10) {
    return null;
  }

  return `+234${local}`;
}

/**
 * Normalizes a Nigerian phone number to the outbound wire format the backend
 * stores: `234,XXXXXXXXXX` (calling code, comma, 10-digit local number) — the
 * format the old app sent and `/currentUser` returns. Forgiving input: leading
 * `0` accepted, `+234`/`234` accepted, spaces/dashes/commas stripped. Returns
 * `null` when the input is not a valid 10-digit Nigerian number.
 */
export function normalizeNigerianPhoneForSubmit(input: string): string | null {
  const digits = input.replace(/\D/g, '');

  let local = digits;
  if (local.startsWith('234') && local.length === 13) {
    local = local.slice(3);
  } else if (local.startsWith('0')) {
    local = local.slice(1);
  }

  if (local.length !== 10) {
    return null;
  }

  return `234,${local}`;
}
