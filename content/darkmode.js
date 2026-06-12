/* ==========================================================
   AdShield — Force Dark Mode (Fixed)
   ========================================================== */

(function () {
  'use strict';

  var STYLE_ID = 'adshield-dark-mode';

  var DARK_CSS = ''
    + 'html { filter: invert(0.9) hue-rotate(180deg) !important; background-color: #111 !important; }'
    + '\n'
    + 'img, video, canvas, svg, picture, iframe,'
    + ' [style*="background-image"],'
    + ' [class*="avatar"], [class*="logo"], [class*="icon"],'
    + ' [class*="thumb"], [class*="image"], [class*="img"],'
    + ' [class*="photo"], [class*="pic"], [class*="cover"],'
    + ' [role="img"], .emoji'
    + ' { filter: invert(1) hue-rotate(180deg) !important; }'
    + '\n'
    + '::selection { background: #667eea !important; color: #fff !important; }';

  function enable() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = DARK_CSS;

    // Try to inject into head, or documentElement, or wait
    if (document.head) {
      document.head.appendChild(style);
    } else if (document.documentElement) {
      document.documentElement.appendChild(style);
    }
  }

  function disable() {
    var el = document.getElementById(STYLE_ID);
    if (el) el.remove();
  }

  var hostname = location.hostname;

  // Check on load
  chrome.storage.local.get('darkModeSites', function (data) {
    var sites = data.darkModeSites || [];
    if (sites.indexOf(hostname) !== -1) {
      enable();
    }
  });

  // Listen for direct messages from popup
  chrome.runtime.onMessage.addListener(function (msg) {
    if (msg.type === 'TOGGLE_DARK_MODE') {
      if (msg.enabled) {
        enable();
      } else {
        disable();
      }
    }
  });

  // Listen for storage changes
  chrome.storage.onChanged.addListener(function (changes) {
    if (changes.darkModeSites) {
      var sites = changes.darkModeSites.newValue || [];
      if (sites.indexOf(hostname) !== -1) {
        enable();
      } else {
        disable();
      }
    }
  });
})();
