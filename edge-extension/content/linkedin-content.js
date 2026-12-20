/**
 * Cadence LinkedIn Content Script
 * Listens for scrape and auto-scroll requests from the extension popup.
 */
(() => {
  if (globalThis.__cadenceContentLoaded) return;
  globalThis.__cadenceContentLoaded = true;

  function updateBadge() {
    try {
      const scraper = globalThis.CadenceScraper;
      if (!scraper) return;
      const { pageInfo, items } = scraper.scrapePage(document, window.location.href);
      if (pageInfo.type !== 'unsupported') {
        chrome.runtime.sendMessage({
          type: 'CADENCE_SET_BADGE',
          count: items.length,
        }).catch(() => {});
      }
    } catch {
      // Ignore transient DOM states during SPA transitions
    }
  }

  async function scrollAndLoadMore(steps = 4, delayMs = 700) {
    let previousCount = 0;
    const scraper = globalThis.CadenceScraper;

    for (let i = 0; i < steps; i++) {
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: 'smooth',
      });

      // Click any visible "Show more results" button
      const buttons = Array.from(document.querySelectorAll('button'));
      const showMore = buttons.find((btn) =>
        /^(show more|load more|see more results)/i.test((btn.textContent || '').trim())
      );
      if (showMore && !showMore.disabled) {
        showMore.click();
      }

      await new Promise((resolve) => setTimeout(resolve, delayMs));

      const currentCount = scraper
        ? scraper.scrapePage(document, window.location.href).items.length
        : 0;
      if (i > 0 && currentCount === previousCount && !showMore) {
        break;
      }
      previousCount = currentCount;
    }

    // Return smoothly to top after collecting
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === 'CADENCE_SCRAPE_PAGE') {
      try {
        const scraper = globalThis.CadenceScraper;
        if (!scraper) {
          sendResponse({ ok: false, error: 'Scraper module not initialized.' });
          return false;
        }
        const result = scraper.scrapePage(document, window.location.href);
        chrome.runtime.sendMessage({
          type: 'CADENCE_SET_BADGE',
          count: result.items.length,
        }).catch(() => {});
        sendResponse({ ok: true, ...result });
      } catch (err) {
        sendResponse({ ok: false, error: err.message });
      }
      return false;
    }

    if (message?.type === 'CADENCE_SCROLL_AND_SCRAPE') {
      (async () => {
        try {
          await scrollAndLoadMore(message.steps || 4, message.delayMs || 650);
          const scraper = globalThis.CadenceScraper;
          const result = scraper.scrapePage(document, window.location.href);
          chrome.runtime.sendMessage({
            type: 'CADENCE_SET_BADGE',
            count: result.items.length,
          }).catch(() => {});
          sendResponse({ ok: true, ...result });
        } catch (err) {
          sendResponse({ ok: false, error: err.message });
        }
      })();
      return true;
    }

    return false;
  });

  // Initial passive badge update after page settles
  setTimeout(updateBadge, 1500);
})();
