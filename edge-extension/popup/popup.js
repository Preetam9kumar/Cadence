import {
  LAST_SYNC_STORAGE_KEY,
  THEME_STORAGE_KEY,
  loadFirebaseConfig,
  saveFirebaseConfig,
} from '../lib/config.js';
import {
  clearSession,
  getValidSession,
  signInWithEmailPassword,
} from '../lib/firebase-auth.js';
import { syncItemsToFirestore } from '../lib/firestore-sync.js';

const el = {
  html: document.documentElement,
  themeToggleBtn: document.getElementById('themeToggleBtn'),
  themeIconSun: document.getElementById('themeIconSun'),
  themeIconMoon: document.getElementById('themeIconMoon'),
  settingsToggleBtn: document.getElementById('settingsToggleBtn'),
  closeSettingsBtn: document.getElementById('closeSettingsBtn'),
  settingsPanel: document.getElementById('settingsPanel'),
  settingsForm: document.getElementById('settingsForm'),
  cfgProjectId: document.getElementById('cfgProjectId'),
  cfgApiKey: document.getElementById('cfgApiKey'),
  cfgCollectionPath: document.getElementById('cfgCollectionPath'),
  statusBanner: document.getElementById('statusBanner'),
  signedOutView: document.getElementById('signedOutView'),
  signedInView: document.getElementById('signedInView'),
  configBadge: document.getElementById('configBadge'),
  loginForm: document.getElementById('loginForm'),
  loginEmail: document.getElementById('loginEmail'),
  loginPassword: document.getElementById('loginPassword'),
  signInBtn: document.getElementById('signInBtn'),
  signOutBtn: document.getElementById('signOutBtn'),
  userEmail: document.getElementById('userEmail'),
  userProject: document.getElementById('userProject'),
  pageDot: document.getElementById('pageDot'),
  pageLabel: document.getElementById('pageLabel'),
  pageTarget: document.getElementById('pageTarget'),
  itemCountBadge: document.getElementById('itemCountBadge'),
  unsupportedView: document.getElementById('unsupportedView'),
  openSavedPostsBtn: document.getElementById('openSavedPostsBtn'),
  openAppliedJobsBtn: document.getElementById('openAppliedJobsBtn'),
  syncSection: document.getElementById('syncSection'),
  selectAllCheckbox: document.getElementById('selectAllCheckbox'),
  selectedCountText: document.getElementById('selectedCountText'),
  scrollLoadBtn: document.getElementById('scrollLoadBtn'),
  rescanBtn: document.getElementById('rescanBtn'),
  itemsList: document.getElementById('itemsList'),
  syncBtn: document.getElementById('syncBtn'),
  lastSyncText: document.getElementById('lastSyncText'),
};

const state = {
  tabId: null,
  tabUrl: '',
  pageInfo: null,
  items: [],
  selectedUrls: new Set(),
  session: null,
  config: null,
  isSyncing: false,
};

function showBanner(message, tone = 'info') {
  el.statusBanner.textContent = message;
  el.statusBanner.className = `banner ${tone}`;
}

function hideBanner() {
  el.statusBanner.className = 'banner hidden';
  el.statusBanner.textContent = '';
}

function applyTheme(theme) {
  const isDark = theme !== 'light';
  el.html.classList.toggle('dark', isDark);
  el.themeIconSun.classList.toggle('hidden', !isDark);
  el.themeIconMoon.classList.toggle('hidden', isDark);
}

async function initTheme() {
  const saved = await chrome.storage.local.get(THEME_STORAGE_KEY);
  applyTheme(saved[THEME_STORAGE_KEY] || 'dark');
}

async function toggleTheme() {
  const next = el.html.classList.contains('dark') ? 'light' : 'dark';
  applyTheme(next);
  await chrome.storage.local.set({ [THEME_STORAGE_KEY]: next });
}

