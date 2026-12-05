/* =========================================================
   Queen Style — логика сайта
   - загрузка данных из content.json
   - переключение языков RO / RU (выбор сохраняется)
   - вкладки прайса и подстановка услуги в форму
   - форма записи (Netlify Forms)
   ========================================================= */
(function () {
  'use strict';

  var LANGS = ['ru', 'ro'];
  var STORAGE_KEY = 'queenstyle-lang';

  var state = {
    data: null,
    lang: 'ru',
    activeCategory: 0,
    selectedService: '', // ключ "категория:услуга", чтобы сохранять выбор при смене языка
    selectedMaster: ''   // индекс мастера
  };

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // Безопасное чтение/запись localStorage (в приватном режиме может быть недоступен)
  function storageGet(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } }
  function storageSet(key, val) { try { window.localStorage.setItem(key, val); } catch (e) { /* ignore */ } }

  // Значение поля с языковым суффиксом: field_ru / field_ro
  function loc(obj, field) {
    if (!obj) return '';
    return obj[field + '_' + state.lang] || obj[field + '_ru'] || obj[field + '_ro'] || '';
  }
  function t(key) {
    var dict = state.data && state.data[state.lang];
    return (dict && dict[key] != null) ? dict[key] : '';
  }

  /* ---------- Иконки преимуществ ---------- */
  var ICONS = {
    shield: '<svg viewBox="0 0 24 24"><path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3zm-1.2 13.6l5.7-5.7-1.4-1.4-4.3 4.3-2-2-1.4 1.4 3.4 3.4z" fill="currentColor"/></svg>',
    gem: '<svg viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9l4-6zm1.1 2L4.7 8.6h4.2L10.6 5H7.1zm6.3 0l1.7 3.6h4.2L16.9 5h-3.5zM12 5.6L10.9 8.6h2.2L12 5.6zM5.2 10.6l5.6 6.8-2.3-6.8H5.2zm5.4 0L12 15l1.4-4.4h-2.8zm4.9 0l-2.3 6.8 5.6-6.8h-3.3z" fill="currentColor"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 18a8 8 0 110-16 8 8 0 010 16zm1-13h-2v6l5 3 1-1.7-4-2.4V7z" fill="currentColor"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 21l-1.4-1.3C5.4 15 2 12 2 8.3 2 5.3 4.3 3 7.3 3c1.7 0 3.4.8 4.7 2.1C13.3 3.8 15 3 16.7 3 19.7 3 22 5.3 22 8.3c0 3.7-3.4 6.7-8.6 11.4L12 21z" fill="currentColor"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2z" fill="currentColor"/></svg>',
    crown: '<svg viewBox="0 0 48 32"><path d="M4 28L1 6l11 8 12-13 12 13 11-8-3 22z" fill="currentColor"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24"><path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2L12 2zm7 13l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3z" fill="currentColor"/></svg>'
  };

  /* ---------- Загрузка ---------- */
  function init() {
    setupHeader();
    setupForm();
    $('#year').textContent = new Date().getFullYear();

    fetch('content.json', { cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (data) {
        state.data = data;
        var saved = storageGet(STORAGE_KEY);
        var def = (data.settings && data.settings.defaultLang) || 'ru';
        state.lang = LANGS.indexOf(saved) !== -1 ? saved : (LANGS.indexOf(def) !== -1 ? def : 'ru');
        render();
        updateOpenStatus();
        setInterval(updateOpenStatus, 60000);
      })
      .catch(function (err) {
        console.error('Не удалось загрузить content.json:', err);
        var panel = $('#pricePanel');
        if (panel) {
          panel.innerHTML = '<p class="price-panel__note">Не удалось загрузить прайс. ' +
            'Откройте сайт через веб-сервер (Netlify или локальный сервер), а не как файл.</p>';
        }
      });
  }

  /* ---------- Полный рендер ---------- */
  function render() {
    document.documentElement.lang = state.lang;
    applySettings();
    applyTexts();
    renderAdvantages();
    renderTabs();
    renderPricePanel();
    renderMasters();
    renderGallery();
    renderFormOptions();
    updateLangButtons();
    updateOpenStatus();
  }

  function applySettings() {
    var s = state.data.settings || {};
    $$('[data-setting]').forEach(function (el) {
      var key = el.getAttribute('data-setting');
      if (s[key]) el.textContent = s[key];
    });
    if (s.phoneRaw) $$('[data-phone-link]').forEach(function (a) { a.href = 'tel:' + s.phoneRaw; });
    if (s.instagramUrl) $$('[data-instagram-link]').forEach(function (a) { a.href = s.instagramUrl; });
    if (s.facebookUrl) $$('[data-facebook-link]').forEach(function (a) { a.href = s.facebookUrl; });
    if (s.coursesUrl) $$('[data-courses-link]').forEach(function (a) { a.href = s.coursesUrl; });

    if (s.mapQuery) {
      var q = encodeURIComponent(s.mapQuery);
      var frame = $('#mapFrame');
      var src = 'https://www.google.com/maps?q=' + q + '&hl=' + state.lang + '&output=embed';
      if (frame && frame.getAttribute('src') !== src) frame.setAttribute('src', src);
      var route = $('#routeLink');
      if (route) route.href = 'https://www.google.com/maps/dir/?api=1&destination=' + q;
    }

    var visual = $('#heroVisual');
    if (visual) {
      if (s.heroImage) {
        visual.style.backgroundImage = 'url("' + encodeURI(s.heroImage) + '")';
        visual.classList.add('has-image');
      } else {
        visual.style.backgroundImage = '';
        visual.classList.remove('has-image');
      }
    }
  }

  function applyTexts() {
    $$('[data-t]').forEach(function (el) {
      var val = t(el.getAttribute('data-t'));
      if (val) el.textContent = val;
    });
    if (t('metaTitle')) document.title = t('metaTitle');
    var meta = $('meta[name="description"]');
    if (meta && t('metaDescription')) meta.setAttribute('content', t('metaDescription'));
    $('#formLang').value = state.lang;
  }

  function updateLangButtons() {
    $$('.lang__btn').forEach(function (btn) {
      var active = btn.getAttribute('data-lang') === state.lang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  /* ---------- Преимущества ---------- */
  function renderAdvantages() {
    var list = t('advantages') || [];
    $('#advantagesList').innerHTML = list.map(function (a) {
      return '<article class="advantage">' +
        '<div class="advantage__icon" aria-hidden="true">' + (ICONS[a.icon] || ICONS.star) + '</div>' +
        '<h3>' + esc(a.title) + '</h3>' +
        '<p>' + esc(a.text) + '</p>' +
        '</article>';
    }).join('');
  }

  /* ---------- Прайс ---------- */
  function categories() { return (state.data && state.data.categories) || []; }

  // Цена: одно значение или диапазон (price – price_max)
  function priceRange(svc) {
    var min = Number(svc.price) || 0;
    var max = Number(svc.price_max) || 0;
    return max > min ? min + '–' + max : String(min);
  }

  function formatPrice(svc) {
    return esc(priceRange(svc)) + '<small>' + esc(t('currency') || 'MDL') + '</small>';
  }

  function plainPrice(svc) {
    return priceRange(svc) + ' ' + (t('currency') || 'MDL');
  }

  // Длительность в минутах -> «1 ч 30 мин» / «1 h 30 min»
  function formatDuration(minutes) {
    var m = parseInt(minutes, 10) || 0;
    if (m <= 0) return '';
    var h = Math.floor(m / 60);
    var rest = m % 60;
    var parts = [];
    if (h) parts.push(h + ' ' + (t('durHour') || 'h'));
    if (rest) parts.push(rest + ' ' + (t('durMin') || 'min'));
    return parts.join(' ');
  }

  var CLOCK_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 10.4l3.3 2-.8 1.3L11 13V7h2z" fill="currentColor"/></svg>';

  function renderTabs() {
    var cats = categories();
    if (state.activeCategory >= cats.length) state.activeCategory = 0;
    $('#priceTabs').innerHTML = cats.map(function (c, i) {
      var active = i === state.activeCategory;
      return '<button type="button" class="tab' + (active ? ' is-active' : '') + '" role="tab"' +
        ' id="tab-' + i + '" aria-selected="' + active + '" aria-controls="pricePanel" data-index="' + i + '">' +
        esc(loc(c, 'title')) + '</button>';
    }).join('');
  }

  function renderPricePanel() {
    var cat = categories()[state.activeCategory];
    var panel = $('#pricePanel');
    if (!cat) { panel.innerHTML = ''; return; }
    panel.setAttribute('aria-labelledby', 'tab-' + state.activeCategory);

    var note = loc(cat, 'note');
    var items = (cat.services || []).map(function (svc, j) {
      var sNote = loc(svc, 'note');
      var dur = formatDuration(svc.duration);
      var meta = (dur ? '<span class="price-item__dur">' + CLOCK_ICON + esc(dur) + '</span>' : '') +
        (sNote ? '<span class="price-item__note">' + esc(sNote) + '</span>' : '');
      return '<li class="price-item">' +
        '<button type="button" class="price-item__btn" data-service="' + state.activeCategory + ':' + j + '">' +
          '<span class="price-item__name">' + esc(loc(svc, 'name')) +
            (meta ? '<span class="price-item__meta">' + meta + '</span>' : '') +
          '</span>' +
          '<span class="price-item__book">' + esc(t('bookThis')) + ' →</span>' +
          '<span class="price-item__price">' + formatPrice(svc) + '</span>' +
        '</button>' +
      '</li>';
    }).join('');

    panel.innerHTML =
      (note ? '<p class="price-panel__note">' + esc(note) + '</p>' : '') +
      '<ul class="price-list">' + items + '</ul>';

    // перезапуск анимации появления
    panel.style.animation = 'none';
    void panel.offsetWidth;
    panel.style.animation = '';
  }

  /* ---------- Мастера ---------- */
  function renderMasters() {
    var masters = (state.data && state.data.masters) || [];
    $('#mastersList').innerHTML = masters.map(function (m, i) {
      var name = loc(m, 'name');
      var photo = m.photo
        ? '<img src="' + esc(m.photo) + '" alt="' + esc(name) + '" loading="lazy">'
        : '<span class="master__initial" aria-hidden="true">' + esc(name.charAt(0)) + '</span>';
      return '<article class="master">' +
        '<div class="master__photo">' + photo + '</div>' +
        '<div class="master__body">' +
          '<h3 class="master__name">' + esc(name) + '</h3>' +
          '<p class="master__role">' + esc(loc(m, 'role')) + '</p>' +
          (loc(m, 'bio') ? '<p class="master__bio">' + esc(loc(m, 'bio')) + '</p>' : '') +
          '<button type="button" class="master__book" data-master="' + i + '">' + esc(t('bookThis')) + ' →</button>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  /* ---------- Галерея ---------- */
  function renderGallery() {
    var items = ((state.data && state.data.gallery) || []).filter(function (g) { return g && g.image; });
    var section = $('#gallery');
    section.hidden = items.length === 0;
    $('#galleryList').innerHTML = items.map(function (g) {
      var alt = loc(g, 'caption') || 'Queen Style';
      var cap = loc(g, 'caption');
      return '<figure class="gallery__item"><img src="' + esc(g.image) + '" alt="' + esc(alt) + '" loading="lazy">' +
        (cap ? '<figcaption>' + esc(cap) + '</figcaption>' : '') + '</figure>';
    }).join('');
  }

  /* ---------- Форма: списки ---------- */
  function renderFormOptions() {
    // Услуги, сгруппированные по категориям
    var sel = $('#fService');
    var html = '<option value="">' + esc(t('formServicePlaceholder')) + '</option>';
    categories().forEach(function (c, i) {
      html += '<optgroup label="' + esc(loc(c, 'title')) + '">';
      (c.services || []).forEach(function (svc, j) {
        var key = i + ':' + j;
        var text = loc(svc, 'name') + ' — ' + plainPrice(svc);
        html += '<option value="' + esc(loc(c, 'title') + ' / ' + text) + '" data-key="' + key + '">' + esc(text) + '</option>';
      });
      html += '</optgroup>';
    });
    sel.innerHTML = html;
    selectServiceByKey(state.selectedService, false);

    // Мастера
    var mSel = $('#fMaster');
    var mHtml = '<option value="" data-key="">' + esc(t('formAnyMaster')) + '</option>';
    ((state.data && state.data.masters) || []).forEach(function (m, i) {
      var label = loc(m, 'name') + (loc(m, 'role') ? ' — ' + loc(m, 'role') : '');
      mHtml += '<option value="' + esc(loc(m, 'name')) + '" data-key="' + i + '">' + esc(label) + '</option>';
    });
    mSel.innerHTML = mHtml;
    var mOpt = mSel.querySelector('option[data-key="' + state.selectedMaster + '"]');
    if (mOpt) mOpt.selected = true;

    // Время по графику работы
    renderTimeOptions();
  }

  function toMinutes(hhmm) {
    var p = String(hhmm || '').split(':');
    return (parseInt(p[0], 10) || 0) * 60 + (parseInt(p[1], 10) || 0);
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function renderTimeOptions() {
    var s = state.data.settings || {};
    var open = toMinutes(s.openTime || '10:00');
    var close = toMinutes(s.closeTime || '20:00');
    var step = parseInt(s.timeStepMinutes, 10) || 30;
    var sel = $('#fTime');
    var current = sel.value;
    var html = '<option value="">—</option>';
    for (var m = open; m <= close - 60; m += step) {
      var v = pad(Math.floor(m / 60)) + ':' + pad(m % 60);
      html += '<option value="' + v + '"' + (v === current ? ' selected' : '') + '>' + v + '</option>';
    }
    sel.innerHTML = html;

    var date = $('#fDate');
    date.min = chisinauNow().dateStr;
  }

  function selectServiceByKey(key, highlight) {
    var sel = $('#fService');
    if (!key) { sel.value = ''; return; }
    var opt = sel.querySelector('option[data-key="' + key + '"]');
    if (opt) {
      opt.selected = true;
      state.selectedService = key;
      if (highlight) flash(sel);
    }
  }

  function flash(el) {
    var field = el.closest('.field');
    if (!field) return;
    field.classList.remove('is-highlight');
    void field.offsetWidth;
    field.classList.add('is-highlight');
  }

  function goToBooking(focusEl) {
    $('#booking').scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(function () {
      var target = focusEl || $('#fName');
      if (target) target.focus({ preventScroll: true });
    }, 600);
  }

  /* ---------- Статус «открыто/закрыто» по времени Кишинёва ---------- */
  function chisinauNow() {
    var d = new Date();
    try {
      var parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Chisinau', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hour12: false
      }).formatToParts(d);
      var get = function (type) { var p = parts.filter(function (x) { return x.type === type; })[0]; return p ? p.value : ''; };
      return {
        minutes: (parseInt(get('hour'), 10) % 24) * 60 + parseInt(get('minute'), 10),
        dateStr: get('year') + '-' + get('month') + '-' + get('day')
      };
    } catch (e) {
      return {
        minutes: d.getHours() * 60 + d.getMinutes(),
        dateStr: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
      };
    }
  }

  function updateOpenStatus() {
    if (!state.data) return;
    var s = state.data.settings || {};
    var now = chisinauNow().minutes;
    var isOpen = now >= toMinutes(s.openTime || '10:00') && now < toMinutes(s.closeTime || '20:00');
    var label = $('#openStatus');
    if (label) label.textContent = isOpen ? t('openNow') : t('closedNow');
    var dot = $('#statusDot');
    if (dot) {
      dot.classList.toggle('is-open', isOpen);
      dot.classList.toggle('is-closed', !isOpen);
    }
  }

  /* ---------- Шапка, меню, язык ---------- */
  function setupHeader() {
    var header = $('.header');
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 10); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    var burger = $('#burger');
    var nav = $('#nav');
    var closeMenu = function () {
      nav.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
    };
    burger.addEventListener('click', function () {
      var open = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', closeMenu); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

    $$('.lang__btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var lang = btn.getAttribute('data-lang');
        if (lang === state.lang || LANGS.indexOf(lang) === -1) return;
        state.lang = lang;
        storageSet(STORAGE_KEY, lang);
        if (state.data) render();
      });
    });

    // Делегирование кликов: вкладки, услуги, мастера
    document.addEventListener('click', function (e) {
      var tab = e.target.closest('.tab');
      if (tab) {
        state.activeCategory = parseInt(tab.getAttribute('data-index'), 10) || 0;
        renderTabs();
        renderPricePanel();
        var activeTab = $('#tab-' + state.activeCategory);
        if (activeTab) {
          activeTab.focus({ preventScroll: true });
          if (activeTab.scrollIntoView) activeTab.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
        }
        return;
      }
      var svcBtn = e.target.closest('[data-service]');
      if (svcBtn) {
        selectServiceByKey(svcBtn.getAttribute('data-service'), true);
        goToBooking($('#fName').value ? $('#fDate') : $('#fName'));
        return;
      }
      var mBtn = e.target.closest('[data-master]');
      if (mBtn) {
        state.selectedMaster = mBtn.getAttribute('data-master');
        var opt = $('#fMaster').querySelector('option[data-key="' + state.selectedMaster + '"]');
        if (opt) { opt.selected = true; flash($('#fMaster')); }
        goToBooking();
      }
    });

    // Навигация по вкладкам стрелками
    $('#priceTabs').addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var n = categories().length;
      if (!n) return;
      state.activeCategory = (state.activeCategory + (e.key === 'ArrowRight' ? 1 : -1) + n) % n;
      renderTabs();
      renderPricePanel();
      $('#tab-' + state.activeCategory).focus();
    });
  }

  /* ---------- Форма записи ---------- */
  function setupForm() {
    var form = $('#bookingForm');
    var msg = $('#formMessage');
    var submit = $('#formSubmit');

    $('#fService').addEventListener('change', function () {
      var opt = this.options[this.selectedIndex];
      state.selectedService = opt ? (opt.getAttribute('data-key') || '') : '';
    });
    $('#fMaster').addEventListener('change', function () {
      var opt = this.options[this.selectedIndex];
      state.selectedMaster = opt ? (opt.getAttribute('data-key') || '') : '';
    });
    ['#fName', '#fPhone'].forEach(function (id) {
      $(id).addEventListener('input', function () { this.closest('.field').classList.remove('is-invalid'); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      msg.className = 'form-message';
      msg.textContent = '';

      var name = $('#fName');
      var phone = $('#fPhone');
      var digits = phone.value.replace(/\D/g, '');
      var valid = true;
      if (!name.value.trim()) { name.closest('.field').classList.add('is-invalid'); valid = false; }
      if (digits.length < 6) { phone.closest('.field').classList.add('is-invalid'); valid = false; }
      if (!valid) {
        msg.textContent = t('formRequired') || 'Пожалуйста, укажите имя и телефон.';
        msg.classList.add('is-error');
        return;
      }

      var body = new URLSearchParams(new FormData(form)).toString();
      var originalText = submit.textContent;
      submit.disabled = true;
      submit.textContent = t('formSending') || '…';

      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body
      })
        .then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          form.reset();
          state.selectedService = '';
          state.selectedMaster = '';
          msg.textContent = t('formSuccess');
          msg.classList.add('is-success');
        })
        .catch(function (err) {
          console.error('Ошибка отправки формы:', err);
          var phoneText = (state.data && state.data.settings && state.data.settings.phone) || '';
          msg.textContent = t('formError') + (phoneText ? ' ' + phoneText : '');
          msg.classList.add('is-error');
        })
        .then(function () {
          submit.disabled = false;
          submit.textContent = t('formSubmit') || originalText;
        });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
