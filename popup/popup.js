/* ============================================================
   AdShield — Popup Controller (Manifest V3 compliant)
   No .then() chains · No inline handlers · All async/await
   ============================================================ */

const $ = (sel) => document.querySelector(sel);

const els = {
  shieldIcon:      $('#shieldIcon'),
  shieldWrap:      $('#shieldWrap'),
  todayCount:      $('#todayCount'),
  totalCount:      $('#totalCount'),
  siteCount:       $('#siteCount'),
  todayBar:        $('#todayBar'),
  globalToggle:    $('#globalToggle'),
  globalLabel:     $('#globalLabel'),
  globalDot:       $('#globalDot'),
  siteHostname:    $('#siteHostname'),
  siteStatus:      $('#siteStatus'),
  siteToggle:      $('#siteToggle'),
  siteToggleLabel: $('#siteToggleLabel'),
  siteFavicon:     $('#siteFavicon'),
};

function formatNumber(n) {
  return n.toLocaleString('en-US');
}

function animateCount(element, target, duration = 1000) {
  const start = performance.now();
  function tick(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(target * eased);
    element.textContent = formatNumber(current);
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function animateBar(barEl, value, max) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  setTimeout(() => { barEl.style.width = `${pct}%`; }, 200);
}

function setGlobalState(enabled) {
  els.globalToggle.checked = enabled;
  els.globalLabel.textContent = enabled ? 'Protection Active' : 'Protection Paused';
  els.globalDot.classList.toggle('off', !enabled);
  els.shieldWrap.classList.toggle('paused', !enabled);
  document.body.classList.toggle('protection-off', !enabled);
}

function setSiteState(hostname, isWhitelisted) {
  els.siteHostname.textContent = hostname || 'Unknown';
  els.siteToggleLabel.textContent = `Disable on ${hostname || 'this site'}`;
  els.siteToggle.checked = !isWhitelisted;
  els.siteStatus.textContent = isWhitelisted ? 'Whitelisted' : 'Protected';
  els.siteStatus.classList.toggle('whitelisted', isWhitelisted);
}

async function getCurrentHostname() {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs[0]?.url) {
      return new URL(tabs[0].url).hostname;
    }
  } catch (err) {
    console.warn('Could not get tab URL:', err);
  }
  return null;
}

