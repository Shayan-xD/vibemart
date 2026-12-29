export const required = (message) => (value) => (value?.trim() ? undefined : message);

export const email = (value) => {
  if (!value?.trim()) return 'Enter your email address.';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? undefined : 'Enter an email address like name@example.com.';
};

export const personName = (value) => {
  const length = value?.trim().length || 0;
  if (!length) return 'Enter your name.';
  if (length < 2) return 'Your name needs at least 2 characters.';
  return length > 50 ? 'Your name can have up to 50 characters.' : undefined;
};

// The server has the same limits. 72 bytes is the most BCrypt can use.
export const newPassword = (value) => {
  if (!value) return 'Enter a password.';
  if (value.length < 8) return 'Use at least 8 characters.';
  return new TextEncoder().encode(value).length > 72 ? 'This password is too long. Use up to 72 characters.' : undefined;
};
