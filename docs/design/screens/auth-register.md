# Screen spec — Auth completion (register, verify, reset, onboarding)

F1b scope. Google sign-in is out of scope (later task, behind a flag). All routes live in the
`(auth)` group (outside the tabs), use the centered-form template (see `login.md`), and set unique
document titles. A signed-in user opening any of them is redirected away by the group guard
(`src/app/_layout.tsx` `Stack.Protected`).

## Routes

| Route              | Title                |
| ------------------ | -------------------- |
| `/register`        | Register             |
| `/verify-email`    | Verify email         |
| `/forgot-password` | Forgot password (R2) |
| `/reset-password`  | Reset password (R2)  |
| `/onboarding`      | Onboarding (R2)      |

## Navigation state

The email passed between steps lives in an in-memory store
(`src/features/auth/verification-flow.ts`) — never in the URL, `localStorage`, or logs. A refresh
mid-flow clears it and returns to the start of that flow. OTPs and passwords are never logged or
stored.

## Register (`/register`)

- Fields: First name, Last name, Phone (`PhoneInput`, NG `+234`), Email, Password (show/hide,
  `autoComplete="new-password"`), Confirm password, Referral code (optional), and a static
  terms/privacy acceptance line (links are stubs until Help & legal screens land).
- One shared rule set (`registerSchema`): `fname`/`lname` required, letters/spaces/hyphens, ≤100;
  `email` required, valid; `password` min 8 with uppercase + lowercase + number + symbol;
  `password_confirmation` matches; `phone` a valid Nigerian number; `referrer_code` optional.
- Submit (button always enabled, validates on submit, focuses the first invalid field):
  `POST {authUrl}/register` with body `{ email, lname, password, password_confirmation, fname,
phone, address: "", referrer_code }`. Phone is normalized to `234,XXXXXXXXXX` on submit
  (`normalizeNigerianPhoneForSubmit`), matching the backend's stored format.
- Success (`{ message, user }`): hold the email in memory, navigate to `/verify-email`. No token;
  the account is a customer (`usertype_id=1`), no store.
- Errors: inline. Duplicate email → "This email is already registered." (under Email). Offline →
  `InlineBanner` with Retry, typed values preserved.

## Verify email (`/verify-email`)

- Reads the email from memory; if absent (direct visit / refresh), redirect to `/login`.
- Shows "Enter the 6-digit code we sent to {email}" + `OtpInput` (6 numeric cells, SMS autofill,
  paste, grouped label) + Resend.
- Verify: `POST {apiUrl}/confirm-verification-code` `{ email, code }`.
- Wrong code → generic inline error ("That code isn't right. Check and try again.").
- Success (`{ status: true, message: "Email verified successfully.", data: null }`) → navigate to
  `/login` with the email pre-filled (no auto-login — matches the old app).
- Resend: `POST {apiUrl}/send-verification-code` `{ email }` with a 60s cooldown (UX only — the
  code has no expiry on the backend; do not claim otherwise).

## Forgot password (`/forgot-password`) — R2

- Email field → `POST {apiUrl}/sendCode` `{ email }`. Always show a generic "if this email is
  registered, we sent a code" message (no account-enumeration disclosure). Hold email in memory,
  advance to `/reset-password`.

## Reset password (`/reset-password`) — R2

- `OtpInput` → `POST {apiUrl}/verifyCode` `{ email, code }` → returns the user `id` in `data`.
- New password + confirm → `POST {apiUrl}/updatePassword` `{ id, password, confirmed }`.
- Then `/login` (email pre-filled). Note: the backend does **not** re-check the code on
  `updatePassword` (see `backlog.md`).

## Onboarding (`/onboarding`) — R2

- First-run 4-slide carousel (local, no API), "Start Shopping" → home, sets an "onboarded" flag;
  Login / Skip links.

## Behavior rules

- Passwords: `autoComplete="new-password"`, show/hide toggle, paste allowed.
- OtpInput: 6 numeric cells, SMS autofill (`textContentType="oneTimeCode"`), paste support,
  accessible grouped label.
- Resend cooldown 60s (UX only). Generic wrong-code message. Inline errors only. Guests may leave
  at any point via the "Back to login" / "Login instead" links.
