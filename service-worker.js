/* ==========================================================
   AdShield — Service Worker (Clean rewrite)
   ========================================================== */

chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    await chrome.storage.local.set({
      globalEnabled: true,
      whitelist: [],
      totalBlocked: 0,
      todayBlocked: 0,
      todayDate: new Date().toISOString().split('T')[0],
      siteStats: {}
    });
  }
  await chrome.action.setBadgeBackgroundColor({ color: '#667eea' });
});

// All listeners at top level
chrome.webNavigation.onCommitted.addListener(async (details) => {
  if (details.frameId !== 0) return;
  await chrome.storage.session.set({ ['tab_' + details.tabId]: 0 });
  await chrome.action.setBadgeText({ tabId: details.tabId, text: '' });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      if (message.type === 'TOGGLE_GLOBAL') {
        await chrome.storage.local.set({ globalEnabled: message.enabled });
        if (message.enabled) {
          await chrome.declarativeNetRequest.updateEnabledRulesets({ enableRulesetIds: ['ruleset_ads'] });
        } else {
          await chrome.declarativeNetRequest.updateEnabledRulesets({ disableRulesetIds: ['ruleset_ads'] });
        }
        sendResponse({ success: true });

      } else if (message.type === 'TOGGLE_SITE') {
        var stored = await chrome.storage.local.get('whitelist');
        var wl = stored.whitelist || [];
        if (message.enabled) {
          wl = wl.filter(function (h) { return h !== message.hostname; });
        } else {
          if (wl.indexOf(message.hostname) === -1) wl.push(message.hostname);
        }
        await chrome.storage.local.set({ whitelist: wl });
        sendResponse({ success: true });

      } else if (message.type === 'CONTENT_BLOCKED') {
        var data = await chrome.storage.local.get(['totalBlocked', 'todayBlocked', 'todayDate', 'siteStats']);
        var today = new Date().toISOString().split('T')[0];
        var todayBlocked = data.todayBlocked || 0;
        if (data.todayDate !== today) todayBlocked = 0;

        var total = (data.totalBlocked || 0) + message.count;
        todayBlocked += message.count;
        var siteStats = data.siteStats || {};
        siteStats[message.hostname] = (siteStats[message.hostname] || 0) + message.count;

        await chrome.storage.local.set({
          totalBlocked: total,
          todayBlocked: todayBlocked,
          todayDate: today,
          siteStats: siteStats
        });

        // Update badge
        var tabId = sender.tab ? sender.tab.id : null;
        if (tabId) {
          var session = await chrome.storage.session.get('tab_' + tabId);
          var tabCount = (session['tab_' + tabId] || 0) + message.count;
          await chrome.storage.session.set({ ['tab_' + tabId]: tabCount });
          await chrome.action.setBadgeText({ tabId: tabId, text: String(tabCount) });
        }
        sendResponse({ success: true });

      } else if (message.type === 'GET_SITE_STATUS') {
        var d = await chrome.storage.local.get(['globalEnabled', 'whitelist']);
        sendResponse({
          globalEnabled: d.globalEnabled !== false,
          siteEnabled: !(d.whitelist || []).includes(message.hostname)
        });

      } else if (message.type === 'TOGGLE_DARK_MODE') {
        var dm = await chrome.storage.local.get('darkModeSites');
        var sites = dm.darkModeSites || [];
        if (message.enabled) {
          if (sites.indexOf(message.hostname) === -1) sites.push(message.hostname);
        } else {
          sites = sites.filter(function (h) { return h !== message.hostname; });
        }
        await chrome.storage.local.set({ darkModeSites: sites });

        // Forward to all tabs of that hostname
        var tabs = await chrome.tabs.query({});
        for (var t of tabs) {
          try {
            if (t.url && new URL(t.url).hostname === message.hostname) {
              await chrome.tabs.sendMessage(t.id, { type: 'TOGGLE_DARK_MODE', enabled: message.enabled });
            }
          } catch (e) {}
        }
        sendResponse({ success: true });

      } else if (message.type === 'TOGGLE_FOCUS_MODE') {
        var fm = await chrome.storage.local.get('focusModeSites');
        var fSites = fm.focusModeSites || [];
        if (message.enabled) {
          if (fSites.indexOf(message.hostname) === -1) fSites.push(message.hostname);
        } else {
          fSites = fSites.filter(function (h) { return h !== message.hostname; });
        }
        await chrome.storage.local.set({ focusModeSites: fSites });

        // Forward to all tabs of that hostname
        var ftabs = await chrome.tabs.query({});
        for (var ft of ftabs) {
          try {
            if (ft.url && new URL(ft.url).hostname === message.hostname) {
              await chrome.tabs.sendMessage(ft.id, { type: 'TOGGLE_FOCUS_MODE', enabled: message.enabled });
            }
          } catch (e) {}
        }
        sendResponse({ success: true });

      } else {
        sendResponse({ error: 'unknown' });
      }
    } catch (err) {
      sendResponse({ error: err.message });
    }
  })();
  return true;
});
