/**
 * Cadence LinkedIn Scraper Core
 *
 * Pure, dependency-free DOM extraction logic anchored on semantic roles,
 * ARIA attributes, and stable LinkedIn href patterns rather than obfuscated
 * CSS class names.
 *
 * Exposed on globalThis.CadenceScraper for both MV3 content scripts and
 * Node.js / jsdom unit tests.
 */
(function (root) {
  'use strict';

  const LINKEDIN_ORIGIN = 'https://www.linkedin.com';

  const BOILERPLATE_PATTERNS = [
    /^view\s+.+['’]s\s+profile$/i,
    /^follow$/i,
    /^connect$/i,
    /^\+?\s*follow$/i,
    /^promoted$/i,
    /^reposted$/i,
    /^\d+\s*(?:s|m|h|d|w|mo|yr|y)\s*[•·]?\s*(?:edited)?$/i,
    /^(?:like|comment|repost|send|share|save|unsave|apply|more)$/i,
    /^(?:show more|see more|…more|\.\.\.more)$/i,
    /^feed post/i,
    /^accessible/i,
    /^visible to anyone/i,
    /^status is /i,
    /^active \d+/i,
  ];

  const HIRING_PREFIX_RE =
    /^(?:we['’]?re\s+hiring|we\s+are\s+hiring|hiring\s+now|now\s+hiring|hiring|job\s+alert|open\s+role|role|position|opportunity)\s*[:\-–—|•]?\s*/i;

  /**
   * Detects which supported LinkedIn page type matches a given URL string.
   * Returns:
   *  - { type: 'saved_posts', label: 'Saved Posts', stage: 'wishlist', status: 'To Apply' }
   *  - { type: 'applied_jobs', label: 'Applied Jobs', stage: 'applied', status: 'Applied' }
   *  - { type: 'unsupported', label: 'Unsupported Page', stage: null, status: null }
   */
  function detectPageType(urlString) {
    try {
      const url = new URL(urlString || '');
      if (!/(^|\.)linkedin\.com$/i.test(url.hostname)) {
        return { type: 'unsupported', label: 'Unsupported Page', stage: null, status: null };
      }

      const pathname = url.pathname.toLowerCase();
      if (pathname.startsWith('/my-items/saved-posts')) {
        return {
          type: 'saved_posts',
          label: 'Saved Posts',
          stage: 'wishlist',
          status: 'To Apply',
        };
      }

      if (pathname.startsWith('/jobs-tracker')) {
        const stageParam = (url.searchParams.get('stage') || '').toLowerCase();
        if (stageParam === 'applied') {
          return {
            type: 'applied_jobs',
            label: 'Applied Jobs',
            stage: 'applied',
            status: 'Applied',
          };
        }
        return {
          type: 'unsupported',
          label: stageParam
            ? `Jobs Tracker (${stageParam})`
            : 'Jobs Tracker (select Applied)',
          stage: null,
          status: null,
        };
      }

      return { type: 'unsupported', label: 'Unsupported Page', stage: null, status: null };
    } catch {
      return { type: 'unsupported', label: 'Unsupported Page', stage: null, status: null };
    }
  }

  /**
   * Canonicalizes a LinkedIn URL by resolving relative paths, forcing https://www.linkedin.com,
   * and stripping all tracking query params and fragments.
   */
  function canonicalizeUrl(rawHref) {
    if (!rawHref || typeof rawHref !== 'string') return null;
    try {
      const url = new URL(rawHref.trim(), LINKEDIN_ORIGIN);
      if (!/(^|\.)linkedin\.com$/i.test(url.hostname)) return null;

      let pathname = url.pathname.replace(/\/+$/, '');
      if (!pathname) return null;

      // Normalize /jobs/view/1234567890/... or /jobs/view/title-at-co-1234567890
      const jobIdMatch = pathname.match(/\/jobs\/view\/(?:[^/]*-)?(\d{5,})/i);
      if (jobIdMatch) {
        pathname = `/jobs/view/${jobIdMatch[1]}`;
      }

      // Normalize /feed/update/urn:li:activity:...
      const feedMatch = pathname.match(/\/feed\/update\/(urn:li:[^/?#]+)/i);
      if (feedMatch) {
        pathname = `/feed/update/${feedMatch[1]}`;
      }

      // Normalize /posts/<slug>
      const postMatch = pathname.match(/\/posts\/([^/?#]+)/i);
      if (postMatch) {
        pathname = `/posts/${postMatch[1]}`;
      }

      return `${LINKEDIN_ORIGIN}${pathname}`;
    } catch {
      return null;
    }
  }

  function cleanText(str) {
    return String(str || '')
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function isBoilerplate(line) {
    const t = cleanText(line);
    if (!t || t.length < 2) return true;
    if (/^[#•·|\-–—]+$/.test(t)) return true;
    return BOILERPLATE_PATTERNS.some((re) => re.test(t));
  }

  function splitMeaningfulLines(text) {
    return String(text || '')
      .split(/\r?\n+/)
      .map(cleanText)
      .filter((line) => line && !isBoilerplate(line));
  }

  function stripEmojis(str) {
    return String(str || '')
      .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Attempts to derive a clean job title/role from the first meaningful lines of a post.
   */
  function parseRoleFromPostText(rawText, fallbackAuthor = '') {
    const lines = splitMeaningfulLines(rawText);
    const nonHashtagLines = lines.filter((line) => !/^(?:#\S+\s*)+$/.test(line));

    // Prefer lines explicitly mentioning a role/hiring
    const hiringLine = nonHashtagLines.find((line) =>
      /(?:hiring|looking for|seeking|open role|position:|role:|apply now|join our team as)/i.test(
        line
      )
    );

    let candidate = hiringLine || nonHashtagLines[0] || '';
    candidate = stripEmojis(candidate);

    if (fallbackAuthor && candidate.toLowerCase() === fallbackAuthor.toLowerCase()) {
      candidate = stripEmojis(nonHashtagLines[1] || '');
    }

    // Strip leading "We're hiring: " / "Role: " prefixes
    const stripped = candidate.replace(HIRING_PREFIX_RE, '').trim();
    if (stripped.length >= 3) {
      candidate = stripped;
    }

    // Strip trailing hashtags or separators
    candidate = candidate
      .replace(/\s+#\S.*$/, '')
      .replace(/\s+[|•]\s*$/, '')
      .replace(/^["'“”]+|["'“”]+$/g, '')
      .trim();

    if (!candidate) return 'Saved Opportunity (Review Post)';
    if (candidate.length > 90) {
      candidate = `${candidate.slice(0, 87).trim()}…`;
    }
    return candidate;
  }

  function extractAppliedDate(text) {
    const m = String(text || '').match(
      /(?:applied\s+(?:on\s+)?|submitted\s+(?:on\s+)?)([A-Za-z]{3,9}\s+\d{1,2}(?:,\s*\d{4})?|\d+\s*(?:m|min|mins|h|hr|hrs|d|day|days|w|wk|wks|mo|month|months)\s*ago|today|yesterday)/i
    );
    return m ? cleanText(m[1]) : '';
  }

  function findCardContainer(anchor, rootDoc) {
    const semantic = anchor.closest(
      'li, article, [role="listitem"], [role="article"], [data-urn], [data-view-name*="card"], [data-chameleon-result-urn]'
    );
    if (semantic && semantic !== rootDoc.body) return semantic;

    // Fallback: walk up a few parents until we find a container with reasonable text
    let el = anchor.parentElement;
    for (let depth = 0; depth < 5 && el && el !== rootDoc.body; depth++) {
      const textLen = cleanText(el.textContent).length;
      if (textLen >= 25 && textLen <= 3500) {
        return el;
      }
      el = el.parentElement;
    }
    return anchor.parentElement || anchor;
  }

  function extractAuthorOrCompanyFromPost(card, postAnchor) {
    // 1. Check author/company profile links inside the card
    const profileLink = card.querySelector(
      'a[href*="/company/"], a[href*="/in/"]'
    );
    if (profileLink) {
      const aria = cleanText(profileLink.getAttribute('aria-label'));
      if (aria && !/^view\s/i.test(aria)) {
        return aria.replace(/['’]s profile.*$/i, '').trim();
      }
      const text = splitMeaningfulLines(profileLink.textContent)[0];
      if (text && text.length >= 2 && text.length <= 70) {
        return text;
      }
    }

    // 2. Check heading or strong elements
    const heading = card.querySelector('h1, h2, h3, h4, strong');
    if (heading) {
      const text = cleanText(heading.textContent);
      if (text && !isBoilerplate(text) && text.length <= 70) {
        return text;
      }
    }

    // 3. Fallback: try parsing from post anchor aria-label
    const anchorAria = cleanText(postAnchor?.getAttribute('aria-label'));
    if (anchorAria) {
      const byMatch = anchorAria.match(/(?:by|from)\s+([A-Za-z0-9 &.,'’\-]{2,50})/i);
      if (byMatch) return cleanText(byMatch[1]);
    }

    return 'LinkedIn Post';
  }

  /**
   * Scrapes Saved Posts (/my-items/saved-posts/*) as stage="wishlist", status="To Apply".
   */
  function scrapeSavedPosts(doc) {
    if (!doc?.querySelectorAll) return [];

    const anchors = Array.from(
      doc.querySelectorAll('a[href*="/feed/update/"], a[href*="/posts/"]')
    );

    const seen = new Set();
    const items = [];

    for (const anchor of anchors) {
      const canonical = canonicalizeUrl(anchor.getAttribute('href'));
      if (!canonical || seen.has(canonical)) continue;
      seen.add(canonical);

      const card = findCardContainer(anchor, doc);
      const company = extractAuthorOrCompanyFromPost(card, anchor);

      // Prefer text from paragraph/content blocks, preserving line breaks for role parsing
      const contentEl =
        card.querySelector('p, [dir="ltr"], [data-test-id*="commentary"]') || anchor;
      const rawContent = String(contentEl.textContent || '');
      const fullCardText = String(card.textContent || '');
      const summarySource = cleanText(rawContent).length >= 12 ? rawContent : fullCardText;

      const meaningful = splitMeaningfulLines(summarySource).filter(
        (line) => line.toLowerCase() !== company.toLowerCase()
      );
      const summary = meaningful.join(' ').slice(0, 280);
      const role = parseRoleFromPostText(meaningful.join('\n') || cleanText(rawContent), company);

      items.push({
        id: canonical,
        role,
        company,
        location: /\bremote\b/i.test(summary) ? 'Remote' : 'Not specified',
        url: canonical,
        summary,
        appliedDate: '',
        stage: 'wishlist',
        status: 'To Apply',
        source: 'linkedin-saved-posts',
      });
    }

    return items;
  }

  /**
   * Scrapes Applied Jobs (/jobs-tracker/?stage=applied) as stage="applied", status="Applied".
   */
  function scrapeAppliedJobs(doc) {
    if (!doc?.querySelectorAll) return [];

    const anchors = Array.from(doc.querySelectorAll('a[href*="/jobs/view/"]'));
    const seen = new Set();
    const items = [];

    for (const anchor of anchors) {
      const canonical = canonicalizeUrl(anchor.getAttribute('href'));
      if (!canonical || seen.has(canonical)) continue;
      seen.add(canonical);

      const card = findCardContainer(anchor, doc);
      const anchorLines = splitMeaningfulLines(anchor.textContent);
      const ariaLabel = cleanText(anchor.getAttribute('aria-label'));

      let role =
        anchorLines[0] ||
        ariaLabel.replace(/\s*\(verified job\)/i, '').trim() ||
        'Untitled Role';

      // Extract company & location from sibling/card text lines
      const cardLines = splitMeaningfulLines(card.textContent);
      const detailLines = cardLines.filter((line) => {
        const lower = line.toLowerCase();
        if (lower === role.toLowerCase()) return false;
        if (/^applied\s/i.test(lower)) return false;
        if (/^submitted\s/i.test(lower)) return false;
        if (/^view job/i.test(lower)) return false;
        return true;
      });

      // Prefer explicit company element if present
      let company = '';
      const companyLink = card.querySelector('a[href*="/company/"]');
      if (companyLink) {
        company = splitMeaningfulLines(companyLink.textContent)[0] || '';
      }

      if (!company && detailLines[0]) {
        // Sometimes "Company · Location" is on a single line
        const parts = detailLines[0].split(/\s*[·•|]\s*/);
        company = cleanText(parts[0]);
      }

      let location = '';
      const locationCandidate = detailLines.find((line) => {
        if (company && line.toLowerCase() === company.toLowerCase()) return false;
        return (
          /\b(remote|hybrid|on-site|onsite)\b/i.test(line) ||
          /,\s*[A-Z]{2}\b/.test(line) ||
          /\b(united states|canada|uk|united kingdom|germany|india|pakistan|europe|singapore|australia)\b/i.test(
            line
          )
        );
      });

      if (locationCandidate) {
        const parts = locationCandidate.split(/\s*[·•|]\s*/);
        location = cleanText(parts.length > 1 ? parts[parts.length - 1] : parts[0]);
      } else if (detailLines[0]?.includes('·')) {
        location = cleanText(detailLines[0].split('·').slice(1).join(' · '));
      } else if (detailLines[1] && detailLines[1].toLowerCase() !== company.toLowerCase()) {
        location = cleanText(detailLines[1]);
      }

      // Clean up "Role with verification" artifacts
      role = role.replace(/\s*with verification$/i, '').trim() || 'Untitled Role';
      company = company || 'Unknown Company';
      location = location || 'Not specified';

      const appliedDate = extractAppliedDate(card.textContent);

      items.push({
        id: canonical,
        role,
        company,
        location,
        url: canonical,
        summary: '',
        appliedDate,
        stage: 'applied',
        status: 'Applied',
        source: 'linkedin-applied-jobs',
      });
    }

    return items;
  }

  /**
   * Scrapes the provided document based on the detected page type.
   */
  function scrapePage(doc, urlString) {
    const pageInfo = detectPageType(urlString);
    if (pageInfo.type === 'saved_posts') {
      return { pageInfo, items: scrapeSavedPosts(doc) };
    }
    if (pageInfo.type === 'applied_jobs') {
      return { pageInfo, items: scrapeAppliedJobs(doc) };
    }
    return { pageInfo, items: [] };
  }

  const api = {
    detectPageType,
    canonicalizeUrl,
    parseRoleFromPostText,
    extractAppliedDate,
    scrapeSavedPosts,
    scrapeAppliedJobs,
    scrapePage,
  };

  root.CadenceScraper = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
