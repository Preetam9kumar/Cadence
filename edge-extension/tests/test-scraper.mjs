import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const extRoot = path.resolve(__dirname, '..');

// Load scraper-core.js into globalThis just like MV3 content scripts do
const scraperCode = fs.readFileSync(path.join(extRoot, 'content', 'scraper-core.js'), 'utf8');
vm.runInThisContext(scraperCode, { filename: 'scraper-core.js' });
const scraper = globalThis.CadenceScraper;

// Import ESM helpers for schema & deterministic ID checks
const { urlToDocumentId } = await import('../lib/hash.js');
const {
  buildCadenceApplication,
  inferDomain,
  inferWorkMode,
  toFirestoreValue,
  fromFirestoreValue,
} = await import('../lib/firestore-sync.js');

/**
 * Loads jsdom if installed, otherwise uses a lightweight CSS-selector mock DOM
 * so the test suite runs deterministically in any Node.js environment.
 */
async function createDocument(html) {
  try {
    const { JSDOM } = await import('jsdom');
    return { doc: new JSDOM(html).window.document, engine: 'jsdom' };
  } catch {
    return { doc: createLiteDocument(html), engine: 'lite-dom-fallback' };
  }
}

function createLiteDocument(html) {
  // Strip HTML comments just like a real browser DOM / jsdom
  const sanitized = html.replace(/<!--[\s\S]*?-->/g, '');
  // Lightweight HTML element parser sufficient for scraper-core selector tests
  const stack = [];
  const root = { tagName: 'BODY', attrs: {}, children: [], parentElement: null };
  stack.push(root);

  const tagRe = /<\/?([a-zA-Z0-9-]+)([^>]*)>|([^<]+)/g;
  const attrRe = /([a-zA-Z0-9:-]+)\s*=\s*"([^"]*)"/g;
  const voidTags = new Set(['br', 'hr', 'img', 'input', 'meta', 'link']);

  let match;
  while ((match = tagRe.exec(sanitized))) {
    if (match[3] !== undefined) {
      const parent = stack[stack.length - 1];
      parent.children.push({ text: match[3] });
      continue;
    }
    const raw = match[0];
    const tag = match[1].toUpperCase();
    const isClose = raw.startsWith('</');
    if (isClose) {
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tagName === tag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }
    const attrs = {};
    let am;
    while ((am = attrRe.exec(match[2] || ''))) {
      attrs[am[1].toLowerCase()] = am[2];
    }
    const node = { tagName: tag, attrs, children: [], parentElement: stack[stack.length - 1] };
    stack[stack.length - 1].children.push(node);
    if (!voidTags.has(tag.toLowerCase()) && !raw.endsWith('/>')) {
      stack.push(node);
    }
  }

  function decodeEntities(str) {
    return str
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
  }

  function getText(node) {
    if (node.text !== undefined) return decodeEntities(node.text);
    return (node.children || []).map(getText).join('');
  }

  function matchesSimple(node, sel) {
    if (!node || !node.tagName) return false;
    const s = sel.trim();
    const attrContains = s.match(/^([a-z0-9-]+)?\[([a-z0-9-]+)\*="([^"]+)"\]$/i);
    if (attrContains) {
      const [, tag, attr, val] = attrContains;
      if (tag && node.tagName !== tag.toUpperCase()) return false;
      return String(node.attrs[attr.toLowerCase()] || '').includes(val);
    }
    const attrEq = s.match(/^([a-z0-9-]+)?\[([a-z0-9-]+)="([^"]+)"\]$/i);
    if (attrEq) {
      const [, tag, attr, val] = attrEq;
      if (tag && node.tagName !== tag.toUpperCase()) return false;
      return String(node.attrs[attr.toLowerCase()] || '') === val;
    }
    const attrHas = s.match(/^([a-z0-9-]+)?\[([a-z0-9-]+)\]$/i);
    if (attrHas) {
      const [, tag, attr] = attrHas;
      if (tag && node.tagName !== tag.toUpperCase()) return false;
      return attr.toLowerCase() in node.attrs;
    }
    return node.tagName === s.toUpperCase();
  }

  function matchesList(node, selectorList) {
    return selectorList.split(',').some((s) => matchesSimple(node, s));
  }

  function wrap(node) {
    return {
      get tagName() { return node.tagName; },
      get textContent() { return getText(node); },
      get parentElement() { return node.parentElement ? wrap(node.parentElement) : null; },
      getAttribute(name) { return node.attrs[name.toLowerCase()] ?? null; },
      closest(selectorList) {
        let cur = node;
        while (cur && cur.tagName) {
          if (matchesList(cur, selectorList)) return wrap(cur);
          cur = cur.parentElement;
        }
        return null;
      },
      querySelector(selectorList) {
        const list = this.querySelectorAll(selectorList);
        return list[0] || null;
      },
      querySelectorAll(selectorList) {
        const out = [];
        const walk = (cur) => {
          for (const child of cur.children || []) {
            if (!child.tagName) continue;
            if (matchesList(child, selectorList)) out.push(wrap(child));
            walk(child);
          }
        };
        walk(node);
        return out;
      },
    };
  }

  const wrappedRoot = wrap(root);
  return {
    body: wrappedRoot,
    querySelector: (s) => wrappedRoot.querySelector(s),
    querySelectorAll: (s) => wrappedRoot.querySelectorAll(s),
  };
}

