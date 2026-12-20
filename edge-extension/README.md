# Cadence LinkedIn Sync (Edge / Chrome Extension — MV3)

A Manifest V3 browser extension that scrapes LinkedIn **Saved Posts** and **Applied Jobs** and syncs them directly into your **Cadence** Firebase Firestore database using the Firebase Auth & Firestore REST APIs (zero remote CDN scripts, zero bundler required).

---

## Features

- **Saved Posts** (`https://www.linkedin.com/my-items/saved-posts/*`) → synced as `stage: "wishlist"` / `status: "To Apply"`
- **Applied Jobs** (`https://www.linkedin.com/jobs-tracker/?stage=applied`) → synced as `stage: "applied"` / `status: "Applied"`
- **Deterministic Deduplication & Upsert:** Uses a SHA-256 hash (`li_<hex>`) of the canonical LinkedIn URL (all tracking params stripped). Re-running sync never creates duplicates, and if a saved post (`wishlist` / `"To Apply"`) later appears in Applied Jobs, its document is automatically upgraded to `applied` / `"Applied"`.
- **Resilient DOM Selectors:** Anchored on semantic roles (`li`, `[role="listitem"]`), ARIA attributes, and stable `href` patterns (`/feed/update/`, `/posts/`, `/jobs/view/`) rather than obfuscated LinkedIn CSS classes.
- **Auto-Scroll Helper:** One-click **Scroll & Load** button to scroll the page and click visible "Show more" buttons before previewing.
- **Cadence-Matched Popup UI:** Dark/light theme toggle, Firebase Email/Password sign-in with automatic token refresh in `chrome.storage.local`, active page badge, and checkbox preview list so you can uncheck non-job saved posts.

---

## Firestore Schema Alignment

Project ID defaults to **`cadence-tracker-261212`** (from `.firebaserc`).

Documents are written to:

```text
users/{uid}/applications/{docId}
```

> Both the Project ID and Collection Path can be edited anytime inside the extension popup's **Settings (gear icon)** panel.

| LinkedIn Field | Cadence Firestore Field | Notes |
|---|---|---|
| Canonical URL (SHA-256) | `id` (doc ID) | `li_` + first 24 hex chars of SHA-256 |
| Auth user UID | `userId` | Authenticated Firebase Auth `uid` |
| Parsed job title / role | `role` | Matches Cadence `Application.role` |
| Author / Company | `company` | Matches Cadence `Application.company` |
| Inferred domain | `domain` | Mirrors Cadence's `inferDomain()` |
| Saved Post / Applied Job | `stage` | `'wishlist'` or `'applied'` |
| Human-readable status | `status` | `'To Apply'` or `'Applied'` |
| Location | `location` | Fallback `'Remote'` / `'Not specified'` |
| Inferred work mode | `workMode` | `'Remote' \| 'Hybrid' \| 'On-site'` |
| Canonical LinkedIn URL | `jobUrl` | Tracking query params stripped |
| Post summary / Applied date | `notes`, `appliedDate` | Preserves context |
| Stage transition log | `stageHistory` | `[{ stage, date }]` |
| Default follow-up task | `nextAction` | `{ text, completed: false }` |
| Timestamps | `createdAt`, `lastTouchedAt`, `syncedAt` | ISO-8601 strings |

---

## Installation in Microsoft Edge (`edge://extensions`)

1. Open Microsoft Edge and go to `edge://extensions`.
2. Toggle **Developer mode** ON (bottom-left sidebar).
3. Click **Load unpacked**.
4. Select this directory:
   ```text
   <workspace>/edge-extension
   ```
5. Pin **Cadence LinkedIn Sync** to the Edge toolbar.

*(Works identically in Google Chrome via `chrome://extensions`.)*

---

## First-Time Firebase Setup

1. Go to **Firebase Console** → select project **`cadence-tracker-261212`**.
2. In **Authentication → Sign-in method**, enable **Email/Password** and create your account (if you haven't already).
3. In **Project Settings → General**, copy your **Web API Key** (`AIzaSy...`).
4. Ensure your **Firestore Security Rules** allow authenticated users to read/write their own applications subcollection:
   ```text
   match /users/{userId}/applications/{docId} {
     allow read, write: if request.auth != null && request.auth.uid == userId;
   }
   ```
5. Click the **Cadence LinkedIn Sync** extension icon → click the **gear icon (Settings)** → paste your **Web API Key** → click **Save Configuration**.
6. Sign in with your email and password.

---

## Running Unit Tests

```bash
node edge-extension/tests/test-scraper.mjs
```

If `jsdom` is installed in the environment, the test script uses it automatically; otherwise it falls back to a built-in lightweight DOM matcher so the suite always runs cleanly.
