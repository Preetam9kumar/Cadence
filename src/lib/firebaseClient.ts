import { Application } from '../types/cadence';

const CONFIG_KEY = 'cadence_firebase_config_v1';
const SESSION_KEY = 'cadence_auth_session_v1';
const IDENTITY_BASE = 'https://identitytoolkit.googleapis.com/v1/accounts';
const SECURE_TOKEN_URL = 'https://securetoken.googleapis.com/v1/token';
const REFRESH_BUFFER_MS = 2 * 60 * 1000;

export interface FirebaseConfig {
  projectId: string;
  apiKey: string;
}

export interface AuthSession {
  uid: string;
  email: string;
  displayName: string;
  idToken: string;
  refreshToken: string;
  expiresAt: number;
}

export function getFirebaseConfig(): FirebaseConfig {
  const envProjectId = (import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined)?.trim();
  const envApiKey = (import.meta.env.VITE_FIREBASE_API_KEY as string | undefined)?.trim();
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    const saved = raw ? (JSON.parse(raw) as Partial<FirebaseConfig>) : {};
    return {
      projectId: saved.projectId?.trim() || envProjectId || 'cadence-tracker-261212',
      apiKey: saved.apiKey?.trim() || envApiKey || '',
    };
  } catch {
    return {
      projectId: envProjectId || 'cadence-tracker-261212',
      apiKey: envApiKey || '',
    };
  }
}

export function saveFirebaseConfig(config: FirebaseConfig): FirebaseConfig {
  const next: FirebaseConfig = {
    projectId: config.projectId.trim() || 'cadence-tracker-261212',
    apiKey: config.apiKey.trim(),
  };
  localStorage.setItem(CONFIG_KEY, JSON.stringify(next));
  return next;
}

function friendlyAuthError(code: string): string {
  const map: Record<string, string> = {
    INVALID_LOGIN_CREDENTIALS: 'Invalid email or password.',
    EMAIL_NOT_FOUND: 'No Cadence account found for this email.',
    INVALID_PASSWORD: 'Incorrect password.',
    EMAIL_EXISTS: 'An account with this email already exists.',
    WEAK_PASSWORD: 'Password should be at least 6 characters.',
    INVALID_EMAIL: 'Please enter a valid email address.',
    API_KEY_INVALID: 'Invalid Firebase Web API Key. Check your Firebase settings.',
    OPERATION_NOT_ALLOWED: 'Email/Password sign-in is disabled in Firebase Console.',
    TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many attempts. Please wait a moment and try again.',
  };
  return map[code] || (code ? code.replace(/_/g, ' ') : 'Authentication failed.');
}

async function parseAuthError(res: Response): Promise<string> {
  try {
    const body = await res.json();
    const raw = String(body?.error?.message || '').split(' ')[0];
    return friendlyAuthError(raw);
  } catch {
    return `Authentication error (HTTP ${res.status}).`;
  }
}

export function getStoredSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

function storeSession(session: AuthSession): AuthSession {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function clearStoredSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

export async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<AuthSession> {
  const { apiKey } = getFirebaseConfig();
  if (!apiKey) {
    throw new Error('Firebase Web API Key is not set in the app build. Add VITE_FIREBASE_API_KEY in .env.');
  }
  const res = await fetch(
    `${IDENTITY_BASE}:signInWithPassword?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.trim(),
        password,
        returnSecureToken: true,
      }),
    }
  );
  if (!res.ok) throw new Error(await parseAuthError(res));
  const data = await res.json();
  return storeSession({
    uid: data.localId,
    email: data.email,
    displayName: data.displayName || '',
    idToken: data.idToken,
    refreshToken: data.refreshToken,
    expiresAt: Date.now() + Number(data.expiresIn || 3600) * 1000,
  });
}

export async function signUpWithEmailPassword(
  email: string,
  password: string
): Promise<AuthSession> {
  const { apiKey } = getFirebaseConfig();
  if (!apiKey) {
    throw new Error('Firebase Web API Key is not set in the app build. Add VITE_FIREBASE_API_KEY in .env.');
  }
  const res = await fetch(`${IDENTITY_BASE}:signUp?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: email.trim(),
      password,
      returnSecureToken: true,
    }),
  });
  if (!res.ok) throw new Error(await parseAuthError(res));
  const data = await res.json();
  return storeSession({
    uid: data.localId,
    email: data.email,
    displayName: data.displayName || '',
    idToken: data.idToken,
    refreshToken: data.refreshToken,
    expiresAt: Date.now() + Number(data.expiresIn || 3600) * 1000,
  });
}

