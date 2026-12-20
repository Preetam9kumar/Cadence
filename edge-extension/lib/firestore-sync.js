import { loadFirebaseConfig } from './config.js';
import { getValidSession } from './firebase-auth.js';
import { urlToDocumentId } from './hash.js';

const KNOWN_DOMAINS = {
  linear: 'linear.app',
  vercel: 'vercel.com',
  stripe: 'stripe.com',
  figma: 'figma.com',
  anthropic: 'anthropic.com',
  openai: 'openai.com',
  raycast: 'raycast.com',
  notion: 'notion.so',
  arc: 'thebrowser.company',
  'the browser company': 'thebrowser.company',
  supabase: 'supabase.com',
  loom: 'loom.com',
  ramp: 'ramp.com',
  mercury: 'mercury.com',
  retool: 'retool.com',
  cursor: 'cursor.com',
  perplexity: 'perplexity.ai',
  airbnb: 'airbnb.com',
  shopify: 'shopify.com',
  datadog: 'datadoghq.com',
  cloudflare: 'cloudflare.com',
  google: 'google.com',
  meta: 'meta.com',
  apple: 'apple.com',
  netflix: 'netflix.com',
  microsoft: 'microsoft.com',
  amazon: 'amazon.com',
  linkedin: 'linkedin.com',
  uber: 'uber.com',
  github: 'github.com',
  gitlab: 'gitlab.com',
  atlassian: 'atlassian.com',
  slack: 'slack.com',
  discord: 'discord.com',
  spotify: 'spotify.com',
  nvidia: 'nvidia.com',
};

/** Mirrors Cadence's src/utils/helpers.ts inferDomain() */
export function inferDomain(company) {
  const cleaned = String(company || '').trim().toLowerCase();
  if (KNOWN_DOMAINS[cleaned]) return KNOWN_DOMAINS[cleaned];
  const slug = cleaned.replace(/[^a-z0-9]/g, '');
  return slug ? `${slug}.com` : 'linkedin.com';
}

export function inferWorkMode(location = '', text = '') {
  const combined = `${location} ${text}`.toLowerCase();
  if (/\bremote\b|\bwfh\b|\bwork from home\b/.test(combined)) return 'Remote';
  if (/\bhybrid\b/.test(combined)) return 'Hybrid';
  return 'On-site';
}

/**
 * Converts a plain JS value into a Firestore REST API Value object.
 */
export function toFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map((item) => toFirestoreValue(item)) } };
  }
  if (typeof val === 'object') {
    const fields = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) {
        fields[k] = toFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

/**
 * Converts a Firestore REST API Value object back into a plain JS value.
 */
export function fromFirestoreValue(v) {
  if (!v || typeof v !== 'object') return undefined;
  if ('nullValue' in v) return null;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('stringValue' in v) return v.stringValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue?.values || []).map(fromFirestoreValue);
  if ('mapValue' in v) {
    const out = {};
    for (const [k, inner] of Object.entries(v.mapValue?.fields || {})) {
      out[k] = fromFirestoreValue(inner);
    }
    return out;
  }
  return undefined;
}

export function fromFirestoreDoc(doc) {
  if (!doc?.fields) return null;
  const out = {};
  for (const [k, v] of Object.entries(doc.fields)) {
    out[k] = fromFirestoreValue(v);
  }
  return out;
}

/**
 * Builds a Cadence-compatible Application document payload from a scraped LinkedIn item.
 */
export function buildCadenceApplication(item, docId, uid, nowIso = new Date().toISOString()) {
  const isApplied = item.stage === 'applied';
  const stage = isApplied ? 'applied' : 'wishlist';
  const statusLabel = isApplied ? 'Applied' : 'To Apply';
  const company = (item.company || 'Unknown Company').trim();
  const role = (item.role || 'Untitled Role').trim();
  const location = (item.location || (isApplied ? 'Not specified' : 'Remote')).trim();

  const noteLines = [
    item.summary ? item.summary.trim() : '',
    item.appliedDate ? `Applied on LinkedIn: ${item.appliedDate}` : '',
    `Synced from LinkedIn (${isApplied ? 'Applied Jobs' : 'Saved Posts'})`,
  ].filter(Boolean);

  return {
    id: docId,
    userId: uid,
    company,
    domain: inferDomain(company),
    role,
    stage,
    status: statusLabel,
    salaryRange: 'Competitive',
    location,
    workMode: inferWorkMode(location, item.summary || ''),
    jobUrl: item.url,
    excitement: 3,
    nextAction: {
      text: isApplied ? 'Follow up in 5–7 days' : 'Review posting & submit application',
      completed: false,
    },
    lastTouchedAt: nowIso,
    createdAt: nowIso,
    notes: noteLines.join('\n\n'),
    stageHistory: [{ stage, date: nowIso }],
    source: isApplied ? 'linkedin-applied-jobs' : 'linkedin-saved-posts',
    appliedDate: item.appliedDate || null,
    syncedAt: nowIso,
  };
}

