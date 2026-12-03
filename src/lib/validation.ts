export const PASSCODE_MIN_LENGTH = 8;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type FieldErrors = Partial<Record<'name' | 'email' | 'passcode' | 'age' | 'confirm', string>>;

export function validateEmail(value: string): string | null {
  const email = value.trim();
  if (!email) return 'Email is required.';
  if (!EMAIL_PATTERN.test(email)) return 'Enter a valid email address.';
  return null;
}

export function validatePasscode(value: string, label = 'Passcode'): string | null {
  if (!value) return `${label} is required.`;
  if (value.length < PASSCODE_MIN_LENGTH) {
    return `${label} must be at least ${PASSCODE_MIN_LENGTH} characters.`;
  }
  return null;
}

export function validateRegister(input: {
  name: string;
  email: string;
  passcode: string;
  age: string;
}): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.name.trim()) errors.name = 'Full legal name is required.';
  const emailError = validateEmail(input.email);
  if (emailError) errors.email = emailError;
  const passcodeError = validatePasscode(input.passcode);
  if (passcodeError) errors.passcode = passcodeError;
  const age = Number(input.age);
  if (!input.age.trim() || !Number.isInteger(age) || age < 18 || age > 80) {
    errors.age = 'Age must be a whole number from 18 to 80.';
  }
  return errors;
}

export function validateLogin(input: { email: string; passcode: string }): FieldErrors {
  const errors: FieldErrors = {};
  const emailError = validateEmail(input.email);
  if (emailError) errors.email = emailError;
  if (!input.passcode) errors.passcode = 'Passcode is required.';
  return errors;
}

export function validateNewPasscode(passcode: string, confirm: string): FieldErrors {
  const errors: FieldErrors = {};
  const passcodeError = validatePasscode(passcode, 'New passcode');
  if (passcodeError) errors.passcode = passcodeError;
  if (!confirm) errors.confirm = 'Confirm your new passcode.';
  else if (passcode !== confirm) errors.confirm = 'The two passcodes do not match.';
  return errors;
}

export function authErrorMessage(error: { message?: string; code?: string } | null | undefined): string {
  const message = error?.message?.trim() ?? '';
  const code = error?.code ?? '';
  if (code === 'invalid_credentials' || /invalid login credentials/i.test(message)) {
    return 'Those credentials do not match an Aura Privé account.';
  }
  if (code === 'email_not_confirmed' || /email not confirmed/i.test(message)) {
    return 'Confirm your email before signing in. Check your inbox for the membership link.';
  }
  if (code === 'over_request_rate_limit' || /rate limit/i.test(message)) {
    return 'Too many attempts. Wait a moment, then try again.';
  }
  if (/already registered|already been registered|user already exists/i.test(message)) {
    return 'An account with this email already exists. Sign in, or reset your passcode.';
  }
  return message || 'The membership desk could not complete that request.';
}