function renderConfigState() {
  if (!state.config) return;
  el.cfgProjectId.value = state.config.projectId;
  el.cfgApiKey.value = state.config.apiKey;
  el.cfgCollectionPath.value = state.config.collectionPathTemplate;

  const hasKey = Boolean(state.config.apiKey);
  el.configBadge.textContent = hasKey ? 'Configured' : 'API Key needed';
  el.configBadge.className = `pill ${hasKey ? 'pill-ok' : 'pill-muted'}`;
}

function renderAuthState() {
  if (state.session) {
    el.signedOutView.classList.add('hidden');
    el.signedInView.classList.remove('hidden');
    el.userEmail.textContent = state.session.email;
    el.userProject.textContent = state.config?.projectId || 'cadence-tracker-261212';
  } else {
    el.signedOutView.classList.remove('hidden');
    el.signedInView.classList.add('hidden');
  }
  updateSyncButton();
}

function updateSyncButton() {
  const count = state.selectedUrls.size;
  if (state.isSyncing) {
    el.syncBtn.disabled = true;
    return;
  }
  el.syncBtn.disabled = !state.session || count === 0;
  if (!state.session) {
    el.syncBtn.textContent = 'Sign in to Sync';
  } else if (count === 0) {
    el.syncBtn.textContent = 'Select items to sync';
  } else {
    const label = state.pageInfo?.status || 'Cadence';
    el.syncBtn.textContent = `Sync ${count} as "${label}"`;
  }
}

function renderSelectionSummary() {
  const total = state.items.length;
  const selected = state.selectedUrls.size;
  el.selectedCountText.textContent = `${selected} of ${total} selected`;
  el.selectAllCheckbox.checked = total > 0 && selected === total;
  el.selectAllCheckbox.indeterminate = selected > 0 && selected < total;
  updateSyncButton();
}

function renderItems() {
  el.itemsList.textContent = '';
  el.itemCountBadge.textContent = `${state.items.length} found`;

  if (state.items.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'card empty-card';
    const p = document.createElement('p');
    p.className = 'empty-sub';
    p.style.marginBottom = '0';
    p.textContent = 'No cards detected yet. Try "Scroll & Load" or wait for LinkedIn to finish rendering.';
    empty.appendChild(p);
    el.itemsList.appendChild(empty);
    renderSelectionSummary();
    return;
  }

  for (const item of state.items) {
    const row = document.createElement('label');
    row.className = 'item-row';
    row.setAttribute('role', 'listitem');

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = state.selectedUrls.has(item.url);
    cb.addEventListener('change', () => {
      if (cb.checked) {
        state.selectedUrls.add(item.url);
      } else {
        state.selectedUrls.delete(item.url);
      }
      renderSelectionSummary();
    });

    const body = document.createElement('div');
    body.className = 'item-body';

    const roleEl = document.createElement('div');
    roleEl.className = 'item-role';
    roleEl.textContent = item.role;

    const metaEl = document.createElement('div');
    metaEl.className = 'item-meta';
    const metaParts = [item.company];
    if (item.location && item.location !== 'Not specified') {
      metaParts.push(item.location);
    }
    if (item.appliedDate) {
      metaParts.push(`Applied ${item.appliedDate}`);
    }
    metaEl.textContent = metaParts.join(' · ');

    body.appendChild(roleEl);
    body.appendChild(metaEl);
    row.appendChild(cb);
    row.appendChild(body);
    el.itemsList.appendChild(row);
  }

  renderSelectionSummary();
}

function renderPageState(pageInfo) {
  state.pageInfo = pageInfo;
  if (!pageInfo || pageInfo.type === 'unsupported') {
    el.pageDot.className = 'status-dot dot-slate';
    el.pageLabel.textContent = pageInfo?.label || 'Unsupported Page';
    el.pageTarget.textContent = 'Open Saved Posts or Applied Jobs';
    el.unsupportedView.classList.remove('hidden');
    el.syncSection.classList.add('hidden');
    el.itemCountBadge.textContent = '—';
    return;
  }

  el.unsupportedView.classList.add('hidden');
  el.syncSection.classList.remove('hidden');

  if (pageInfo.type === 'saved_posts') {
    el.pageDot.className = 'status-dot dot-amber';
    el.pageLabel.textContent = 'Saved Posts';
    el.pageTarget.textContent = 'Will sync to Wishlist / "To Apply"';
  } else {
    el.pageDot.className = 'status-dot dot-indigo';
    el.pageLabel.textContent = 'Applied Jobs';
    el.pageTarget.textContent = 'Will sync to Applied / "Applied"';
  }
}