function buildCollectionUrl(projectId, collectionPathTemplate, uid) {
  const resolvedPath = collectionPathTemplate.replaceAll('{uid}', encodeURIComponent(uid));
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents/${resolvedPath}`;
}

async function fetchExistingDoc(docUrl, idToken) {
  const res = await fetch(docUrl, {
    method: 'GET',
    headers: { Authorization: `Bearer ${idToken}` },
  });

  if (res.status === 404) return null;
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Firestore read failed (HTTP ${res.status}): ${errText.slice(0, 180)}`);
  }
  return fromFirestoreDoc(await res.json());
}

/**
 * Syncs selected scraped LinkedIn items into Firestore with deduplication and
 * automatic "wishlist / To Apply" -> "applied / Applied" upgrades.
 */
export async function syncItemsToFirestore(items, onProgress) {
  const session = await getValidSession();
  if (!session) {
    throw new Error('Please sign in to your Cadence account before syncing.');
  }

  const config = await loadFirebaseConfig();
  if (!config.projectId) {
    throw new Error('Firebase Project ID is missing. Open Settings to configure it.');
  }

  const baseUrl = buildCollectionUrl(config.projectId, config.collectionPathTemplate, session.uid);
  const summary = {
    created: 0,
    upgraded: 0,
    skipped: 0,
    failed: 0,
    errors: [],
  };

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const nowIso = new Date().toISOString();

    try {
      const docId = await urlToDocumentId(item.url);
      const docUrl = `${baseUrl}/${encodeURIComponent(docId)}`;
      const existing = await fetchExistingDoc(docUrl, session.idToken);

      if (!existing) {
        const appPayload = buildCadenceApplication(item, docId, session.uid, nowIso);
        const firestoreDoc = toFirestoreValue(appPayload).mapValue;
        const putRes = await fetch(docUrl, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${session.idToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ fields: firestoreDoc.fields }),
        });

        if (!putRes.ok) {
          const errText = await putRes.text().catch(() => '');
          throw new Error(`HTTP ${putRes.status}: ${errText.slice(0, 180)}`);
        }
        summary.created += 1;
      } else if (
        (existing.stage === 'wishlist' || existing.status === 'To Apply') &&
        item.stage === 'applied'
      ) {
        // Upgrade saved post ("To Apply") to "Applied"
        const prevHistory = Array.isArray(existing.stageHistory) ? existing.stageHistory : [];
        const hasApplied = prevHistory.some((h) => h?.stage === 'applied');
        const nextHistory = hasApplied
          ? prevHistory
          : [...prevHistory, { stage: 'applied', date: nowIso }];

        const patchFields = {
          stage: toFirestoreValue('applied'),
          status: toFirestoreValue('Applied'),
          lastTouchedAt: toFirestoreValue(nowIso),
          syncedAt: toFirestoreValue(nowIso),
          stageHistory: toFirestoreValue(nextHistory),
          nextAction: toFirestoreValue({
            text: 'Follow up in 5–7 days',
            completed: false,
          }),
        };
        if (item.appliedDate) {
          patchFields.appliedDate = toFirestoreValue(item.appliedDate);
        }

        const maskParams = Object.keys(patchFields)
          .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
          .join('&');

        const patchRes = await fetch(`${docUrl}?${maskParams}`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${session.idToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ fields: patchFields }),
        });

        if (!patchRes.ok) {
          const errText = await patchRes.text().catch(() => '');
          throw new Error(`HTTP ${patchRes.status}: ${errText.slice(0, 180)}`);
        }
        summary.upgraded += 1;
      } else {
        // Already exists at same or later stage (e.g., interviewing/offer/closed)
        summary.skipped += 1;
      }
    } catch (err) {
      summary.failed += 1;
      summary.errors.push(`${item.role || item.url}: ${err.message}`);
    }

    if (typeof onProgress === 'function') {
      onProgress({ index: i + 1, total: items.length, summary: { ...summary } });
    }
  }

  return summary;
}
