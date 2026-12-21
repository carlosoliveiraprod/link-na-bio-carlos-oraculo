/* Carlos Oráculo — mensuração enxuta, somente após consentimento.
   Contêiner GTM-T4HCS7NB, GA4 dentro do GTM. */
(function () {
  "use strict";
  var GTM_ID = "GTM-T4HCS7NB";
  var CONSENT_KEY = "co-consentimento-mensuracao-v1";
  var UTM_KEY = "co-utm-sessao-v1";
  var UTM_NAMES = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
  window.dataLayer = window.dataLayer || [];

  function clean(value) {
    return String(value || "").toLowerCase().replace(/[^a-z0-9._-]/g, "-").slice(0, 80);
  }
  function readUtm() {
    var found = {};
    try { found = JSON.parse(sessionStorage.getItem(UTM_KEY) || "{}"); } catch (e) { found = {}; }
    var params = new URLSearchParams(location.search);
    UTM_NAMES.forEach(function (name) {
      var value = params.get(name);
      if (value) found[name] = clean(value);
    });
    try { sessionStorage.setItem(UTM_KEY, JSON.stringify(found)); } catch (e) {}
    return found;
  }
  var utm = readUtm();
  function consent() {
    try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; }
  }
  function pushEvent(event, data) {
    if (consent() !== "aceito") return;
    var payload = { event: event, page_path: location.pathname };
    Object.keys(data || {}).forEach(function (key) { payload[key] = data[key]; });
    UTM_NAMES.forEach(function (name) { if (utm[name]) payload[name] = utm[name]; });
    window.dataLayer.push(payload);
  }
  function loadGtm() {
    if (!/^GTM-[A-Z0-9]+$/.test(GTM_ID) || GTM_ID === "GTM-XXXXXXX") return;
    if (document.querySelector('script[src*="googletagmanager.com/gtm.js"]')) return;
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(GTM_ID);
    document.head.appendChild(script);
  }
  function showBanner() {
    if (consent()) return;
    var box = document.createElement("section");
    box.setAttribute("aria-label", "Consentimento de mensuração");
    box.style.cssText = "position:fixed;z-index:9999;left:max(16px,env(safe-area-inset-left));right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));max-width:620px;margin:auto;padding:20px;border:1px solid rgba(178,147,89,.55);border-radius:18px;background:#19151F;color:#EEE5D7;box-shadow:0 18px 50px rgba(0,0,0,.45);font-family:Outfit,system-ui,sans-serif;line-height:1.55";
    box.innerHTML = '<strong style="font-family:Cormorant Garamond,Georgia,serif;font-size:1.35rem">Mensuração com sigilo</strong>' +
      '<p style="margin:8px 0 16px;color:#CFC4B4">Uso dados agregados para entender quais páginas e leituras despertam interesse. Nome, tema, telefone e conversa nunca vão para a mensuração. Você pode recusar e navegar normalmente. <a href="/privacidade/" style="color:#CDB27E">Política de Privacidade</a></p>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" data-consent="aceito" style="flex:1 1 150px;padding:12px 18px;border:0;border-radius:999px;background:#B29359;color:#19151F;font:inherit;font-weight:600;cursor:pointer">Aceitar</button>' +
      '<button type="button" data-consent="recusado" style="flex:1 1 150px;padding:12px 18px;border:1px solid rgba(238,229,215,.35);border-radius:999px;background:transparent;color:#EEE5D7;font:inherit;cursor:pointer">Recusar</button></div>';
    document.body.appendChild(box);
    box.addEventListener("click", function (ev) {
      var button = ev.target.closest("[data-consent]");
      if (!button) return;
      try { localStorage.setItem(CONSENT_KEY, button.dataset.consent); } catch (e) {}
      box.remove();
      if (button.dataset.consent === "aceito") { loadGtm(); initEvents(); }
    });
  }
  function decorateLinks() {
    if (!Object.keys(utm).length) return;
    document.querySelectorAll("a[href]").forEach(function (link) {
      var url;
      try { url = new URL(link.href, location.origin); } catch (e) { return; }
      if (url.origin === location.origin) {
        UTM_NAMES.forEach(function (name) { if (utm[name] && !url.searchParams.has(name)) url.searchParams.set(name, utm[name]); });
        link.href = url.toString();
      } else if (url.hostname === "wa.me") {
        var text = url.searchParams.get("text") || "";
        var campaign = [utm.utm_source, utm.utm_medium, utm.utm_campaign].filter(Boolean).join(" / ");
        if (campaign && text.indexOf("Origem da campanha:") === -1) {
          url.searchParams.set("text", text + "\nOrigem da campanha: " + campaign);
          link.href = url.toString();
        }
      }
    });
    document.querySelectorAll('form[action*="sibforms.com"]').forEach(function (form) {
      UTM_NAMES.forEach(function (name) {
        if (!utm[name] || form.querySelector('[name="' + name.toUpperCase() + '"]')) return;
        var input = document.createElement("input");
        input.type = "hidden"; input.name = name.toUpperCase(); input.value = utm[name];
        form.appendChild(input);
      });
    });
  }
  function serviceFromElement(el) {
    var holder = el.closest("[id^='modalidade-'], #grande-portal");
    if (!holder) return clean(el.dataset.solicitar || "nao-informado");
    return holder.id === "grande-portal" ? "portal" : clean(holder.id.replace("modalidade-", ""));
  }
  var eventsReady = false;
  function initEvents() {
    if (eventsReady || consent() !== "aceito") return;
    eventsReady = true;
    document.querySelectorAll("details.modality").forEach(function (item) {
      item.addEventListener("toggle", function () {
        if (item.open) pushEvent("view_service", { service_name: clean(item.id.replace("modalidade-", "")), view_context: "modalidade_expandida" });
      });
    });
    var portal = document.getElementById("grande-portal");
    if (portal && "IntersectionObserver" in window) {
      var seen = false;
      new IntersectionObserver(function (entries, observer) {
        if (!seen && entries[0].isIntersecting) {
          seen = true;
          pushEvent("view_service", { service_name: "portal", view_context: "bloco_grande_portal" });
          observer.disconnect();
        }
      }, { threshold: 0.35 }).observe(portal);
    }
    document.addEventListener("click", function (ev) {
      var booking = ev.target.closest("[data-solicitar]");
      if (booking) pushEvent("click_booking", { service_name: clean(booking.dataset.solicitar || "nao-informado"), cta_context: serviceFromElement(booking) });
      var whatsapp = ev.target.closest('a[href*="wa.me/"]');
      if (whatsapp) pushEvent("click_whatsapp", { service_name: serviceFromElement(whatsapp), cta_context: "whatsapp_direto" });
    }, true);
    var form = document.getElementById("solicitarForm");
    if (form) form.addEventListener("submit", function () {
      var modality = document.getElementById("solModalidade");
      var name = document.getElementById("solNome");
      var theme = document.getElementById("solTema");
      if (modality && modality.value && name && name.value.trim() && theme && theme.value.trim()) {
        pushEvent("generate_lead", { lead_type: "solicitacao_whatsapp", service_name: clean(modality.value), lead_status: "mensagem_montada_nao_confirmada" });
      }
    }, true);
    if (location.pathname === "/newsletter/bem-vindo/") {
      var key = "co-newsletter-confirmada-sessao";
      try {
        if (!sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, "1");
          pushEvent("generate_lead", { lead_type: "newsletter_confirmada", lead_status: "confirmada" });
        }
      } catch (e) {}
    }
  }
  decorateLinks();
  if (consent() === "aceito") { loadGtm(); initEvents(); }
  else showBanner();
})();
