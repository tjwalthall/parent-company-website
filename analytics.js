(() => {
  'use strict';

  if (window.__pcAnalyticsInitialized) return;
  window.__pcAnalyticsInitialized = true;

  const measurementID = 'G-8S0EYMZY3M';
  const preferenceKey = 'pc_analytics_consent_v1';
  const lifetime = 180 * 24 * 60 * 60 * 1000;
  const scriptURL = document.currentScript?.src || new URL('/analytics.js', location.href).href;
  const production = location.protocol === 'https:'
    && ['parentcompanyllc.com', 'www.parentcompanyllc.com'].includes(location.hostname);
  const path = location.pathname.replace(/\/index\.html$/, '/') || '/';
  const contentGroup = /\/outside-timer(?:\/|\.)/.test(path) ? 'outside_timer'
    : /\/freshguess(?:\/|\.)/.test(path) ? 'fresh_guess' : 'parent_company';
  const campaignKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_id', 'utm_content', 'utm_term'];
  const advertisingConsent = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
  let preferenceExpiresAt = 0;
  let expiryTimer = null;
  let preference = readPreference();
  let started = false;
  let stopped = false;
  let cleanUpTracking = () => {};
  let pageContext;
  let returnFocus;

  window[`ga-disable-${measurementID}`] = true;

  function privacyRequested() {
    const dnt = navigator.doNotTrack || window.doNotTrack || navigator.msDoNotTrack;
    return navigator.globalPrivacyControl === true || dnt === '1' || dnt === 'yes';
  }

  function readPreference() {
    try {
      const stored = JSON.parse(localStorage.getItem(preferenceKey));
      if (stored && ['granted', 'denied'].includes(stored.choice)
        && Number.isFinite(stored.expiresAt) && stored.expiresAt > Date.now()
        && stored.expiresAt <= Date.now() + lifetime + 60000) {
        preferenceExpiresAt = stored.expiresAt;
        return stored.choice;
      }
      preferenceExpiresAt = 0;
      localStorage.removeItem(preferenceKey);
    } catch { /* Storage can be unavailable in private or restricted browsers. */ }
    return null;
  }

  function savePreference(choice) {
    preference = choice;
    preferenceExpiresAt = Date.now() + lifetime;
    try {
      localStorage.setItem(preferenceKey, JSON.stringify({ choice, expiresAt: preferenceExpiresAt }));
    } catch { /* A choice still applies to this page when storage is unavailable. */ }
  }

  function clearAnalyticsCookies() {
    const names = document.cookie.split(';').map((cookie) => cookie.trim().split('=')[0])
      .filter((name) => name === '_ga' || name === `_ga_${measurementID.slice(2)}`);
    const domains = ['', location.hostname, `.${location.hostname}`, '.parentcompanyllc.com'];
    for (const name of names) {
      for (const domain of new Set(domains)) {
        document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax${domain ? `; Domain=${domain}` : ''}`;
      }
    }
  }

  function sanitizedLocation() {
    const url = new URL(location.href);
    url.pathname = path;
    url.search = '';
    url.hash = '';
    const query = new URLSearchParams(location.search);
    for (const key of campaignKeys) {
      const value = query.get(key)?.trim();
      if (value && /^[\p{L}\p{N} ._+~:/-]{1,120}$/u.test(value) && !value.includes('://')) {
        url.searchParams.set(key, value);
      }
    }
    return url.href;
  }

  function sanitizedReferrer() {
    if (!document.referrer) return '';
    try {
      const url = new URL(document.referrer);
      return ['http:', 'https:'].includes(url.protocol) ? `${url.origin}/` : '';
    } catch { return ''; }
  }

  function token(value, fallback = '') {
    return typeof value === 'string' && /^[a-z0-9_-]{1,64}$/i.test(value) ? value : fallback;
  }

  function consentStillValid() {
    if (preference !== 'granted' || privacyRequested()) return false;
    if (Date.now() < preferenceExpiresAt) return true;
    preference = null;
    try { localStorage.removeItem(preferenceKey); } catch { /* No persistent storage. */ }
    return false;
  }

  function armConsentExpiry() {
    clearTimeout(expiryTimer);
    // A bounded timeout also handles browsers' maximum timer delay.
    const delay = Math.max(0, Math.min(preferenceExpiresAt - Date.now(), 60 * 60 * 1000));
    expiryTimer = setTimeout(() => {
      if (!consentStillValid()) stopAnalytics();
      else armConsentExpiry();
    }, delay);
  }

  function send(event, details) {
    if (!started || stopped) return;
    if (!consentStillValid()) { stopAnalytics(); return; }
    // Event-scoped values take precedence over Google's automatic URL defaults.
    window.gtag('event', event, { ...details, ...pageContext, send_to: measurementID });
  }

  function activateAnalytics() {
    if (started || !production || !consentStillValid()) return;
    started = true;
    stopped = false;
    window[`ga-disable-${measurementID}`] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

    // Basic consent mode: the Google library is requested only after permission.
    window.gtag('consent', 'default', { analytics_storage: 'denied', ...advertisingConsent });
    window.gtag('consent', 'update', { analytics_storage: 'granted', ...advertisingConsent });
    pageContext = {
      page_location: sanitizedLocation(),
      page_referrer: sanitizedReferrer(),
      page_title: document.title,
      content_group: contentGroup,
      ...(new URLSearchParams(location.search).get('analytics_debug') === '1' ? { debug_mode: true } : {})
    };
    const settings = {
      ...pageContext,
      send_page_view: false,
      url_passthrough: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      ads_data_redaction: true,
      cookie_expires: lifetime / 1000,
      cookie_update: false,
      cookie_flags: 'SameSite=Lax;Secure'
    };
    // Apply privacy and page-view defaults before Google initializes.
    window.gtag('set', settings);
    window.gtag('js', new Date());
    window.gtag('config', measurementID, settings);
    // One explicit page view lets the initial hit use the same URL filter as clicks.
    send('page_view', {});

    const library = document.createElement('script');
    library.id = 'pc-ga4-tag';
    library.async = true;
    library.src = `https://www.googletagmanager.com/gtag/js?id=${measurementID}`;
    document.head.append(library);
    cleanUpTracking = trackInteractions();
    armConsentExpiry();
  }

  function stopAnalytics() {
    // Disable immediately, including a Google library that is still downloading.
    window[`ga-disable-${measurementID}`] = true;
    stopped = true;
    clearTimeout(expiryTimer);
    cleanUpTracking();
    clearAnalyticsCookies();
    if (started) location.reload();
  }

  function trackInteractions() {
    const depths = new Set([25, 50, 75, 90]);
    const sections = [...document.querySelectorAll('[data-section]')];
    const seen = new Set();
    const timers = new Map();
    let frame = null;
    let scrolled = false;

    function engaged() { return !document.hidden && document.hasFocus(); }

    function meaningfullyVisible(section) {
      const rect = section.getBoundingClientRect();
      const height = Math.max(0, Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0));
      const width = Math.max(0, Math.min(rect.right, innerWidth) - Math.max(rect.left, 0));
      return rect.height > 0 && rect.width > 0
        && height >= Math.min(rect.height / 2, innerHeight / 2)
        && width >= Math.min(rect.width / 2, innerWidth / 2);
    }

    function cancelTimer(section) {
      clearTimeout(timers.get(section));
      timers.delete(section);
    }

    function inspect() {
      frame = null;
      if (stopped) return;
      if (scrolled && engaged()) {
        const page = document.scrollingElement;
        if (page && page.scrollTop > 0 && page.scrollHeight > page.clientHeight) {
          const percent = Math.min(100, 100 * (page.scrollTop + page.clientHeight) / page.scrollHeight);
          for (const depth of depths) {
            if (percent >= depth) {
              depths.delete(depth);
              send('scroll_depth', { percent_scrolled: depth, scroll_percent: depth });
            }
          }
        }
      }
      for (const section of sections) {
        if (seen.has(section)) continue;
        if (!engaged() || !meaningfullyVisible(section)) {
          cancelTimer(section);
        } else if (!timers.has(section)) {
          timers.set(section, setTimeout(() => {
            timers.delete(section);
            if (!stopped && engaged() && meaningfullyVisible(section)) {
              seen.add(section);
              send('section_view', { section_name: token(section.dataset.section, 'other') });
            }
          }, 1000));
        }
      }
    }

    function schedule() {
      if (stopped) return;
      if (!consentStillValid()) { stopAnalytics(); return; }
      if (frame === null) frame = requestAnimationFrame(inspect);
    }
    function onScroll() { scrolled = true; schedule(); }
    function suspend() {
      for (const section of timers.keys()) cancelTimer(section);
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
    }
    function onVisibility() { if (engaged()) schedule(); else suspend(); }

    function click(event) {
      if (event.type === 'click' && event.button !== 0) return;
      if (event.type === 'auxclick' && event.button !== 1) return;
      const link = event.target.closest?.('a[href]');
      if (!link) return;
      let url;
      try { url = new URL(link.href, location.href); } catch { return; }
      const placement = token(link.dataset.appStore || link.dataset.ctaPlacement,
        link.closest('header') ? 'header' : link.closest('footer') ? 'footer' : 'body');
      if (url.hostname === 'apps.apple.com' && ['https:', 'http:'].includes(url.protocol)) {
        const app = token(link.dataset.appName,
          /\/id6806702680(?:\/|$)/.test(url.pathname) ? 'outside_timer' : 'other_app');
        send('app_store_click', {
          app_name: app,
          cta_placement: placement,
          link_url: `https://${url.hostname}${url.pathname}`
        });
      } else {
        const catalog = link.closest('.catalog-links[data-app-name]');
        if (catalog) {
          send('app_catalog_click', {
            app_name: token(catalog.dataset.appName, 'other_app'),
            destination_type: token(link.dataset.destinationType, 'other'),
            cta_placement: 'catalog'
          });
        }
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('focus', schedule);
    window.addEventListener('blur', suspend);
    window.addEventListener('pagehide', suspend);
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('click', click);
    document.addEventListener('auxclick', click);
    schedule();

    return () => {
      suspend();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('focus', schedule);
      window.removeEventListener('blur', suspend);
      window.removeEventListener('pagehide', suspend);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('click', click);
      document.removeEventListener('auxclick', click);
    };
  }

  const policyURL = new URL('privacy/website/', scriptURL);
  if (policyURL.protocol === 'file:') policyURL.pathname += 'index.html';
  const panel = document.createElement('section');
  panel.id = 'pc-analytics-consent';
  panel.className = 'pc-analytics-consent';
  panel.hidden = true;
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-labelledby', 'pc-analytics-title');
  panel.innerHTML = `
    <div class="pc-analytics-copy">
      <h2 id="pc-analytics-title">Website analytics</h2>
      <p>May we use Google Analytics to understand visits and improve this website? It uses cookies to measure traffic and page activity. <a href="${policyURL.href}">Website privacy</a></p>
      <p class="pc-analytics-status" hidden></p>
    </div>
    <div class="pc-analytics-actions">
      <button type="button" data-analytics-choice="denied">No thanks</button>
      <button type="button" data-analytics-choice="granted">Allow analytics</button>
      <button type="button" class="pc-analytics-close" data-analytics-close hidden>Close</button>
    </div>`;
  document.body.append(panel);

  let footer = document.querySelector('.ot-footer nav')
    || document.querySelector('.site-footer .footer-meta')
    || document.querySelector('footer nav') || document.querySelector('footer');
  if (!footer) {
    footer = document.createElement('footer');
    footer.className = 'pc-analytics-footer';
    document.body.append(footer);
  }
  if (!document.querySelector('[data-analytics-settings]')) {
    const settings = document.createElement('button');
    settings.type = 'button';
    settings.className = 'pc-analytics-settings';
    settings.dataset.analyticsSettings = '';
    settings.textContent = 'Analytics settings';
    footer.append(settings);
  }

  function openSettings(fromClick = false) {
    const status = panel.querySelector('.pc-analytics-status');
    const blocked = privacyRequested();
    status.textContent = blocked ? 'Your browser’s privacy preference has analytics turned off.'
      : preference === 'granted' ? 'Your current choice: analytics allowed.'
      : preference === 'denied' ? 'Your current choice: analytics off.' : '';
    status.hidden = !status.textContent;
    panel.querySelector('[data-analytics-choice="granted"]').disabled = blocked;
    panel.querySelector('[data-analytics-close]').hidden = !fromClick;
    panel.hidden = false;
    if (fromClick) {
      returnFocus = document.activeElement;
      panel.querySelector('[data-analytics-choice="denied"]').focus();
    }
  }

  function closeSettings() {
    panel.hidden = true;
    returnFocus?.focus();
    returnFocus = null;
  }

  document.addEventListener('click', (event) => {
    if (event.target.closest?.('[data-analytics-settings]')) openSettings(true);
    else if (event.target.closest?.('[data-analytics-close]')) closeSettings();
    else {
      const button = event.target.closest?.('[data-analytics-choice]');
      if (!button || button.disabled) return;
      const choice = button.dataset.analyticsChoice;
      if (!['granted', 'denied'].includes(choice) || (choice === 'granted' && privacyRequested())) return;
      savePreference(choice);
      closeSettings();
      if (choice === 'granted') activateAnalytics();
      else stopAnalytics();
    }
  });
  panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeSettings();
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== preferenceKey && event.key !== null) return;
    preference = readPreference();
    if (privacyRequested() || preference !== 'granted') stopAnalytics();
    else activateAnalytics();
    if (!panel.hidden) openSettings();
  });
  window.addEventListener('pageshow', () => {
    preference = readPreference();
    if (privacyRequested() || preference !== 'granted') {
      if (started) stopAnalytics();
      else clearAnalyticsCookies();
    } else activateAnalytics();
    // Re-check sections after a page returns from the browser's back/forward cache.
    if (started && !stopped) window.dispatchEvent(new Event('resize'));
  });

  if (privacyRequested() || preference !== 'granted') clearAnalyticsCookies();
  else activateAnalytics();
  if (!preference && !privacyRequested()) openSettings();
})();
