/* ==========================================================
   AdShield — YouTube Ad Blocker (Clean rewrite)
   
   What this does:
   1. Auto-clicks "Skip Ad" button whenever it appears
   2. Removes ad containers from the feed/sidebar
   3. That's it. No video hacks. No playback tricks.
   ========================================================== */

(function () {
  'use strict';

  // ---- Auto-click Skip Ad button ----
  function clickSkipButton() {
    var selectors = [
      '.ytp-ad-skip-button',
      '.ytp-ad-skip-button-modern',
      '.ytp-skip-ad-button',
      '.ytp-ad-skip-button-slot button'
    ];

    for (var i = 0; i < selectors.length; i++) {
      var btn = document.querySelector(selectors[i]);
      if (btn) {
        btn.click();
        return;
      }
    }
  }

  // ---- Remove feed/sidebar ad elements ----
  function removeFeedAds() {
    var selectors = [
      'ytd-ad-slot-renderer',
      'ytd-promoted-sparkles-web-renderer',
      'ytd-display-ad-renderer',
      'ytd-promoted-video-renderer',
      'ytd-in-feed-ad-layout-renderer',
      'ytd-banner-promo-renderer',
      'ytd-brand-video-singleton-renderer',
      'ytd-brand-video-shelf-renderer',
      'ytd-masthead-ad-renderer',
      'ytd-primetime-promo-renderer',
      'ytd-merch-shelf-renderer',
      '#masthead-ad',
      '#player-ads'
    ];

    var ads = document.querySelectorAll(selectors.join(','));
    for (var i = 0; i < ads.length; i++) {
      ads[i].remove();
    }
  }

  // ---- Main loop: check every 1s ----
  // Simple and reliable — no complex observers that can crash
  setInterval(function () {
    clickSkipButton();
    removeFeedAds();
  }, 1000);

  // Also run immediately
  clickSkipButton();
  removeFeedAds();
})();