async function ensureContentScriptInjected(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content/scraper-core.js', 'content/linkedin-content.js'],
    });
  } catch {
    // Already injected or restricted page
  }
}

async function runTabAction(messageType) {
  if (!state.tabId) return;
  try {
    const response = await chrome.tabs.sendMessage(state.tabId, { type: messageType });
    if (response?.ok) {
      applyScrapeResult(response);
      return;
    }
    throw new Error(response?.error || 'Could not read page.');
  } catch {
    await ensureContentScriptInjected(state.tabId);
    const retry = await chrome.tabs.sendMessage(state.tabId, { type: messageType });
    if (!retry?.ok) {
      throw new Error(retry?.error || 'Could not connect to LinkedIn tab. Please refresh the page.');
    }
    applyScrapeResult(retry);
  }
}

function applyScrapeResult(result) {
  renderPageState(result.pageInfo);
  state.items = Array.isArray(result.items) ? result.items : [];
  state.selectedUrls = new Set(state.items.map((item) => item.url));
  renderItems();
}

function detectPageLocally(urlString) {
  try {
    const url = new URL(urlString || '');
    if (!/(^|\.)linkedin\.com$/i.test(url.hostname)) {
      return { type: 'unsupported', label: 'Unsupported Page', stage: null, status: null };
    }
    if (url.pathname.toLowerCase().startsWith('/my-items/saved-posts')) {
      return { type: 'saved_posts', label: 'Saved Posts', stage: 'wishlist', status: 'To Apply' };
    }
    if (url.pathname.toLowerCase().startsWith('/jobs-tracker')) {
      const stage = (url.searchParams.get('stage') || '').toLowerCase();
      if (stage === 'applied') {
        return { type: 'applied_jobs', label: 'Applied Jobs', stage: 'applied', status: 'Applied' };
      }
      return {
        type: 'unsupported',
        label: stage ? `Jobs Tracker (${stage})` : 'Jobs Tracker (select Applied)',
        stage: null,
        status: null,
      };
    }
  } catch {
    // ignore malformed URL
  }
  return { type: 'unsupported', label: 'Unsupported Page', stage: null, status: null };
}

