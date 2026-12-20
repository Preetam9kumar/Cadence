import { getValidSession } from '../lib/firebase-auth.js';

const REFRESH_ALARM = 'cadence_token_refresh';

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.alarms.create(REFRESH_ALARM, { periodInMinutes: 45 });
  await chrome.action.setBadgeBackgroundColor({ color: '#6366F1' });
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === REFRESH_ALARM) {
    try {
      await getValidSession();
    } catch {
      // User is signed out or token revoked; popup will prompt sign-in.
    }
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'CADENCE_SET_BADGE') {
    (async () => {
      try {
        const tabId = sender.tab?.id ?? message.tabId;
        const text = message.count > 0 ? String(Math.min(message.count, 99)) : '';
        await chrome.action.setBadgeText({ text, ...(tabId ? { tabId } : {}) });
        sendResponse({ ok: true });
      } catch (err) {
        sendResponse({ ok: false, error: err.message });
      }
    })();
    return true;
  }
  return false;
});
