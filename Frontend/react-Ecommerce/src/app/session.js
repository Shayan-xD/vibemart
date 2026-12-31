// Keeps the login across page refreshes. The server checks the token again on every page load.
const TOKEN_KEY = 'token';
const USER_KEY = 'vibemart.user';

function tokenExpired(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

export function getToken() {
  const token = localStorage.getItem(TOKEN_KEY);
  return token && !tokenExpired(token) ? token : null;
}

// For requests that only the logged-in shopper may make
export const auth = () => ({ headers: { Authorization: `Bearer ${getToken()}` } });

export function saveSession(user, token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  const { id, name, email } = user;
  localStorage.setItem(USER_KEY, JSON.stringify({ id, name, email }));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function loadSession() {
  if (!getToken()) {
    clearSession();
    return null;
  }
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}