async function init() {
  const data = await chrome.storage.local.get([
    'totalBlocked', 'todayBlocked', 'todayDate',
    'siteStats', 'globalEnabled', 'whitelist',
  ]);

  const globalEnabled = data.globalEnabled !== false;
  const totalBlocked  = data.totalBlocked ?? 0;
  const whitelist     = data.whitelist ?? [];
  const siteStats     = data.siteStats ?? {};

  const today = new Date().toISOString().slice(0, 10);
  let todayBlocked = data.todayBlocked ?? 0;
  if (data.todayDate !== today) {
    todayBlocked = 0;
    await chrome.storage.local.set({ todayBlocked: 0, todayDate: today });
  }

  const hostname = await getCurrentHostname();
  const isWhitelisted = hostname ? whitelist.includes(hostname) : false;
  const siteBlocked = hostname ? (siteStats[hostname] ?? 0) : 0;

  setGlobalState(globalEnabled);
  setSiteState(hostname, isWhitelisted);

  animateCount(els.todayCount, todayBlocked, 1200);
  animateCount(els.totalCount, totalBlocked, 1400);
  animateCount(els.siteCount,  siteBlocked,  1000);

  const barMax = Math.max(todayBlocked, 200);
  animateBar(els.todayBar, todayBlocked, barMax);

  // Global protection toggle
  els.globalToggle.addEventListener('change', async () => {
    const enabled = els.globalToggle.checked;
    setGlobalState(enabled);
    await chrome.storage.local.set({ globalEnabled: enabled });
    try {
      await chrome.runtime.sendMessage({ type: 'TOGGLE_GLOBAL', enabled });
    } catch (err) {
      console.warn('Could not reach service worker:', err);
    }
  });

  // Per-site toggle
  els.siteToggle.addEventListener('change', async () => {
    if (!hostname) return;
    const siteEnabled = els.siteToggle.checked;
    const stored = await chrome.storage.local.get('whitelist');
    const wl = stored.whitelist ?? [];

    if (siteEnabled) {
      const idx = wl.indexOf(hostname);
      if (idx !== -1) wl.splice(idx, 1);
    } else {
      if (!wl.includes(hostname)) wl.push(hostname);
    }

    await chrome.storage.local.set({ whitelist: wl });
    setSiteState(hostname, !siteEnabled);

    try {
      await chrome.runtime.sendMessage({ type: 'TOGGLE_SITE', hostname, enabled: siteEnabled });
    } catch (err) {
      console.warn('Could not reach service worker:', err);
    }
  });

  // ---- Power Tools ----

  const darkModeToggle  = $('#darkModeToggle');
  const focusModeToggle = $('#focusModeToggle');
  const sniperBtn       = $('#sniperBtn');
  const darkModeCard    = $('#darkModeCard');
  const focusModeCard   = $('#focusModeCard');

  // Read stored states for power tools
  const powerData = await chrome.storage.local.get(['darkModeSites', 'focusModeSites']);
  const darkModeSites  = powerData.darkModeSites ?? [];
  const focusModeSites = powerData.focusModeSites ?? [];

  const darkActive  = hostname ? darkModeSites.includes(hostname) : false;
  const focusActive = hostname ? focusModeSites.includes(hostname) : false;

  darkModeToggle.checked  = darkActive;
  focusModeToggle.checked = focusActive;

  if (darkActive)  darkModeCard.classList.add('active');
  if (focusActive) focusModeCard.classList.add('active');

  // Dark Mode toggle
  darkModeToggle.addEventListener('change', async () => {
    const enabled = darkModeToggle.checked;
    darkModeCard.classList.toggle('active', enabled);

    const stored = await chrome.storage.local.get('darkModeSites');
    const sites = stored.darkModeSites ?? [];

    if (enabled && hostname && !sites.includes(hostname)) {
      sites.push(hostname);
    } else if (!enabled && hostname) {
      const idx = sites.indexOf(hostname);
      if (idx !== -1) sites.splice(idx, 1);
    }

    await chrome.storage.local.set({ darkModeSites: sites });

    // Send directly to active tab
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs[0]?.id) {
        await chrome.tabs.sendMessage(tabs[0].id, { type: 'TOGGLE_DARK_MODE', enabled });
      }
    } catch (err) {
      console.warn('Could not send to tab:', err);
    }
  });

  // Focus Mode toggle
  focusModeToggle.addEventListener('change', async () => {
    const enabled = focusModeToggle.checked;
    focusModeCard.classList.toggle('active', enabled);

    const stored = await chrome.storage.local.get('focusModeSites');
    const sites = stored.focusModeSites ?? [];

    if (enabled && hostname && !sites.includes(hostname)) {
      sites.push(hostname);
    } else if (!enabled && hostname) {
      const idx = sites.indexOf(hostname);
      if (idx !== -1) sites.splice(idx, 1);
    }

    await chrome.storage.local.set({ focusModeSites: sites });

    // Send directly to active tab
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs[0]?.id) {
        await chrome.tabs.sendMessage(tabs[0].id, { type: 'TOGGLE_FOCUS_MODE', enabled });
      }
    } catch (err) {
      console.warn('Could not send to tab:', err);
    }
  });

  // Element Sniper button
  sniperBtn.addEventListener('click', async () => {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs[0]?.id) {
        await chrome.tabs.sendMessage(tabs[0].id, { type: 'ACTIVATE_SNIPER' });
      }
    } catch (err) {
      console.warn('Could not send sniper message to tab:', err);
    }
    window.close();
  });
}

document.addEventListener('DOMContentLoaded', init);
