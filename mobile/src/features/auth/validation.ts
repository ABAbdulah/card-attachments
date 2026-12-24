const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The server checks the same length. */
export const MIN_PASSWORD = 8;

export const emailError = (email: string) =>
  EMAIL.test(email.trim()) ? null : 'Enter a valid email address.';

export const newPasswordError = (password: string) =>
  password.length >= MIN_PASSWORD
    ? null
    : `Use at least ${MIN_PASSWORD} characters.`;