// ---------------------------------------------------------------------------
// 1. Page Type Detection Tests
// ---------------------------------------------------------------------------
assert.equal(
  scraper.detectPageType('https://www.linkedin.com/my-items/saved-posts/').type,
  'saved_posts'
);
assert.equal(
  scraper.detectPageType('https://www.linkedin.com/my-items/saved-posts/?start=10').stage,
  'wishlist'
);
assert.equal(
  scraper.detectPageType('https://www.linkedin.com/jobs-tracker/?stage=applied').type,
  'applied_jobs'
);
assert.equal(
  scraper.detectPageType('https://www.linkedin.com/jobs-tracker/?stage=applied').status,
  'Applied'
);
assert.equal(
  scraper.detectPageType('https://www.linkedin.com/jobs-tracker/?stage=saved').type,
  'unsupported'
);
assert.equal(
  scraper.detectPageType('https://example.com/my-items/saved-posts/').type,
  'unsupported'
);

// ---------------------------------------------------------------------------
// 2. Canonical URL & Hash Tests
// ---------------------------------------------------------------------------
assert.equal(
  scraper.canonicalizeUrl('/jobs/view/staff-frontend-engineer-vercel-4012345678/?trackingId=abc&refId=xyz'),
  'https://www.linkedin.com/jobs/view/4012345678'
);
assert.equal(
  scraper.canonicalizeUrl('https://www.linkedin.com/feed/update/urn:li:activity:7200123456789012345/?utm_source=share'),
  'https://www.linkedin.com/feed/update/urn:li:activity:7200123456789012345'
);
assert.equal(
  scraper.canonicalizeUrl('https://www.linkedin.com/posts/acme_hiring-frontend-activity-999?rcm=ACoAAA'),
  'https://www.linkedin.com/posts/acme_hiring-frontend-activity-999'
);

const idA = await urlToDocumentId('https://www.linkedin.com/jobs/view/4012345678');
const idB = await urlToDocumentId('https://www.linkedin.com/jobs/view/4012345678/');
assert.equal(idA, idB, 'Document IDs must be deterministic regardless of trailing slash');
assert.match(idA, /^li_[0-9a-f]{16,24}$/);

// ---------------------------------------------------------------------------
// 3. Saved Posts Fixture Test
// ---------------------------------------------------------------------------
const savedPostsHtml = `
<main>
  <ul>
    <li role="listitem">
      <a href="/company/stripe/" aria-label="Stripe">Stripe</a>
      <span>2d •</span>
      <a href="https://www.linkedin.com/feed/update/urn:li:activity:7200111222333444555/?trackingId=track123">
        <p>🚀 We're hiring: Senior Product Engineer (Remote) #hiring #react</p>
      </a>
      <button>Save</button>
    </li>
    <li role="listitem">
      <!-- Duplicate URL with different tracking param should be deduplicated -->
      <a href="https://www.linkedin.com/feed/update/urn:li:activity:7200111222333444555/?refId=other999">
        <p>Duplicate reference to Stripe post</p>
      </a>
    </li>
    <li role="listitem">
      <a href="/in/maya-lin/">Maya Lin</a>
      <a href="/posts/linear_product-designer-role-activity-7200999888777666555?utm_campaign=feed">
        <p>Role: Staff Product Designer at Linear\nBuilding fast keyboard-first tools.</p>
      </a>
    </li>
    <li role="listitem">
      <!-- Minimal card missing author/content should never crash -->
      <a href="/feed/update/urn:li:activity:7200000000000000001"></a>
    </li>
  </ul>
</main>
`;

const { doc: savedDoc, engine } = await createDocument(savedPostsHtml);
const savedResult = scraper.scrapePage(
  savedDoc,
  'https://www.linkedin.com/my-items/saved-posts/'
);