export async function refreshAuthSession(session?: AuthSession | null): Promise<AuthSession> {
  const target = session || getStoredSession();
  if (!target?.refreshToken) throw new Error('Not signed in.');
  const { apiKey } = getFirebaseConfig();
  if (!apiKey) throw new Error('Firebase Web API Key is missing.');

  const res = await fetch(`${SECURE_TOKEN_URL}?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: target.refreshToken,
    }).toString(),
  });
  if (!res.ok) {
    clearStoredSession();
    throw new Error(await parseAuthError(res));
  }
  const data = await res.json();
  return storeSession({
    ...target,
    uid: data.user_id || target.uid,
    idToken: data.id_token,
    refreshToken: data.refresh_token || target.refreshToken,
    expiresAt: Date.now() + Number(data.expires_in || 3600) * 1000,
  });
}

export async function getValidAuthSession(): Promise<AuthSession | null> {
  const session = getStoredSession();
  if (!session) return null;
  if (!session.expiresAt || Date.now() >= session.expiresAt - REFRESH_BUFFER_MS) {
    try {
      return await refreshAuthSession(session);
    } catch {
      return null;
    }
  }
  return session;
}

// ---------------------------------------------------------------------------
// Firestore REST helpers (users/{uid}/applications)
// ---------------------------------------------------------------------------

type FirestoreValue = Record<string, unknown>;

function toFirestoreValue(val: unknown): FirestoreValue {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map((v) => toFirestoreValue(v)) } };
  }
  if (typeof val === 'object') {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) fields[k] = toFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function fromFirestoreValue(v: FirestoreValue | undefined): unknown {
  if (!v || typeof v !== 'object') return undefined;
  if ('nullValue' in v) return null;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('stringValue' in v) return v.stringValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) {
    const arr = (v.arrayValue as { values?: FirestoreValue[] })?.values || [];
    return arr.map((item) => fromFirestoreValue(item));
  }
  if ('mapValue' in v) {
    const out: Record<string, unknown> = {};
    const fields = (v.mapValue as { fields?: Record<string, FirestoreValue> })?.fields || {};
    for (const [k, inner] of Object.entries(fields)) {
      out[k] = fromFirestoreValue(inner);
    }
    return out;
  }
  return undefined;
}

function collectionUrl(uid: string): string {
  const { projectId } = getFirebaseConfig();
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents/users/${encodeURIComponent(uid)}/applications`;
}

export async function fetchUserApplications(
  uid: string,
  idToken: string
): Promise<Application[]> {
  const res = await fetch(`${collectionUrl(uid)}?pageSize=200`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (res.status === 404) return [];
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Failed to load applications (HTTP ${res.status}): ${errText.slice(0, 140)}`);
  }
  const data = await res.json();
  const docs = (data.documents || []) as Array<{
    name?: string;
    fields?: Record<string, FirestoreValue>;
  }>;

  return docs
    .map((doc) => {
      if (!doc.fields) return null;
      const obj: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(doc.fields)) {
        obj[k] = fromFirestoreValue(v);
      }
      const fallbackId = doc.name?.split('/').pop() || '';
      return {
        ...obj,
        id: (obj.id as string) || fallbackId,
        notes: (obj.notes as string) || '',
        salaryRange: (obj.salaryRange as string) || 'Competitive',
        location: (obj.location as string) || 'Remote',
        workMode: (obj.workMode as Application['workMode']) || 'Remote',
        excitement: (obj.excitement as Application['excitement']) || 3,
        nextAction: (obj.nextAction as Application['nextAction']) || {
          text: 'Review & follow up',
          completed: false,
        },
        stageHistory: Array.isArray(obj.stageHistory)
          ? (obj.stageHistory as Application['stageHistory'])
          : [{ stage: (obj.stage as Application['stage']) || 'wishlist', date: new Date().toISOString() }],
      } as Application;
    })
    .filter((a): a is Application => Boolean(a && a.id && a.role));
}

export async function upsertUserApplication(
  uid: string,
  idToken: string,
  app: Application
): Promise<void> {
  const docUrl = `${collectionUrl(uid)}/${encodeURIComponent(app.id)}`;
  const payload = { ...app, userId: uid };
  const mapVal = toFirestoreValue(payload).mapValue as { fields: Record<string, FirestoreValue> };
  const res = await fetch(docUrl, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields: mapVal.fields }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Failed to save application (HTTP ${res.status}): ${errText.slice(0, 140)}`);
  }
}

export async function deleteUserApplication(
  uid: string,
  idToken: string,
  id: string
): Promise<void> {
  const docUrl = `${collectionUrl(uid)}/${encodeURIComponent(id)}`;
  const res = await fetch(docUrl, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!res.ok && res.status !== 404) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Failed to delete application (HTTP ${res.status}): ${errText.slice(0, 140)}`);
  }
}
