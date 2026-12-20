/**
 * Default Firebase configuration for Cadence LinkedIn Sync.
 * Project ID sourced from Cadence's .firebaserc ("cadence-tracker-261212").
 *
 * Users can override apiKey, projectId, and collectionPath in the extension
 * popup's Settings panel (persisted in chrome.storage.local).
 */
export const DEFAULT_FIREBASE_CONFIG = {
  projectId: 'cadence-tracker-261212',
  apiKey: 'AIzaSyDFWQA8zVS5S0DtTI8zoYsMpxmfALM6BWg',
  /**
   * Firestore path template where {uid} is replaced with the authenticated user's UID.
   * Aligns with Cadence's per-user Applications collection.
   */
  collectionPathTemplate: 'users/{uid}/applications',
};

export const CONFIG_STORAGE_KEY = 'cadence_firebase_config_v1';
export const AUTH_STORAGE_KEY = 'cadence_auth_session_v1';
export const THEME_STORAGE_KEY = 'cadence_popup_theme_v1';
export const LAST_SYNC_STORAGE_KEY = 'cadence_last_sync_v1';

export async function loadFirebaseConfig() {
  const result = await chrome.storage.local.get(CONFIG_STORAGE_KEY);
  const saved = result[CONFIG_STORAGE_KEY] || {};
  return {
    projectId: (saved.projectId || DEFAULT_FIREBASE_CONFIG.projectId).trim(),
    apiKey: (saved.apiKey || DEFAULT_FIREBASE_CONFIG.apiKey).trim(),
    collectionPathTemplate: (
      saved.collectionPathTemplate || DEFAULT_FIREBASE_CONFIG.collectionPathTemplate
    )
      .trim()
      .replace(/^\/+|\/+$/g, ''),
  };
}

export async function saveFirebaseConfig(partial) {
  const current = await loadFirebaseConfig();
  const next = {
    projectId: (partial.projectId ?? current.projectId).trim(),
    apiKey: (partial.apiKey ?? current.apiKey).trim(),
    collectionPathTemplate: (
      partial.collectionPathTemplate ?? current.collectionPathTemplate
    )
      .trim()
      .replace(/^\/+|\/+$/g, ''),
  };
  await chrome.storage.local.set({ [CONFIG_STORAGE_KEY]: next });
  return next;
}
