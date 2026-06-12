/* ==========================================================
   AdShield — Element Sniper
   Click any element to permanently block it on that site
   ========================================================== */

(function () {
  'use strict';

  var isActive = false;
  var overlay = null;
  var currentTarget = null;
  var STYLE_ID = 'adshield-sniper-style';

  // CSS for the sniper overlay
  var SNIPER_CSS = [
    '#adshield-sniper-overlay {',
    '  position: fixed;',
    '  top: 0; left: 0; right: 0; bottom: 0;',
    '  z-index: 2147483646;',
    '  cursor: crosshair;',
    '}',
    '',
    '#adshield-sniper-tooltip {',
    '  position: fixed;',
    '  top: 12px;',
    '  left: 50%;',
    '  transform: translateX(-50%);',
    '  background: linear-gradient(135deg, #667eea, #764ba2);',
    '  color: white;',
    '  padding: 10px 20px;',
    '  border-radius: 25px;',
    '  font-family: system-ui, sans-serif;',
    '  font-size: 13px;',
    '  font-weight: 600;',
    '  z-index: 2147483647;',
    '  box-shadow: 0 4px 20px rgba(102, 126, 234, 0.4);',
    '  pointer-events: none;',
    '  animation: adshield-sniper-bounce 0.4s ease-out;',
    '}',
    '',
    '@keyframes adshield-sniper-bounce {',
    '  0% { transform: translateX(-50%) translateY(-20px); opacity: 0; }',
    '  100% { transform: translateX(-50%) translateY(0); opacity: 1; }',
    '}',
    '',
    '.adshield-sniper-highlight {',
    '  outline: 3px solid #ff4757 !important;',
    '  outline-offset: 2px !important;',
    '  background: rgba(255, 71, 87, 0.1) !important;',
    '  transition: outline 0.15s ease, background 0.15s ease !important;',
    '}',
  ].join('\n');

  function activate() {
    if (isActive) return;
    isActive = true;

    // Add sniper styles
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = SNIPER_CSS;
    document.head.appendChild(style);

    // Add transparent overlay to capture clicks
    overlay = document.createElement('div');
    overlay.id = 'adshield-sniper-overlay';
    document.body.appendChild(overlay);

    // Add tooltip
    var tooltip = document.createElement('div');
    tooltip.id = 'adshield-sniper-tooltip';
    tooltip.textContent = '\uD83C\uDFAF Click any element to block it \u2022 Press ESC to cancel';
    document.body.appendChild(tooltip);

    // Event listeners
    overlay.addEventListener('mousemove', onMouseMove);
    overlay.addEventListener('click', onClick);
    document.addEventListener('keydown', onKeyDown);
  }

  function deactivate() {
    isActive = false;

    // Remove highlight from current target
    if (currentTarget) {
      currentTarget.classList.remove('adshield-sniper-highlight');
      currentTarget = null;
    }

    // Remove overlay and tooltip
    var el = document.getElementById('adshield-sniper-overlay');
    if (el) el.remove();
    var tip = document.getElementById('adshield-sniper-tooltip');
    if (tip) tip.remove();
    var style = document.getElementById(STYLE_ID);
    if (style) style.remove();

    // Remove listeners
    document.removeEventListener('keydown', onKeyDown);
  }

  function onMouseMove(e) {
    // Hide overlay briefly to get actual element underneath
    overlay.style.pointerEvents = 'none';
    var target = document.elementFromPoint(e.clientX, e.clientY);
    overlay.style.pointerEvents = '';

    if (!target || target === document.body || target === document.documentElement) return;
    if (target.id === 'adshield-sniper-tooltip') return;

    // Remove old highlight
    if (currentTarget && currentTarget !== target) {
      currentTarget.classList.remove('adshield-sniper-highlight');
    }

    // Add new highlight
    currentTarget = target;
    currentTarget.classList.add('adshield-sniper-highlight');
  }

  function onClick(e) {
    e.preventDefault();
    e.stopPropagation();

    if (!currentTarget) return;

    // Generate a CSS selector for this element
    var selector = generateSelector(currentTarget);

    // Hide the element
    currentTarget.style.setProperty('display', 'none', 'important');
    currentTarget.classList.remove('adshield-sniper-highlight');

    // Save the selector for this hostname
    var hostname = location.hostname;
    chrome.storage.local.get('sniperRules', function (data) {
      var rules = data.sniperRules || {};
      if (!rules[hostname]) rules[hostname] = [];
      if (rules[hostname].indexOf(selector) === -1) {
        rules[hostname].push(selector);
      }
      chrome.storage.local.set({ sniperRules: rules });
    });

    // Show confirmation
    showConfirmation(currentTarget);
    deactivate();
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      deactivate();
    }
  }

  function generateSelector(el) {
    // Try ID first
    if (el.id) {
      return '#' + CSS.escape(el.id);
    }

    // Try unique class combination
    if (el.classList.length > 0) {
      var classes = Array.from(el.classList)
        .filter(function (c) { return c !== 'adshield-sniper-highlight'; })
        .slice(0, 3);
      if (classes.length > 0) {
        var selector = el.tagName.toLowerCase() + '.' + classes.map(CSS.escape).join('.');
        if (document.querySelectorAll(selector).length <= 3) {
          return selector;
        }
      }
    }

    // Build a path-based selector
    var parts = [];
    var current = el;
    while (current && current !== document.body && parts.length < 4) {
      var part = current.tagName.toLowerCase();
      if (current.id) {
        parts.unshift('#' + CSS.escape(current.id));
        break;
      }
      if (current.classList.length > 0) {
        var cls = Array.from(current.classList)
          .filter(function (c) { return c !== 'adshield-sniper-highlight'; })
          .slice(0, 2);
        if (cls.length > 0) {
          part += '.' + cls.map(CSS.escape).join('.');
        }
      }
      parts.unshift(part);
      current = current.parentElement;
    }
    return parts.join(' > ');
  }

  function showConfirmation(target) {
    var rect = target.getBoundingClientRect();
    var conf = document.createElement('div');
    conf.textContent = '\u2705 Element blocked!';
    conf.style.cssText = [
      'position: fixed;',
      'left: ' + (rect.left + rect.width / 2) + 'px;',
      'top: ' + (rect.top + rect.height / 2) + 'px;',
      'transform: translate(-50%, -50%);',
      'background: rgba(0, 212, 170, 0.95);',
      'color: white;',
      'padding: 8px 16px;',
      'border-radius: 20px;',
      'font-family: system-ui, sans-serif;',
      'font-size: 13px;',
      'font-weight: 600;',
      'z-index: 2147483647;',
      'pointer-events: none;',
      'animation: adshield-sniper-bounce 0.3s ease-out;',
    ].join('');
    document.body.appendChild(conf);
    setTimeout(function () { conf.remove(); }, 1500);
  }

  // Apply saved sniper rules on page load
  function applySavedRules() {
    var hostname = location.hostname;
    chrome.storage.local.get('sniperRules', function (data) {
      var rules = data.sniperRules || {};
      var selectors = rules[hostname];
      if (!selectors || selectors.length === 0) return;

      var css = selectors.map(function (s) {
        return s + ' { display: none !important; }';
      }).join('\n');

      var style = document.createElement('style');
      style.id = 'adshield-sniper-saved';
      style.textContent = css;
      (document.head || document.documentElement).appendChild(style);
    });
  }

  // Listen for activation message from popup
  chrome.runtime.onMessage.addListener(function (msg) {
    if (msg.type === 'ACTIVATE_SNIPER') {
      activate();
    }
  });

  // Apply saved rules on load
  applySavedRules();
})();
