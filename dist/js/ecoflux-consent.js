/**
 * =========================================================================
 * EcoFlux Soluções e Logística — Analytics (GA4), Consent Mode v2 & LGPD
 * =========================================================================
 * Configure o ID do Google Analytics 4 abaixo quando desejar ativar o envio
 * oficial via gtag.js (exemplo: 'G-XXXXXXXXXX').
 * Enquanto estiver vazio (''), o Consent Mode v2 e o dataLayer permanecem
 * totalmente estruturados e funcionais, sem requisições externas ao Google.
 */
(function () {
  'use strict';

  // Constante centralizada do Google Analytics 4 (cole o ID G-XXXXXXXXXX aqui)
  const GA_MEASUREMENT_ID = '';

  const CONSENT_STORAGE_KEY = 'ecoflux_cookie_consent_v1';
  const CONSENT_VERSION = 1;

  // 1. Inicialização oficial da camada dataLayer e função gtag()
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function gtag() {
    window.dataLayer.push(arguments);
  };

  function readSavedConsent() {
    try {
      const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === CONSENT_VERSION && typeof parsed.analytics === 'boolean') {
        return parsed;
      }
    } catch (_) {
      // Ignora falhas de acesso ao localStorage
    }
    return null;
  }

  function saveConsent(preferences) {
    const payload = {
      version: CONSENT_VERSION,
      analytics: Boolean(preferences.analytics),
      marketing: Boolean(preferences.marketing),
      updatedAt: new Date().toISOString()
    };
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(payload));
    } catch (_) {
      // Ignora falhas de gravação
    }
    return payload;
  }

  function buildConsentParams(preferences) {
    const analyticsState = preferences && preferences.analytics ? 'granted' : 'denied';
    const marketingState = preferences && preferences.marketing ? 'granted' : 'denied';
    return {
      ad_storage: marketingState,
      ad_user_data: marketingState,
      ad_personalization: marketingState,
      analytics_storage: analyticsState,
      functionality_storage: 'granted',
      personalization_storage: marketingState,
      security_storage: 'granted'
    };
  }

  // 2. Consent Mode v2: estado padrão obrigatório antes do carregamento do gtag.js
  const savedConsent = readSavedConsent();
  const initialConsentParams = savedConsent
    ? buildConsentParams(savedConsent)
    : {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        analytics_storage: 'denied',
        functionality_storage: 'granted',
        personalization_storage: 'denied',
        security_storage: 'granted',
        wait_for_update: 500
      };

  window.gtag('consent', 'default', initialConsentParams);
  window.gtag('set', 'url_passthrough', true);
  window.gtag('set', 'ads_data_redaction', true);

  // 3. Carregamento assíncrono oficial do gtag.js (somente se GA_MEASUREMENT_ID estiver preenchido)
  const measurementId = typeof GA_MEASUREMENT_ID === 'string' ? GA_MEASUREMENT_ID.trim() : '';
  if (measurementId) {
    const gtagScript = document.createElement('script');
    gtagScript.async = true;
    gtagScript.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
    document.head.appendChild(gtagScript);

    window.gtag('js', new Date());
    window.gtag('config', measurementId, {
      anonymize_ip: true,
      send_page_view: true
    });
  }

  // 4. Helper unificado de rastreamento: envia para dataLayer e para GA4 (gtag)
  window.pushTracking = function pushTracking(eventPayload) {
    if (!eventPayload || typeof eventPayload !== 'object') return;

    const enrichedPayload = Object.assign(
      {
        timestamp: new Date().toISOString(),
        page_location: window.location.href,
        page_path: window.location.pathname
      },
      eventPayload
    );

    window.dataLayer.push(enrichedPayload);

    if (eventPayload.event && typeof window.gtag === 'function') {
      const gaParams = Object.assign({}, eventPayload);
      delete gaParams.event;
      window.gtag('event', eventPayload.event, gaParams);
    }
  };

  function applyConsentUpdate(preferences, actionLabel) {
    const saved = saveConsent(preferences);
    const consentParams = buildConsentParams(saved);

    window.gtag('consent', 'update', consentParams);
    window.pushTracking({
      event: 'cookie_consent_update',
      event_category: 'privacy',
      event_action: actionLabel || 'update_preferences',
      event_label: saved.analytics ? 'analytics_granted' : 'analytics_denied',
      analytics_storage: consentParams.analytics_storage,
      ad_storage: consentParams.ad_storage
    });

    return saved;
  }

  // =========================================================================
  // 5. Banner de Cookies LGPD (Paleta Clara EcoFlux, Zero Impacto no LCP)
  // =========================================================================
  let bannerEl = null;

  function createCookieBanner() {
    if (bannerEl) return bannerEl;

    const existing = document.getElementById('ecofluxCookieBanner');
    if (existing) {
      bannerEl = existing;
      return bannerEl;
    }

    const currentPrefs = readSavedConsent() || { analytics: true, marketing: false };
    const wrapper = document.createElement('aside');
    wrapper.id = 'ecofluxCookieBanner';
    wrapper.setAttribute('role', 'region');
    wrapper.setAttribute('aria-label', 'Preferências de cookies e privacidade');
    // Mobile: bottom-24 (96px) fica acima do botão flutuante do WhatsApp (bottom-4)
    // Desktop (sm+): canto inferior esquerdo (sm:bottom-6 sm:left-6), oposto ao WhatsApp
    wrapper.className =
      'fixed bottom-24 left-3 right-3 sm:bottom-6 sm:left-6 sm:right-auto sm:max-w-md z-50 ' +
      'bg-[#FBFBF7]/95 backdrop-blur-md text-[#12263A] ' +
      'border border-[#DCE7E2] rounded-2xl shadow-xl p-4 sm:p-5 ' +
      'transition-all duration-300 opacity-0 translate-y-3 hidden';

    wrapper.innerHTML =
      '<div class="space-y-3">' +
        '<div class="flex items-start justify-between gap-3">' +
          '<div class="flex items-start gap-2.5">' +
            '<span class="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#E8F6EC] text-[#1E8E3E]" aria-hidden="true">' +
              '<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">' +
                '<path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />' +
              '</svg>' +
            '</span>' +
            '<div>' +
              '<p class="text-xs sm:text-sm font-bold text-[#12263A] leading-snug">Sua privacidade na EcoFlux</p>' +
              '<p class="text-[11px] sm:text-xs text-[#3E5263] leading-relaxed mt-1">' +
                'Utilizamos cookies essenciais e, com seu consentimento, cookies analíticos para melhorar o atendimento. Consulte nossa ' +
                '<a href="/privacidade.html" data-tracking="cookie-banner-privacy-link" class="underline font-semibold text-[#0066B3] hover:text-[#004E8C]">Política de Privacidade</a>.' +
              '</p>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div id="ecofluxCookiePrefsPanel" class="hidden pt-2.5 border-t border-[#DCE7E2] space-y-2.5 text-xs">' +
          '<label class="flex items-center justify-between gap-3 py-1">' +
            '<span><strong class="text-[#12263A] block">Essenciais</strong><span class="text-[11px] text-[#5E7282]">Necessários para o funcionamento do site.</span></span>' +
            '<span class="text-[11px] font-semibold text-[#1E8E3E] shrink-0">Sempre ativo</span>' +
          '</label>' +
          '<label for="ecofluxConsentAnalytics" class="flex items-center justify-between gap-3 py-1 cursor-pointer">' +
            '<span><strong class="text-[#12263A] block">Estatísticas (GA4)</strong><span class="text-[11px] text-[#5E7282]">Medição de audiência e desempenho das páginas.</span></span>' +
            '<input type="checkbox" id="ecofluxConsentAnalytics" class="h-4 w-4 rounded border-[#CBD8D2] text-[#0066B3] focus:ring-[#0066B3] bg-white shrink-0" ' + (currentPrefs.analytics ? 'checked' : '') + ' />' +
          '</label>' +
          '<label for="ecofluxConsentMarketing" class="flex items-center justify-between gap-3 py-1 cursor-pointer">' +
            '<span><strong class="text-[#12263A] block">Mídia e Conversões</strong><span class="text-[11px] text-[#5E7282]">Atribuição de campanhas e anúncios B2B.</span></span>' +
            '<input type="checkbox" id="ecofluxConsentMarketing" class="h-4 w-4 rounded border-[#CBD8D2] text-[#0066B3] focus:ring-[#0066B3] bg-white shrink-0" ' + (currentPrefs.marketing ? 'checked' : '') + ' />' +
          '</label>' +
        '</div>' +

        '<div id="ecofluxCookieDefaultActions" class="flex flex-wrap items-center gap-2 pt-0.5">' +
          '<button type="button" id="ecofluxCookieAcceptBtn" class="flex-1 min-w-[110px] bg-[#0066B3] hover:bg-[#004E8C] text-white font-bold text-xs px-3.5 py-2 rounded-lg transition cursor-pointer focus-visible:ring-2 focus-visible:ring-[#0066B3] outline-none">Aceitar</button>' +
          '<button type="button" id="ecofluxCookieRejectBtn" class="flex-1 min-w-[110px] bg-[#EDF5F1] hover:bg-[#E1EFE8] text-[#12263A] font-semibold text-xs px-3.5 py-2 rounded-lg border border-[#DCE7E2] transition cursor-pointer focus-visible:ring-2 focus-visible:ring-[#0066B3] outline-none">Apenas essenciais</button>' +
          '<button type="button" id="ecofluxCookieCustomizeBtn" class="text-[11px] font-semibold text-[#5E7282] hover:text-[#12263A] underline px-1.5 py-1 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-[#0066B3] rounded outline-none">Personalizar</button>' +
        '</div>' +

        '<div id="ecofluxCookieCustomActions" class="hidden flex items-center gap-2 pt-0.5">' +
          '<button type="button" id="ecofluxCookieSaveBtn" class="flex-1 bg-[#1E8E3E] hover:bg-[#157331] text-white font-bold text-xs px-3.5 py-2 rounded-lg transition cursor-pointer focus-visible:ring-2 focus-visible:ring-[#1E8E3E] outline-none">Salvar preferências</button>' +
          '<button type="button" id="ecofluxCookieBackBtn" class="bg-[#EDF5F1] hover:bg-[#E1EFE8] text-[#12263A] font-semibold text-xs px-3 py-2 rounded-lg border border-[#DCE7E2] transition cursor-pointer focus-visible:ring-2 focus-visible:ring-[#0066B3] outline-none">Voltar</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(wrapper);
    bannerEl = wrapper;

    const prefsPanel = wrapper.querySelector('#ecofluxCookiePrefsPanel');
    const defaultActions = wrapper.querySelector('#ecofluxCookieDefaultActions');
    const customActions = wrapper.querySelector('#ecofluxCookieCustomActions');
    const analyticsCheckbox = wrapper.querySelector('#ecofluxConsentAnalytics');
    const marketingCheckbox = wrapper.querySelector('#ecofluxConsentMarketing');

    wrapper.querySelector('#ecofluxCookieAcceptBtn').addEventListener('click', function () {
      applyConsentUpdate({ analytics: true, marketing: true }, 'accept_all');
      hideBanner();
    });

    wrapper.querySelector('#ecofluxCookieRejectBtn').addEventListener('click', function () {
      applyConsentUpdate({ analytics: false, marketing: false }, 'reject_non_essential');
      hideBanner();
    });

    wrapper.querySelector('#ecofluxCookieCustomizeBtn').addEventListener('click', function () {
      const latest = readSavedConsent();
      if (latest) {
        analyticsCheckbox.checked = Boolean(latest.analytics);
        marketingCheckbox.checked = Boolean(latest.marketing);
      }
      prefsPanel.classList.remove('hidden');
      defaultActions.classList.add('hidden');
      customActions.classList.remove('hidden');
    });

    wrapper.querySelector('#ecofluxCookieBackBtn').addEventListener('click', function () {
      prefsPanel.classList.add('hidden');
      customActions.classList.add('hidden');
      defaultActions.classList.remove('hidden');
    });

    wrapper.querySelector('#ecofluxCookieSaveBtn').addEventListener('click', function () {
      applyConsentUpdate(
        {
          analytics: Boolean(analyticsCheckbox.checked),
          marketing: Boolean(marketingCheckbox.checked)
        },
        'save_custom'
      );
      hideBanner();
    });

    return bannerEl;
  }

  function showBanner(openCustomize) {
    const el = createCookieBanner();
    const prefsPanel = el.querySelector('#ecofluxCookiePrefsPanel');
    const defaultActions = el.querySelector('#ecofluxCookieDefaultActions');
    const customActions = el.querySelector('#ecofluxCookieCustomActions');

    if (openCustomize) {
      const latest = readSavedConsent();
      if (latest) {
        el.querySelector('#ecofluxConsentAnalytics').checked = Boolean(latest.analytics);
        el.querySelector('#ecofluxConsentMarketing').checked = Boolean(latest.marketing);
      }
      prefsPanel.classList.remove('hidden');
      defaultActions.classList.add('hidden');
      customActions.classList.remove('hidden');
    } else {
      prefsPanel.classList.add('hidden');
      customActions.classList.add('hidden');
      defaultActions.classList.remove('hidden');
    }

    el.classList.remove('hidden');
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        el.classList.remove('opacity-0', 'translate-y-3');
        el.classList.add('opacity-100', 'translate-y-0');
      });
    });
  }

  function hideBanner() {
    if (!bannerEl) return;
    bannerEl.classList.remove('opacity-100', 'translate-y-0');
    bannerEl.classList.add('opacity-0', 'translate-y-3');
    window.setTimeout(function () {
      if (bannerEl) bannerEl.classList.add('hidden');
    }, 280);
  }

  window.EcoFluxConsent = {
    measurementId: measurementId,
    openPreferences: function () {
      showBanner(true);
    },
    resetConsent: function () {
      try { window.localStorage.removeItem(CONSENT_STORAGE_KEY); } catch (_) {}
      showBanner(false);
    },
    getConsent: readSavedConsent,
    updateConsent: applyConsentUpdate
  };

  function initBannerLifecycle() {
    document.addEventListener('click', function (e) {
      const trigger = e.target.closest('[data-cookie-settings-trigger]');
      if (!trigger) return;
      e.preventDefault();
      showBanner(true);
    });

    // Aguarda o load + 650ms para não interferir no LCP da dobra 1
    if (!readSavedConsent()) {
      const scheduleShow = function () {
        window.setTimeout(function () {
          if (!readSavedConsent()) showBanner(false);
        }, 650);
      };

      if (document.readyState === 'complete') {
        scheduleShow();
      } else {
        window.addEventListener('load', scheduleShow, { once: true });
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBannerLifecycle, { once: true });
  } else {
    initBannerLifecycle();
  }
})();