async function renderLastSync() {
  const res = await chrome.storage.local.get(LAST_SYNC_STORAGE_KEY);
  const info = res[LAST_SYNC_STORAGE_KEY];
  if (info?.timestamp) {
    const time = new Date(info.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    el.lastSyncText.textContent = `Last sync ${time}: ${info.created} added, ${info.upgraded} upgraded, ${info.skipped} skipped`;
  } else {
    el.lastSyncText.textContent = '';
  }
}

async function handleSync() {
  const selectedItems = state.items.filter((item) => state.selectedUrls.has(item.url));
  if (selectedItems.length === 0) return;

  state.isSyncing = true;
  el.syncBtn.disabled = true;
  el.syncBtn.textContent = `Syncing 0 / ${selectedItems.length}…`;
  hideBanner();

  try {
    const summary = await syncItemsToFirestore(selectedItems, ({ index, total }) => {
      el.syncBtn.textContent = `Syncing ${index} / ${total}…`;
    });

    await chrome.storage.local.set({
      [LAST_SYNC_STORAGE_KEY]: {
        timestamp: new Date().toISOString(),
        ...summary,
      },
    });
    await renderLastSync();

    if (summary.failed > 0) {
      showBanner(
        `Synced with issues: ${summary.created} added, ${summary.upgraded} upgraded, ${summary.skipped} skipped, ${summary.failed} failed. ${summary.errors[0] || ''}`,
        'error'
      );
    } else {
      showBanner(
        `Done! ${summary.created} added, ${summary.upgraded} upgraded to Applied, ${summary.skipped} already synced.`,
        'success'
      );
    }
  } catch (err) {
    showBanner(err.message || 'Sync failed.', 'error');
  } finally {
    state.isSyncing = false;
    updateSyncButton();
  }
}

async function init() {
  await initTheme();
  state.config = await loadFirebaseConfig();
  renderConfigState();

  state.session = await getValidSession();
  renderAuthState();
  await renderLastSync();

  const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  state.tabId = activeTab?.id ?? null;
  state.tabUrl = activeTab?.url || '';

  const localInfo = detectPageLocally(state.tabUrl);
  renderPageState(localInfo);

  if (localInfo.type !== 'unsupported' && state.tabId) {
    try {
      await runTabAction('CADENCE_SCRAPE_PAGE');
    } catch (err) {
      showBanner(err.message, 'error');
    }
  }
}

// Event listeners
el.themeToggleBtn.addEventListener('click', toggleTheme);

el.settingsToggleBtn.addEventListener('click', () => {
  el.settingsPanel.classList.toggle('hidden');
});

el.closeSettingsBtn.addEventListener('click', () => {
  el.settingsPanel.classList.add('hidden');
});

el.settingsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    state.config = await saveFirebaseConfig({
      projectId: el.cfgProjectId.value,
      apiKey: el.cfgApiKey.value,
      collectionPathTemplate: el.cfgCollectionPath.value,
    });
    renderConfigState();
    renderAuthState();
    el.settingsPanel.classList.add('hidden');
    showBanner('Firebase configuration saved.', 'success');
  } catch (err) {
    showBanner(err.message || 'Failed to save configuration.', 'error');
  }
});

el.loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideBanner();
  el.signInBtn.disabled = true;
  el.signInBtn.textContent = 'Signing in…';
  try {
    state.session = await signInWithEmailPassword(el.loginEmail.value, el.loginPassword.value);
    el.loginPassword.value = '';
    renderAuthState();
    showBanner(`Signed in as ${state.session.email}`, 'success');
  } catch (err) {
    showBanner(err.message, 'error');
    if (/API Key/i.test(err.message)) {
      el.settingsPanel.classList.remove('hidden');
    }
  } finally {
    el.signInBtn.disabled = false;
    el.signInBtn.textContent = 'Sign In';
  }
});

el.signOutBtn.addEventListener('click', async () => {
  await clearSession();
  state.session = null;
  renderAuthState();
  showBanner('Signed out.', 'info');
});

el.selectAllCheckbox.addEventListener('change', () => {
  if (el.selectAllCheckbox.checked) {
    state.selectedUrls = new Set(state.items.map((item) => item.url));
  } else {
    state.selectedUrls.clear();
  }
  renderItems();
});

el.scrollLoadBtn.addEventListener('click', async () => {
  el.scrollLoadBtn.disabled = true;
  el.scrollLoadBtn.textContent = 'Scrolling…';
  hideBanner();
  try {
    await runTabAction('CADENCE_SCROLL_AND_SCRAPE');
    showBanner(`Found ${state.items.length} items after scrolling.`, 'info');
  } catch (err) {
    showBanner(err.message, 'error');
  } finally {
    el.scrollLoadBtn.disabled = false;
    el.scrollLoadBtn.textContent = 'Scroll & Load';
  }
});

el.rescanBtn.addEventListener('click', async () => {
  hideBanner();
  try {
    await runTabAction('CADENCE_SCRAPE_PAGE');
  } catch (err) {
    showBanner(err.message, 'error');
  }
});

el.syncBtn.addEventListener('click', handleSync);

el.openSavedPostsBtn.addEventListener('click', async () => {
  await chrome.tabs.create({ url: 'https://www.linkedin.com/my-items/saved-posts/' });
});

el.openAppliedJobsBtn.addEventListener('click', async () => {
  await chrome.tabs.create({ url: 'https://www.linkedin.com/jobs-tracker/?stage=applied' });
});

init().catch((err) => {
  showBanner(err.message || 'Failed to initialize extension.', 'error');
});