assert.equal(savedResult.pageInfo.type, 'saved_posts');
assert.equal(savedResult.items.length, 3, 'Should deduplicate duplicate feed update URLs');
assert.equal(savedResult.items[0].company, 'Stripe');
assert.equal(savedResult.items[0].role, 'Senior Product Engineer (Remote)');
assert.equal(savedResult.items[0].status, 'To Apply');
assert.equal(savedResult.items[0].stage, 'wishlist');
assert.equal(
  savedResult.items[0].url,
  'https://www.linkedin.com/feed/update/urn:li:activity:7200111222333444555'
);
assert.equal(savedResult.items[1].company, 'Maya Lin');
assert.equal(savedResult.items[1].role, 'Staff Product Designer at Linear');
assert.equal(
  savedResult.items[1].url,
  'https://www.linkedin.com/posts/linear_product-designer-role-activity-7200999888777666555'
);
assert.equal(savedResult.items[2].company, 'LinkedIn Post');
assert.ok(savedResult.items[2].role.length > 0, 'Missing text falls back safely');

// ---------------------------------------------------------------------------
// 4. Applied Jobs Fixture Test
// ---------------------------------------------------------------------------
const appliedJobsHtml = `
<main>
  <ul>
    <li role="listitem">
      <a href="https://www.linkedin.com/jobs/view/staff-frontend-engineer-vercel-4012345678/?eBP=CwEAAA">
        Staff Frontend Engineer with verification
      </a>
      <a href="/company/vercel/">Vercel</a>
      <div>San Francisco, CA (Hybrid)</div>
      <div>Applied on Dec 15, 2026</div>
    </li>
    <li role="listitem">
      <!-- Duplicate job ID should be ignored -->
      <a href="/jobs/view/4012345678/?trackingId=dup">Staff Frontend Engineer</a>
    </li>
    <li role="listitem">
      <a href="/jobs/view/4098765432/?refId=abc">Design Engineer, Core UI</a>
      <div>Figma · Remote</div>
      <div>Applied 3 days ago</div>
    </li>
    <li role="listitem">
      <!-- Minimal card missing company/location/date should never crash -->
      <a href="/jobs/view/4055555555"></a>
    </li>
  </ul>
</main>
`;

const { doc: appliedDoc } = await createDocument(appliedJobsHtml);
const appliedResult = scraper.scrapePage(
  appliedDoc,
  'https://www.linkedin.com/jobs-tracker/?stage=applied'
);

assert.equal(appliedResult.pageInfo.type, 'applied_jobs');
assert.equal(appliedResult.items.length, 3, 'Should deduplicate duplicate job view IDs');

assert.equal(appliedResult.items[0].role, 'Staff Frontend Engineer');
assert.equal(appliedResult.items[0].company, 'Vercel');
assert.equal(appliedResult.items[0].location, 'San Francisco, CA (Hybrid)');
assert.equal(appliedResult.items[0].appliedDate, 'Dec 15, 2026');
assert.equal(appliedResult.items[0].status, 'Applied');
assert.equal(appliedResult.items[0].stage, 'applied');
assert.equal(appliedResult.items[0].url, 'https://www.linkedin.com/jobs/view/4012345678');

assert.equal(appliedResult.items[1].role, 'Design Engineer, Core UI');
assert.equal(appliedResult.items[1].company, 'Figma');
assert.equal(appliedResult.items[1].location, 'Remote');
assert.equal(appliedResult.items[1].appliedDate, '3 days ago');

assert.equal(appliedResult.items[2].role, 'Untitled Role');
assert.equal(appliedResult.items[2].company, 'Unknown Company');
assert.equal(appliedResult.items[2].location, 'Not specified');

// ---------------------------------------------------------------------------
// 5. Cadence Schema Mapping & Firestore Value Roundtrip Test
// ---------------------------------------------------------------------------
const docPayload = buildCadenceApplication(
  appliedResult.items[0],
  idA,
  'user_123',
  '2026-12-19T18:00:00.000Z'
);
assert.equal(docPayload.id, idA);
assert.equal(docPayload.userId, 'user_123');
assert.equal(docPayload.company, 'Vercel');
assert.equal(docPayload.domain, 'vercel.com');
assert.equal(docPayload.role, 'Staff Frontend Engineer');
assert.equal(docPayload.stage, 'applied');
assert.equal(docPayload.status, 'Applied');
assert.equal(docPayload.workMode, 'Hybrid');
assert.equal(docPayload.nextAction.completed, false);
assert.equal(docPayload.stageHistory[0].stage, 'applied');
assert.equal(inferDomain('Linear'), 'linear.app');
assert.equal(inferWorkMode('Remote (US/EU)'), 'Remote');

const encoded = toFirestoreValue(docPayload);
const decoded = fromFirestoreValue(encoded);
assert.deepEqual(decoded, docPayload, 'Firestore REST encode/decode roundtrip must match');

console.log(`ALL TESTS PASSED (DOM engine: ${engine})`);
console.log(`  - Saved Posts parsed: ${savedResult.items.length}`);
console.log(`  - Applied Jobs parsed: ${appliedResult.items.length}`);
console.log(`  - Deterministic ID sample: ${idA}`);
