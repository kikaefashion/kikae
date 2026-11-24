# Screen spec — Auth completion (register, verify, reset, onboarding)

F1b scope. Google sign-in is out of scope (later task, behind a flag). `/register`,
`/verify-email`, `/forgot-password` and `/reset-password` live in the `(auth)` group (outside the
tabs), use the centered-form template (see `login.md`), and set unique document titles. A signed-in
user opening any of them is redirected away by the group guard (`src/app/_layout.tsx`
`Stack.Protected`). `/onboarding` is a root route (not in `(auth)`) because it is shown after
sign-in.

## Routes

| Route              | Title                 |
| ------------------ | --------------------- |
| `/register`        | Register              |
| `/verify-email`    | Verify email          |
| `/forgot-password` | Forgot password (R2)  |
| `/reset-password`  | Reset password (R2)   |
| `/onboarding`      | Onboarding (R2, root) |

## Navigation state

The email passed between steps (register → verify, forgot → reset, reset → login prefill) and the
post-reset login banner live in an in-memory store (`src/features/auth/verification-flow.ts`) —
never in the URL, `localStorage`, or logs. A refresh mid-flow clears them and returns to the start
of that flow. OTPs and passwords are never logged or stored.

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

- Email field + submit → `POST {apiUrl}/sendCode` `{ email }`. The outcome is always neutral
  ("if this email is registered, we sent a code") — identical for known and unknown emails, so the
  screen never discloses account existence (beyond what the backend already leaks). Holds the email
  in memory and advances to `/reset-password`. No confirm dialog (this sends a code; it is not an
  immediate reset).

## Reset password (`/reset-password`) — R2

- Reads the email from memory; if absent (direct visit / refresh), redirects to `/login`.
- Shows "Enter the 6-digit code we sent to {email}" + `OtpInput` + Resend (60s UX cooldown, same as
  R1 — the code has no expiry on the backend; do not claim otherwise).
- One submit: `POST {apiUrl}/verifyCode` `{ email, code }` → user `id` in `data`, then
  `POST {apiUrl}/updatePassword` `{ id, password, confirmed }` (new password + confirm, shared
  password rules, show/hide, `autoComplete="new-password"`, paste allowed).
- Success → `/login` with a neutral banner "Password updated. Log in with your new password." and
  the email pre-filled. Never auto-login, never create a session. The backend does **not** re-check
  the code on `updatePassword` (see `backlog.md`).

## Onboarding (`/onboarding`) — R2 (root route, outside `(auth)`)

- First-run 4-slide local carousel (no API). Shown once per install after the first sign-in (login
  or registration); stores only a boolean "seen" flag (never account data), skippable.
- "Start Shopping" (final slide) and "Skip" both set the flag and go home.

## Behavior rules

- Passwords: `autoComplete="new-password"`, show/hide toggle, paste allowed.
- OtpInput: 6 numeric cells, SMS autofill (`textContentType="oneTimeCode"`), paste support,
  accessible grouped label.
- Resend cooldown 60s (UX only). Generic wrong-code message. Inline errors only. Guests may leave
  at any point via the "Back to login" / "Login instead" links.
