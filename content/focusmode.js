/* ==========================================================
   AdShield — Focus Mode
   Strips away all distracting elements for pure reading
   ========================================================== */

(function () {
  'use strict';

  var STYLE_ID = 'adshield-focus-mode';
  var isActive = false;

  // CSS to hide common distractions
  var FOCUS_CSS = [
    '/* --- Hide sidebars --- */',
    '[class*="sidebar"], [id*="sidebar"],',
    '[class*="side-bar"], [id*="side-bar"],',
    'aside, [role="complementary"],',
    '[class*="right-rail"], [class*="rightRail"],',
    '[class*="left-rail"], [class*="leftRail"] {',
    '  display: none !important;',
    '}',
    '',
    '/* --- Hide comments --- */',
    '[class*="comment"], [id*="comment"],',
    '#comments, .comments-section,',
    '#disqus_thread, .disqus-comment-count,',
    'ytd-comments, #comment-section-renderer {',
    '  display: none !important;',
    '}',
    '',
    '/* --- Hide recommendations / related --- */',
    '[class*="related"], [id*="related"],',
    '[class*="recommend"], [id*="recommend"],',
    '[class*="suggested"], [id*="suggested"],',
    '#secondary, ytd-watch-next-secondary-results-renderer,',
    '[class*="more-stories"], [class*="trending"] {',
    '  display: none !important;',
    '}',
    '',
    '/* --- Hide floating elements --- */',
    '[class*="sticky"]:not(header):not(nav),',
    '[class*="floating"]:not(header):not(nav),',
    '[class*="fixed-bottom"], [class*="fixedBottom"],',
    '[class*="notification-bar"], [class*="promo-bar"],',
    '[class*="announcement"], [class*="banner-promo"],',
    '[class*="newsletter"], [class*="subscribe-popup"],',
    '[class*="social-share"], [class*="share-buttons"],',
    '[class*="social-bar"], [class*="share-bar"] {',
    '  display: none !important;',
    '}',
    '',
    '/* --- Hide footers (except simple ones) --- */',
    '[class*="mega-footer"], [class*="fat-footer"],',
    '[class*="footer-widgets"] {',
    '  display: none !important;',
    '}',
    '',
    '/* --- Clean up the main content area --- */',
    'main, article, [role="main"], .post-content, .article-body {',
    '  max-width: 800px !important;',
    '  margin-left: auto !important;',
    '  margin-right: auto !important;',
    '}',
    '',
    '/* --- Focus mode indicator --- */',
    'body::after {',
    '  content: "\ud83e\uddd8 Focus Mode";',
    '  position: fixed;',
    '  bottom: 16px;',
    '  right: 16px;',
    '  background: rgba(0, 212, 170, 0.9);',
    '  color: #fff;',
    '  padding: 6px 14px;',
    '  border-radius: 20px;',
    '  font-size: 12px;',
    '  font-family: system-ui, sans-serif;',
    '  font-weight: 600;',
    '  z-index: 999999;',
    '  pointer-events: none;',
    '  animation: adshield-focus-fade 3s ease-out forwards;',
    '}',
    '',
    '@keyframes adshield-focus-fade {',
    '  0%, 70% { opacity: 1; }',
    '  100% { opacity: 0; }',
    '}',
  ].join('\n');

  function enable() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = FOCUS_CSS;
    (document.head || document.documentElement).appendChild(style);
    isActive = true;
  }

  function disable() {
    var el = document.getElementById(STYLE_ID);
    if (el) el.remove();
    isActive = false;
  }

  var hostname = location.hostname;

  chrome.storage.local.get('focusModeSites', function (data) {
    var sites = data.focusModeSites || [];
    if (sites.indexOf(hostname) !== -1) {
      enable();
    }
  });

  chrome.runtime.onMessage.addListener(function (msg) {
    if (msg.type === 'TOGGLE_FOCUS_MODE') {
      if (msg.enabled) {
        enable();
      } else {
        disable();
      }
    }
  });

  chrome.storage.onChanged.addListener(function (changes) {
    if (changes.focusModeSites) {
      var sites = changes.focusModeSites.newValue || [];
      if (sites.indexOf(hostname) !== -1) {
        enable();
      } else {
        disable();
      }
    }
  });
})();
