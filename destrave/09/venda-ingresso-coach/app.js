/* ==========================================================================
   Destrave 09 — Venda de ingresso (Coach / tráfego)
   Réplica estática da página do WordPress (Elementor), no padrão da README:
   CTA -> popup (nome + e-mail + WhatsApp) -> webhooks -> checkout Hotmart.

   O HTML e o CSS são os do Elementor (mesmas classes), sem os scripts do
   WordPress. Este arquivo refaz só o que o Elementor fazia por JS:
   popup, rolagem suave dos links #, sanfona das perguntas e barra de lote.

   Editou este arquivo? Incremente o ?v= no <script> do index.html. (§10.2)
   ========================================================================== */

(function () {
  'use strict';

  /* ----------------------------------------------------------------------
     CONFIGURAÇÃO DA AÇÃO  (README §11 — é só isto que muda entre ações)
     ---------------------------------------------------------------------- */

  // Formulário do WordPress que esta página substitui (popup 9).
  // Vai no webhook como form_id / form_name, como o Elementor mandava: o
  // n8n recebe as 4 páginas no mesmo webhook.
  var FORM = { id: '65603d93', name: 'DESTRAVE 09 - PG Vendas - TRÁFEGO' };

  // Link da Hotmart como está na macro, no formato do Elementor:
  // name=[field id="name"] etc. O checkoutTarget() troca cada
  // [field id="..."] pelo dado do popup, como o WordPress fazia.
  // Use o link pay.hotmart.com (o encurtador descarta os parâmetros).
  // Vazio = o popup envia o lead para o webhook, mas não redireciona.
  var CHECKOUT_URL = 'https://pay.hotmart.com/I108025208X?off=c8g14dh0&split=12&checkoutMode=10&hidewallet=1&sck=destrave-o-coach-fev27-lote0-traf&name=[field id="name"]&email=[field id="email"]&phoneac=[field id="telefone"]';

  // Link da Hotmart do Ingresso VIP (R$ 137): destino do botão "QUERO SER
  // VIP" (data-ticket="vip"). Pode vir com ou sem os [field id="..."]: o
  // checkoutTarget() acrescenta nome, e-mail e telefone do mesmo jeito.
  // Vazio = o botão VIP leva ao checkout do ingresso básico acima.
  var CHECKOUT_URL_VIP = 'https://pay.hotmart.com/I108025208X?off=gammi0eu&split=12&checkoutMode=10&hidewallet=1&sck=destrave-o-coach-fev27-vip-traf';

  // Webhook com "{" na URL é ignorado (UUID não configurado).
  var WEBHOOKS = [
    // n8n: o mesmo webhook do formulário do WordPress. Vai como formulário
    // (x-www-form-urlencoded), o formato em que o Elementor enviava, para o
    // fluxo ler os campos do mesmo jeito. Formulário é "simple request"
    // (sem preflight de CORS), por isso no-cors.
    { url: 'https://webhook.igtcoaching.com.br/webhook/5fcb662e-8997-4992-b275-45103178b356',
      mode: 'no-cors', format: 'form' },

    // Clint: sem CORS no preflight -> "simple request" (text/plain + no-cors).
    // Corpo em JSON, com os campos do payload padrão da README (§7.2).
    { url: 'https://functions-api.clint.digital/endpoints/integration/webhook/b2f1f1ec-dbf1-46c5-a88f-eac2aaa3fed9',
      mode: 'no-cors', ct: 'text/plain;charset=UTF-8' }
  ];

  /* ----------------------------------------------------------------------
     Constantes (README §11 — não mudam entre ações)
     ---------------------------------------------------------------------- */

  var COUNTRIES = [
    { code: 'BR', dial: '+55',   name: 'Brasil' },
    { code: 'US', dial: '+1',    name: 'Estados Unidos' },
    { code: 'PT', dial: '+351',  name: 'Portugal' },
    { code: 'AR', dial: '+54',   name: 'Argentina' },
    { code: 'PY', dial: '+595',  name: 'Paraguai' },
    { code: 'UY', dial: '+598',  name: 'Uruguai' },
    { code: 'CL', dial: '+56',   name: 'Chile' },
    { code: 'BO', dial: '+591',  name: 'Bolívia' },
    { code: 'PE', dial: '+51',   name: 'Peru' },
    { code: 'CO', dial: '+57',   name: 'Colômbia' },
    { code: 'VE', dial: '+58',   name: 'Venezuela' },
    { code: 'EC', dial: '+593',  name: 'Equador' },
    { code: 'MX', dial: '+52',   name: 'México' },
    { code: 'CR', dial: '+506',  name: 'Costa Rica' },
    { code: 'PA', dial: '+507',  name: 'Panamá' },
    { code: 'GT', dial: '+502',  name: 'Guatemala' },
    { code: 'DO', dial: '+1809', name: 'República Dominicana' },
    { code: 'CU', dial: '+53',   name: 'Cuba' },
    { code: 'ES', dial: '+34',   name: 'Espanha' },
    { code: 'IT', dial: '+39',   name: 'Itália' },
    { code: 'FR', dial: '+33',   name: 'França' },
    { code: 'DE', dial: '+49',   name: 'Alemanha' },
    { code: 'GB', dial: '+44',   name: 'Reino Unido' },
    { code: 'IE', dial: '+353',  name: 'Irlanda' },
    { code: 'CH', dial: '+41',   name: 'Suíça' },
    { code: 'NL', dial: '+31',   name: 'Holanda' },
    { code: 'BE', dial: '+32',   name: 'Bélgica' },
    { code: 'LU', dial: '+352',  name: 'Luxemburgo' },
    { code: 'CA', dial: '+1',    name: 'Canadá' },
    { code: 'AU', dial: '+61',   name: 'Austrália' },
    { code: 'NZ', dial: '+64',   name: 'Nova Zelândia' },
    { code: 'JP', dial: '+81',   name: 'Japão' },
    { code: 'AE', dial: '+971',  name: 'Emirados Árabes' },
    { code: 'IL', dial: '+972',  name: 'Israel' },
    { code: 'ZA', dial: '+27',   name: 'África do Sul' },
    { code: 'AO', dial: '+244',  name: 'Angola' }
  ];

  // ticket: qual ingresso abriu o popup ("basico" ou "vip", do data-ticket)
  var state = { country: 'BR', sending: false, lastFocus: null, ticket: 'basico' };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(sel, ctx)    { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function pad(n)         { return (n < 10 ? '0' : '') + n; }

  /* ----------------------------------------------------------------------
     Links # da página: rolagem suave, como o Elementor (600 ms, linear)
     ---------------------------------------------------------------------- */

  function scrollToY(y) {
    if (reduceMotion) { window.scrollTo(0, y); return; }
    var from = window.pageYOffset, dist = y - from, t0 = null;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / 600);
      window.scrollTo(0, from + dist * p);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function initAnchors() {
    document.addEventListener('click', function (ev) {
      var a = ev.target.closest('a[href^="#"]');
      if (!a || a.hasAttribute('data-action')) return;
      var id = a.getAttribute('href').slice(1);
      var target = id && document.getElementById(id);
      if (!target) return;
      ev.preventDefault();
      scrollToY(target.getBoundingClientRect().top + window.pageYOffset);
    });
  }

  /* ----------------------------------------------------------------------
     Perguntas frequentes: o mesmo comportamento da sanfona do Elementor
     (uma aberta por vez, altura animada). Sem JS, o <details> funciona sozinho.
     ---------------------------------------------------------------------- */

  function initAccordions() {
    $all('.e-n-accordion').forEach(function (acc) {
      var widget = acc.closest('[data-settings]');
      var cfg = {};
      try { cfg = JSON.parse(widget.getAttribute('data-settings')) || {}; } catch (e) {}
      var dur = cfg.n_accordion_animation_duration
        ? cfg.n_accordion_animation_duration.size * (cfg.n_accordion_animation_duration.unit === 'ms' ? 1 : 1000)
        : 400;
      var onlyOne = cfg.max_items_expended !== 'multiple';
      var items = $all(':scope > .e-n-accordion-item', acc);
      var running = new Map();

      function animate(item, from, to, open) {
        item.style.overflow = 'hidden';
        var prev = running.get(item);
        if (prev) prev.cancel();
        var summary = $('summary', item);
        if (summary) summary.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (reduceMotion || !item.animate) { finish(item, open); return; }
        var anim = item.animate({ height: [from, to] }, { duration: dur });
        anim.onfinish = function () { finish(item, open); };
        running.set(item, anim);
      }
      function finish(item, open) {
        item.open = open;
        running.set(item, null);
        item.style.height = '';
        item.style.overflow = '';
      }
      function close(item) {
        var title = $('summary', item);
        animate(item, item.offsetHeight + 'px', title.offsetHeight + 'px', false);
      }
      function open(item) {
        var title = $('summary', item);
        var content = $(':scope > .e-con', item);
        item.style.overflow = 'hidden';
        item.style.height = item.offsetHeight + 'px';
        item.open = true;
        requestAnimationFrame(function () {
          animate(item, item.offsetHeight + 'px', (title.offsetHeight + (content ? content.offsetHeight : 0)) + 'px', true);
        });
      }

      items.forEach(function (item) {
        var title = $('summary', item);
        if (!title) return;
        title.addEventListener('click', function (ev) {
          ev.preventDefault();
          if (onlyOne) items.forEach(function (other) { if (other.open) close(other); });
          if (!item.open) open(item);
          else close(item);
        });
      });
    });
  }

  /* ----------------------------------------------------------------------
     Barra de progresso do lote: enche ao aparecer na tela (Elementor)
     ---------------------------------------------------------------------- */

  function initProgress() {
    var bars = $all('.elementor-progress-bar[data-max]');
    if (!bars.length) return;
    function fill(bar) { bar.style.width = bar.getAttribute('data-max') + '%'; }
    if (!('IntersectionObserver' in window)) { bars.forEach(fill); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { fill(e.target); io.unobserve(e.target); }
      });
    });
    bars.forEach(function (bar) { io.observe(bar); });
  }

  /* ----------------------------------------------------------------------
     Máscara (XX) XXXXX-XXXX — só Brasil (README §5.4)
     ---------------------------------------------------------------------- */

  /* Dígitos nacionais de um número BR: sem o 0 de interurbano e sem o 55 que
     vem junto quando o lead cola o número completo. */
  function digitsBr(raw) {
    var d = raw.replace(/\D/g, '');
    d = d.replace(/^0+/, '');
    if (d.length > 11 && d.indexOf('55') === 0) d = d.slice(2);
    return d.slice(0, 11);
  }

  function formatBrPhone(raw) {
    var d = digitsBr(raw);
    if (d.length === 0)  return '';
    if (d.length <= 2)   return '(' + d;
    if (d.length <= 6)   return '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length <= 10)  return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
  }

  /* ----------------------------------------------------------------------
     Repasse de UTMs (README §6)
     ---------------------------------------------------------------------- */

  function withForwardedParams(baseUrl) {
    try {
      var target   = new URL(baseUrl, window.location.href);
      var incoming = new URLSearchParams(window.location.search);

      // repassa TODOS os parâmetros da LP, sem lista branca
      incoming.forEach(function (value, key) {
        if (!target.searchParams.has(key)) target.searchParams.append(key, value);
      });

      return target.toString();
    } catch (e) {
      return baseUrl;   // qualquer erro: manda pro checkout mesmo assim
    }
  }

  /* Telefone completo em E.164 (+5511987654321), como o script do WordPress
     enviava (intl-tel-input, getNumber E164). */
  function phoneE164(raw) {
    var country = COUNTRIES.filter(function (c) { return c.code === state.country; })[0] || COUNTRIES[0];
    return '+' + country.dial.replace(/\D/g, '') + nationalDigits(raw);
  }

  /* [field id="name"]: marcador do Elementor para o valor de um campo. */
  var FIELD_TOKEN = /^\[field\s+id=["'\u201c\u201d]?([^"'\u201c\u201d\]]+)["'\u201c\u201d]?\s*\]$/;

  /* Checkout com UTMs + nome, e-mail e telefone pré-preenchidos.
     Hotmart lê `name`, `email`, `phoneac` (DDD) e `phonenumber` (número sem
     DDD): o phoneac=[field id="telefone"] da macro vira o DDD, e o resto do
     número vai em phonenumber. Fora do Brasil não há DDD: vai só o número.
     Outro [field id="..."] recebe o valor do campo com esse id; id que o
     popup não tem sai do link, para o marcador não chegar à Hotmart. */
  function checkoutTarget(fields) {
    var base = (state.ticket === 'vip' && CHECKOUT_URL_VIP) || CHECKOUT_URL;
    if (!base) return '';
    var url = withForwardedParams(base);
    try {
      var u = new URL(url);
      var d = nationalDigits(fields.phone.value);
      var br = state.country === 'BR';
      var byId = {                                  // ids dos campos no Elementor
        name:     fields.nome.value.trim(),
        email:    fields.email.value.trim(),
        telefone: phoneE164(fields.phone.value)
      };
      var prefill = {
        name:        byId.name,
        email:       byId.email,
        phoneac:     br ? d.slice(0, 2) : '',
        phonenumber: br ? d.slice(2) : d
      };

      var tokens = [];
      u.searchParams.forEach(function (value, key) {
        var m = FIELD_TOKEN.exec(value.trim());
        if (m) tokens.push([key, m[1].trim()]);
      });
      tokens.forEach(function (t) {
        var v = prefill.hasOwnProperty(t[0]) ? prefill[t[0]] : byId[t[1]];
        if (v) u.searchParams.set(t[0], v);
        else u.searchParams.delete(t[0]);
      });

      // link sem os marcadores: completa o pré-preenchimento do mesmo jeito
      Object.keys(prefill).forEach(function (k) {
        if (prefill[k] && !u.searchParams.has(k)) u.searchParams.set(k, prefill[k]);
      });
      return u.toString();
    } catch (e) {
      return url;
    }
  }

  /* ----------------------------------------------------------------------
     Validação: balões nativos do navegador, como no formulário do Elementor
     ---------------------------------------------------------------------- */

  function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }
  function digitsOf(v) { return v.replace(/\D/g, ''); }

  /* Autofill do navegador não dispara `input`: normaliza no submit também. */
  function nationalDigits(v) {
    return state.country === 'BR' ? digitsBr(v) : digitsOf(v);
  }

  function validate(fields) {
    var d = nationalDigits(fields.phone.value);
    var checks = [
      [fields.nome,  fields.nome.value.trim().length >= 2, 'Digite seu nome completo.'],
      [fields.email, isEmail(fields.email.value), 'Digite um e-mail válido.'],
      [fields.phone, state.country === 'BR' ? (d.length === 10 || d.length === 11) : d.length >= 6,
        state.country === 'BR' ? 'Digite o WhatsApp com DDD.' : 'Digite seu número de telefone.']
    ];
    var bad = null;
    checks.forEach(function (c) {
      var el = c[0];
      el.setCustomValidity('');
      // campo vazio / e-mail malformado: a mensagem padrão do navegador
      if (el.validity.valid && !c[1]) el.setCustomValidity(c[2]);
      var ok = el.validity.valid;
      if (ok) el.removeAttribute('aria-invalid'); else el.setAttribute('aria-invalid', 'true');
      if (!ok && !bad) bad = el;
    });
    if (bad) { bad.reportValidity(); return false; }
    return true;
  }

  /* ----------------------------------------------------------------------
     Popup pré-checkout (README §5.2)
     ---------------------------------------------------------------------- */

  var overlay, flagBox, phone, ddi;

  function fitPhonePadding() {
    // como o intl-tel-input: largura da bandeira + DDI + 6px
    var sel = $('.iti__selected-flag', overlay);
    if (sel && sel.offsetWidth) phone.style.paddingLeft = (sel.offsetWidth + 6) + 'px';
  }

  function openCheckout() {
    overlay.hidden = false;
    fitPhonePadding();
    state.lastFocus = document.activeElement;
    var first = $('#in-nome');
    if (first) first.focus();
  }

  function closeCheckout() {
    if (overlay.hidden) return;
    overlay.hidden = true;
    if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus();
  }

  /* Tab não escapa do popup aberto. */
  function trapTab(ev) {
    var focusables = $all('button, input, select, a[href]', overlay)
      .filter(function (el) { return !el.disabled && el.getClientRects().length; });
    if (!focusables.length) return;
    var first = focusables[0];
    var last  = focusables[focusables.length - 1];
    if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
    else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
  }

  /* Submit: webhooks (fire-and-forget) + redirect (README §7.3) */
  function submitForm(fields, button) {
    if (state.sending) return false;          // false = não enviou
    if (!validate(fields)) return false;

    state.sending = true;
    button.setAttribute('aria-busy', 'true');
    button.disabled = true;

    var country  = COUNTRIES.filter(function (c) { return c.code === state.country; })[0] || COUNTRIES[0];
    var raw      = fields.phone.value.trim();
    var masked   = state.country === 'BR' ? formatBrPhone(raw) : raw;
    var nome     = fields.nome.value.trim();
    var email    = fields.email.value.trim();
    var tel      = phoneE164(raw);
    var now      = new Date();
    var params   = new URLSearchParams(window.location.search);

    /* O fluxo do n8n foi montado para o formulário do Elementor. Vão os
       campos pelos ids (name, email, telefone, utm_*, data), pelos rótulos
       (Nome, E-mail, Telefone, como o webhook do Elementor envia) e o
       form_id/form_name, que identificam a página. */
    var payload = {
      name:         nome,
      email:        email,
      telefone:     tel,
      utm_source:   params.get('utm_source')   || '',
      utm_medium:   params.get('utm_medium')   || '',
      utm_campaign: params.get('utm_campaign') || '',
      utm_term:     params.get('utm_term')     || '',
      utm_content:  params.get('utm_content')  || '',
      data:         pad(now.getDate()) + '/' + pad(now.getMonth() + 1) + '/' + now.getFullYear(),

      'Nome':       nome,
      'E-mail':     email,
      'Telefone':   tel,

      form_id:      FORM.id,
      form_name:    FORM.name,
      ingresso:     state.ticket,          // "basico" ou "vip": o botão que abriu o popup

      // padrão da README
      nome:         nome,
      whatsapp:     country.dial + ' ' + masked,
      phone:        tel
    };

    WEBHOOKS.forEach(function (wh) {
      if (wh.url.indexOf('{') !== -1) return;   // UUID ainda não configurado
      var init = {
        method: 'POST',
        mode: wh.mode,
        keepalive: true        // ESSENCIAL: a request sobrevive ao redirect abaixo
      };
      if (wh.format === 'form') {
        init.body = new URLSearchParams(payload);   // o navegador põe o Content-Type
      } else {
        init.headers = { 'Content-Type': wh.ct };
        init.body = JSON.stringify(payload);
      }
      try {
        fetch(wh.url, init).catch(function () {});
      } catch (e) {}
    });

    var target = checkoutTarget(fields);
    if (target) window.location.href = target;
    else if (window.console) console.warn('[dv] CHECKOUT_URL vazio no app.js: sem redirecionamento.');
    return true;
  }

  function initCheckout() {
    var form = $('#checkout-form');
    if (!form) return;

    overlay = form.closest('.elementor-popup-modal');
    flagBox = $('.iti__flag', overlay);
    phone   = $('#phone-input');
    ddi     = $('#country-select');

    var fields = { nome: $('#in-nome'), email: $('#in-email'), phone: phone };
    var button = $('#checkout-cta');
    var dial   = $('.iti__selected-dial-code', overlay);

    COUNTRIES.forEach(function (c) {
      var o = document.createElement('option');
      o.value = c.code;
      o.textContent = c.name + ' ' + c.dial;
      ddi.appendChild(o);
    });
    ddi.value = 'BR';

    ddi.addEventListener('change', function () {
      var c = COUNTRIES.filter(function (x) { return x.code === ddi.value; })[0] || COUNTRIES[0];
      state.country = c.code;
      flagBox.className = 'iti__flag iti__' + c.code.toLowerCase();
      dial.textContent = c.dial;
      fitPhonePadding();
      phone.value = '';
      phone.setCustomValidity('');
      phone.removeAttribute('aria-invalid');
    });

    phone.addEventListener('input', function () {
      if (state.country === 'BR') phone.value = formatBrPhone(phone.value);
    });

    [fields.nome, fields.email, phone].forEach(function (el) {
      el.addEventListener('input', function () {
        el.setCustomValidity('');
        el.removeAttribute('aria-invalid');
      });
    });

    /* Central de Links (README §8.3): só o envio inválido é cancelado aqui;
       o válido é cancelado no document, depois que o rastreador já o viu. */
    form.addEventListener('submit', function (ev) {
      if (!submitForm(fields, button)) ev.preventDefault();
    });
    document.addEventListener('submit', function (ev) {
      if (ev.target === form) ev.preventDefault();   // o navegador nunca envia o form de verdade
    });

    /* Volta pela seta do navegador depois do redirect (bfcache): libera o botão. */
    window.addEventListener('pageshow', function (ev) {
      if (!ev.persisted) return;
      state.sending = false;
      button.disabled = false;
      button.removeAttribute('aria-busy');
      closeCheckout();
    });

    /* Delegação por atributo: N botões abrem o mesmo popup sem duplicar
       código. (README §5.2) */
    document.addEventListener('click', function (ev) {
      var el = ev.target.closest('[data-action]');
      if (!el) return;
      var a = el.getAttribute('data-action');
      if (a === 'openCheckout') {
        ev.preventDefault();
        // botão do box VIP: data-ticket="vip"; qualquer outro CTA: básico
        state.ticket = el.getAttribute('data-ticket') === 'vip' ? 'vip' : 'basico';
        openCheckout();
      }
      else if (a === 'closeCheckout') { ev.preventDefault(); closeCheckout(); }
      else if (a === 'overlayClose')  { if (ev.target === overlay) closeCheckout(); }  // só o clique no fundo
    });

    document.addEventListener('keydown', function (ev) {
      // <a role="button">: Espaço também aciona, como num botão
      if ((ev.key === ' ' || ev.key === 'Spacebar') && ev.target.matches && ev.target.matches('a[role="button"][data-action]')) {
        ev.preventDefault();
        ev.target.click();
        return;
      }
      if (overlay.hidden) return;
      if (ev.key === 'Escape') closeCheckout();
      else if (ev.key === 'Tab') trapTab(ev);
    });
  }

  /* ----------------------------------------------------------------------
     Init
     ---------------------------------------------------------------------- */

  function init() {
    initAnchors();
    initAccordions();
    initProgress();
    initCheckout();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
