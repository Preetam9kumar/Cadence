import { AUTH_STORAGE_KEY, loadFirebaseConfig } from './config.js';

const IDENTITY_BASE = 'https://identitytoolkit.googleapis.com/v1/accounts';
const SECURE_TOKEN_URL = 'https://securetoken.googleapis.com/v1/token';
const REFRESH_BUFFER_MS = 2 * 60 * 1000; // Refresh 2 minutes before expiry

function friendlyAuthError(code) {
  const map = {
    INVALID_LOGIN_CREDENTIALS: 'Invalid email or password.',
    EMAIL_NOT_FOUND: 'No Cadence account found for this email.',
    INVALID_PASSWORD: 'Incorrect password.',
    INVALID_EMAIL: 'Please enter a valid email address.',
    USER_DISABLED: 'This account has been disabled.',
    TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many attempts. Please wait a moment and try again.',
    API_KEY_INVALID: 'Invalid Firebase Web API Key. Check Extension Settings.',
    TOKEN_EXPIRED: 'Session expired. Please sign in again.',
    INVALID_REFRESH_TOKEN: 'Session expired. Please sign in again.',
    OPERATION_NOT_ALLOWED: 'Email/Password sign-in is disabled in Firebase Auth.',
  };
  return map[code] || (code ? code.replace(/_/g, ' ') : 'Authentication failed.');
}

async function parseErrorResponse(res) {
  try {
    const body = await res.json();
    const rawCode = body?.error?.message?.split(' ')?.[0] || '';
    return friendlyAuthError(rawCode);
  } catch {
    return `Authentication error (HTTP ${res.status}).`;
  }
}

export async function getStoredSession() {
  const result = await chrome.storage.local.get(AUTH_STORAGE_KEY);
  return result[AUTH_STORAGE_KEY] || null;
}

export async function clearSession() {
  await chrome.storage.local.remove(AUTH_STORAGE_KEY);
}

async function saveSession(session) {
  await chrome.storage.local.set({ [AUTH_STORAGE_KEY]: session });
  return session;
}

export async function signInWithEmailPassword(email, password) {
  const config = await loadFirebaseConfig();
  if (!config.apiKey) {
    throw new Error('This extension build is missing the Firebase Web API Key in lib/config.js.');
  }

  const endpoint = `${IDENTITY_BASE}:signInWithPassword?key=${encodeURIComponent(config.apiKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: String(email || '').trim(),
      password: String(password || ''),
      returnSecureToken: true,
    }),
  });

  if (!res.ok) {
    throw new Error(await parseErrorResponse(res));
  }

  const data = await res.json();
  const expiresInMs = Number(data.expiresIn || 3600) * 1000;
  return saveSession({
    uid: data.localId,
    email: data.email,
    displayName: data.displayName || '',
    idToken: data.idToken,
    refreshToken: data.refreshToken,
    expiresAt: Date.now() + expiresInMs,
  });
}

export async function refreshSessionToken(existingSession) {
  const session = existingSession || (await getStoredSession());
  if (!session?.refreshToken) {
    throw new Error('Not signed in.');
  }

  const config = await loadFirebaseConfig();
  if (!config.apiKey) {
    throw new Error('Firebase Web API Key is missing. Open Settings to configure it.');
  }

  const res = await fetch(`${SECURE_TOKEN_URL}?key=${encodeURIComponent(config.apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: session.refreshToken,
    }).toString(),
  });

  if (!res.ok) {
    await clearSession();
    throw new Error(await parseErrorResponse(res));
  }

  const data = await res.json();
  const expiresInMs = Number(data.expires_in || 3600) * 1000;
  return saveSession({
    ...session,
    uid: data.user_id || session.uid,
    idToken: data.id_token,
    refreshToken: data.refresh_token || session.refreshToken,
    expiresAt: Date.now() + expiresInMs,
  });
}

/**
 * Returns a valid session with a non-expired ID token, refreshing automatically if needed.
 */
export async function getValidSession() {
  const session = await getStoredSession();
  if (!session) return null;

  const isExpiringSoon = !session.expiresAt || Date.now() >= session.expiresAt - REFRESH_BUFFER_MS;
  if (isExpiringSoon) {
    try {
      return await refreshSessionToken(session);
    } catch {
      return null;
    }
  }
  return session;
}
