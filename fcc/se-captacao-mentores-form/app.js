/* ==========================================================================
   FCC · Funil SE Mentores — Só o formulário (Diagnóstico de Mentoria)
   7 perguntas, uma por vez -> webhooks -> ../se-captacao-mentores-obrigado/

   Mesmas perguntas, validação, payload e webhooks do popup das captações
   se-captacao-mentores-v1a e -v1b: mudou a regra lá, mude aqui também.
   Diferenças: PAGE_ID, não há abrir/fechar e o campo não recebe foco sozinho.

   O n8n recebe dois envios, separados pelo campo `etapa`: 'parcial' quando
   o lead passa da etapa do e-mail (só o contato) e 'completo' no fim. A Clint
   só recebe o completo, sem o campo `etapa`.

   Editou este arquivo? Incremente o ?v= no <script> do index.html. (§10.2)
   ========================================================================== */

(function () {
  'use strict';

  /* ----------------------------------------------------------------------
     CONFIGURAÇÃO DA AÇÃO  (README §11 — é só isto que muda entre ações)
     ---------------------------------------------------------------------- */

  // Identifica esta página no payload do webhook (a Central de Links usa o endereço).
  var PAGE_ID = 'se-captacao-mentores-form';

  // Destino após a aplicação. Recebe as UTMs repassadas.
  var THANK_YOU_URL = '../se-captacao-mentores-obrigado/';

  // Uma URL com COLE-AQUI é pulada no envio (proteção para ações novas).
  var WEBHOOKS = [
    // IGT / n8n: devolve headers CORS, aceita application/json.
    { url: 'https://webhook.igtcoaching.com.br/webhook/439b4c8a-5aeb-498b-9370-44078a468f6c',
      mode: 'cors', ct: 'application/json' },

    // Clint: sem CORS no preflight -> "simple request" (text/plain + no-cors).
    { url: 'https://functions-api.clint.digital/endpoints/integration/webhook/58178057-bdc7-4334-bba5-015c165a0dd5',
      mode: 'no-cors', ct: 'text/plain;charset=UTF-8' }
  ];

  // Escolheu uma opção com o mouse/toque: espera este tempo e passa para a próxima.
  var AUTO_ADVANCE_MS = 340;

  /* ----------------------------------------------------------------------
     Constantes (README §11 — não mudam entre ações)
     ---------------------------------------------------------------------- */

  var COUNTRIES = [
    { code: 'BR', dial: '+55',  flag: '🇧🇷' },
    { code: 'US', dial: '+1',   flag: '🇺🇸' },
    { code: 'PT', dial: '+351', flag: '🇵🇹' },
    { code: 'AR', dial: '+54',  flag: '🇦🇷' },
    { code: 'PY', dial: '+595', flag: '🇵🇾' },
    { code: 'UY', dial: '+598', flag: '🇺🇾' },
    { code: 'CL', dial: '+56',  flag: '🇨🇱' },
    { code: 'BO', dial: '+591', flag: '🇧🇴' },
    { code: 'PE', dial: '+51',  flag: '🇵🇪' },
    { code: 'CO', dial: '+57',  flag: '🇨🇴' },
    { code: 'VE', dial: '+58',  flag: '🇻🇪' },
    { code: 'EC', dial: '+593', flag: '🇪🇨' },
    { code: 'MX', dial: '+52',  flag: '🇲🇽' },
    { code: 'CR', dial: '+506', flag: '🇨🇷' },
    { code: 'PA', dial: '+507', flag: '🇵🇦' },
    { code: 'GT', dial: '+502', flag: '🇬🇹' },
    { code: 'DO', dial: '+1809',flag: '🇩🇴' },
    { code: 'CU', dial: '+53',  flag: '🇨🇺' },
    { code: 'ES', dial: '+34',  flag: '🇪🇸' },
    { code: 'IT', dial: '+39',  flag: '🇮🇹' },
    { code: 'FR', dial: '+33',  flag: '🇫🇷' },
    { code: 'DE', dial: '+49',  flag: '🇩🇪' },
    { code: 'GB', dial: '+44',  flag: '🇬🇧' },
    { code: 'IE', dial: '+353', flag: '🇮🇪' },
    { code: 'CH', dial: '+41',  flag: '🇨🇭' },
    { code: 'NL', dial: '+31',  flag: '🇳🇱' },
    { code: 'BE', dial: '+32',  flag: '🇧🇪' },
    { code: 'LU', dial: '+352', flag: '🇱🇺' },
    { code: 'CA', dial: '+1',   flag: '🇨🇦' },
    { code: 'AU', dial: '+61',  flag: '🇦🇺' },
    { code: 'NZ', dial: '+64',  flag: '🇳🇿' },
    { code: 'JP', dial: '+81',  flag: '🇯🇵' },
    { code: 'AE', dial: '+971', flag: '🇦🇪' },
    { code: 'IL', dial: '+972', flag: '🇮🇱' },
    { code: 'ZA', dial: '+27',  flag: '🇿🇦' },
    { code: 'AO', dial: '+244', flag: '🇦🇴' }
  ];

  var SUBMIT_LABEL = 'Enviar minha aplicação';

  var state = {
    country: 'BR',
    sending: false,
    current: 1,
    advanceTimer: null,
    partialKey: ''        // contato do último envio parcial (não repete igual)
  };

  function $(sel, ctx)    { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var page, form, steps, total, fields, button, buttonLabel, fill, counter, status;

  /* ----------------------------------------------------------------------
     Máscara (XX) XXXXX-XXXX — só Brasil (README §5.4)
     ---------------------------------------------------------------------- */

  /* Dígitos nacionais de um número BR: sem o 0 de interurbano e sem o 55 que
     vem junto quando o lead cola o número completo. */
  function digitsBr(raw) {
    var d = raw.replace(/\D/g, '');
    d = d.replace(/^0+/, '');                                  // 0 de longa distância
    if (d.length > 11 && d.indexOf('55') === 0) d = d.slice(2); // colado com DDI
    return d.slice(0, 11);
  }

  function formatBrPhone(raw) {
    var d = digitsBr(raw);
    if (d.length === 0)  return '';
    if (d.length <= 2)   return '(' + d;
    if (d.length <= 6)   return '(' + d.slice(0, 2) + ') ' + d.slice(2);
    // 10 dígitos = fixo (XXXX-XXXX); 11 = celular (XXXXX-XXXX)
    if (d.length <= 10)  return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
  }

  function digitsOf(v) { return v.replace(/\D/g, ''); }

  /* Autofill do navegador não dispara `input`: normaliza no envio também. */
  function nationalDigits(v) {
    return state.country === 'BR' ? digitsBr(v) : digitsOf(v);
  }

  /* ----------------------------------------------------------------------
     Repasse de UTMs (README §6.1)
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
      return baseUrl;   // qualquer erro: segue o fluxo mesmo assim
    }
  }

  /* ----------------------------------------------------------------------
     Validação por etapa
     ---------------------------------------------------------------------- */

  function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }

  function stepError(step) {
    var kind = step.getAttribute('data-kind');

    if (kind === 'phone') {
      var d = nationalDigits(fields.phone.value);
      var ok = state.country === 'BR' ? (d.length === 10 || d.length === 11) : d.length >= 6;
      if (!ok) return state.country === 'BR' ? 'Digite o WhatsApp com DDD.' : 'Digite seu número de telefone.';
    } else if (kind === 'nome') {
      if (fields.nome.value.trim().length < 2) return 'Digite seu nome.';
    } else if (kind === 'email') {
      if (!isEmail(fields.email.value)) return 'Digite um e-mail válido.';
    } else if (kind === 'text') {
      if ($('.nc-input', step).value.trim().length < 2) return 'Escreva a sua resposta.';
    } else if (kind === 'choice') {
      if (!$('input:checked', step)) return 'Escolha uma opção.';
    }
    return '';
  }

  function showError(step, msg) {
    var box = $('.nc-error', step);
    var input = $('.nc-input', step);
    if (box) { box.textContent = msg; box.hidden = !msg; }
    if (input) {
      if (msg) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }
  }

  /* true = etapa ok. Com erro, mostra a mensagem e devolve o foco ao campo. */
  function checkStep(step) {
    var msg = stepError(step);
    showError(step, msg);
    if (msg) focusStep(step);
    return !msg;
  }

  /* ----------------------------------------------------------------------
     Etapas: a ativa fica no centro; as anteriores (.is-past) sobem e as
     seguintes esperam embaixo. Trocar a classe é o que anima (styles.css).
     ---------------------------------------------------------------------- */

  function focusStep(step) {
    var el = $('.nc-input', step) || $('input:checked', step) || $('input[type="radio"]', step);
    if (el) {
      try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
    }
  }

  function updateProgress(done) {
    var pct = done ? 100 : (state.current - 1) / total * 100;
    fill.style.width = pct + '%';
    page.style.setProperty('--p', pct / 100);   // as luzes do fundo acompanham
    counter.textContent = state.current;
  }

  function goTo(n, opts) {
    if (n < 1 || n > total) return;
    clearTimeout(state.advanceTimer);
    page.classList.remove('nc-boot');            // fim da animação de entrada

    steps.forEach(function (step, i) {
      var idx = i + 1;
      step.classList.toggle('is-active', idx === n);
      step.classList.toggle('is-past', idx < n);
      if (idx === n) step.removeAttribute('inert');
      else step.setAttribute('inert', '');
    });

    state.current = n;
    steps[n - 1].scrollTop = 0;
    updateProgress(false);
    status.textContent = 'Pergunta ' + n + ' de ' + total;

    if (!opts || opts.focus !== false) focusStep(steps[n - 1]);
  }

  function next() {
    var step = steps[state.current - 1];
    if (!checkStep(step)) return;
    // Passou do e-mail: o contato já vai para o n8n. Falhou? O lead segue igual.
    if (step.getAttribute('data-kind') === 'email') {
      try { sendPartial(); } catch (e) {}
    }
    if (state.current < total) goTo(state.current + 1);
  }

  function back() {
    if (state.current > 1) goTo(state.current - 1);
  }

  /* ----------------------------------------------------------------------
     Envio: webhooks (fire-and-forget) + redirect (README §7.3)
     O n8n recebe dois envios, separados pelo campo `etapa`:
     - 'parcial': só o contato, quando o lead passa da etapa do e-mail;
     - 'completo': tudo, no fim. É o único que vai também para a Clint.
     ---------------------------------------------------------------------- */

  function answer(name) {
    var el = $('input[name="' + name + '"]:checked', form);
    return el ? el.value : '';
  }

  /* Contato, página, UTMs e data: a base de todos os envios, com a formatação
     de sempre. `extra` (as respostas, no envio completo) entra antes de
     `pagina`, para o payload completo manter a ordem dos campos. */
  function leadData(extra) {
    var country  = COUNTRIES.filter(function (c) { return c.code === state.country; })[0] || COUNTRIES[0];
    var raw      = fields.phone.value.trim();
    var masked   = state.country === 'BR' ? formatBrPhone(raw) : raw;
    var onlyNums = country.dial.replace(/\D/g, '') + nationalDigits(raw);
    var now      = new Date();
    var pad      = function (n) { return (n < 10 ? '0' : '') + n; };
    var params   = new URLSearchParams(window.location.search);

    var data = {
      nome:         fields.nome.value.trim(),
      email:        fields.email.value.trim(),
      whatsapp:     country.dial + ' ' + masked,
      telefone:     '+' + onlyNums,

      // Espelhos para o mapeamento da Clint, que espera `name` / `phone`.
      name:         fields.nome.value.trim(),
      phone:        '+' + onlyNums
    };

    Object.keys(extra || {}).forEach(function (k) { data[k] = extra[k]; });

    data.pagina       = PAGE_ID;
    data.utm_campaign = params.get('utm_campaign') || '';
    data.utm_medium   = params.get('utm_medium')   || '';
    data.utm_source   = params.get('utm_source')   || '';
    data.utm_content  = params.get('utm_content')  || '';
    data.utm_term     = params.get('utm_term')     || '';
    data.data         = pad(now.getDate()) + '/' + pad(now.getMonth() + 1) + '/' + now.getFullYear();
    return data;
  }

  /* O mesmo payload com `etapa` como primeiro campo (só o n8n recebe). */
  function withEtapa(etapa, data) {
    var out = { etapa: etapa };
    Object.keys(data).forEach(function (k) { out[k] = data[k]; });
    return out;
  }

  /* O webhook da IGT (n8n) em WEBHOOKS. */
  function isN8n(wh) { return wh.url.indexOf('https://webhook.igtcoaching.com.br/') === 0; }

  function post(wh, body) {
    if (wh.url.indexOf('COLE-AQUI') !== -1) return;   // UUID ainda não configurado
    try {
      fetch(wh.url, {
        method: 'POST',
        mode: wh.mode,
        headers: { 'Content-Type': wh.ct },
        body: body,
        keepalive: true      // ESSENCIAL: a request sobrevive ao redirect do send()
      }).catch(function () {});
    } catch (e) {}
  }

  /* Envio parcial: o lead passou da etapa do e-mail. Só o contato, só para o
     n8n, sem esperar resposta, sem redirect e sem evento de conversão.
     Voltou e avançou sem mudar o contato: não envia de novo. */
  function sendPartial() {
    // O autofill pode ter mexido num campo de antes: só vai com os três válidos.
    var invalid = steps.some(function (s) {
      return /^(phone|nome|email)$/.test(s.getAttribute('data-kind')) && stepError(s);
    });
    if (invalid) return;

    var lead = leadData();
    var key  = [lead.nome, lead.email, lead.whatsapp, lead.telefone].join('\n');
    if (key === state.partialKey) return;
    state.partialKey = key;

    var body = JSON.stringify(withEtapa('parcial', lead));
    WEBHOOKS.forEach(function (wh) { if (isN8n(wh)) post(wh, body); });
  }

  /* false = não enviou (a Central de Links não conta lead). */
  function handleSubmit() {
    if (state.sending) return false;

    // Enter antes da última pergunta: só avança.
    if (state.current < total) { next(); return false; }

    // Última pergunta: confere tudo e volta para a primeira etapa com problema.
    for (var i = 0; i < total; i++) {
      var msg = stepError(steps[i]);
      if (msg) {
        if (i + 1 !== state.current) goTo(i + 1, { focus: false });
        showError(steps[i], msg);
        focusStep(steps[i]);
        return false;
      }
    }

    send();
    return true;
  }

  function send() {
    state.sending = true;
    button.setAttribute('aria-busy', 'true');
    button.disabled = true;
    buttonLabel.textContent = 'Enviando…';
    updateProgress(true);

    var payload = leadData({
      // Perguntas de qualificação: a 1ª é resposta livre; as outras, o texto da opção
      tema_mentoria:            fields.tema.value.trim(),
      mentorados_atendidos:     answer('mentorados'),
      maior_desafio:            answer('desafio'),
      tempo_acompanha_geronimo: answer('acompanha')
    });

    // n8n: o mesmo payload com etapa 'completo' na frente. Clint: como sempre foi.
    var body    = JSON.stringify(payload);
    var bodyN8n = JSON.stringify(withEtapa('completo', payload));

    WEBHOOKS.forEach(function (wh) { post(wh, isN8n(wh) ? bodyN8n : body); });

    window.location.href = withForwardedParams(THANK_YOU_URL);
  }

  /* ----------------------------------------------------------------------
     Init
     ---------------------------------------------------------------------- */

  function init() {
    page = $('#aplicacao');
    form  = $('#ap-form');
    if (!page || !form) return;

    steps   = $all('.nc-step', form);
    total   = steps.length;
    fill    = $('[data-ap="fill"]', page);
    counter = $('[data-ap="current"]', page);
    status  = $('[data-ap="status"]', page);
    button  = $('#ap-submit');
    buttonLabel = $('#ap-submit-label');
    fields = {
      phone: $('#ap-phone'),
      nome:  $('#ap-nome'),
      email: $('#ap-email'),
      tema:  $('#ap-tema')
    };

    /* DDI */
    var sel = $('#ap-country');
    COUNTRIES.forEach(function (c) {
      var o = document.createElement('option');
      o.value = c.code;
      o.textContent = c.flag + ' ' + c.dial;
      sel.appendChild(o);
    });
    sel.value = 'BR';

    sel.addEventListener('change', function () {
      state.country = sel.value;
      fields.phone.value = '';
      fields.phone.placeholder = sel.value === 'BR' ? '(00) 00000-0000' : 'Número de telefone';
      fields.phone.focus();
    });

    fields.phone.addEventListener('input', function () {
      if (state.country === 'BR') fields.phone.value = formatBrPhone(fields.phone.value);
    });

    /* Corrigiu o campo: a mensagem de erro some. */
    form.addEventListener('input', function (ev) {
      var step = ev.target.closest('.nc-step');
      if (step && !$('.nc-error', step).hidden && !stepError(step)) showError(step, '');
    });

    /* Escolha única: com mouse/toque avança sozinho. Pelas setas do teclado o
       navegador também dispara click no rádio: aí só marca, e o Enter avança.
       O clique no texto da opção chega ao rádio repassado pelo <label>, então
       o que diz "foi mouse/toque" é o pointerdown logo antes. */
    var lastPointer = 0;
    form.addEventListener('pointerdown', function () { lastPointer = Date.now(); });
    form.addEventListener('keydown', function () { lastPointer = 0; }, true);

    form.addEventListener('click', function (ev) {
      var radio = ev.target.closest('input[type="radio"]');
      if (!radio) return;
      var step = radio.closest('.nc-step');
      showError(step, '');
      if (Date.now() - lastPointer > 1500) return;

      var opt = radio.closest('.nc-opt');
      if (opt) {
        opt.classList.remove('is-picked');
        void opt.offsetWidth;
        opt.classList.add('is-picked');
      }
      if (state.current < total) {
        clearTimeout(state.advanceTimer);
        state.advanceTimer = setTimeout(next, reducedMotion ? 120 : AUTO_ADVANCE_MS);
      }
    });

    /* Enter avança (nunca envia antes da última pergunta). */
    form.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' || ev.isComposing) return;
      var t = ev.target;
      if (t.tagName === 'BUTTON') return;          // botões seguem o comportamento nativo
      ev.preventDefault();
      if (state.current < total) next();
      else button.click();
    });

    /* Central de Links (README §8.3): o rastreador só conta `lead` se o submit
       não foi cancelado. Aqui só se cancela o envio inválido; o válido é
       cancelado no document, depois que o rastreador já o viu. */
    form.addEventListener('submit', function (ev) {
      if (!handleSubmit()) ev.preventDefault();
    });
    document.addEventListener('submit', function (ev) {
      if (ev.target === form) ev.preventDefault();   // o navegador nunca envia o form de verdade
    });

    document.addEventListener('click', function (ev) {
      var el = ev.target.closest('[data-ap="next"], [data-ap="back"]');
      if (!el) return;
      if (el.getAttribute('data-ap') === 'next') next();
      else back();
    });

    /* A página não foca o campo ao abrir: na Central de Links isso contaria
       form_inicio em toda visita (README §8.4), e no celular subiria o teclado.
       No computador, basta começar a digitar o número. */
    document.addEventListener('keydown', function (ev) {
      if (state.current !== 1 || document.activeElement !== document.body) return;
      if (/^[0-9]$/.test(ev.key) && !ev.ctrlKey && !ev.metaKey && !ev.altKey) fields.phone.focus();
    });

    /* Volta pelo "voltar" do navegador (bfcache): a página pode reaparecer
       com o botão travado. Destrava. */
    window.addEventListener('pageshow', function (ev) {
      if (!ev.persisted) return;
      state.sending = false;
      button.disabled = false;
      button.removeAttribute('aria-busy');
      buttonLabel.textContent = SUBMIT_LABEL;
      updateProgress(false);
    });

    updateProgress(false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
