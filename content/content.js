/* ==========================================================
   AdShield — Content Script v3 (uBlock-level cosmetic filtering)
   Comprehensive CSS selector list for hiding ad elements
   ========================================================== */

(function () {
  'use strict';

  var SELECTORS = [
    // Google Ads
    'ins.adsbygoogle',
    '[id^="google_ads"]',
    '[id^="div-gpt-ad"]',
    '[data-google-query-id]',
    '.google-auto-placed',
    'google-ad',
    '#google_ads_frame',

    // Generic ad containers (ID-based)
    '[id^="ad-"]', '[id^="ad_"]', '[id*="-ad-"]', '[id*="_ad_"]',
    '[id$="-ad"]', '[id$="_ad"]',
    '[id^="ads-"]', '[id^="ads_"]',
    '[id*="AdSlot"]', '[id*="adSlot"]', '[id*="ad-slot"]',
    '[id*="AdContainer"]', '[id*="adContainer"]',

    // Generic ad containers (class-based)
    '[class*="ad-container"]', '[class*="ad-wrapper"]',
    '[class*="ad-banner"]', '[class*="ad-slot"]',
    '[class*="ad-unit"]', '[class*="ad-block"]',
    '[class*="ad-placement"]', '[class*="ad-holder"]',
    '[class*="ad-frame"]', '[class*="ad-space"]',
    '[class*="ad-area"]', '[class*="ad-section"]',
    '[class*="adbox"]', '[class*="adsbox"]',
    '[class*="advert"]', '[class*="advertisement"]',
    '[class*="advertising"]', '[class*="ad-leaderboard"]',
    '[class*="ad-skyscraper"]', '[class*="ad-rectangle"]',
    '[class*="ad-square"]', '[class*="ad-billboard"]',
    '[class*="ad-interstitial"]',

    // Specific sizes (IAB standard ad sizes)
    '[class*="300x250"]', '[class*="728x90"]',
    '[class*="160x600"]', '[class*="320x50"]',
    '[class*="970x250"]', '[class*="300x600"]',

    // Data attributes
    '[data-ad]', '[data-ad-slot]', '[data-ad-client]',
    '[data-adunit]', '[data-dfp]', '[data-ad-module]',
    '[data-ad-id]', '[data-ad-name]', '[data-ad-type]',
    '[data-ad-region]', '[data-ad-wrapper]',

    // ARIA labels
    '[aria-label="Ads"]', '[aria-label="Advertisement"]',
    '[aria-label="Sponsored"]', '[aria-label="ad"]',

    // Iframes
    'iframe[src*="doubleclick"]',
    'iframe[src*="googlesyndication"]',
    'iframe[src*="advertising"]',
    'iframe[src*="ad."]',
    'iframe[id^="google_ads"]',
    'iframe[id*="ad_iframe"]',
    'iframe[name*="google_ads"]',
    'iframe[src*="adsrvr"]',
    'iframe[src*="adnxs"]',
    'iframe[src*="amazon-adsystem"]',

    // Content recommendation widgets
    '[id^="taboola-"]', '.trc_related_container', '[class*="taboola"]',
    '[id^="outbrain"]', '.OUTBRAIN', '[class*="outbrain"]',
    '[data-widget-id*="mgid"]', '[id^="mgid"]',
    '[class*="revcontent"]', '[id*="revcontent"]',
    '[class*="zergnet"]', '[id*="zergnet"]',

    // Sticky/floating ads
    '[class*="sticky-ad"]', '[class*="stickyAd"]',
    '[class*="fixed-ad"]', '[class*="fixedAd"]',
    '[class*="bottom-ad"]', '[class*="floating-ad"]',
    '[class*="top-ad"]', '[class*="sticky_ad"]',

    // Sponsored content
    '[class*="sponsored-content"]', '[class*="sponsored_content"]',
    '[class*="promoted-content"]', '[class*="promoted_content"]',
    '[class*="native-ad"]', '[class*="nativeAd"]',

    // Popups and overlays
    '[class*="popup-ad"]', '[class*="interstitial-ad"]',
    '[class*="overlay-ad"]', '[class*="modal-ad"]',

    // Newsletter/subscribe popups
    '[class*="newsletter-popup"]', '[class*="subscribe-popup"]',
    '[class*="email-popup"]', '[class*="signup-popup"]',
    '[class*="newsletter-modal"]', '[class*="subscribe-modal"]',

    // Cookie banners
    '[class*="cookie-banner"]', '[class*="cookie-consent"]',
    '[class*="cookie-notice"]', '[class*="cookie-bar"]',
    '[class*="cookie-popup"]', '[class*="gdpr-banner"]',
    '[class*="gdpr-consent"]', '[class*="consent-banner"]',
    '[id*="cookie-banner"]', '[id*="cookie-consent"]',
    '[id*="cookie-notice"]', '[id*="cookie-bar"]',
    '[id*="cookieBanner"]', '[id*="cookieConsent"]',

    // Push notification prompts
    '[class*="push-notification"]', '[class*="web-push"]',
    '[id*="push-prompt"]', '[class*="notification-popup"]',
    '[class*="push-prompt"]', '[class*="push-subscribe"]',
  ];

  var SELECTOR_STRING = SELECTORS.join(', ');
  var processedCount = 0;

  function hideAds() {
    var elements = document.querySelectorAll(SELECTOR_STRING);
    var count = 0;

    for (var i = 0; i < elements.length; i++) {
      var el = elements[i];
      if (el.dataset.adshieldHidden) continue;

      // False positive protection
      var rect = el.getBoundingClientRect();
      if (rect.width > window.innerWidth * 0.9 && rect.height > window.innerHeight * 0.7) continue;

      // Don't hide main content elements
      var tag = el.tagName.toLowerCase();
      if ((tag === 'main' || tag === 'article' || tag === 'section') &&
          !el.hasAttribute('data-ad') && !el.hasAttribute('data-ad-slot')) continue;

      el.style.setProperty('display', 'none', 'important');
      el.dataset.adshieldHidden = 'true';
      count++;
    }

    if (count > 0) {
      processedCount += count;
      try {
        chrome.runtime.sendMessage({
          type: 'CONTENT_BLOCKED',
          count: count,
          hostname: window.location.hostname
        });
      } catch (e) {}
    }
  }

  // Run immediately
  hideAds();

  // Debounced observer for dynamic content
  var timer = null;
  var observer = new MutationObserver(function () {
    clearTimeout(timer);
    timer = setTimeout(hideAds, 150);
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
})();
