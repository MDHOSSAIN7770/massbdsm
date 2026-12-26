(function () {
  'use strict';

  const KEYS = {
    settings: 'smm_settings_v1',
    services: 'smm_services_v1',
    orders: 'smm_orders_v1',
    messages: 'smm_messages_v1',
    refills: 'smm_refills_v1',
    cart: 'smm_cart_v1',
    users: 'smm_users_v1',
    session: 'smm_session_v1',
    broadcasts: 'smm_broadcasts_v1',
    jobs: 'smm_jobs_v1',
    lang: 'smm_lang_v1'
  };

  function readLS(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeLS(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
      console.warn('LocalStorage write failed', e);
    }
  }

  // Migrate legacy default number & admin demo credentials automatically
  const savedSettings = readLS(KEYS.settings, {});
  let migrated = false;
  if (savedSettings && (savedSettings.whatsapp === '8801986250485' || !savedSettings.whatsapp)) {
    savedSettings.whatsapp = '8801758871568';
    savedSettings.phone = savedSettings.phone === '01986-250485' || !savedSettings.phone ? '01758-871568' : savedSettings.phone;
    savedSettings.bkash = savedSettings.bkash === '01986-250485' || !savedSettings.bkash ? '01758-871568' : savedSettings.bkash;
    savedSettings.nagad = savedSettings.nagad === '01986-250485' || !savedSettings.nagad ? '01758-871568' : savedSettings.nagad;
    savedSettings.rocket = savedSettings.rocket === '01986-250485' || !savedSettings.rocket ? '01758-871568' : savedSettings.rocket;
    migrated = true;
  }
  if (savedSettings && (!savedSettings.adminEmail || savedSettings.adminEmail === 'admin@smmbangla.com' || savedSettings.adminEmail === 'mrahaman27@gamil.com')) {
    savedSettings.adminEmail = 'mrahaman27@gmail.com';
    savedSettings.adminMobile = '01955375501';
    delete savedSettings.adminPassword;
    migrated = true;
  }
  if (savedSettings && 'adminPassword' in savedSettings) {
    delete savedSettings.adminPassword;
    migrated = true;
  }
  if (!savedSettings.adminMobile) {
    savedSettings.adminMobile = '01955375501';
    migrated = true;
  }
  if (savedSettings && (!savedSettings.siteName || savedSettings.siteName === 'এসএমএম বাংলা প্রো')) {
    savedSettings.siteName = 'WWW.MASSBD.ORG';
    migrated = true;
  }
  if (savedSettings && (!savedSettings.officeAddress || savedSettings.officeAddress.includes('খুলনা'))) {
    savedSettings.officeAddress = 'মিরপুর ১০, জিন্নাথ ম্যানশন, ৮ম তলা, ঢাকা (Mirpur 10, Jinnath Mansion, 8th Floor, Dhaka)';
    migrated = true;
  }
  if (savedSettings && (savedSettings.bkash === '01758-871568' || savedSettings.bkash === '01986-250485' || !savedSettings.bkash)) {
    savedSettings.bkash = '01955375501';
    migrated = true;
  }
  if (savedSettings && (savedSettings.nagad === '01758-871568' || savedSettings.nagad === '01986-250485' || !savedSettings.nagad)) {
    savedSettings.nagad = '01854550184';
    migrated = true;
  }
  if (!savedSettings.bankPhone) {
    savedSettings.bankPhone = '01758871568';
    migrated = true;
  }
  if (migrated) writeLS(KEYS.settings, savedSettings);

  const appState = {
    settings: { ...window.SMM_DEFAULT_SETTINGS, ...savedSettings },
    services: readLS(KEYS.services, null) || structuredClone(window.SMM_DEFAULT_SERVICES),
    orders: readLS(KEYS.orders, null) || structuredClone(window.SMM_DEMO_ORDERS),
    messages: readLS(KEYS.messages, []),
    refills: readLS(KEYS.refills, []),
    cart: readLS(KEYS.cart, []),
    users: readLS(KEYS.users, []),
    session: readLS(KEYS.session, null),
    broadcasts: readLS(KEYS.broadcasts, []),
    jobs: readLS(KEYS.jobs, []),
    userDashTab: 'jobs',
    activeFilter: 'all',
    searchQuery: '',
    couponDiscount: 0,
    couponCode: '',
    adminAuthed: false,
    adminTab: 'orders',
    lang: readLS(KEYS.lang, 'bn'),
    sidebarPage: 0,
    sidebarPerPage: 3,
    sidebarExpanded: false,
    cloudConnected: false,
    cloudProjectId: ''
  };

  function t(key) {
    const dict = (window.SMM_I18N && window.SMM_I18N[appState.lang]) || (window.SMM_I18N && window.SMM_I18N.bn) || {};
    return dict[key] || key;
  }

  function svcText(svc) {
    if (appState.lang === 'en' && window.SMM_EN_SERVICE_MAP && window.SMM_EN_SERVICE_MAP[svc.id]) {
      const m = window.SMM_EN_SERVICE_MAP[svc.id];
      return { title: m.title, caption: m.caption, desc: m.desc };
    }
    return { title: svc.title, caption: svc.thumbCaption, desc: svc.description };
  }

  function catLabel(cat) {
    return appState.lang === 'en' ? (cat.nameEn || cat.name) : cat.name;
  }

  function updateSyncBadge() {
    const badge = $('#syncStatusBadge');
    if (!badge) return;
    if (appState.cloudConnected) {
      badge.textContent = `${t('syncCloud')} (${appState.cloudProjectId})`;
      badge.className = 'sync-pill sync-cloud';
    } else {
      badge.textContent = t('syncLocal');
      badge.className = 'sync-pill sync-local';
    }
  }

  function applyLanguage() {
    document.documentElement.lang = appState.lang === 'en' ? 'en' : 'bn';
    const langBtn = $('#langToggleBtn');
    if (langBtn) langBtn.textContent = appState.lang === 'en' ? 'EN → BN' : 'BN → EN';

    $$('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    $$('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) el.setAttribute('placeholder', t(key));
    });

    updateSyncBadge();
    renderSidebar();
    renderAISolutions();
    renderCatalog();
    renderPriceLists();
    renderReviews();
    renderFAQs();
    renderTerms();
  }

  function renderAISolutions() {
    const el = $('#aiSolutionsGrid');
    if (!el || !window.SMM_AI_SERVICES) return;
    const isEn = appState.lang === 'en';
    el.innerHTML = window.SMM_AI_SERVICES.map((item) => {
      const title = isEn ? item.titleEn : item.titleBn;
      const desc = isEn ? item.descEn : item.descBn;
      const waMsg = encodeURIComponent(`আসসালামু আলাইকুম WWW.MASSBD.ORG, আমি এই সার্ভিস সম্পর্কে জানতে চাই: ${item.titleEn} (${item.titleBn})`);
      return `
        <article class="ai-mini-card" style="border-left-color:${item.color};">
          <div class="ai-mini-top">
            <span class="ai-mini-icon" aria-hidden="true">${item.icon}</span>
            <h3 style="color:${item.color};">${escapeHTML(title)}</h3>
          </div>
          <p>${escapeHTML(desc)}</p>
          <a href="https://wa.me/8801758871568?text=${waMsg}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm btn-block">
            WhatsApp
          </a>
        </article>
      `;
    }).join('');
  }

  function renderTerms() {
    const el = $('#termsContent');
    if (!el || !window.SMM_TERMS) return;
    const data = appState.lang === 'en' ? window.SMM_TERMS.en : window.SMM_TERMS.bn;
    el.innerHTML = `
      <div class="terms-intro">
        ${data.intro.map((p) => `<p>${escapeHTML(p)}</p>`).join('')}
      </div>
      ${data.sections.map((sec) => `
        <div class="terms-card ${sec.cls}">
          <h3>${escapeHTML(sec.title)}</h3>
          <ul>
            ${sec.items.map((item) => `<li>${escapeHTML(item)}</li>`).join('')}
          </ul>
        </div>
      `).join('')}
      <div class="terms-address-banner">
        <span>${escapeHTML(data.addressBanner)}</span>
        <a href="#contact" class="btn btn-whatsapp btn-sm">Contact Us</a>
      </div>
    `;
  }

  // Persist initial defaults if absent
  writeLS(KEYS.services, appState.services);
  writeLS(KEYS.orders, appState.orders);

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function formatBDT(num) {
    const n = Number(num || 0);
    return '৳' + n.toLocaleString('en-IN');
  }

  function escapeHTML(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg) {
    const t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => t.classList.add('hidden'), 3200);
  }

  function statusLabel(status) {
    const map = {
      pending: 'পেন্ডিং',
      processing: 'প্রসেসিং',
      completed: 'সম্পন্ন',
      refill: 'রিফিল চলছে',
      cancelled: 'বাতিল'
    };
    return map[status] || status;
  }

  function getCategoryObj(id) {
    return window.SMM_CATEGORIES.find((c) => c.id === id) || { id, name: id, color: '#1456F0', icon: 'web' };
  }

  // Crisp inline SVG platform graphics matching reference screenshot aesthetic
  function platformSVG(icon, size = 76) {
    const s = size;
    switch (icon) {
      case 'fb':
        return `<svg viewBox="0 0 80 80" width="${s}" height="${s}" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#1877F2"/>
          <path d="M44.5 64V42.5h7.2l1.1-8.4h-8.3v-5.3c0-2.4.7-4.1 4.1-4.1H53v-7.5c-.8-.1-3.4-.3-6.4-.3-6.4 0-10.7 3.9-10.7 11v6.2h-7.2v8.4h7.2V64h8.6z" fill="#fff"/>
        </svg>`;
      case 'yt':
        return `<svg viewBox="0 0 88 64" width="${Math.round(s * 1.15)}" height="${Math.round(s * 0.84)}" aria-hidden="true">
          <rect x="2" y="2" width="84" height="60" rx="16" fill="#FF0000"/>
          <polygon points="35,19 35,45 58,32" fill="#fff"/>
        </svg>`;
      case 'ig':
        return `<svg viewBox="0 0 80 80" width="${s}" height="${s}" aria-hidden="true">
          <defs>
            <linearGradient id="igGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#F58529"/>
              <stop offset="50%" stop-color="#DD2A7B"/>
              <stop offset="100%" stop-color="#515BD4"/>
            </linearGradient>
          </defs>
          <circle cx="40" cy="40" r="36" fill="url(#igGrad)"/>
          <rect x="22" y="22" width="36" height="36" rx="11" fill="none" stroke="#fff" stroke-width="4.5"/>
          <circle cx="40" cy="40" r="8.5" fill="none" stroke="#fff" stroke-width="4.5"/>
          <circle cx="50.5" cy="29.5" r="2.8" fill="#fff"/>
        </svg>`;
      case 'tt':
        return `<svg viewBox="0 0 80 80" width="${s}" height="${s}" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#0F172A"/>
          <path d="M46 21c2 5.2 5.8 8.3 11 8.8v6.8c-4.2-.1-7.8-1.4-11-3.6v14.8c0 7.7-6.3 14-14 14s-14-6.3-14-14 6.3-14 14-14c1 0 2 .1 3 .3v7.2c-.9-.3-1.9-.5-3-.5-3.8 0-6.8 3-6.8 6.8s3 6.8 6.8 6.8 6.8-3 6.8-6.8V21h7.2z" fill="#25F4EE" transform="translate(-1.5,1)"/>
          <path d="M46 21c2 5.2 5.8 8.3 11 8.8v6.8c-4.2-.1-7.8-1.4-11-3.6v14.8c0 7.7-6.3 14-14 14s-14-6.3-14-14 6.3-14 14-14c1 0 2 .1 3 .3v7.2c-.9-.3-1.9-.5-3-.5-3.8 0-6.8 3-6.8 6.8s3 6.8 6.8 6.8 6.8-3 6.8-6.8V21h7.2z" fill="#FE2C55" transform="translate(1.5,-1)"/>
          <path d="M46 21c2 5.2 5.8 8.3 11 8.8v6.8c-4.2-.1-7.8-1.4-11-3.6v14.8c0 7.7-6.3 14-14 14s-14-6.3-14-14 6.3-14 14-14c1 0 2 .1 3 .3v7.2c-.9-.3-1.9-.5-3-.5-3.8 0-6.8 3-6.8 6.8s3 6.8 6.8 6.8 6.8-3 6.8-6.8V21h7.2z" fill="#fff"/>
        </svg>`;
      case 'li':
        return `<svg viewBox="0 0 80 80" width="${s}" height="${s}" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#0A66C2"/>
          <path d="M28 33h7v22h-7V33zm3.5-11a4 4 0 110 8 4 4 0 010-8zM40 33h6.7v3c1-1.8 3.3-3.5 6.8-3.5 7.2 0 8.5 4.7 8.5 10.9V55h-7v-10.3c0-2.5-.1-5.6-3.4-5.6-3.5 0-4 2.7-4 5.4V55h-7V33z" fill="#fff"/>
        </svg>`;
      case 'tw':
        return `<svg viewBox="0 0 80 80" width="${s}" height="${s}" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#0F1419"/>
          <path d="M24 23h9.5l8.3 11.4L51.4 23H56L44 37.2 57 56h-9.5l-9-12.5L28 56h-4.6l12.8-15.2L24 23z" fill="#fff"/>
        </svg>`;
      case 'seo':
        return `<svg viewBox="0 0 80 80" width="${s}" height="${s}" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#0EA5E9"/>
          <circle cx="37" cy="37" r="14" fill="none" stroke="#fff" stroke-width="5"/>
          <line x1="47" y1="47" x2="58" y2="58" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
        </svg>`;
      case 'traffic':
        return `<svg viewBox="0 0 80 80" width="${s}" height="${s}" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#EA580C"/>
          <path d="M20 50L33 37l9 9 18-18" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
          <polyline points="48,28 60,28 60,40" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`;
      default:
        return `<svg viewBox="0 0 80 80" width="${s}" height="${s}" aria-hidden="true">
          <circle cx="40" cy="40" r="36" fill="#4F46E5"/>
          <circle cx="40" cy="40" r="18" fill="none" stroke="#fff" stroke-width="4"/>
          <ellipse cx="40" cy="40" rx="9" ry="18" fill="none" stroke="#fff" stroke-width="3.5"/>
          <line x1="22" y1="40" x2="58" y2="40" stroke="#fff" stroke-width="3.5"/>
        </svg>`;
    }
  }

  function applySettings() {
    const s = appState.settings;
    $('#headerSiteName').textContent = s.siteName;
    $('#footerSiteName').textContent = s.siteName;
    $('#copyrightName').textContent = s.siteName;
    $('#headerPhone').textContent = s.phone;
    $('#contactPhone').textContent = s.phone;
    $('#headerHours').textContent = s.hours;
    $('#contactHours').textContent = s.hours;
    $('#contactAddress').textContent = s.officeAddress;
    const bkEl = $('#contactBkashNumber');
    const ngEl = $('#contactNagadNumber');
    const bankEl = $('#contactPayNumber');
    if (bkEl) bkEl.textContent = s.bkash;
    if (ngEl) ngEl.textContent = s.nagad;
    if (bankEl) bankEl.textContent = s.bankPhone || '01758871568';

    const waClean = String(s.whatsapp || '').replace(/\D/g, '');
    const waUrl = `https://wa.me/${waClean}?text=${encodeURIComponent('আসসালামু আলাইকুম, আমি এসএমএম সার্ভিস সম্পর্কে জানতে চাই।')}`;
    ['#headerWhatsappLink', '#sidebarWhatsappBtn', '#contactWhatsappBtn', '#footerWhatsappBtn', '#floatingWhatsapp'].forEach((id) => {
      const el = $(id);
      if (el) el.href = waUrl;
    });
    const callBtn = $('#contactCallBtn');
    if (callBtn) callBtn.href = `tel:${String(s.phone).replace(/\s|-/g, '')}`;
  }

  function renderSidebar() {
    const list = $('#sidebarCategories');
    const viewport = $('#sidebarViewport');
    if (!list) return;
    const cats = window.SMM_CATEGORIES;

    // Show ALL 9 English category buttons inside the vertically scrollable navigation bar
    list.innerHTML = cats.map((cat) => {
      const count = appState.services.filter((s) => s.category === cat.id).length;
      return `
        <li>
          <button type="button" class="sidebar-item ${appState.activeFilter === cat.id ? 'active' : ''}" data-sidebar-cat="${cat.id}">
            <span class="sidebar-item-left">${platformSVG(cat.icon, 26)}<span>${escapeHTML(cat.nameEn || cat.name)}</span></span>
            <span class="sidebar-badge">${count}</span>
          </button>
        </li>`;
    }).join('');

    if (viewport) {
      viewport.classList.toggle('expanded', appState.sidebarExpanded);
    }

    const totalPages = 3;
    const range = $('#sidebarRangeSlider');
    const prevBtn = $('#sidebarPrevBtn');
    const nextBtn = $('#sidebarNextBtn');
    const dots = $('#sidebarDots');
    const expandBtn = $('#sidebarExpandBtn');

    if (range) {
      range.min = '0';
      range.max = '100';
      range.disabled = appState.sidebarExpanded;
    }
    if (prevBtn) prevBtn.disabled = appState.sidebarExpanded;
    if (nextBtn) nextBtn.disabled = appState.sidebarExpanded;
    if (dots) {
      dots.innerHTML = Array.from({ length: totalPages }, (_, i) =>
        `<button type="button" class="sidebar-dot ${i === appState.sidebarPage && !appState.sidebarExpanded ? 'active' : ''}" data-sidebar-page="${i}" aria-label="Scroll section ${i + 1}"></button>`
      ).join('');
    }
    if (expandBtn) {
      expandBtn.textContent = appState.sidebarExpanded ? 'Scroll View' : 'Show All';
    }
  }

  const PRICE_WA_NUMBER = '8801955375501';
  const PRICE_WA_DISPLAY = '+8801955375501';

  function dollarRatePriceText() {
    return appState.lang === 'en'
      ? `Price: As per Dollar Rate of the Order day — WhatsApp ${PRICE_WA_DISPLAY}`
      : `মূল্য: অর্ডারের দিনের ডলার রেট অনুযায়ী — হোয়াটসঅ্যাপ ${PRICE_WA_DISPLAY}`;
  }

  function priceRangeText() {
    return dollarRatePriceText();
  }

  function renderCatalog() {
    const container = $('#catalogContainer');
    if (!container) return;
    const q = appState.searchQuery.trim().toLowerCase();
    const filter = appState.activeFilter;

    const filtered = appState.services.filter((s) => {
      const matchCat =
        filter === 'all' ||
        (filter === 'other' && ['twitter', 'seo', 'web', 'traffic'].includes(s.category)) ||
        s.category === filter;
      if (!matchCat) return false;
      if (!q) return true;
      const catName = getCategoryObj(s.category).name.toLowerCase();
      return (
        s.title.toLowerCase().includes(q) ||
        s.thumbCaption.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        catName.includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });

    const notice = $('#activeFilterNotice');
    if (filter !== 'all' || q) {
      notice.classList.remove('hidden');
      const parts = [];
      if (filter !== 'all') parts.push(`ক্যাটাগরি: ${filter === 'other' ? 'অন্যান্য সার্ভিস' : getCategoryObj(filter).name}`);
      if (q) parts.push(`সার্চ: “${q}”`);
      $('#filterNoticeText').textContent = `${parts.join(' | ')} (${filtered.length} টি সার্ভিস পাওয়া গেছে)`;
    } else {
      notice.classList.add('hidden');
    }

    if (!filtered.length) {
      container.innerHTML = `<div class="content-section" style="text-align:center;">
        <h3>${escapeHTML(t('noServiceFound'))}</h3>
        <p>${escapeHTML(t('noServiceSub'))}</p>
        <button type="button" class="btn btn-primary" id="emptyResetBtn">View All</button>
      </div>`;
      const btn = $('#emptyResetBtn');
      if (btn) btn.addEventListener('click', resetFilters);
      return;
    }

    const catsToShow = window.SMM_CATEGORIES.filter((c) => filtered.some((s) => s.category === c.id));
    container.innerHTML = catsToShow.map((cat) => {
      const items = filtered.filter((s) => s.category === cat.id);
      const displayCatName = catLabel(cat);
      return `
        <div class="category-group" id="cat-${cat.id}">
          <div class="category-group-title">
            <h3>${platformSVG(cat.icon, 34)} <span>${escapeHTML(displayCatName)}</span></h3>
            <span class="cat-count">${items.length} ${escapeHTML(t('serviceCountLabel'))}</span>
          </div>
          <div class="services-grid">
            ${items.map((svc) => {
              const st = svcText(svc);
              return `
              <article class="service-card">
                <div class="service-thumb">
                  ${svc.discount ? `<span class="discount-badge">${escapeHTML(svc.discount)}</span>` : ''}
                  ${platformSVG(cat.icon, 74)}
                  <span class="thumb-caption" style="color:${cat.color};">${escapeHTML(st.caption)}</span>
                </div>
                <div class="service-body">
                  <h4 class="service-title">${escapeHTML(st.title)}</h4>
                  <span class="service-cat-label">${escapeHTML(displayCatName)}</span>
                  <div class="service-meta">
                    <span class="stars" aria-label="5 stars">${'★'.repeat(svc.rating || 5)}</span>
                    <span class="${svc.inStock ? 'stock-ok' : 'stock-out'}">${svc.inStock ? t('inStock') : t('outOfStock')}</span>
                  </div>
                  <div class="service-price" style="font-size:17px;line-height:1.45;">
                    <a href="https://wa.me/${PRICE_WA_NUMBER}" target="_blank" rel="noopener" style="color:var(--primary);">${escapeHTML(priceRangeText())}</a>
                  </div>
                  <button type="button" class="btn btn-primary btn-block" data-open-service="${svc.id}" ${svc.inStock ? '' : 'disabled'}>
                    Select Options
                  </button>
                </div>
              </article>
            `;
            }).join('')}
          </div>
        </div>
      `;
    }).join('');
  }

  function renderPriceLists() {
    const renderCards = (arr, targetId, category) => {
      const el = $(targetId);
      if (!el) return;
      el.innerHTML = arr.map((pkg) => `
        <div class="price-card ${pkg.popular ? 'popular' : ''}">
          ${pkg.popular ? `<span class="popular-pill">${escapeHTML(t('popularBadge'))}</span>` : ''}
          <h3>${escapeHTML(pkg.name)}</h3>
          <div class="price-amount" style="font-size:19px;line-height:1.45;">
            <a href="https://wa.me/${PRICE_WA_NUMBER}" target="_blank" rel="noopener" style="color:var(--primary);">${escapeHTML(dollarRatePriceText())}</a>
          </div>
          <ul class="price-features">
            ${pkg.features.map((f) => `<li>${escapeHTML(f)}</li>`).join('')}
          </ul>
          <label class="form-field" style="margin-bottom:8px;">
            <span style="font-size:15px;">${appState.lang === 'en' ? 'Your Custom Amount (BDT ৳)' : 'আপনার BDT পরিমাণ লিখুন (৳)'}</span>
            <input type="number" min="1" step="1" class="pkg-custom-bdt" data-pkg-bdt="${pkg.id}" placeholder="${appState.lang === 'en' ? 'Enter BDT amount (e.g. 5000)' : 'পরিমাণ লিখুন (যেমন: 5000)'}" />
          </label>
          <button type="button" class="btn btn-primary btn-block" data-order-pkg="${pkg.id}" data-pkg-cat="${category}">
            Order Now
          </button>
        </div>
      `).join('');
    };
    const ads = appState.lang === 'en' ? (window.SMM_AD_PACKAGES_EN || window.SMM_AD_PACKAGES) : window.SMM_AD_PACKAGES;
    const webs = appState.lang === 'en' ? (window.SMM_WEB_PACKAGES_EN || window.SMM_WEB_PACKAGES) : window.SMM_WEB_PACKAGES;
    renderCards(ads, '#adPricingGrid', 'ad');
    renderCards(webs, '#webPricingGrid', 'web');
  }

  function renderReviews() {
    const el = $('#reviewsGrid');
    if (!el) return;
    const revs = appState.lang === 'en' ? (window.SMM_REVIEWS_EN || window.SMM_REVIEWS) : window.SMM_REVIEWS;
    el.innerHTML = revs.map((r) => `
      <article class="review-card">
        <div class="stars">★★★★★</div>
        <p>“${escapeHTML(r.text)}”</p>
        <div class="reviewer">
          <strong>${escapeHTML(r.name)}</strong>
          <span>${escapeHTML(r.role)}</span>
        </div>
      </article>
    `).join('');
  }

  function renderFAQs() {
    const el = $('#faqList');
    if (!el) return;
    const faqs = appState.lang === 'en' ? (window.SMM_FAQS_EN || window.SMM_FAQS) : window.SMM_FAQS;
    el.innerHTML = faqs.map((f, idx) => `
      <div class="faq-item ${idx === 0 ? 'open' : ''}">
        <button type="button" class="faq-q">
          <span>${escapeHTML(f.q)}</span>
          <span aria-hidden="true">${idx === 0 ? '−' : '+'}</span>
        </button>
        <div class="faq-a">${escapeHTML(f.a)}</div>
      </div>
    `).join('');
  }

  function updateAuthButtons() {
    const accBtn = $('#accountBtn');
    const dashBtn = $('#dashboardNavBtn');
    const topBadge = $('#topBarUserBadge');
    if (appState.session) {
      const displayName = appState.session.name || (appState.session.email ? appState.session.email.split('@')[0] : appState.session.phone) || 'User';
      if (topBadge) {
        topBadge.textContent = `👤 ${displayName}`;
        topBadge.classList.remove('hidden');
      }
      if (accBtn) {
        accBtn.textContent = 'My Account';
        accBtn.className = 'btn btn-whatsapp btn-sm';
      }
      if (dashBtn) {
        const jobsCount = getJobsForSession(appState.session).length;
        dashBtn.textContent = jobsCount ? `Dashboard (${jobsCount})` : 'Dashboard';
        dashBtn.className = 'btn btn-primary btn-sm';
      }
    } else {
      if (topBadge) {
        topBadge.textContent = '';
        topBadge.classList.add('hidden');
      }
      if (accBtn) {
        accBtn.textContent = 'Login';
        accBtn.className = 'btn btn-outline btn-sm';
      }
      if (dashBtn) {
        dashBtn.textContent = 'Dashboard';
        dashBtn.className = 'btn btn-soft btn-sm';
      }
    }
  }

  function updateCartBadge() {
    const count = appState.cart.reduce((sum, i) => sum + Number(i.qty || 1), 0);
    const el = $('#cartCount');
    if (el) el.textContent = count;
  }

  function openOverlay(id) {
    $('#backdrop').classList.remove('hidden');
    const el = $('#' + id);
    if (el) el.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeAllOverlays() {
    $('#backdrop').classList.add('hidden');
    $$('.modal, .drawer').forEach((el) => el.classList.add('hidden'));
    $('#categorySidebar').classList.remove('open');
    document.body.style.overflow = '';
  }

  function resetFilters() {
    appState.activeFilter = 'all';
    appState.searchQuery = '';
    $('#searchInput').value = '';
    $$('#filterBar .btn-chip').forEach((b) => b.classList.toggle('active', b.dataset.filter === 'all'));
    renderSidebar();
    renderCatalog();
  }

  // Service Options Modal
  function openServiceModal(serviceId) {
    const svc = appState.services.find((s) => s.id === serviceId);
    if (!svc) return;
    const cat = getCategoryObj(svc.category);
    const st = svcText(svc);
    let selectedIdx = 0;

    $('#modalTitle').textContent = st.title;
    const body = $('#serviceModalBody');
    body.innerHTML = `
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:14px;flex-wrap:wrap;">
        ${platformSVG(cat.icon, 56)}
        <div>
          <span class="service-cat-label">${escapeHTML(catLabel(cat))}</span>
          <p style="margin:4px 0 0;font-size:20px;">${escapeHTML(st.desc)}</p>
        </div>
      </div>

      <div class="spec-grid">
        <div class="spec-pill"><strong>শুরু হওয়ার সময়:</strong> ${escapeHTML(svc.startTime)}</div>
        <div class="spec-pill"><strong>গতি:</strong> ${escapeHTML(svc.speed)}</div>
        <div class="spec-pill"><strong>রিফিল:</strong> ${escapeHTML(svc.refill)}</div>
        <div class="spec-pill"><strong>মান:</strong> ${escapeHTML(svc.dropType)} | সীমা: ${escapeHTML(svc.minMax)}</div>
      </div>

      <h4>প্যাকেজ নির্বাচন করুন:</h4>
      <div class="tier-grid" id="tierGrid">
        ${svc.tiers.map((t, i) => `
          <button type="button" class="tier-card ${i === 0 ? 'selected' : ''}" data-tier-idx="${i}">
            <span class="tier-qty">${escapeHTML(t.label)}</span>
            <span class="tier-price" style="font-size:16px;">${appState.lang === 'en' ? 'As per Dollar Rate' : 'অর্ডারের দিনের ডলার রেট অনুযায়ী'}</span>
          </button>
        `).join('')}
      </div>
      <div style="background:var(--success-soft);border:1.5px solid #86EFAC;border-radius:12px;padding:10px 14px;margin-bottom:14px;font-size:18px;">
        <strong>${escapeHTML(dollarRatePriceText())}</strong>
      </div>

      <label class="form-field">
        <span>${appState.lang === 'en' ? 'Custom BDT Amount (৳) — Optional' : 'আপনার BDT পরিমাণ লিখুন (৳) — ঐচ্ছিক'}</span>
        <input type="number" min="1" step="1" id="modalCustomBdt" placeholder="${appState.lang === 'en' ? 'Enter your agreed BDT amount (e.g. 1500)' : 'আলোচনাকৃত BDT পরিমাণ লিখুন (যেমন: 1500)'}" />
      </label>

      <label class="form-field">
        <span>টার্গেট লিংক দিন (পাবলিক লিংক) *</span>
        <input type="url" id="modalTargetLink" placeholder="https://..." required />
      </label>

      <label class="form-field">
        <span>অতিরিক্ত নির্দেশনা (ঐচ্ছিক)</span>
        <input type="text" id="modalNote" placeholder="বিশেষ কোনো নোট থাকলে লিখুন" />
      </label>

      <div class="modal-cta-row">
        <button type="button" class="btn btn-primary" id="modalAddCartBtn">Add to Cart</button>
        <button type="button" class="btn btn-dark" id="modalBuyNowBtn">Buy Now</button>
        <button type="button" class="btn btn-whatsapp" id="modalWaBtn">WhatsApp</button>
      </div>
    `;

    const tierCards = $$('#tierGrid .tier-card');
    tierCards.forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedIdx = Number(btn.dataset.tierIdx);
        tierCards.forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
    });

    const getSelection = () => {
      const link = $('#modalTargetLink').value.trim();
      if (!link) {
        $('#modalTargetLink').focus();
        showToast('অনুগ্রহ করে সঠিক লিংক লিখুন।');
        return null;
      }
      const tier = svc.tiers[selectedIdx];
      const customVal = Number($('#modalCustomBdt')?.value || 0);
      const finalPrice = customVal > 0 ? customVal : Number(tier.price);
      return {
        uid: `${svc.id}-${Date.now()}`,
        serviceId: svc.id,
        title: svc.title,
        tierLabel: customVal > 0 ? `${tier.label} (Custom ৳${customVal})` : tier.label,
        price: finalPrice,
        link,
        note: $('#modalNote').value.trim(),
        qty: 1
      };
    };

    $('#modalAddCartBtn').addEventListener('click', () => {
      const item = getSelection();
      if (!item) return;
      appState.cart.push(item);
      writeLS(KEYS.cart, appState.cart);
      updateCartBadge();
      closeAllOverlays();
      showToast('সার্ভিসটি কার্টে যোগ করা হয়েছে!');
    });

    $('#modalBuyNowBtn').addEventListener('click', () => {
      const item = getSelection();
      if (!item) return;
      appState.cart.push(item);
      writeLS(KEYS.cart, appState.cart);
      updateCartBadge();
      closeAllOverlays();
      openCheckoutModal();
    });

    $('#modalWaBtn').addEventListener('click', () => {
      const tier = svc.tiers[selectedIdx];
      const link = $('#modalTargetLink').value.trim() || '(লিংক দেওয়া হয়নি)';
      const text = `আসসালামু আলাইকুম, আমি অর্ডার করতে চাই:\nসার্ভিস: ${svc.title}\nপ্যাকেজ: ${tier.label}\nমূল্য: অর্ডারের দিনের ডলার রেট অনুযায়ী\nলিংক: ${link}`;
      window.open(`https://wa.me/${PRICE_WA_NUMBER}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    });

    openOverlay('serviceModal');
  }

  // Cart Drawer
  function renderCart() {
    const body = $('#cartBody');
    const footer = $('#cartFooter');
    if (!appState.cart.length) {
      body.innerHTML = `<div style="text-align:center;padding:30px 10px;">
        <h3>আপনার কার্ট খালি</h3>
        <p>সার্ভিস তালিকা থেকে পছন্দের প্যাকেজ যোগ করুন।</p>
      </div>`;
      footer.innerHTML = '';
      return;
    }

    body.innerHTML = appState.cart.map((item, idx) => `
      <div class="cart-item">
        <div class="cart-item-title">${escapeHTML(item.title)}</div>
        <div class="cart-item-meta">${escapeHTML(item.tierLabel)} • ${escapeHTML(appState.lang === 'en' ? 'As per Dollar Rate' : 'অর্ডারের দিনের ডলার রেট অনুযায়ী')}</div>
        <div class="cart-item-meta">লিংক: ${escapeHTML(item.link)}</div>
        <div class="cart-item-row">
          <div class="qty-controls">
            <button type="button" class="btn btn-outline btn-sm" data-cart-dec="${idx}">-</button>
            <strong>${item.qty}</strong>
            <button type="button" class="btn btn-outline btn-sm" data-cart-inc="${idx}">+</button>
          </div>
          <button type="button" class="btn btn-danger btn-sm" data-cart-del="${idx}">Remove</button>
        </div>
      </div>
    `).join('');

    const subtotal = appState.cart.reduce((s, i) => s + i.price * i.qty, 0);
    const discount = Math.round(subtotal * (appState.couponDiscount / 100));
    const total = Math.max(0, subtotal - discount);

    footer.innerHTML = `
      <div style="display:flex;gap:8px;margin-bottom:12px;">
        <input type="text" id="couponInput" placeholder="কুপন কোড (ডেমো: SAVE10)" value="${escapeHTML(appState.couponCode)}" />
        <button type="button" class="btn btn-outline" id="applyCouponBtn">Apply</button>
      </div>
      <div style="margin:8px 0 12px;border-top:1px solid var(--border);padding-top:8px;font-size:18px;color:var(--primary);font-weight:700;">
        ${escapeHTML(dollarRatePriceText())}
      </div>
      <button type="button" class="btn btn-primary btn-block btn-lg" id="proceedCheckoutBtn">Checkout</button>
    `;

    $('#applyCouponBtn').addEventListener('click', () => {
      const code = $('#couponInput').value.trim().toUpperCase();
      if (code === 'SAVE10') {
        appState.couponCode = code;
        appState.couponDiscount = 10;
        showToast('১০% ছাড় সফলভাবে যুক্ত হয়েছে!');
      } else {
        appState.couponCode = '';
        appState.couponDiscount = 0;
        showToast('সঠিক কুপন কোড দিন (ডেমো: SAVE10)।');
      }
      renderCart();
    });

    $('#proceedCheckoutBtn').addEventListener('click', () => {
      closeAllOverlays();
      openCheckoutModal();
    });
  }

  // Checkout Modal
  function openCheckoutModal() {
    if (!appState.cart.length) {
      showToast('প্রথমে কার্টে অন্তত একটি সার্ভিস যোগ করুন।');
      return;
    }
    const subtotal = appState.cart.reduce((s, i) => s + i.price * i.qty, 0);
    const discount = Math.round(subtotal * (appState.couponDiscount / 100));
    const total = Math.max(0, subtotal - discount);
    let selectedMethod = 'বিকাশ';

    const methodNumber = (m) => {
      if (m === 'বিকাশ') return appState.settings.bkash;
      if (m === 'নগদ') return appState.settings.nagad;
      if (m === 'রকেট') return appState.settings.rocket;
      return appState.settings.bankPhone || '01758871568';
    };

    const body = $('#checkoutBody');
    body.innerHTML = `
      <div class="checkout-grid">
        <form id="checkoutForm">
          <label class="form-field">
            <span>আপনার নাম *</span>
            <input type="text" id="chkName" value="${escapeHTML(appState.session?.name || '')}" placeholder="পূর্ণ নাম লিখুন" required />
          </label>
          <label class="form-field">
            <span>মোবাইল নম্বর *</span>
            <input type="tel" id="chkPhone" value="${escapeHTML(appState.session?.phone || '')}" placeholder="01XXXXXXXXX" required />
          </label>
          <label class="form-field">
            <span>ইমেইল (ঐচ্ছিক)</span>
            <input type="email" id="chkEmail" value="${escapeHTML(appState.session?.email || '')}" placeholder="example@mail.com" />
          </label>

          <h4>পেমেন্ট মাধ্যম বেছে নিন:</h4>
          <div class="pay-method-grid" id="payMethodGrid">
            <button type="button" class="pay-method-btn active" data-method="বিকাশ">বিকাশ</button>
            <button type="button" class="pay-method-btn" data-method="নগদ">নগদ</button>
            <button type="button" class="pay-method-btn" data-method="রকেট">রকেট</button>
            <button type="button" class="pay-method-btn" data-method="ব্যাংক">ব্যাংক ট্রান্সফার</button>
          </div>

          <div class="pay-instruction" id="payInstructionBox"></div>

          <label class="form-field">
            <span>${appState.lang === 'en' ? 'Payment Amount (BDT ৳) *' : 'পেমেন্টের পরিমাণ (BDT ৳) *'}</span>
            <input type="number" min="1" step="1" id="chkCustomAmount" value="${total}" placeholder="${appState.lang === 'en' ? 'Enter BDT amount' : 'BDT পরিমাণ লিখুন'}" required />
          </label>

          <label class="form-field">
            <span>যে নম্বর থেকে টাকা পাঠিয়েছেন *</span>
            <input type="tel" id="chkSender" placeholder="01XXXXXXXXX" required />
          </label>
          <label class="form-field">
            <span>ট্রানজেকশন আইডি (TrxID) *</span>
            <input type="text" id="chkTrxId" placeholder="যেমন: 9K4L2M8P" required />
          </label>

          <div class="screenshot-upload-box">
            <label class="form-field" style="margin-bottom:6px;">
              <span>${appState.lang === 'en' ? 'Upload Payment Screenshot (Optional)' : 'পেমেন্ট স্ক্রিনশট আপলোড করুন (ঐচ্ছিক)'}</span>
              <input type="file" id="chkScreenshot" accept="image/*" />
            </label>
            <small style="color:var(--text-muted);font-size:16px;">${appState.lang === 'en' ? 'JPG, PNG or WEBP image (auto-compressed).' : 'JPG, PNG বা WEBP ছবি দিন (স্বয়ংক্রিয়ভাবে অপ্টিমাইজ হবে)।'}</small>
            <div id="screenshotPreview" class="screenshot-preview-wrap hidden">
              <img id="screenshotPreviewImg" class="screenshot-preview-img" alt="Payment screenshot preview" />
              <button type="button" class="btn btn-danger btn-sm" id="removeScreenshotBtn">Remove</button>
            </div>
          </div>

          <button type="submit" class="btn btn-primary btn-lg btn-block">Submit Order</button>
        </form>

        <div class="summary-box">
          <h4>অর্ডার সারাংশ</h4>
          ${appState.cart.map((i) => `
            <div style="border-bottom:1px solid var(--border);padding:8px 0;font-size:18px;">
              <strong>${escapeHTML(i.title)}</strong><br/>
              <span style="color:var(--text-muted);">${escapeHTML(i.tierLabel)} × ${i.qty} = ${formatBDT(i.price * i.qty)}</span>
            </div>
          `).join('')}
          <div style="margin-top:12px;font-size:19px;">
            <div style="display:flex;justify-content:space-between;"><span>সাবটোটাল</span><span>${formatBDT(subtotal)}</span></div>
            ${discount ? `<div style="display:flex;justify-content:space-between;color:var(--success);"><span>ছাড়</span><span>-${formatBDT(discount)}</span></div>` : ''}
            <div style="display:flex;justify-content:space-between;font-size:23px;font-weight:700;color:var(--primary);margin-top:6px;">
              <span>সর্বমোট</span><span>${formatBDT(total)}</span>
            </div>
          </div>
        </div>
      </div>
    `;

    const updateInstruction = () => {
      const num = methodNumber(selectedMethod);
      const isBank = selectedMethod === 'ব্যাংক';
      const enteredAmt = Number($('#chkCustomAmount')?.value || total) || total;
      $('#payInstructionBox').innerHTML = isBank
        ? `
          <strong>ব্যাংক ট্রান্সফারের জন্য কল করুন:</strong>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin:6px 0;flex-wrap:wrap;">
            <strong style="font-size:22px;color:var(--primary);">CALL ${escapeHTML(num)}</strong>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <a href="tel:${escapeHTML(num)}" class="btn btn-whatsapp btn-sm">Call Now</a>
              <button type="button" class="btn btn-outline btn-sm" id="copyPayNumBtn">Copy</button>
            </div>
          </div>
          <span>মোট <strong>${formatBDT(enteredAmt)}</strong> পাঠানোর তথ্য জানতে কল করুন, তারপর নিচে আপনার নম্বর ও রেফারেন্স/TrxID দিন।</span>
        `
        : `
          <strong>${escapeHTML(selectedMethod)} সেন্ড মানি নম্বর:</strong>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin:6px 0;flex-wrap:wrap;">
            <strong style="font-size:22px;color:var(--primary);">${escapeHTML(num)}</strong>
            <button type="button" class="btn btn-outline btn-sm" id="copyPayNumBtn">Copy</button>
          </div>
          <span>মোট <strong>${formatBDT(enteredAmt)}</strong> পাঠিয়ে নিচে আপনার নম্বর ও TrxID দিন।</span>
        `;
      $('#copyPayNumBtn').addEventListener('click', () => {
        navigator.clipboard?.writeText(num);
        showToast('নম্বর কপি করা হয়েছে!');
      });
    };
    updateInstruction();
    $('#chkCustomAmount')?.addEventListener('input', updateInstruction);

    $$('#payMethodGrid .pay-method-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedMethod = btn.dataset.method;
        $$('#payMethodGrid .pay-method-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        updateInstruction();
      });
    });

    let screenshotDataUrl = '';
    const fileInput = $('#chkScreenshot');
    const previewWrap = $('#screenshotPreview');
    const previewImg = $('#screenshotPreviewImg');

    const compressImageToDataUrl = (file) => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const maxDim = 900;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.72));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });

    fileInput?.addEventListener('change', async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        showToast(appState.lang === 'en' ? 'Please select an image file.' : 'অনুগ্রহ করে একটি ছবি ফাইল সিলেক্ট করুন।');
        fileInput.value = '';
        return;
      }
      try {
        screenshotDataUrl = await compressImageToDataUrl(file);
        previewImg.src = screenshotDataUrl;
        previewWrap.classList.remove('hidden');
        showToast(appState.lang === 'en' ? 'Screenshot attached!' : 'স্ক্রিনশট যুক্ত হয়েছে!');
      } catch {
        showToast(appState.lang === 'en' ? 'Could not read image.' : 'ছবি লোড করা যায়নি।');
      }
    });

    $('#removeScreenshotBtn')?.addEventListener('click', () => {
      screenshotDataUrl = '';
      if (fileInput) fileInput.value = '';
      if (previewImg) previewImg.src = '';
      previewWrap?.classList.add('hidden');
    });

    $('#checkoutForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const orderId = `SMM-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const finalOrderTotal = Number($('#chkCustomAmount')?.value || total) || total;
      const newOrder = {
        orderId,
        customerName: $('#chkName').value.trim(),
        phone: $('#chkPhone').value.trim(),
        email: $('#chkEmail').value.trim(),
        items: structuredClone(appState.cart),
        total: finalOrderTotal,
        discount,
        paymentMethod: selectedMethod,
        senderNumber: $('#chkSender').value.trim(),
        trxId: $('#chkTrxId').value.trim().toUpperCase(),
        paymentScreenshot: screenshotDataUrl || '',
        status: 'pending',
        createdAt: new Date().toISOString()
      };

      appState.orders.unshift(newOrder);
      writeLS(KEYS.orders, appState.orders);

      try {
        await window.SMMCloud?.saveOrder(newOrder);
      } catch (err) {
        console.warn('Cloud order save skipped:', err);
      }

      appState.cart = [];
      appState.couponCode = '';
      appState.couponDiscount = 0;
      writeLS(KEYS.cart, appState.cart);
      updateCartBadge();

      body.innerHTML = `
        <div style="text-align:center;padding:24px 10px;">
          <div style="font-size:48px;">✅</div>
          <h2>আপনার অর্ডার সফলভাবে গ্রহণ করা হয়েছে!</h2>
          <p>আপনার অর্ডার আইডি সংরক্ষণ করে রাখুন:</p>
          <div style="display:inline-flex;align-items:center;gap:12px;background:var(--primary-soft);border:2px solid var(--primary);padding:12px 20px;border-radius:14px;margin:10px 0 18px;">
            <strong style="font-size:26px;color:var(--primary);">${orderId}</strong>
            <button type="button" class="btn btn-outline btn-sm" id="copyOrderIdBtn">Copy</button>
          </div>
          <p>মোট: <strong>${formatBDT(total)}</strong> (${selectedMethod} • TrxID: ${escapeHTML(newOrder.trxId)})</p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px;">
            <button type="button" class="btn btn-primary" id="trackNowBtn">Track Order</button>
            <button type="button" class="btn btn-outline" data-close="checkoutModal">Close</button>
          </div>
        </div>
      `;
      $('#copyOrderIdBtn').addEventListener('click', () => {
        navigator.clipboard?.writeText(orderId);
        showToast('অর্ডার আইডি কপি হয়েছে!');
      });
      $('#trackNowBtn').addEventListener('click', () => {
        closeAllOverlays();
        $('#trackQueryInput').value = orderId;
        renderTrackResults(orderId);
        $('#track-order').scrollIntoView({ behavior: 'smooth' });
      });
    });

    openOverlay('checkoutModal');
  }

  // Order Tracking + Refill Request
  function renderTrackResults(query) {
    const out = $('#trackResults');
    const q = String(query || '').trim().toLowerCase();
    if (!q) {
      out.innerHTML = '';
      return;
    }
    const matches = appState.orders.filter(
      (o) => o.orderId.toLowerCase().includes(q) || String(o.phone).toLowerCase().includes(q)
    );
    if (!matches.length) {
      out.innerHTML = `<div class="order-track-card"><strong>কোনো অর্ডার পাওয়া যায়নি।</strong><p>সঠিক অর্ডার আইডি (যেমন: SMM-2026-1001) অথবা মোবাইল নম্বর দিয়ে আবার চেষ্টা করুন।</p></div>`;
      return;
    }
    out.innerHTML = matches.map((o) => {
      const s = o.status || 'pending';
      const step1 = true;
      const step2 = ['processing', 'completed', 'refill'].includes(s);
      const step3 = s === 'completed';
      return `
        <div class="order-track-card">
          <div class="order-track-top">
            <div>
              <strong style="font-size:22px;">${escapeHTML(o.orderId)}</strong>
              <div style="font-size:17px;color:var(--text-muted);">${escapeHTML(o.customerName)} • ${escapeHTML(o.phone)} • ${formatBDT(o.total)}</div>
            </div>
            <span class="status-badge status-${s}">${statusLabel(s)}</span>
          </div>
          <div class="timeline">
            <div class="timeline-step ${step1 ? 'done' : ''}">১. অর্ডার গৃহীত</div>
            <div class="timeline-step ${step2 ? 'done' : ''}">২. প্রসেসিং চলছে</div>
            <div class="timeline-step ${step3 ? 'done' : ''}">৩. সম্পন্ন হয়েছে</div>
          </div>
          <div style="font-size:18px;margin-bottom:10px;">
            ${(o.items || []).map((i) => `• ${escapeHTML(i.title)} (${escapeHTML(i.tierLabel)})`).join('<br/>')}
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" data-refill-order="${escapeHTML(o.orderId)}" data-refill-phone="${escapeHTML(o.phone)}">Refill Request</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function jobStatusLabel(st) {
    const map = { pending: 'পেন্ডিং', progress: 'চলমান', completed: 'সম্পন্ন' };
    return map[st] || st;
  }

  function getJobsForSession(session) {
    if (!session) return [];
    const email = String(session.email || '').toLowerCase();
    return (appState.jobs || []).filter(
      (j) =>
        j.assignedTo === 'all' ||
        String(j.assignedTo || '').toLowerCase() === email ||
        j.assignedTo === session.phone
    );
  }

  // Unified User Dashboard Modal (identical dashboard structure for every logged-in user)
  function renderUserDashboard() {
    const body = $('#userDashBody');
    const titleEl = $('#userDashTitle');
    if (!body || !appState.session) return;
    const isEn = appState.lang === 'en';
    const user = appState.session;
    if (titleEl) titleEl.textContent = isEn ? `User Dashboard — ${user.email}` : `ইউজার ড্যাশবোর্ড — ${user.email}`;

    const myJobs = getJobsForSession(user);
    const doneJobs = myJobs.filter((j) => j.status === 'completed').length;
    const myOrders = appState.orders.filter(
      (o) => (user.phone && o.phone === user.phone) || (user.email && String(o.email || '').toLowerCase() === user.email.toLowerCase())
    );
    const inbox = appState.broadcasts || [];

    const statsHtml = `
      <div class="admin-stats">
        <div class="stat-box"><strong>${myJobs.length}</strong><span>${isEn ? 'Assigned Jobs' : 'বরাদ্দকৃত কাজ'}</span></div>
        <div class="stat-box"><strong>${doneJobs}</strong><span>${isEn ? 'Completed Jobs' : 'সম্পন্ন কাজ'}</span></div>
        <div class="stat-box"><strong>${myOrders.length}</strong><span>${isEn ? 'My Orders' : 'আমার অর্ডার'}</span></div>
        <div class="stat-box"><strong>${inbox.length}</strong><span>${isEn ? 'Admin Notices' : 'অ্যাডমিন নোটিশ'}</span></div>
      </div>
      <div class="admin-tabs">
        <button type="button" class="btn btn-sm ${appState.userDashTab === 'jobs' ? 'btn-primary' : 'btn-outline'}" data-user-tab="jobs">My Jobs (${myJobs.length})</button>
        <button type="button" class="btn btn-sm ${appState.userDashTab === 'orders' ? 'btn-primary' : 'btn-outline'}" data-user-tab="orders">My Orders (${myOrders.length})</button>
        <button type="button" class="btn btn-sm ${appState.userDashTab === 'payments' ? 'btn-primary' : 'btn-outline'}" data-user-tab="payments">Payment History (${myOrders.length})</button>
        <button type="button" class="btn btn-sm ${appState.userDashTab === 'affiliate' ? 'btn-primary' : 'btn-outline'}" data-user-tab="affiliate">Affiliate</button>
        <button type="button" class="btn btn-sm ${appState.userDashTab === 'inbox' ? 'btn-primary' : 'btn-outline'}" data-user-tab="inbox">Inbox (${inbox.length})</button>
        <button type="button" class="btn btn-sm btn-ghost" id="userDashLogoutBtn" style="margin-left:auto;">Logout</button>
      </div>
    `;

    let tabHtml = '';
    if (appState.userDashTab === 'jobs') {
      tabHtml = myJobs.length
        ? myJobs.map((j) => {
            const stCls = j.status === 'completed' ? 'completed' : j.status === 'progress' ? 'processing' : 'pending';
            return `
              <div class="order-track-card" style="margin-bottom:12px;">
                <div class="order-track-top">
                  <div>
                    <strong style="font-size:21px;">${escapeHTML(j.title)}</strong>
                    <div style="font-size:16px;color:var(--text-muted);">${j.assignedTo === 'all' ? (isEn ? 'Assigned to: All Users' : 'বরাদ্দ: সকল ইউজার') : (isEn ? 'Assigned to: You' : 'বরাদ্দ: আপনার জন্য')} • ${escapeHTML(j.reward || '')}</div>
                  </div>
                  <span class="status-badge status-${stCls}">${jobStatusLabel(j.status)}</span>
                </div>
                <p style="font-size:19px;margin:6px 0;">${escapeHTML(j.details)}</p>
                ${j.link ? `<p style="font-size:17px;margin:4px 0;"><strong>${isEn ? 'Link:' : 'লিংক:'}</strong> <a href="${escapeHTML(j.link)}" target="_blank" rel="noopener" style="color:var(--primary);text-decoration:underline;">${escapeHTML(j.link)}</a></p>` : ''}
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
                  ${j.status !== 'completed' ? `<button type="button" class="btn btn-whatsapp btn-sm" data-user-job-done="${escapeHTML(j.id)}">Mark Done</button>` : ''}
                </div>
              </div>
            `;
          }).join('')
        : `<div class="summary-box" style="text-align:center;"><p style="margin:0;">${isEn ? 'No jobs assigned by Admin yet.' : 'অ্যাডমিন এখনো আপনার জন্য কোনো কাজ বরাদ্দ করেননি।'}</p></div>`;
    } else if (appState.userDashTab === 'orders') {
      tabHtml = myOrders.length
        ? myOrders.map((o) => `
            <div class="order-track-card" style="margin-bottom:12px;">
              <div class="order-track-top">
                <div>
                  <strong style="font-size:20px;">${escapeHTML(o.orderId)}</strong>
                  <div style="font-size:16px;color:var(--text-muted);">${escapeHTML(new Date(o.createdAt || Date.now()).toLocaleString())} • ${escapeHTML(o.paymentMethod || '')} • TrxID: ${escapeHTML(o.trxId || '-')}</div>
                </div>
                <span class="status-badge status-${o.status}">${statusLabel(o.status)}</span>
              </div>
              <div style="font-size:18px;margin:6px 0;">
                ${(o.items || []).map((i) => `• <strong>${escapeHTML(i.title)}</strong> (${escapeHTML(i.tierLabel)}) × ${i.qty || 1}${i.link ? `<br/><small style="color:var(--text-muted);word-break:break-all;">${escapeHTML(i.link)}</small>` : ''}`).join('<br/>')}
              </div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:10px;border-top:1px solid var(--border);padding-top:10px;">
                <strong style="color:var(--primary);font-size:19px;">${formatBDT(o.total)}</strong>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-primary btn-sm" data-dash-track="${escapeHTML(o.orderId)}">Track Order</button>
                  <button type="button" class="btn btn-outline btn-sm" data-refill-order="${escapeHTML(o.orderId)}" data-refill-phone="${escapeHTML(o.phone)}">Refill Request</button>
                </div>
              </div>
            </div>
          `).join('')
        : `<div class="summary-box" style="text-align:center;"><p style="margin:0;">${isEn ? 'No orders found yet.' : 'এখনো কোনো অর্ডার পাওয়া যায়নি।'}</p></div>`;
    } else if (appState.userDashTab === 'payments') {
      const totalPaid = myOrders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + Number(o.total || 0), 0);
      tabHtml = `
        <div class="summary-box" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <strong>${isEn ? 'Total Paid Amount:' : 'মোট পরিশোধিত পরিমাণ:'}</strong>
          <strong style="color:var(--primary);font-size:22px;">${formatBDT(totalPaid)}</strong>
        </div>
        ${myOrders.length
          ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Date</th><th>Order ID</th><th>Method</th><th>Sender / TrxID</th><th>Amount</th><th>Status</th><th>Proof</th></tr></thead><tbody>
              ${myOrders.map((o) => `<tr>
                <td>${escapeHTML(new Date(o.createdAt || Date.now()).toLocaleDateString())}</td>
                <td><strong>${escapeHTML(o.orderId)}</strong></td>
                <td>${escapeHTML(o.paymentMethod || '-')}</td>
                <td>${escapeHTML(o.senderNumber || '-')}<br/><small>${escapeHTML(o.trxId || '-')}</small></td>
                <td><strong>${formatBDT(o.total)}</strong></td>
                <td><span class="status-badge status-${o.status}">${statusLabel(o.status)}</span></td>
                <td>${o.paymentScreenshot ? `<button type="button" class="btn btn-soft btn-sm" data-user-shot="${escapeHTML(o.orderId)}">View</button>` : '-'}</td>
              </tr>`).join('')}
            </tbody></table></div>`
          : `<div class="summary-box" style="text-align:center;"><p style="margin:0;">${isEn ? 'No payment history found yet.' : 'এখনো কোনো পেমেন্ট হিস্ট্রি পাওয়া যায়নি।'}</p></div>`
        }
      `;
    } else if (appState.userDashTab === 'affiliate') {
      const refCode = encodeURIComponent(user.id || user.phone || 'partner');
      const refLink = `${window.location.origin}${window.location.pathname}?ref=${refCode}`;
      const applyMsg = encodeURIComponent(`আসসালামু আলাইকুম WWW.MASSBD.ORG, আমি অ্যাফিলিয়েট প্রোগ্রামে আবেদন করতে চাই।\nইমেইল: ${user.email}\nমোবাইল: ${user.phone}\nরেফারেল আইডি: ${user.id || ''}`);
      tabHtml = `
        <div class="summary-box" style="background:linear-gradient(135deg,#EEF4FF 0%,#F0FDF4 100%);border:2px solid #C7DBFF;margin-bottom:14px;">
          <h3 style="color:var(--primary);margin-bottom:8px;">${isEn ? 'WWW.MASSBD.ORG Affiliate Program' : 'WWW.MASSBD.ORG অ্যাফিলিয়েট প্রোগ্রাম'}</h3>
          <p style="font-size:18px;margin-bottom:12px;">
            ${isEn
              ? 'Share your referral link with friends, businesses, and creators to earn commission on every confirmed order. Apply now via WhatsApp to activate your affiliate commission account.'
              : 'আপনার রেফারেল লিংক বন্ধু, ব্যবসায়ী ও কনটেন্ট ক্রিয়েটরদের সাথে শেয়ার করে প্রতিটি কনফার্ম অর্ডারে কমিশন আয় করুন। আপনার অ্যাফিলিয়েট অ্যাকাউন্ট চালু করতে এখনই হোয়াটসঅ্যাপে আবেদন করুন।'}
          </p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:14px;">
            <input type="text" id="affRefLinkInput" readonly value="${escapeHTML(refLink)}" style="flex:1;min-width:220px;" />
            <button type="button" class="btn btn-outline btn-sm" id="copyAffLinkBtn">Copy Link</button>
          </div>
          <a href="https://wa.me/8801758871568?text=${applyMsg}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-lg">
            Apply via WhatsApp +8801758871568
          </a>
        </div>
      `;
    } else {
      tabHtml = inbox.length
        ? inbox.map((b) => `
            <div class="cart-item" style="border-left:4px solid var(--primary);background:#F4F8FF;">
              <div class="cart-item-title">${escapeHTML(b.title)}</div>
              <div class="cart-item-meta" style="color:var(--text);margin-top:4px;">${escapeHTML(b.message)}</div>
              <small style="color:var(--text-muted);font-size:14px;">${escapeHTML(new Date(b.createdAt).toLocaleString())}</small>
            </div>`).join('')
        : `<div class="summary-box" style="text-align:center;"><p style="margin:0;">${isEn ? 'No messages from Admin yet.' : 'এখনো অ্যাডমিনের কোনো বার্তা আসেনি।'}</p></div>`;
    }

    body.innerHTML = statsHtml + tabHtml;

    $$('[data-user-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        appState.userDashTab = btn.dataset.userTab;
        renderUserDashboard();
      });
    });
    $$('[data-dash-track]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.dashTrack;
        closeAllOverlays();
        $('#trackQueryInput').value = id;
        renderTrackResults(id);
        $('#track-order')?.scrollIntoView({ behavior: 'smooth' });
      });
    });
    $$('[data-user-shot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ord = appState.orders.find((o) => o.orderId === btn.dataset.userShot);
        if (!ord || !ord.paymentScreenshot) return;
        const win = window.open('', '_blank', 'noopener');
        if (win) {
          win.document.write(`<html><head><title>${escapeHTML(ord.orderId)} Screenshot</title></head><body style="margin:0;background:#111;display:grid;place-items:center;min-height:100vh;"><img src="${ord.paymentScreenshot}" style="max-width:95vw;max-height:95vh;border-radius:8px;" /></body></html>`);
        }
      });
    });
    $('#copyAffLinkBtn')?.addEventListener('click', () => {
      const val = $('#affRefLinkInput')?.value || '';
      navigator.clipboard?.writeText(val);
      showToast(isEn ? 'Referral link copied!' : 'রেফারেল লিংক কপি হয়েছে!');
    });
    $$('[data-user-job-done]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const job = appState.jobs.find((j) => j.id === btn.dataset.userJobDone);
        if (job) {
          job.status = 'completed';
          writeLS(KEYS.jobs, appState.jobs);
          renderUserDashboard();
          showToast(isEn ? 'Job marked as completed!' : 'কাজটি সম্পন্ন হিসেবে চিহ্নিত হয়েছে!');
        }
      });
    });
    $('#userDashLogoutBtn')?.addEventListener('click', () => {
      appState.session = null;
      writeLS(KEYS.session, null);
      updateAuthButtons();
      closeAllOverlays();
      showToast(isEn ? 'Logged out successfully.' : 'লগআউট সম্পন্ন হয়েছে।');
    });
  }

  // Account Drawer — User Sign Up & Login by Email + Mobile Number ONLY
  function renderAccountDrawer() {
    const body = $('#accountBody');
    const isEn = appState.lang === 'en';
    if (appState.session) {
      closeAllOverlays();
      renderUserDashboard();
      openOverlay('userDashModal');
      return;
    }
    body.innerHTML = `
      <form id="loginForm" class="summary-box" style="margin-bottom:16px;">
        <h3>${isEn ? 'Login / Sign Up' : 'লগইন / সাইন আপ'}</h3>
        <p style="font-size:17px;">${isEn ? 'Enter your Email and Mobile Number only. New users are saved automatically under Admin Panel.' : 'শুধুমাত্র আপনার ইমেইল ও মোবাইল নম্বর দিয়ে লগইন বা সাইন আপ করুন। আপনার তথ্য অ্যাডমিন প্যানেলে সংরক্ষিত হবে।'}</p>
        <label class="form-field">
          <span>${isEn ? 'Email Address *' : 'ইমেইল ঠিকানা *'}</span>
          <input type="email" id="loginEmail" placeholder="example@gmail.com" required />
        </label>
        <label class="form-field">
          <span>${isEn ? 'Mobile Number *' : 'মোবাইল নম্বর *'}</span>
          <input type="tel" id="loginPhone" placeholder="01XXXXXXXXX" required />
        </label>
        <button type="submit" class="btn btn-primary btn-block">Login / Sign Up</button>
      </form>
      <p style="font-size:17px;">${isEn ? 'After login you will open your dashboard with assigned jobs, orders, and admin notices.' : 'লগইন করার পর আপনি আপনার ড্যাশবোর্ডে বরাদ্দকৃত কাজ, অর্ডার ও অ্যাডমিন নোটিশ দেখতে পারবেন।'}</p>
    `;
    $('#loginForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const email = $('#loginEmail').value.trim().toLowerCase();
      const phone = $('#loginPhone').value.trim();
      let user = appState.users.find((u) => String(u.email || '').toLowerCase() === email && u.phone === phone);
      if (!user) {
        user = {
          id: 'USR-' + Date.now(),
          email,
          phone,
          name: email.split('@')[0],
          createdAt: new Date().toISOString()
        };
        appState.users.unshift(user);
        writeLS(KEYS.users, appState.users);
      }
      appState.session = user;
      writeLS(KEYS.session, user);
      updateAuthButtons();
      closeAllOverlays();
      renderUserDashboard();
      openOverlay('userDashModal');
      showToast(isEn ? 'Welcome to your dashboard!' : 'আপনার ড্যাশবোর্ডে স্বাগতম!');
    });
  }

  // Admin Panel
  function renderAdminPanel() {
    const body = $('#adminBody');
    if (!appState.adminAuthed) {
      const isEn = appState.lang === 'en';
      body.innerHTML = `
        <form id="adminLoginForm" style="max-width:460px;margin:20px auto;" class="summary-box">
          <h3>${isEn ? 'Admin Panel Login' : 'অ্যাডমিন প্যানেল লগইন'}</h3>
          <p style="font-size:18px;">
            ${isEn ? 'Sign in with your authorized admin email and password.' : 'আপনার নির্ধারিত অ্যাডমিন ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন।'}
          </p>
          <label class="form-field">
            <span>${isEn ? 'Admin Email *' : 'অ্যাডমিন ইমেইল *'}</span>
            <input type="email" id="adminEmailInput" placeholder="admin@example.com" required />
          </label>
          <label class="form-field">
            <span>${isEn ? 'Password *' : 'পাসওয়ার্ড *'}</span>
            <input type="password" id="adminPassInput" placeholder="${isEn ? 'Enter password' : 'পাসওয়ার্ড লিখুন'}" required />
          </label>
          <button type="submit" class="btn btn-primary btn-block">Login</button>
        </form>
      `;
      $('#adminLoginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = $('#adminEmailInput').value.trim().toLowerCase();
        const pass = $('#adminPassInput').value;

        if (!window.SMMCloud?.isEnabled()) {
          showToast(
            isEn
              ? 'Security mode: Connect Firebase Authentication in js/firebase-config.js to sign in as Admin.'
              : 'সুরক্ষা মোড: অ্যাডমিন লগইনের জন্য js/firebase-config.js-এ Firebase Authentication যুক্ত করুন।'
          );
          return;
        }

        try {
          await window.SMMCloud.signInAdmin(email, pass);
          appState.adminAuthed = true;
          renderAdminPanel();
          showToast(isEn ? 'Logged in securely with Firebase Auth!' : 'ফায়ারবেস অথ দিয়ে নিরাপদে লগইন সফল হয়েছে!');
        } catch {
          showToast(isEn ? 'Invalid admin email or password!' : 'অ্যাডমিন ইমেইল অথবা পাসওয়ার্ড সঠিক নয়!');
        }
      });
      return;
    }

    const totalRevenue = appState.orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((s, o) => s + Number(o.total || 0), 0);

    const tabsHtml = `
      <div class="admin-stats">
        <div class="stat-box"><strong>${appState.orders.length}</strong><span>মোট অর্ডার</span></div>
        <div class="stat-box"><strong>${appState.orders.filter((o) => o.status === 'pending').length}</strong><span>পেন্ডিং</span></div>
        <div class="stat-box"><strong>${appState.services.length}</strong><span>সার্ভিস</span></div>
        <div class="stat-box"><strong>${formatBDT(totalRevenue)}</strong><span>মোট বিক্রয়</span></div>
      </div>
      <div class="admin-tabs">
        <button type="button" class="btn btn-sm ${appState.adminTab === 'orders' ? 'btn-primary' : 'btn-outline'}" data-admin-tab="orders">Orders</button>
        <button type="button" class="btn btn-sm ${appState.adminTab === 'users' ? 'btn-primary' : 'btn-outline'}" data-admin-tab="users">Users & Broadcast (${appState.users.length})</button>
        <button type="button" class="btn btn-sm ${appState.adminTab === 'services' ? 'btn-primary' : 'btn-outline'}" data-admin-tab="services">Services</button>
        <button type="button" class="btn btn-sm ${appState.adminTab === 'messages' ? 'btn-primary' : 'btn-outline'}" data-admin-tab="messages">Messages & Refills</button>
        <button type="button" class="btn btn-sm ${appState.adminTab === 'settings' ? 'btn-primary' : 'btn-outline'}" data-admin-tab="settings">Settings & Firebase</button>
        <button type="button" class="btn btn-sm btn-ghost" id="adminLogoutBtn" style="margin-left:auto;">Logout</button>
      </div>
    `;

    let contentHtml = '';
    if (appState.adminTab === 'orders') {
      contentHtml = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px;">
          <h4>সকল অর্ডার তালিকা</h4>
          <button type="button" class="btn btn-outline btn-sm" id="exportCsvBtn">Export CSV</button>
        </div>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr><th>আইডি</th><th>কাস্টমার</th><th>সার্ভিস</th><th>পেমেন্ট</th><th>মোট</th><th>স্ট্যাটাস</th><th>অ্যাকশন</th></tr>
            </thead>
            <tbody>
              ${appState.orders.map((o, idx) => `
                <tr>
                  <td><strong>${escapeHTML(o.orderId)}</strong></td>
                  <td>${escapeHTML(o.customerName)}<br/><small>${escapeHTML(o.phone)}</small></td>
                  <td>${(o.items || []).map((i) => `${escapeHTML(i.title)} (${escapeHTML(i.tierLabel)})`).join('<br/>')}</td>
                  <td>${escapeHTML(o.paymentMethod)}<br/><small>${escapeHTML(o.trxId)}</small>${o.paymentScreenshot ? `<br/><button type="button" class="btn btn-soft btn-sm" style="margin-top:6px;padding:4px 8px;font-size:13px;" data-view-shot="${idx}">View Screenshot</button>` : ''}</td>
                  <td><strong>${formatBDT(o.total)}</strong></td>
                  <td>
                    <select data-order-status="${idx}">
                      ${['pending', 'processing', 'completed', 'refill', 'cancelled'].map((st) =>
                        `<option value="${st}" ${o.status === st ? 'selected' : ''}>${statusLabel(st)}</option>`
                      ).join('')}
                    </select>
                  </td>
                  <td><button type="button" class="btn btn-danger btn-sm" data-del-order="${idx}">Delete</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (appState.adminTab === 'users') {
      contentHtml = `
        <form id="assignJobForm" class="summary-box" style="margin-bottom:18px;border:2px solid #C7DBFF;background:#F4F8FF;">
          <h4>ইউজারকে কাজ বরাদ্দ করুন (Assign Job)</h4>
          <div class="checkout-grid">
            <label class="form-field">
              <span>কাকে বরাদ্দ করবেন *</span>
              <select id="jobAssignTo">
                <option value="all">সকল ইউজার (All Users)</option>
                ${appState.users.map((u) => `<option value="${escapeHTML(u.email)}">${escapeHTML(u.email)} — ${escapeHTML(u.phone)}</option>`).join('')}
              </select>
            </label>
            <label class="form-field">
              <span>কাজের শিরোনাম *</span>
              <input type="text" id="jobTitle" placeholder="যেমন: পেইজ প্রোমোশন ও শেয়ার" required />
            </label>
            <label class="form-field">
              <span>টার্গেট লিংক (ঐচ্ছিক)</span>
              <input type="url" id="jobLink" placeholder="https://..." />
            </label>
            <label class="form-field">
              <span>সম্মানী / নোট (ঐচ্ছিক)</span>
              <input type="text" id="jobReward" placeholder="যেমন: ৳৫০০ বা শেষ সময়" />
            </label>
          </div>
          <label class="form-field">
            <span>কাজের বিস্তারিত নির্দেশনা *</span>
            <textarea id="jobDetails" rows="3" placeholder="ইউজার কী কাজ করবে বিস্তারিত লিখুন..." required></textarea>
          </label>
          <button type="submit" class="btn btn-primary">Assign Job</button>
        </form>

        <h4 style="margin-bottom:8px;">বরাদ্দকৃত কাজের তালিকা (${(appState.jobs || []).length})</h4>
        <div class="admin-table-wrap" style="margin-bottom:20px;">
          <table class="admin-table">
            <thead><tr><th>শিরোনাম</th><th>বরাদ্দকৃত</th><th>বিস্তারিত</th><th>স্ট্যাটাস</th><th>অ্যাকশন</th></tr></thead>
            <tbody>
              ${(appState.jobs || []).length
                ? appState.jobs.map((j, idx) => `
                  <tr>
                    <td><strong>${escapeHTML(j.title)}</strong>${j.reward ? `<br/><small>${escapeHTML(j.reward)}</small>` : ''}</td>
                    <td>${j.assignedTo === 'all' ? 'All Users' : escapeHTML(j.assignedTo)}</td>
                    <td>${escapeHTML(j.details)}</td>
                    <td>
                      <select data-job-status="${idx}">
                        <option value="pending" ${j.status === 'pending' ? 'selected' : ''}>পেন্ডিং</option>
                        <option value="progress" ${j.status === 'progress' ? 'selected' : ''}>চলমান</option>
                        <option value="completed" ${j.status === 'completed' ? 'selected' : ''}>সম্পন্ন</option>
                      </select>
                    </td>
                    <td><button type="button" class="btn btn-danger btn-sm" data-del-job="${idx}">Delete</button></td>
                  </tr>`).join('')
                : '<tr><td colspan="5" style="text-align:center;">এখনো কোনো কাজ বরাদ্দ করা হয়নি।</td></tr>'
              }
            </tbody>
          </table>
        </div>

        <form id="broadcastForm" class="summary-box" style="margin-bottom:18px;">
          <h4>সকল ইউজারকে একসাথে বার্তা পাঠান (Broadcast to All Users)</h4>
          <label class="form-field">
            <span>বার্তার শিরোনাম *</span>
            <input type="text" id="bcTitle" placeholder="যেমন: বিশেষ ঈদ অফার ২০% ছাড়!" required />
          </label>
          <label class="form-field">
            <span>বার্তার বিস্তারিত *</span>
            <textarea id="bcMessage" rows="3" placeholder="সকল নিবন্ধিত ইউজারের অ্যাকাউন্ট ইনবক্সে যা যাবে তা লিখুন..." required></textarea>
          </label>
          <button type="submit" class="btn btn-primary">Send to All</button>
        </form>

        <h4 style="margin-bottom:8px;">পাঠানো ব্রডকাস্ট তালিকা (${(appState.broadcasts || []).length})</h4>
        ${(appState.broadcasts || []).length
          ? appState.broadcasts.map((b, idx) => `
            <div class="cart-item" style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
              <div>
                <strong>${escapeHTML(b.title)}</strong>
                <div class="cart-item-meta">${escapeHTML(b.message)}</div>
                <small style="font-size:14px;color:var(--text-muted);">${escapeHTML(new Date(b.createdAt).toLocaleString())}</small>
              </div>
              <button type="button" class="btn btn-danger btn-sm" data-del-bc="${idx}">Delete</button>
            </div>`).join('')
          : '<p style="font-size:18px;">এখনো কোনো ব্রডকাস্ট বার্তা পাঠানো হয়নি।</p>'
        }

        <h4 style="margin:18px 0 8px;">নিবন্ধিত ইউজার তালিকা (${appState.users.length})</h4>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead><tr><th>আইডি</th><th>ইমেইল</th><th>মোবাইল নম্বর</th><th>যোগদানের সময়</th><th>অর্ডার</th></tr></thead>
            <tbody>
              ${appState.users.length
                ? appState.users.map((u) => {
                    const count = appState.orders.filter((o) => o.phone === u.phone || (u.email && String(o.email || '').toLowerCase() === String(u.email).toLowerCase())).length;
                    return `<tr>
                      <td>${escapeHTML(u.id)}</td>
                      <td>${escapeHTML(u.email)}</td>
                      <td>${escapeHTML(u.phone)}</td>
                      <td>${escapeHTML(new Date(u.createdAt).toLocaleString())}</td>
                      <td><strong>${count}</strong></td>
                    </tr>`;
                  }).join('')
                : '<tr><td colspan="5" style="text-align:center;">এখনো কোনো ইউজার সাইন আপ করেননি।</td></tr>'
              }
            </tbody>
          </table>
        </div>
      `;
    } else if (appState.adminTab === 'services') {
      contentHtml = `
        <form id="addServiceForm" class="summary-box" style="margin-bottom:16px;">
          <h4>নতুন সার্ভিস যোগ করুন</h4>
          <div class="checkout-grid">
            <label class="form-field"><span>সার্ভিসের নাম *</span><input type="text" id="newSvcTitle" required placeholder="যেমন: ফেসবুক লাইভ ভিউ" /></label>
            <label class="form-field"><span>ক্যাটাগরি</span>
              <select id="newSvcCat">${window.SMM_CATEGORIES.map((c) => `<option value="${c.id}">${escapeHTML(c.name)}</option>`).join('')}</select>
            </label>
            <label class="form-field"><span>কার্ডের সংক্ষিপ্ত টেক্সট *</span><input type="text" id="newSvcCaption" required placeholder="লাইভ ভিউ" /></label>
            <label class="form-field"><span>ডিসকাউন্ট ব্যাজ</span><input type="text" id="newSvcDiscount" placeholder="-২০%" /></label>
            <label class="form-field"><span>শুরু হওয়ার প্যাকেজ নাম *</span><input type="text" id="newSvcTier" required placeholder="১,০০০ ভিউ" /></label>
            <label class="form-field"><span>মূল্য (৳) *</span><input type="number" id="newSvcPrice" required min="1" value="350" /></label>
          </div>
          <button type="submit" class="btn btn-primary">Add Service</button>
        </form>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead><tr><th>সার্ভিস</th><th>ক্যাটাগরি</th><th>মূল্য</th><th>স্টক</th><th>অ্যাকশন</th></tr></thead>
            <tbody>
              ${appState.services.map((s, idx) => `
                <tr>
                  <td><strong>${escapeHTML(s.title)}</strong></td>
                  <td>${escapeHTML(getCategoryObj(s.category).name)}</td>
                  <td>${priceRangeText(s)}</td>
                  <td><button type="button" class="btn btn-outline btn-sm" data-toggle-stock="${idx}">${s.inStock ? 'Set Out' : 'Set In'}</button></td>
                  <td><button type="button" class="btn btn-danger btn-sm" data-del-svc="${idx}">Delete</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (appState.adminTab === 'messages') {
      contentHtml = `
        <h4>রিফিল রিকোয়েস্ট (${appState.refills.length})</h4>
        ${appState.refills.length
          ? appState.refills.map((r) => `<div class="cart-item"><strong>${escapeHTML(r.orderId)}</strong> • ${escapeHTML(r.phone)}<div class="cart-item-meta">${escapeHTML(r.reason)}</div></div>`).join('')
          : '<p>কোনো রিফিল রিকোয়েস্ট নেই।</p>'
        }
        <h4 style="margin-top:18px;">কাস্টমার বার্তা (${appState.messages.length})</h4>
        ${appState.messages.length
          ? appState.messages.map((m) => `<div class="cart-item"><strong>${escapeHTML(m.name)}</strong> • ${escapeHTML(m.phone)}<div class="cart-item-meta">${escapeHTML(m.message)}</div></div>`).join('')
          : '<p>কোনো বার্তা পাওয়া যায়নি।</p>'
        }
      `;
    } else if (appState.adminTab === 'settings') {
      const savedFb = window.SMMCloud?.getConfigOverride() || window.FIREBASE_CONFIG || {};
      contentHtml = `
        <form id="settingsForm" class="summary-box" style="margin-bottom:16px;">
          <h4>সাইট ও পেমেন্ট সেটিংস</h4>
          <div class="checkout-grid">
            <label class="form-field"><span>সাইটের নাম</span><input type="text" id="setSiteName" value="${escapeHTML(appState.settings.siteName)}" /></label>
            <label class="form-field"><span>হটলাইন নম্বর</span><input type="text" id="setPhone" value="${escapeHTML(appState.settings.phone)}" /></label>
            <label class="form-field"><span>হোয়াটসঅ্যাপ (দেশ কোডসহ)</span><input type="text" id="setWa" value="${escapeHTML(appState.settings.whatsapp)}" /></label>
            <label class="form-field"><span>বিকাশ নম্বর</span><input type="text" id="setBkash" value="${escapeHTML(appState.settings.bkash)}" /></label>
            <label class="form-field"><span>নগদ নম্বর</span><input type="text" id="setNagad" value="${escapeHTML(appState.settings.nagad)}" /></label>
            <label class="form-field"><span>রকেট নম্বর</span><input type="text" id="setRocket" value="${escapeHTML(appState.settings.rocket)}" /></label>
            <label class="form-field"><span>সাপোর্ট সময়</span><input type="text" id="setHours" value="${escapeHTML(appState.settings.hours)}" /></label>
            <label class="form-field"><span>অ্যাডমিন ইমেইল</span><input type="email" id="setAdminEmail" value="${escapeHTML(appState.settings.adminEmail || 'mrahaman27@gmail.com')}" /></label>
            <label class="form-field"><span>অ্যাডমিন মোবাইল</span><input type="tel" id="setAdminMobile" value="${escapeHTML(appState.settings.adminMobile || '01955375501')}" /></label>
          </div>
          <p style="font-size:16px;color:var(--text-muted);margin:0 0 12px;">নিরাপত্তার জন্য অ্যাডমিন পাসওয়ার্ড শুধুমাত্র Firebase Authentication কনসোল থেকে পরিচালনা করুন।</p>
          <label class="form-field"><span>অফিস ঠিকানা</span><input type="text" id="setAddress" value="${escapeHTML(appState.settings.officeAddress)}" /></label>
          <button type="submit" class="btn btn-primary">Save Settings</button>
        </form>

        <form id="firebaseForm" class="summary-box">
          <h4>ফ্রি Firebase (Spark Plan) কানেকশন</h4>
          <p style="font-size:18px;">আপনার Firebase Console থেকে কনফিগ অবজেক্ট JSON আকারে পেস্ট করুন। সেভ করার পর পেজ রিলোড হলেই ক্লাউড সিংক চালু হবে।</p>
          <label class="form-field">
            <span>Firebase Config JSON</span>
            <textarea id="fbJsonInput" rows="6" placeholder='{"apiKey":"...","authDomain":"...","projectId":"...","appId":"..."}'>${escapeHTML(savedFb.apiKey ? JSON.stringify(savedFb, null, 2) : '')}</textarea>
          </label>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="submit" class="btn btn-primary">Save Firebase</button>
            <button type="button" class="btn btn-outline" id="clearFbBtn">Reset</button>
          </div>
        </form>
      `;
    }

    body.innerHTML = tabsHtml + contentHtml;

    $$('[data-admin-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        appState.adminTab = b.dataset.adminTab;
        renderAdminPanel();
      });
    });

    $('#adminLogoutBtn')?.addEventListener('click', async () => {
      appState.adminAuthed = false;
      try {
        await window.SMMCloud?.signOutAdmin();
      } catch {}
      renderAdminPanel();
    });

    $$('[data-order-status]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const idx = Number(sel.dataset.orderStatus);
        appState.orders[idx].status = sel.value;
        writeLS(KEYS.orders, appState.orders);
        try {
          await window.SMMCloud?.updateOrderStatus(appState.orders[idx].orderId, sel.value);
        } catch {}
        showToast('অর্ডার স্ট্যাটাস আপডেট হয়েছে!');
        renderAdminPanel();
      });
    });

    $$('[data-view-shot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ord = appState.orders[Number(btn.dataset.viewShot)];
        if (!ord || !ord.paymentScreenshot) return;
        const win = window.open('', '_blank', 'noopener');
        if (win) {
          win.document.write(`<html><head><title>${escapeHTML(ord.orderId)} Screenshot</title></head><body style="margin:0;background:#111;display:grid;place-items:center;min-height:100vh;"><img src="${ord.paymentScreenshot}" style="max-width:95vw;max-height:95vh;border-radius:8px;" /></body></html>`);
        }
      });
    });

    $$('[data-del-order]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.dataset.delOrder);
        const ord = appState.orders[idx];
        appState.orders.splice(idx, 1);
        writeLS(KEYS.orders, appState.orders);
        try {
          await window.SMMCloud?.deleteOrder(ord.orderId);
        } catch {}
        renderAdminPanel();
        showToast('অর্ডার মুছে ফেলা হয়েছে।');
      });
    });

    $('#exportCsvBtn')?.addEventListener('click', () => {
      const rows = [['OrderID', 'Name', 'Phone', 'Payment', 'TrxID', 'Total', 'Status']];
      appState.orders.forEach((o) => rows.push([o.orderId, o.customerName, o.phone, o.paymentMethod, o.trxId, o.total, o.status]));
      const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'smm-orders.csv';
      a.click();
    });

    $('#assignJobForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const job = {
        id: 'JOB-' + Date.now(),
        assignedTo: $('#jobAssignTo').value,
        title: $('#jobTitle').value.trim(),
        link: $('#jobLink').value.trim(),
        reward: $('#jobReward').value.trim(),
        details: $('#jobDetails').value.trim(),
        status: 'pending',
        createdAt: new Date().toISOString()
      };
      appState.jobs.unshift(job);
      writeLS(KEYS.jobs, appState.jobs);
      renderAdminPanel();
      showToast('কাজ সফলভাবে বরাদ্দ করা হয়েছে!');
    });

    $$('[data-job-status]').forEach((sel) => {
      sel.addEventListener('change', () => {
        appState.jobs[Number(sel.dataset.jobStatus)].status = sel.value;
        writeLS(KEYS.jobs, appState.jobs);
        showToast('কাজের স্ট্যাটাস আপডেট হয়েছে!');
      });
    });

    $$('[data-del-job]').forEach((btn) => {
      btn.addEventListener('click', () => {
        appState.jobs.splice(Number(btn.dataset.delJob), 1);
        writeLS(KEYS.jobs, appState.jobs);
        renderAdminPanel();
        showToast('কাজটি মুছে ফেলা হয়েছে।');
      });
    });

    $('#broadcastForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const item = {
        id: 'BC-' + Date.now(),
        title: $('#bcTitle').value.trim(),
        message: $('#bcMessage').value.trim(),
        createdAt: new Date().toISOString()
      };
      appState.broadcasts.unshift(item);
      writeLS(KEYS.broadcasts, appState.broadcasts);
      renderAdminPanel();
      showToast('সকল ইউজারের ইনবক্সে বার্তা পাঠানো হয়েছে!');
    });

    $$('[data-del-bc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        appState.broadcasts.splice(Number(btn.dataset.delBc), 1);
        writeLS(KEYS.broadcasts, appState.broadcasts);
        renderAdminPanel();
        showToast('ব্রডকাস্ট বার্তা মুছে ফেলা হয়েছে।');
      });
    });

    $('#addServiceForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const price = Number($('#newSvcPrice').value);
      appState.services.unshift({
        id: 'custom-' + Date.now(),
        category: $('#newSvcCat').value,
        title: $('#newSvcTitle').value.trim(),
        thumbCaption: $('#newSvcCaption').value.trim(),
        discount: $('#newSvcDiscount').value.trim(),
        inStock: true,
        rating: 5,
        startTime: '০–৬ ঘণ্টা',
        speed: 'দ্রুত ডেলিভারি',
        refill: '৩০ দিন রিফিল',
        dropType: 'নন-ড্রপ',
        minMax: 'কাস্টম',
        description: 'অ্যাডমিন প্যানেল থেকে যুক্ত নতুন প্রফেশনাল সার্ভিস।',
        tiers: [{ label: $('#newSvcTier').value.trim(), qty: 1, price, regular: Math.round(price * 1.25) }]
      });
      writeLS(KEYS.services, appState.services);
      renderSidebar();
      renderCatalog();
      renderAdminPanel();
      showToast('নতুন সার্ভিস সফলভাবে যোগ হয়েছে!');
    });

    $$('[data-toggle-stock]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.toggleStock);
        appState.services[idx].inStock = !appState.services[idx].inStock;
        writeLS(KEYS.services, appState.services);
        renderCatalog();
        renderAdminPanel();
      });
    });

    $$('[data-del-svc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        appState.services.splice(Number(btn.dataset.delSvc), 1);
        writeLS(KEYS.services, appState.services);
        renderSidebar();
        renderCatalog();
        renderAdminPanel();
        showToast('সার্ভিস মুছে ফেলা হয়েছে।');
      });
    });

    $('#settingsForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      appState.settings = {
        siteName: $('#setSiteName').value.trim(),
        phone: $('#setPhone').value.trim(),
        whatsapp: $('#setWa').value.trim(),
        bkash: $('#setBkash').value.trim(),
        nagad: $('#setNagad').value.trim(),
        rocket: $('#setRocket').value.trim(),
        hours: $('#setHours').value.trim(),
        officeAddress: $('#setAddress').value.trim(),
        adminEmail: $('#setAdminEmail').value.trim() || 'mrahaman27@gmail.com',
        adminMobile: $('#setAdminMobile')?.value.trim() || '01955375501'
      };
      writeLS(KEYS.settings, appState.settings);
      applySettings();
      try {
        await window.SMMCloud?.saveSettings(appState.settings);
      } catch {}
      showToast('সেটিংস সেভ করা হয়েছে!');
    });

    $('#firebaseForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      try {
        const parsed = JSON.parse($('#fbJsonInput').value.trim());
        if (!parsed.apiKey || !parsed.projectId) throw new Error('missing keys');
        window.SMMCloud?.saveConfigOverride(parsed);
        showToast('ফায়ারবেস কনফিগ সেভ হয়েছে! পেজ রিলোড করুন।');
      } catch {
        showToast('সঠিক JSON ফরম্যাটে Firebase কনফিগ দিন।');
      }
    });

    $('#clearFbBtn')?.addEventListener('click', () => {
      window.SMMCloud?.saveConfigOverride(null);
      showToast('ফায়ারবেস কনফিগ রিসেট হয়েছে।');
      renderAdminPanel();
    });
  }

  // Global Event Delegation
  function bindEvents() {
    $('#searchForm').addEventListener('submit', (e) => {
      e.preventDefault();
      appState.searchQuery = $('#searchInput').value;
      renderCatalog();
      $('#services').scrollIntoView({ behavior: 'smooth' });
    });

    $('#searchInput').addEventListener('input', () => {
      appState.searchQuery = $('#searchInput').value;
      renderCatalog();
    });

    $('#filterBar').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter]');
      if (!btn) return;
      appState.activeFilter = btn.dataset.filter;
      $$('#filterBar .btn-chip').forEach((b) => b.classList.toggle('active', b === btn));
      renderSidebar();
      renderCatalog();
    });

    $('#resetFilterBtn').addEventListener('click', resetFilters);

    $('#sidebarCategories').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sidebar-cat]');
      if (!btn) return;
      const cat = btn.dataset.sidebarCat;
      appState.activeFilter = cat;
      $$('#filterBar .btn-chip').forEach((b) => b.classList.toggle('active', b.dataset.filter === cat));
      renderSidebar();
      renderCatalog();
      closeAllOverlays();
      $('#services').scrollIntoView({ behavior: 'smooth' });
    });

    // Left-side vertical navigation bar & slider controls
    const sbViewport = $('#sidebarViewport');
    const sbRange = $('#sidebarRangeSlider');
    const syncSidebarControls = () => {
      if (!sbViewport || appState.sidebarExpanded) return;
      const maxScroll = Math.max(1, sbViewport.scrollHeight - sbViewport.clientHeight);
      const pct = Math.round((sbViewport.scrollTop / maxScroll) * 100);
      if (sbRange) sbRange.value = String(pct);
      const page = pct < 34 ? 0 : pct < 70 ? 1 : 2;
      if (page !== appState.sidebarPage) {
        appState.sidebarPage = page;
        $$('#sidebarDots .sidebar-dot').forEach((d, i) => d.classList.toggle('active', i === page));
      }
    };
    sbViewport?.addEventListener('scroll', syncSidebarControls);
    $('#sidebarPrevBtn')?.addEventListener('click', () => {
      if (sbViewport) sbViewport.scrollBy({ top: -180, behavior: 'smooth' });
    });
    $('#sidebarNextBtn')?.addEventListener('click', () => {
      if (sbViewport) sbViewport.scrollBy({ top: 180, behavior: 'smooth' });
    });
    sbRange?.addEventListener('input', (e) => {
      if (!sbViewport) return;
      appState.sidebarExpanded = false;
      sbViewport.classList.remove('expanded');
      const maxScroll = Math.max(0, sbViewport.scrollHeight - sbViewport.clientHeight);
      sbViewport.scrollTop = (Number(e.target.value) / 100) * maxScroll;
    });
    $('#sidebarDots')?.addEventListener('click', (e) => {
      const dot = e.target.closest('[data-sidebar-page]');
      if (!dot || !sbViewport) return;
      appState.sidebarExpanded = false;
      sbViewport.classList.remove('expanded');
      const idx = Number(dot.dataset.sidebarPage);
      const maxScroll = Math.max(0, sbViewport.scrollHeight - sbViewport.clientHeight);
      sbViewport.scrollTo({ top: (idx / 2) * maxScroll, behavior: 'smooth' });
    });
    $('#sidebarExpandBtn')?.addEventListener('click', () => {
      appState.sidebarExpanded = !appState.sidebarExpanded;
      renderSidebar();
    });

    // Bangla <-> English toggle logic (buttons always stay English)
    $('#langToggleBtn')?.addEventListener('click', () => {
      appState.lang = appState.lang === 'bn' ? 'en' : 'bn';
      writeLS(KEYS.lang, appState.lang);
      applyLanguage();
      showToast(appState.lang === 'en' ? 'Language switched to English (buttons stay English).' : 'ভাষা বাংলায় পরিবর্তন করা হয়েছে (বাটন ইংরেজিতে থাকবে)।');
    });

    $$('[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        appState.activeFilter = btn.dataset.cat;
        $$('#filterBar .btn-chip').forEach((b) => b.classList.toggle('active', b.dataset.filter === btn.dataset.cat));
        renderSidebar();
        renderCatalog();
        $('#services').scrollIntoView({ behavior: 'smooth' });
      });
    });

    const toggleSidebar = () => {
      $('#categorySidebar').classList.toggle('open');
      $('#backdrop').classList.toggle('hidden', !$('#categorySidebar').classList.contains('open'));
    };
    $('#categoriesToggleBtn').addEventListener('click', toggleSidebar);
    $('#mobileMenuBtn').addEventListener('click', toggleSidebar);
    $('#sidebarCloseBtn').addEventListener('click', closeAllOverlays);

    // Top Nav "Service" dropdown toggle (mobile/click friendly)
    const svcWrap = $('#serviceDropdownWrap');
    const svcBtn = $('#serviceDropdownBtn');
    if (svcWrap && svcBtn) {
      svcBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = svcWrap.classList.toggle('open');
        svcBtn.setAttribute('aria-expanded', String(isOpen));
      });
      document.addEventListener('click', (e) => {
        if (!svcWrap.contains(e.target)) {
          svcWrap.classList.remove('open');
          svcBtn.setAttribute('aria-expanded', 'false');
        }
      });
      svcWrap.querySelectorAll('a').forEach((a) => {
        a.addEventListener('click', () => {
          svcWrap.classList.remove('open');
          svcBtn.setAttribute('aria-expanded', 'false');
        });
      });
    }

    $('#backdrop').addEventListener('click', closeAllOverlays);

    document.addEventListener('click', (e) => {
      const closeBtn = e.target.closest('[data-close]');
      if (closeBtn) {
        closeAllOverlays();
        return;
      }
      const svcBtn = e.target.closest('[data-open-service]');
      if (svcBtn) {
        openServiceModal(svcBtn.dataset.openService);
        return;
      }
      const pkgBtn = e.target.closest('[data-order-pkg]');
      if (pkgBtn) {
        const list = pkgBtn.dataset.pkgCat === 'ad' ? window.SMM_AD_PACKAGES : window.SMM_WEB_PACKAGES;
        const pkg = list.find((p) => p.id === pkgBtn.dataset.orderPkg);
        if (pkg) {
          const customInput = document.querySelector(`[data-pkg-bdt="${pkg.id}"]`);
          const customAmt = Number(customInput?.value || 0);
          const chosenPrice = customAmt > 0 ? customAmt : Number(pkg.price);
          appState.cart.push({
            uid: `${pkg.id}-${Date.now()}`,
            serviceId: pkg.id,
            title: pkg.name,
            tierLabel: customAmt > 0 ? `Custom BDT: ৳${customAmt}` : 'সম্পূর্ণ প্যাকেজ',
            price: chosenPrice,
            link: 'অর্ডার কনফার্মের পর আলোচনা সাপেক্ষে',
            qty: 1
          });
          writeLS(KEYS.cart, appState.cart);
          updateCartBadge();
          openCheckoutModal();
        }
        return;
      }
      const refillBtn = e.target.closest('[data-refill-order]');
      if (refillBtn) {
        const ref = {
          orderId: refillBtn.dataset.refillOrder,
          phone: refillBtn.dataset.refillPhone,
          reason: 'কাস্টমার রিফিল রিকোয়েস্ট পাঠিয়েছেন',
          createdAt: new Date().toISOString()
        };
        appState.refills.unshift(ref);
        writeLS(KEYS.refills, appState.refills);
        window.SMMCloud?.saveRefill(ref).catch(() => {});
        showToast(`${ref.orderId} এর জন্য রিফিল রিকোয়েস্ট পাঠানো হয়েছে!`);
        return;
      }
      const inc = e.target.closest('[data-cart-inc]');
      if (inc) {
        appState.cart[Number(inc.dataset.cartInc)].qty++;
        writeLS(KEYS.cart, appState.cart);
        updateCartBadge();
        renderCart();
        return;
      }
      const dec = e.target.closest('[data-cart-dec]');
      if (dec) {
        const idx = Number(dec.dataset.cartDec);
        if (appState.cart[idx].qty > 1) appState.cart[idx].qty--;
        else appState.cart.splice(idx, 1);
        writeLS(KEYS.cart, appState.cart);
        updateCartBadge();
        renderCart();
        return;
      }
      const del = e.target.closest('[data-cart-del]');
      if (del) {
        appState.cart.splice(Number(del.dataset.cartDel), 1);
        writeLS(KEYS.cart, appState.cart);
        updateCartBadge();
        renderCart();
        return;
      }
      const faqBtn = e.target.closest('.faq-q');
      if (faqBtn) {
        const item = faqBtn.parentElement;
        const isOpen = item.classList.toggle('open');
        faqBtn.lastElementChild.textContent = isOpen ? '−' : '+';
      }
    });

    $('#cartBtn').addEventListener('click', () => {
      renderCart();
      openOverlay('cartDrawer');
    });

    const openDashOrLogin = () => {
      if (appState.session) {
        renderUserDashboard();
        openOverlay('userDashModal');
      } else {
        renderAccountDrawer();
        openOverlay('accountDrawer');
      }
    };

    $('#dashboardNavBtn')?.addEventListener('click', openDashOrLogin);
    $('#topBarUserBadge')?.addEventListener('click', openDashOrLogin);
    $('#accountBtn').addEventListener('click', openDashOrLogin);

    $('#openAdminBtn').addEventListener('click', () => {
      renderAdminPanel();
      openOverlay('adminModal');
    });

    $('#trackOrderForm').addEventListener('submit', (e) => {
      e.preventDefault();
      renderTrackResults($('#trackQueryInput').value);
    });

    $('#contactForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = {
        name: $('#contactName').value.trim(),
        phone: $('#contactPhoneInput').value.trim(),
        message: $('#contactMessage').value.trim(),
        createdAt: new Date().toISOString()
      };
      appState.messages.unshift(msg);
      writeLS(KEYS.messages, appState.messages);
      try {
        await window.SMMCloud?.saveMessage(msg);
      } catch {}
      $('#contactForm').reset();
      showToast('আপনার বার্তা সফলভাবে পাঠানো হয়েছে!');
    });

    window.addEventListener('smm-cloud-ready', (e) => {
      appState.cloudConnected = Boolean(e.detail && e.detail.enabled);
      appState.cloudProjectId = (e.detail && e.detail.projectId) || '';
      updateSyncBadge();
    });
  }

  // Client-side content protection (no right-click, no copy, shortcut deterrents)
  function enableContentProtection() {
    document.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      showToast(appState.lang === 'en' ? 'Right-click is disabled for security.' : 'নিরাপত্তার জন্য রাইট-ক্লিক বন্ধ রাখা হয়েছে।');
    });
    document.addEventListener('copy', (e) => {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
      showToast(appState.lang === 'en' ? 'Copying content is disabled.' : 'কন্টেন্ট কপি করা বন্ধ রাখা হয়েছে।');
    });
    document.addEventListener('cut', (e) => {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
    });
    document.addEventListener('dragstart', (e) => {
      e.preventDefault();
    });
    document.addEventListener('keydown', (e) => {
      const key = String(e.key || '').toLowerCase();
      const tag = (e.target && e.target.tagName) || '';
      const isField = tag === 'INPUT' || tag === 'TEXTAREA';
      if (
        key === 'f12' ||
        (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(key)) ||
        (e.ctrlKey && ['u', 's', 'p'].includes(key)) ||
        (!isField && e.ctrlKey && key === 'c')
      ) {
        e.preventDefault();
        showToast(appState.lang === 'en' ? 'This action is restricted.' : 'নিরাপত্তার জন্য এই অ্যাকশনটি বন্ধ রাখা হয়েছে।');
      }
    });
    document.addEventListener('keyup', (e) => {
      if (e.key === 'PrintScreen') {
        try { navigator.clipboard?.writeText(''); } catch {}
        showToast(appState.lang === 'en' ? 'Screenshots are discouraged on this site.' : 'নিরাপত্তার জন্য স্ক্রিনশট নেওয়া নিরুৎসাহিত করা হচ্ছে।');
      }
    });
  }

  // Init
  applySettings();
  applyLanguage();
  updateCartBadge();
  updateAuthButtons();
  bindEvents();
  enableContentProtection();
})();
