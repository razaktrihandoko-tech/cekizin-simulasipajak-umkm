/* CekIzin & SimulasiPajak UMKM — SPA Logic & Interactive Components */

(function () {
  'use strict';

  const DATA = window.APP_DATA;
  const STORAGE_KEY = 'cekizin_bl_state_v1';

  const ROUTES = [
    'beranda',
    'kalkulator',
    'alokasi',
    'checklist',
    'panduan',
    'daftar-kilat',
    'qris',
    'edukasi',
    'faq',
    'statistik-pad',
    'direktori-tarif',
    'kontak',
  ];

  const ROUTE_TITLES = {
    'beranda': 'Beranda',
    'kalkulator': 'Kalkulator Pajak PBJT',
    'alokasi': 'Alokasi & Dampak PAD',
    'checklist': 'Checklist Syarat Izin',
    'panduan': 'Panduan 4 Langkah',
    'daftar-kilat': 'Daftar Kilat Tanpa Login',
    'qris': 'Simulasi QRIS & E-Receipt',
    'edukasi': 'Edukasi Pajak Daerah',
    'faq': 'FAQ Interaktif UMKM',
    'statistik-pad': 'Transparansi Statistik PAD',
    'direktori-tarif': 'Direktori Tarif & Perda',
    'kontak': 'Kontak & Helpdesk Bapenda',
  };

  const MORE_ROUTES = ['alokasi', 'panduan', 'qris', 'faq', 'direktori-tarif'];

  const DEFAULT_STATE = {
    category: 'kuliner',
    revenue: 15000000,
    includeRetailPph: false,
    checklistCategory: 'kuliner',
    checkedItems: {
      'kul-1': true,
    },
    activeStep: 1,
    eduFilter: 'Semua',
    faqFilter: 'semua',
    faqQuery: '',
    tariffFilter: 'semua',
    tariffQuery: '',
    tariffSort: { key: 'name', dir: 'asc' },
    padYear: 2026,
    padSector: 'semua',
    registration: {
      businessName: 'Kopi Way Halim',
      ownerName: 'Andi Pratama',
      category: 'kuliner',
      kecamatan: 'Way Halim',
      address: 'Jl. Ki Maja No. 42, Way Halim',
      whatsapp: '081278904567',
      revenue: 15000000,
      npwpdDraft: 'NPWPD-SIM-1871-0426',
      payCode: 'BLP-2026-841920',
      ntpd: '',
      paid: false,
      paidAt: '',
      createdAt: '',
    },
  };

  let state = loadState();
  let qrisTimerId = null;
  let qrisSecondsLeft = 15 * 60;
  let toastTimeoutId = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_STATE),
        ...parsed,
        checkedItems: { ...(DEFAULT_STATE.checkedItems), ...(parsed.checkedItems || {}) },
        registration: { ...(DEFAULT_STATE.registration), ...(parsed.registration || {}) },
        tariffSort: { ...(DEFAULT_STATE.tariffSort), ...(parsed.tariffSort || {}) },
      };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Abaikan jika storage penuh/diblokir
    }
  }

  function formatRp(n) {
    const val = Math.round(Number(n) || 0);
    return 'Rp ' + val.toLocaleString('id-ID');
  }

  function formatCompactRp(n) {
    const val = Math.round(Number(n) || 0);
    if (val >= 1000000) {
      const jt = val / 1000000;
      return 'Rp ' + (Number.isInteger(jt) ? jt : jt.toFixed(1).replace('.', ',')) + ' Jt';
    }
    return formatRp(val);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getCategory(id) {
    return DATA.taxCategories.find((c) => c.id === id) || DATA.taxCategories[0];
  }

  function computeTax(categoryId, revenue, includeRetailPph = false) {
    const cat = getCategory(categoryId);
    const rev = Math.max(1000000, Math.min(50000000, Number(revenue) || 15000000));
    const effectiveRate = cat.isPBJT ? cat.rate : (includeRetailPph ? (cat.optionalCenterRate || 0.005) : 0);
    const monthlyTax = Math.round(rev * effectiveRate);
    const yearlyTax = monthlyTax * 12;
    const netRevenue = rev - monthlyTax;
    const isPphMode = !cat.isPBJT && includeRetailPph;
    return { cat, rev, effectiveRate, monthlyTax, yearlyTax, netRevenue, isPphMode };
  }

  function showToast(message, icon = 'check_circle') {
    const toast = document.getElementById('toast');
    const text = document.getElementById('toast-text');
    const ico = document.getElementById('toast-icon');
    if (!toast || !text || !ico) return;
    text.textContent = message;
    ico.textContent = icon;
    toast.hidden = false;
    clearTimeout(toastTimeoutId);
    toastTimeoutId = setTimeout(() => {
      toast.hidden = true;
    }, 2800);
  }

  function copyToClipboard(text, successMsg = 'Berhasil disalin!') {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => showToast(successMsg)).catch(() => fallbackCopy(text, successMsg));
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg);
    } catch {
      showToast('Gagal menyalin, silakan salin manual.', 'info');
    }
    ta.remove();
  }

  function getCurrentRoute() {
    const raw = (location.hash || '').replace(/^#\/?/, '').trim().toLowerCase();
    return ROUTES.includes(raw) ? raw : 'beranda';
  }

  function navigate(route) {
    const target = ROUTES.includes(route) ? route : 'beranda';
    if (getCurrentRoute() !== target) {
      location.hash = '#' + target;
    } else {
      renderRoute(target);
    }
    closeAllMenus();
  }

  function stopQrisTimer() {
    if (qrisTimerId) {
      clearInterval(qrisTimerId);
      qrisTimerId = null;
    }
  }

  function closeAllMenus() {
    const mobileNav = document.getElementById('mobile-nav');
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const mobileIcon = document.getElementById('mobile-menu-icon');
    if (mobileNav) mobileNav.hidden = true;
    if (mobileBtn) mobileBtn.setAttribute('aria-expanded', 'false');
    if (mobileIcon) mobileIcon.textContent = 'menu';

    const morePanel = document.getElementById('more-menu-panel');
    const moreBtn = document.getElementById('more-menu-btn');
    const moreChev = document.getElementById('more-menu-chevron');
    if (morePanel) morePanel.hidden = true;
    if (moreBtn) moreBtn.setAttribute('aria-expanded', 'false');
    if (moreChev) moreChev.style.transform = '';
  }

  function updateActiveNav(route) {
    document.querySelectorAll('.nav-pill[data-nav]').forEach((el) => {
      const active = el.dataset.nav === route;
      el.classList.toggle('bg-forest-midnight', active);
      el.classList.toggle('text-dark-on-surface', active);
      el.classList.toggle('text-light-on-surface-variant', !active);
      el.classList.toggle('hover:text-light-on-surface', !active);
      el.classList.toggle('hover:bg-light-surface-container-lowest', !active);
    });

    const moreBtn = document.getElementById('more-menu-btn');
    if (moreBtn) {
      const activeMore = MORE_ROUTES.includes(route);
      moreBtn.classList.toggle('bg-forest-midnight', activeMore);
      moreBtn.classList.toggle('text-dark-on-surface', activeMore);
      moreBtn.classList.toggle('text-light-on-surface-variant', !activeMore);
      moreBtn.classList.toggle('hover:text-light-on-surface', !activeMore);
      moreBtn.classList.toggle('hover:bg-light-surface-container-lowest', !activeMore);
    }

    document.querySelectorAll('.dropdown-link[data-nav]').forEach((el) => {
      const active = el.dataset.nav === route;
      el.classList.toggle('bg-emerald-tint', active);
      el.classList.toggle('text-light-primary', active);
      el.classList.toggle('text-light-on-surface-variant', !active);
    });

    document.querySelectorAll('.mobile-nav-link[data-nav]').forEach((el) => {
      const active = el.dataset.nav === route;
      el.classList.toggle('bg-forest-midnight', active);
      el.classList.toggle('text-dark-on-surface', active);
      el.classList.toggle('text-light-on-surface-variant', !active);
      el.classList.toggle('hover:bg-light-surface-container-low', !active);
    });
  }

  /* ============================================
   * SVG Chart Builders (Crisp, Zero External Deps)
   * ============================================ */

  function buildDonutSvg(monthlyTax, size = 210, isDark = false) {
    const stroke = 26;
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const center = size / 2;
    let offset = 0;

    const segments = DATA.allocations.map((a) => {
      const segLen = (a.pct / 100) * circumference;
      const color = isDark ? a.darkColor : a.color;
      const val = Math.round(monthlyTax * (a.pct / 100));
      const markup = `
        <circle
          class="donut-segment"
          cx="${center}"
          cy="${center}"
          r="${radius}"
          fill="transparent"
          stroke="${color}"
          stroke-width="${stroke}"
          stroke-dasharray="${segLen} ${circumference}"
          stroke-dashoffset="${-offset}"
          transform="rotate(-90 ${center} ${center})"
        >
          <title>${escapeHtml(a.label)}: ${a.pct}% (${formatRp(val)})</title>
        </circle>`;
      offset += segLen;
      return markup;
    }).join('');

    const centerTextColor = isDark ? '#F7F8F5' : '#0B1F1C';
    const subTextColor = isDark ? '#CBD5E1' : '#475569';
    const trackColor = isDark ? '#1E3F39' : '#E2E8E0';

    return `
      <svg viewBox="0 0 ${size} ${size}" class="w-full max-w-[220px] h-auto mx-auto block" role="img" aria-label="Grafik donat alokasi pajak daerah">
        <circle cx="${center}" cy="${center}" r="${radius}" fill="transparent" stroke="${trackColor}" stroke-width="${stroke}" />
        ${segments}
        <text x="${center}" y="${center - 8}" text-anchor="middle" fill="${subTextColor}" font-size="11" font-family="Inter, sans-serif" font-weight="600">ESTIMASI / BLN</text>
        <text x="${center}" y="${center + 14}" text-anchor="middle" fill="${centerTextColor}" font-size="17" font-family="Plus Jakarta Sans, sans-serif" font-weight="800">${formatCompactRp(monthlyTax)}</text>
      </svg>`;
  }

  function buildQrSvg(codeString) {
    // Generator pola QR SVG deterministik yang rapi & realistis untuk simulasi visual
    const grid = 25;
    const cell = 8;
    const pad = 16;
    const total = grid * cell + pad * 2;

    let seed = 2166136261;
    for (let i = 0; i < codeString.length; i++) {
      seed ^= codeString.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }
    const rand = () => {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return ((seed >>> 0) % 1000) / 1000;
    };

    const matrix = Array.from({ length: grid }, () => Array(grid).fill(false));
    const reserved = Array.from({ length: grid }, () => Array(grid).fill(false));

    function drawFinder(r0, c0) {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = r0 + r;
          const cc = c0 + c;
          if (rr < 0 || rr >= grid || cc < 0 || cc >= grid) continue;
          reserved[rr][cc] = true;
          const inside = r >= 0 && r <= 6 && c >= 0 && c <= 6;
          if (!inside) continue;
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          matrix[rr][cc] = border || core;
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, grid - 7);
    drawFinder(grid - 7, 0);

    // Alignment pattern kecil di kanan bawah
    for (let r = 16; r <= 20; r++) {
      for (let c = 16; c <= 20; c++) {
        reserved[r][c] = true;
        const border = r === 16 || r === 20 || c === 16 || c === 20;
        const dot = r === 18 && c === 18;
        matrix[r][c] = border || dot;
      }
    }

    // Timing patterns
    for (let i = 8; i < grid - 8; i++) {
      reserved[6][i] = true;
      reserved[i][6] = true;
      matrix[6][i] = i % 2 === 0;
      matrix[i][6] = i % 2 === 0;
    }

    // Area logo tengah
    for (let r = 10; r <= 14; r++) {
      for (let c = 10; c <= 14; c++) {
        reserved[r][c] = true;
        matrix[r][c] = false;
      }
    }

    // Modul data pseudo-random deterministik
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        if (!reserved[r][c]) {
          matrix[r][c] = rand() > 0.46;
        }
      }
    }

    let rects = '';
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        if (matrix[r][c]) {
          rects += `<rect x="${pad + c * cell}" y="${pad + r * cell}" width="${cell}" height="${cell}" rx="1.6" fill="#0B1F1C"/>`;
        }
      }
    }

    return `
      <svg viewBox="0 0 ${total} ${total}" class="w-full max-w-[232px] h-auto mx-auto block" role="img" aria-label="Kode QRIS Simulasi untuk ${escapeHtml(codeString)}">
        <rect width="${total}" height="${total}" rx="18" fill="#FFFFFF" />
        ${rects}
        <rect x="${pad + 10 * cell - 2}" y="${pad + 10 * cell - 2}" width="${5 * cell + 4}" height="${5 * cell + 4}" rx="10" fill="#0B1F1C" />
        <text x="${total / 2}" y="${total / 2 + 5}" text-anchor="middle" fill="#BEF264" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="11">PBJT</text>
      </svg>`;
  }

  function buildPadBarChart(months, values) {
    const maxVal = Math.max(...values, 1) * 1.15;
    return `
      <div class="relative pt-4">
        <div class="grid grid-cols-12 gap-1.5 sm:gap-2.5 items-end h-56 sm:h-64 px-1">
          ${values.map((v, idx) => {
            const pct = Math.max(8, Math.round((v / maxVal) * 100));
            const isPeak = v === Math.max(...values);
            return `
              <button type="button" data-pad-month-idx="${idx}" class="pad-bar-btn group relative flex flex-col items-center justify-end h-full focus:outline-none">
                <span class="pointer-events-none opacity-0 group-hover:opacity-100 group-focus:opacity-100 transition-opacity absolute -top-9 z-10 px-2 py-1 rounded-lg bg-forest-midnight text-lime-accent font-mono text-[11px] whitespace-nowrap shadow-md">
                  ${v.toFixed(1).replace('.', ',')} M
                </span>
                <span class="w-full rounded-t-xl transition-all duration-300 ${isPeak ? 'bg-forest-midnight' : 'bg-emerald-brand/85 group-hover:bg-light-primary'}" style="height:${pct}%"></span>
                <span class="mt-2 font-label text-[11px] sm:text-label-sm ${isPeak ? 'text-light-on-surface font-bold' : 'text-light-on-surface-variant'}">${months[idx]}</span>
              </button>`;
          }).join('')}
        </div>
        <div class="mt-3 pt-3 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-2 text-body-sm text-light-on-surface-variant" id="pad-bar-tooltip">
          <span>Arahkan kursor atau ketuk batang bulan untuk melihat rincian realisasi (Miliar Rupiah).</span>
          <span class="font-mono text-light-primary font-semibold tabular-nums">Puncak: ${months[values.indexOf(Math.max(...values))]} — Rp ${Math.max(...values).toFixed(1).replace('.', ',')} M</span>
        </div>
      </div>`;
  }

  /* ============================================
   * Route Renderers (12 PRD Screens)
   * ============================================ */

  function renderPageHeader(eyebrow, title, subtitle, badgeText = '') {
    return `
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div class="max-w-2xl">
          <span class="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary uppercase tracking-wider">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-brand" aria-hidden="true"></span>
            ${escapeHtml(eyebrow)}
          </span>
          <h1 class="font-headline text-display-lg-mobile sm:text-headline-lg text-light-on-surface mt-1">${escapeHtml(title)}</h1>
          <p class="font-body text-body-md text-light-on-surface-variant mt-1.5">${escapeHtml(subtitle)}</p>
        </div>
        ${badgeText ? `<span class="self-start sm:self-auto px-3.5 py-1.5 rounded-full bg-emerald-tint border border-emerald-border text-light-on-primary-container font-label text-label-sm shrink-0">${escapeHtml(badgeText)}</span>` : ''}
      </div>`;
  }

  function renderBeranda() {
    const calc = computeTax(state.category, state.revenue, state.includeRetailPph);
    const sliderPct = ((calc.rev - 1000000) / (50000000 - 1000000)) * 100;

    return `
      <!-- Hero Bento Section (7 + 5, 1 kartu gelap sebagai titik fokus) -->
      <section class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div class="lg:col-span-7 rounded-3xl bg-light-surface-container-lowest/95 border border-light-outline-variant p-6 sm:p-8 lg:p-10 shadow-sm flex flex-col justify-between gap-8">
          <div class="flex flex-col gap-5">
            <div class="flex flex-wrap items-center gap-2">
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-tint border border-emerald-border text-light-on-primary-container font-label text-label-sm">
                <span aria-hidden="true" class="material-symbols-outlined text-[16px]">lock_open</span>
                Tanpa Login &bull; Akses Instan
              </span>
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container-low text-light-on-surface-variant font-label text-label-sm">
                Kota Bandar Lampung
              </span>
            </div>

            <h1 class="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface tracking-tight">
              Cek Izin &amp; Hitung Pajak UMKM dalam <span class="text-light-primary">Hitungan Detik.</span>
            </h1>
            <p class="font-body text-body-lg text-light-on-surface-variant max-w-xl">
              Portal layanan publik modern untuk pemilik kafe, warung makan, kos-kosan, event, dan toko di Bandar Lampung. Bebas akun, transparan, dan mudah dipahami siapa saja.
            </p>
          </div>

          <div class="flex flex-col gap-6">
            <div class="flex flex-wrap items-center gap-3">
              <a href="#kalkulator" class="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-forest-midnight text-dark-on-surface hover:bg-light-primary transition-colors duration-state-change shadow-md font-label text-label-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-brand">
                <span aria-hidden="true" class="material-symbols-outlined text-[20px] text-lime-accent">calculate</span>
                <span>Buka Kalkulator Penuh</span>
              </a>
              <a href="#checklist" class="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:border-emerald-brand hover:bg-emerald-tint/40 transition-colors duration-state-change font-label text-label-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-brand">
                <span aria-hidden="true" class="material-symbols-outlined text-[20px] text-light-primary">checklist</span>
                <span>Cek Syarat Izin</span>
              </a>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5 border-t border-light-outline-variant">
              <div>
                <p class="font-headline text-title-lg text-light-on-surface tabular-nums">12</p>
                <p class="font-body text-body-sm text-light-on-surface-variant">Modul Layanan</p>
              </div>
              <div>
                <p class="font-headline text-title-lg text-light-primary">Rp 0</p>
                <p class="font-body text-body-sm text-light-on-surface-variant">Biaya Daftar Resmi</p>
              </div>
              <div>
                <p class="font-headline text-title-lg text-light-on-surface">&lt; 2 Mnt</p>
                <p class="font-body text-body-sm text-light-on-surface-variant">Waktu Simulasi</p>
              </div>
              <div>
                <p class="font-headline text-title-lg text-light-on-surface">100%</p>
                <p class="font-body text-body-sm text-light-on-surface-variant">Tanpa Autentikasi</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Dark Focus Card: Mini Live Simulator -->
        <aside class="lg:col-span-5 dark-mesh-card rounded-3xl border border-dark-outline-variant p-6 sm:p-8 shadow-xl text-dark-on-surface flex flex-col justify-between gap-6">
          <div class="flex flex-col gap-4">
            <div class="flex items-center justify-between gap-2">
              <span class="font-label text-label-md text-lime-accent uppercase tracking-wider">Simulasi Instan</span>
              <span id="hero-rate-badge" class="px-3 py-1 rounded-full bg-dark-primary-container text-dark-on-primary-container font-label text-label-sm tabular-nums">
                ${escapeHtml(calc.cat.rateLabel)}
              </span>
            </div>

            <div class="grid grid-cols-2 gap-2" role="group" aria-label="Pilih kategori usaha cepat">
              ${DATA.taxCategories.map((c) => `
                <button type="button" data-hero-cat="${c.id}" class="hero-cat-btn px-3 py-2 rounded-2xl text-left font-label text-label-md transition-all duration-state-change border ${c.id === state.category ? 'bg-lime-accent text-on-lime border-lime-accent font-semibold' : 'bg-dark-surface-container-low/90 text-dark-on-surface border-dark-outline-variant hover:border-emerald-brand'}">
                  <span class="flex items-center gap-1.5 truncate">
                    <span aria-hidden="true" class="material-symbols-outlined text-[16px]">${c.icon}</span>
                    <span>${escapeHtml(c.shortName)}</span>
                  </span>
                </button>`).join('')}
            </div>

            <div class="rounded-2xl bg-dark-surface-container-low/90 border border-dark-outline-variant p-4 flex flex-col gap-3">
              <div class="flex items-baseline justify-between gap-2">
                <label for="hero-slider" class="font-label text-label-md text-dark-on-surface-variant">Omzet Bulanan</label>
                <span id="hero-revenue-val" class="font-headline text-title-lg text-dark-on-surface tabular-nums">${formatRp(calc.rev)}</span>
              </div>
              <input id="hero-slider" type="range" min="1000000" max="50000000" step="500000" value="${calc.rev}" style="--slider-pct:${sliderPct}%" class="fintech-slider fintech-slider-dark">
              <div class="flex justify-between font-body text-body-sm text-dark-on-surface-variant tabular-nums">
                <span>Rp 1 Jt</span>
                <span>Rp 25 Jt</span>
                <span>Rp 50 Jt</span>
              </div>
            </div>
          </div>

          <div class="flex flex-col gap-4">
            <div class="rounded-2xl bg-dark-surface-container/80 border border-dark-outline-variant p-4">
              <p class="font-label text-label-sm text-dark-on-surface-variant uppercase tracking-wide" id="hero-tax-label">${escapeHtml(calc.cat.taxType)}</p>
              <p id="hero-tax-val" class="font-display text-[32px] leading-tight font-extrabold text-lime-accent mt-1 tabular-nums">${formatRp(calc.monthlyTax)}<span class="text-body-md font-normal text-dark-on-surface-variant"> / bln</span></p>
              <p id="hero-tax-year" class="font-body text-body-sm text-dark-on-surface-variant mt-1 tabular-nums">Setara ${formatRp(calc.yearlyTax)} / tahun</p>
            </div>

            <a href="#daftar-kilat" class="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-lime-accent text-on-lime hover:bg-emerald-brand transition-colors font-label text-label-lg shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-white">
              <span aria-hidden="true" class="material-symbols-outlined text-[20px]">qr_code_2</span>
              <span>Daftar Kilat &amp; Coba QRIS</span>
            </a>
          </div>
        </aside>
      </section>

      <!-- Bento Grid Akses Cepat Semua Fitur -->
      <section class="flex flex-col gap-5">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span class="font-label text-label-md text-light-primary uppercase tracking-wider">Jelajahi Fitur</span>
            <h2 class="font-headline text-headline-md text-light-on-surface mt-0.5">Semua Kebutuhan Pajak &amp; Izin UMKM dalam Satu Portal</h2>
          </div>
          <a href="#panduan" class="inline-flex items-center gap-1 font-label text-label-md text-light-primary hover:underline">
            <span>Lihat Panduan 4 Langkah</span>
            <span aria-hidden="true" class="material-symbols-outlined text-[18px]">arrow_forward</span>
          </a>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-12 gap-5">
          <!-- Kalkulator 7 col -->
          <a href="#kalkulator" class="group md:col-span-7 rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-6 sm:p-7 shadow-sm hover:border-emerald-brand hover:shadow-md transition-all duration-state-change flex flex-col justify-between gap-6">
            <div class="flex items-start justify-between gap-4">
              <div class="w-12 h-12 rounded-2xl bg-emerald-tint border border-emerald-border text-light-primary flex items-center justify-center">
                <span aria-hidden="true" class="material-symbols-outlined text-[26px]">calculate</span>
              </div>
              <span class="px-3 py-1 rounded-full bg-light-surface-container-low font-label text-label-sm text-light-on-surface-variant group-hover:bg-emerald-tint group-hover:text-light-on-primary-container transition-colors">Fintech Simulator</span>
            </div>
            <div>
              <h3 class="font-headline text-headline-sm text-light-on-surface">Kalkulator Simulasi Pajak (PBJT)</h3>
              <p class="font-body text-body-md text-light-on-surface-variant mt-1.5 max-w-lg">Pilih kategori Kuliner, Kos-kosan, Event, atau Retail, geser omzet bulanan, dan lihat porsi alokasi PAD secara real-time.</p>
            </div>
            <div class="flex items-center justify-between pt-3 border-t border-light-outline-variant">
              <span class="font-label text-label-lg text-light-primary">Buka Kalkulator</span>
              <span aria-hidden="true" class="material-symbols-outlined text-light-primary group-hover:translate-x-1 transition-transform">arrow_forward</span>
            </div>
          </a>

          <!-- Checklist 5 col -->
          <a href="#checklist" class="group md:col-span-5 rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-6 sm:p-7 shadow-sm hover:border-emerald-brand hover:shadow-md transition-all duration-state-change flex flex-col justify-between gap-6">
            <div class="flex items-start justify-between gap-4">
              <div class="w-12 h-12 rounded-2xl bg-emerald-tint border border-emerald-border text-light-primary flex items-center justify-center">
                <span aria-hidden="true" class="material-symbols-outlined text-[26px]">checklist</span>
              </div>
              <span class="px-3 py-1 rounded-full bg-light-surface-container-low font-label text-label-sm text-light-on-surface-variant tabular-nums">Progress 0→100%</span>
            </div>
            <div>
              <h3 class="font-headline text-headline-sm text-light-on-surface">Checklist Syarat Izin</h3>
              <p class="font-body text-body-md text-light-on-surface-variant mt-1.5">Centang dokumen yang berubah otomatis sesuai jenis usahamu dengan cincin progres interaktif.</p>
            </div>
            <div class="flex items-center justify-between pt-3 border-t border-light-outline-variant">
              <span class="font-label text-label-lg text-light-primary">Mulai Centang</span>
              <span aria-hidden="true" class="material-symbols-outlined text-light-primary group-hover:translate-x-1 transition-transform">arrow_forward</span>
            </div>
          </a>

          <!-- Alokasi 4 col -->
          <a href="#alokasi" class="group md:col-span-4 rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-6 shadow-sm hover:border-emerald-brand hover:shadow-md transition-all duration-state-change flex flex-col justify-between gap-5">
            <div class="w-11 h-11 rounded-2xl bg-emerald-tint border border-emerald-border text-light-primary flex items-center justify-center">
              <span aria-hidden="true" class="material-symbols-outlined text-[24px]">donut_large</span>
            </div>
            <div>
              <h3 class="font-headline text-title-lg text-light-on-surface">Alokasi &amp; Dampak Pajak</h3>
              <p class="font-body text-body-md text-light-on-surface-variant mt-1">Lihat ke mana uang pajak daerah kembali: jalan, taman, sentra UMKM, dan lampu jalan.</p>
            </div>
            <span class="inline-flex items-center gap-1 font-label text-label-md text-light-primary">Lihat Grafik <span aria-hidden="true" class="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform">arrow_forward</span></span>
          </a>

          <!-- Daftar Kilat & QRIS 4 col -->
          <a href="#qris" class="group md:col-span-4 rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-6 shadow-sm hover:border-emerald-brand hover:shadow-md transition-all duration-state-change flex flex-col justify-between gap-5">
            <div class="w-11 h-11 rounded-2xl bg-emerald-tint border border-emerald-border text-light-primary flex items-center justify-center">
              <span aria-hidden="true" class="material-symbols-outlined text-[24px]">qr_code_2</span>
            </div>
            <div>
              <h3 class="font-headline text-title-lg text-light-on-surface">Simulasi QRIS &amp; E-Receipt</h3>
              <p class="font-body text-body-md text-light-on-surface-variant mt-1">Uji alur bayar non-tunai tanpa login dan unduh bukti setor digital berbentuk PNG.</p>
            </div>
            <span class="inline-flex items-center gap-1 font-label text-label-md text-light-primary">Coba QRIS <span aria-hidden="true" class="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform">arrow_forward</span></span>
          </a>

          <!-- Edukasi & FAQ 4 col -->
          <a href="#edukasi" class="group md:col-span-4 rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-6 shadow-sm hover:border-emerald-brand hover:shadow-md transition-all duration-state-change flex flex-col justify-between gap-5">
            <div class="w-11 h-11 rounded-2xl bg-emerald-tint border border-emerald-border text-light-primary flex items-center justify-center">
              <span aria-hidden="true" class="material-symbols-outlined text-[24px]">menu_book</span>
            </div>
            <div>
              <h3 class="font-headline text-title-lg text-light-on-surface">Edukasi Pajak &amp; FAQ</h3>
              <p class="font-body text-body-md text-light-on-surface-variant mt-1">Artikel ringan bergaya majalah tentang PBJT, NIB gratis, dan tanya-jawab cepat.</p>
            </div>
            <span class="inline-flex items-center gap-1 font-label text-label-md text-light-primary">Baca Artikel <span aria-hidden="true" class="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform">arrow_forward</span></span>
          </a>

          <!-- Statistik PAD 6 col -->
          <a href="#statistik-pad" class="group md:col-span-6 rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-6 shadow-sm hover:border-emerald-brand hover:shadow-md transition-all duration-state-change flex items-center justify-between gap-4">
            <div class="flex items-start gap-4">
              <div class="w-11 h-11 rounded-2xl bg-emerald-tint border border-emerald-border text-light-primary flex items-center justify-center shrink-0">
                <span aria-hidden="true" class="material-symbols-outlined text-[24px]">bar_chart</span>
              </div>
              <div>
                <h3 class="font-headline text-title-lg text-light-on-surface">Dashboard Transparansi PAD</h3>
                <p class="font-body text-body-md text-light-on-surface-variant mt-0.5">Pantau tren PAD bulanan dan kontribusi tiap sektor usaha secara terbuka.</p>
              </div>
            </div>
            <span aria-hidden="true" class="material-symbols-outlined text-light-primary group-hover:translate-x-1 transition-transform shrink-0">arrow_forward</span>
          </a>

          <!-- Direktori Tarif & Kontak 6 col -->
          <a href="#direktori-tarif" class="group md:col-span-6 rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-6 shadow-sm hover:border-emerald-brand hover:shadow-md transition-all duration-state-change flex items-center justify-between gap-4">
            <div class="flex items-start gap-4">
              <div class="w-11 h-11 rounded-2xl bg-emerald-tint border border-emerald-border text-light-primary flex items-center justify-center shrink-0">
                <span aria-hidden="true" class="material-symbols-outlined text-[24px]">gavel</span>
              </div>
              <div>
                <h3 class="font-headline text-title-lg text-light-on-surface">Direktori Tarif &amp; Regulasi Perda</h3>
                <p class="font-body text-body-md text-light-on-surface-variant mt-0.5">Cari tarif resmi PBJT dan pajak daerah lainnya dengan filter cepat.</p>
              </div>
            </div>
            <span aria-hidden="true" class="material-symbols-outlined text-light-primary group-hover:translate-x-1 transition-transform shrink-0">arrow_forward</span>
          </a>
        </div>
      </section>
    `;
  }

  function renderKalkulator() {
    const calc = computeTax(state.category, state.revenue, state.includeRetailPph);
    const sliderPct = ((calc.rev - 1000000) / (50000000 - 1000000)) * 100;
    const presets = [5000000, 10000000, 15000000, 25000000, 50000000];

    return `
      ${renderPageHeader(
        'Kalkulator PBJT',
        'Simulasi Pajak Daerah Real-Time',
        'Pilih kategori usaha, geser omzet bulanan dari Rp 1 Juta hingga Rp 50 Juta, dan lihat estimasi pajak beserta alokasinya untuk Kota Bandar Lampung.',
        'Tanpa Login • Real-Time'
      )}

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <!-- Left Input Panel (7 col) -->
        <section class="lg:col-span-7 flex flex-col gap-5">
          <div class="rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-6 shadow-sm flex flex-col gap-5">
            <div>
              <h2 class="font-headline text-title-lg text-light-on-surface">1. Pilih Kategori Usaha</h2>
              <p class="font-body text-body-sm text-light-on-surface-variant mt-0.5">Tarif otomatis menyesuaikan objek pajak daerah Kota Bandar Lampung.</p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Kategori usaha">
              ${DATA.taxCategories.map((c) => {
                const active = c.id === state.category;
                return `
                  <button type="button" data-calc-cat="${c.id}" aria-pressed="${active}" class="calc-cat-card text-left rounded-2xl p-4 transition-all duration-state-change flex items-center gap-3.5 border-2 ${active ? 'border-emerald-brand bg-emerald-tint/65 shadow-xs' : 'border-light-outline-variant bg-light-surface-container-lowest hover:border-emerald-border hover:bg-light-surface-container-low/40'}">
                    <span class="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${active ? 'bg-light-surface-container-lowest text-light-primary border-emerald-border' : 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant'}">
                      <span aria-hidden="true" class="material-symbols-outlined">${c.icon}</span>
                    </span>
                    <div class="flex-1 min-w-0">
                      <div class="flex items-center justify-between gap-2">
                        <span class="font-headline text-title-md text-light-on-surface truncate">${escapeHtml(c.name)}</span>
                        <span class="px-2 py-0.5 rounded-full font-label text-label-sm tabular-nums shrink-0 ${active ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container-low text-light-on-surface-variant'}">${escapeHtml(c.rateLabel)}</span>
                      </div>
                      <p class="font-body text-body-sm text-light-on-surface-variant truncate mt-0.5">${escapeHtml(c.desc)}</p>
                    </div>
                  </button>`;
              }).join('')}
            </div>

            <!-- Retail Optional Toggle -->
            <div id="retail-pph-box" ${calc.cat.id === 'retail' ? '' : 'hidden'} class="rounded-2xl bg-emerald-tint/60 border border-emerald-border p-4 flex items-center justify-between gap-4">
              <div>
                <p class="font-label text-label-lg text-light-on-primary-container">Simulasikan Opsi PPh Final UMKM 0,5% (Pajak Pusat)</p>
                <p class="font-body text-body-sm text-light-on-surface-variant mt-0.5">Retail tidak kena PBJT daerah, namun Anda bisa mengaktifkan opsi ini sebagai gambaran bila omzet &gt; Rp 500 Juta/tahun.</p>
              </div>
              <label class="relative inline-flex items-center cursor-pointer shrink-0">
                <input type="checkbox" id="retail-pph-toggle" class="sr-only peer" ${state.includeRetailPph ? 'checked' : ''}>
                <span class="w-12 h-7 bg-light-surface-container-high peer-focus:ring-2 peer-focus:ring-emerald-brand rounded-full peer peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-1 after:left-1 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-light-primary"></span>
              </label>
            </div>
          </div>

          <div class="rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-6 shadow-sm flex flex-col gap-5">
            <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 class="font-headline text-title-lg text-light-on-surface">2. Atur Omzet Bulanan</h2>
                <p class="font-body text-body-sm text-light-on-surface-variant mt-0.5">Geser slider atau pilih angka cepat di bawah.</p>
              </div>
              <div class="px-4 py-2 rounded-2xl bg-emerald-tint border border-emerald-border text-light-primary font-headline text-headline-sm tabular-nums self-start sm:self-auto" id="calc-revenue-display">
                ${formatRp(calc.rev)}
              </div>
            </div>

            <div class="pt-1">
              <label for="calc-slider" class="sr-only">Omzet bulanan</label>
              <input id="calc-slider" type="range" min="1000000" max="50000000" step="500000" value="${calc.rev}" style="--slider-pct:${sliderPct}%" class="fintech-slider">
              <div class="flex justify-between mt-2 font-label text-label-sm text-light-on-surface-variant tabular-nums">
                <span>Rp 1 Juta</span>
                <span>Rp 25 Juta</span>
                <span>Rp 50 Juta</span>
              </div>
            </div>

            <div class="flex flex-wrap gap-2">
              ${presets.map((p) => `
                <button type="button" data-calc-preset="${p}" class="calc-preset-btn px-3.5 py-1.5 rounded-full font-label text-label-md tabular-nums border transition-colors ${p === calc.rev ? 'bg-forest-midnight text-dark-on-surface border-forest-midnight' : 'bg-light-surface text-light-on-surface-variant border-light-outline-variant hover:border-emerald-brand hover:text-light-primary'}">
                  ${formatCompactRp(p)}
                </button>`).join('')}
            </div>

            <div class="rounded-2xl bg-light-surface-container-low/70 border border-light-outline-variant p-4 flex items-start gap-3">
              <span aria-hidden="true" class="material-symbols-outlined text-light-primary shrink-0 mt-0.5">info</span>
              <div>
                <p class="font-label text-label-md text-light-on-surface" id="calc-basis-note">${escapeHtml(calc.cat.taxType)} &bull; ${escapeHtml(calc.cat.basis)}</p>
                <p class="font-body text-body-sm text-light-on-surface-variant mt-1" id="calc-cat-note">${escapeHtml(calc.cat.note)}</p>
              </div>
            </div>
          </div>

          <!-- Inline Allocation Breakdown Chart -->
          <div class="rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-6 shadow-sm flex flex-col gap-5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 class="font-headline text-title-lg text-light-on-surface">Dampak &amp; Alokasi Pajak Daerah</h2>
                <p class="font-body text-body-sm text-light-on-surface-variant">Ilustrasi kembalinya estimasi pajak bulanan Anda untuk fasilitas kota.</p>
              </div>
              <a href="#alokasi" class="font-label text-label-md text-light-primary hover:underline inline-flex items-center gap-1">
                <span>Detail Lengkap</span>
                <span aria-hidden="true" class="material-symbols-outlined text-[18px]">arrow_forward</span>
              </a>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div class="md:col-span-5" id="calc-donut-wrap">
                ${buildDonutSvg(calc.monthlyTax, 210, false)}
              </div>
              <div class="md:col-span-7 flex flex-col gap-3" id="calc-alloc-bars">
                ${DATA.allocations.map((a) => {
                  const val = Math.round(calc.monthlyTax * (a.pct / 100));
                  return `
                    <div class="flex flex-col gap-1.5">
                      <div class="flex items-center justify-between gap-2 text-body-md">
                        <span class="inline-flex items-center gap-2 font-label text-label-md text-light-on-surface">
                          <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${a.color}"></span>
                          ${escapeHtml(a.label)}
                        </span>
                        <span class="font-label text-label-md text-light-primary tabular-nums">${formatRp(val)} <span class="text-light-on-surface-variant font-normal">(${a.pct}%)</span></span>
                      </div>
                      <div class="w-full h-2.5 rounded-full bg-light-surface-container-low overflow-hidden">
                        <div class="h-full rounded-full transition-all duration-300" style="width:${a.pct}%; background:${a.color}"></div>
                      </div>
                    </div>`;
                }).join('')}
              </div>
            </div>
          </div>
        </section>

        <!-- Right Dark Result Card (5 col) -->
        <aside class="lg:col-span-5 lg:sticky lg:top-24 dark-mesh-card rounded-3xl border border-dark-outline-variant p-6 sm:p-8 shadow-xl text-dark-on-surface flex flex-col gap-6">
          <div class="flex items-center justify-between gap-3">
            <span class="font-label text-label-md text-lime-accent uppercase tracking-wider">Hasil Estimasi</span>
            <span id="calc-result-badge" class="px-3 py-1 rounded-full bg-dark-primary-container text-dark-on-primary-container font-label text-label-sm tabular-nums">
              ${calc.isPphMode ? 'PPh 0,5%' : escapeHtml(calc.cat.rateLabel)}
            </span>
          </div>

          <div>
            <p class="font-body text-body-md text-dark-on-surface-variant" id="calc-result-subtitle">
              ${calc.isPphMode ? 'Estimasi PPh Final UMKM (Pusat)' : escapeHtml(calc.cat.taxType)}
            </p>
            <p id="calc-monthly-tax" class="font-display text-[38px] sm:text-[42px] leading-tight font-extrabold text-lime-accent mt-1 tabular-nums">
              ${formatRp(calc.monthlyTax)}
            </p>
            <p class="font-body text-body-sm text-dark-on-surface-variant mt-1">per bulan (estimasi simulasi)</p>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="rounded-2xl bg-dark-surface-container-low/90 border border-dark-outline-variant p-4">
              <p class="font-label text-label-sm text-dark-on-surface-variant">Estimasi / Tahun</p>
              <p id="calc-yearly-tax" class="font-headline text-title-lg text-dark-on-surface mt-1 tabular-nums">${formatRp(calc.yearlyTax)}</p>
            </div>
            <div class="rounded-2xl bg-dark-surface-container-low/90 border border-dark-outline-variant p-4">
              <p class="font-label text-label-sm text-dark-on-surface-variant">Omzet Bersih*</p>
              <p id="calc-net-rev" class="font-headline text-title-lg text-dark-on-surface mt-1 tabular-nums">${formatRp(calc.netRevenue)}</p>
            </div>
          </div>

          <div class="rounded-2xl bg-dark-surface-container/70 border border-dark-outline-variant p-4 flex flex-col gap-2 text-body-sm">
            <div class="flex justify-between gap-2">
              <span class="text-dark-on-surface-variant">Kategori Usaha</span>
              <span id="calc-summary-cat" class="font-label text-dark-on-surface text-right">${escapeHtml(calc.cat.name)}</span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-dark-on-surface-variant">Tarif Simulasi</span>
              <span id="calc-summary-rate" class="font-mono text-lime-accent tabular-nums">${(calc.effectiveRate * 100).toLocaleString('id-ID')}%</span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-dark-on-surface-variant">Status Pembayaran</span>
              <span class="font-label text-dark-on-surface">Non-Tunai (QRIS)</span>
            </div>
          </div>

          <div class="flex flex-col gap-2.5">
            <button type="button" id="calc-to-register-btn" class="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-lime-accent text-on-lime hover:bg-emerald-brand transition-colors font-label text-label-lg shadow-sm">
              <span aria-hidden="true" class="material-symbols-outlined text-[20px]">bolt</span>
              <span>Lanjut Daftar Kilat &amp; QRIS</span>
            </button>
            <button type="button" id="calc-to-checklist-btn" class="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-dark-surface-container-low text-dark-on-surface border border-dark-outline-variant hover:border-emerald-brand transition-colors font-label text-label-lg">
              <span aria-hidden="true" class="material-symbols-outlined text-[20px] text-lime-accent">checklist</span>
              <span>Cek Syarat Izin Kategori Ini</span>
            </button>
          </div>
          <p class="font-body text-[11px] leading-relaxed text-dark-on-surface-variant">
            *Angka ini merupakan simulasi edukasi. Pada PBJT, pajak konsumsi umumnya dibebankan ke pembeli melalui struk transaksi.
          </p>
        </aside>
      </div>
    `;
  }

  function renderAlokasi() {
    const calc = computeTax(state.category, state.revenue, state.includeRetailPph);
    const sliderPct = ((calc.rev - 1000000) / (50000000 - 1000000)) * 100;

    return `
      ${renderPageHeader(
        'Transparansi Alokasi',
        'Rincian & Dampak Pajak Daerah',
        'Visualisasi ilustratif bagaimana setiap rupiah pajak daerah berkontribusi terhadap fasilitas publik di Kota Bandar Lampung.',
        'Ilustrasi Edukasi'
      )}

      <!-- Quick sync bar -->
      <div class="rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-5">
        <div class="flex flex-wrap items-center gap-2">
          ${DATA.taxCategories.map((c) => `
            <button type="button" data-alloc-cat="${c.id}" class="alloc-cat-btn px-3.5 py-2 rounded-full font-label text-label-md border transition-colors ${c.id === state.category ? 'bg-forest-midnight text-dark-on-surface border-forest-midnight' : 'bg-light-surface text-light-on-surface-variant border-light-outline-variant hover:border-emerald-brand'}">
              ${escapeHtml(c.shortName)} (${escapeHtml(c.rateLabel)})
            </button>`).join('')}
        </div>
        <div class="flex flex-col sm:flex-row sm:items-center gap-3 min-w-[260px]">
          <div class="flex-1">
            <label for="alloc-slider" class="sr-only">Sesuaikan omzet bulanan</label>
            <input id="alloc-slider" type="range" min="1000000" max="50000000" step="500000" value="${calc.rev}" style="--slider-pct:${sliderPct}%" class="fintech-slider">
          </div>
          <span class="px-3 py-1.5 rounded-full bg-emerald-tint border border-emerald-border font-mono text-label-md text-light-primary tabular-nums whitespace-nowrap self-start sm:self-auto" id="alloc-rev-pill">${formatCompactRp(calc.rev)}</span>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div class="lg:col-span-5 dark-mesh-card rounded-3xl border border-dark-outline-variant p-6 sm:p-8 shadow-xl text-dark-on-surface flex flex-col items-center gap-6">
          <div class="w-full flex items-center justify-between">
            <span class="font-label text-label-md text-lime-accent uppercase tracking-wider">Proporsi APBD Daerah</span>
            <span class="px-3 py-1 rounded-full bg-dark-primary-container text-dark-on-primary-container font-label text-label-sm tabular-nums">100%</span>
          </div>
          <div id="alloc-donut-wrap" class="w-full">${buildDonutSvg(calc.monthlyTax, 230, true)}</div>
          <div class="w-full grid grid-cols-2 gap-3">
            ${DATA.allocations.map((a) => `
              <div class="rounded-2xl bg-dark-surface-container-low/80 border border-dark-outline-variant p-3">
                <div class="flex items-center gap-2">
                  <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${a.darkColor}"></span>
                  <span class="font-label text-label-sm text-dark-on-surface truncate">${escapeHtml(a.shortLabel)}</span>
                </div>
                <p class="font-headline text-title-md text-lime-accent mt-1 tabular-nums">${a.pct}%</p>
              </div>`).join('')}
          </div>
        </div>

        <div class="lg:col-span-7 flex flex-col gap-5">
          <!-- Impact Table -->
          <div class="bg-light-surface-container-lowest rounded-3xl border border-light-outline-variant shadow-sm overflow-hidden">
            <div class="px-6 py-4 border-b border-light-outline-variant flex items-center justify-between">
              <h2 class="font-headline text-title-lg text-light-on-surface">Tabel Pos Pembangunan</h2>
              <span class="font-label text-label-sm text-light-on-surface-variant" id="alloc-table-cat">${escapeHtml(calc.cat.name)}</span>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse">
                <thead class="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    <th class="px-5 py-3.5 font-label text-label-md text-light-on-surface" scope="col">Pos Pembangunan</th>
                    <th class="px-5 py-3.5 font-label text-label-md text-light-on-surface text-right" scope="col">Porsi</th>
                    <th class="px-5 py-3.5 font-label text-label-md text-light-on-surface text-right" scope="col">Nilai / Bln</th>
                    <th class="px-5 py-3.5 font-label text-label-md text-light-on-surface text-right" scope="col">Nilai / Thn</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-light-outline-variant" id="alloc-table-body">
                  ${buildAllocTableRows(calc.monthlyTax)}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Impact Equivalent Cards -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4" id="alloc-impact-cards">
            ${buildImpactCards(calc.yearlyTax)}
          </div>
        </div>
      </div>
    `;
  }

  function buildAllocTableRows(monthlyTax) {
    return DATA.allocations.map((a) => {
      const mVal = Math.round(monthlyTax * (a.pct / 100));
      const yVal = mVal * 12;
      return `
        <tr class="hover:bg-light-surface-container-low/60 transition-colors">
          <td class="px-5 py-3.5">
            <div class="flex items-center gap-2.5">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${a.color}"></span>
              <span class="font-body text-body-md font-medium text-light-on-surface">${escapeHtml(a.label)}</span>
            </div>
          </td>
          <td class="px-5 py-3.5 text-right tabular-nums font-body text-body-md text-light-on-surface-variant">${a.pct}%</td>
          <td class="px-5 py-3.5 text-right tabular-nums font-label text-label-lg text-light-primary">${formatRp(mVal)}</td>
          <td class="px-5 py-3.5 text-right tabular-nums font-body text-body-md text-light-on-surface">${formatRp(yVal)}</td>
        </tr>`;
    }).join('');
  }

  function buildImpactCards(yearlyTax) {
    return DATA.allocations.map((a) => {
      const yShare = yearlyTax * (a.pct / 100);
      const eq = Math.floor(yShare / a.unitValue);
      return `
        <div class="rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-5 shadow-xs flex flex-col gap-3">
          <div class="flex items-center justify-between gap-2">
            <span class="w-10 h-10 rounded-2xl bg-emerald-tint border border-emerald-border text-light-primary flex items-center justify-center">
              <span aria-hidden="true" class="material-symbols-outlined text-[22px]">${a.icon}</span>
            </span>
            <span class="px-2.5 py-0.5 rounded-full bg-light-surface-container-low font-label text-label-sm text-light-on-surface-variant tabular-nums">Setara / Thn</span>
          </div>
          <div>
            <p class="font-headline text-headline-sm text-light-primary tabular-nums">${eq > 0 ? eq.toLocaleString('id-ID') : '< 1'} <span class="text-body-sm font-normal text-light-on-surface-variant">${escapeHtml(a.unitLabel)}</span></p>
            <p class="font-body text-body-sm text-light-on-surface-variant mt-1">${escapeHtml(a.desc)}</p>
          </div>
        </div>`;
    }).join('');
  }

  function renderChecklist() {
    const catId = state.checklistCategory || state.category || 'kuliner';
    const cat = getCategory(catId);
    const items = DATA.checklists[catId] || DATA.checklists.kuliner;
    const checkedCount = items.filter((i) => !!state.checkedItems[i.id]).length;
    const pct = items.length ? Math.round((checkedCount / items.length) * 100) : 0;
    const radius = 64;
    const circ = 2 * Math.PI * radius;
    const dashOffset = circ * (1 - pct / 100);

    let statusText = 'Mulai Persiapan';
    let statusBadgeClass = 'bg-dark-surface-container-low text-dark-on-surface-variant';
    if (pct === 100) {
      statusText = 'Dokumen Lengkap!';
      statusBadgeClass = 'bg-lime-accent text-on-lime';
    } else if (pct >= 50) {
      statusText = 'Hampir Siap';
      statusBadgeClass = 'bg-dark-primary-container text-dark-on-primary-container';
    }

    return `
      ${renderPageHeader(
        'Checklist Syarat Izin',
        'Cek Kelengkapan Dokumen Usaha',
        'Pilih jenis usahamu lalu centang dokumen yang sudah tersedia. Progres tersimpan otomatis di perangkatmu tanpa login.',
        'Tersimpan Otomatis'
      )}

      <!-- Category tabs -->
      <div class="flex flex-wrap gap-2" role="tablist" aria-label="Pilih kategori usaha untuk checklist">
        ${DATA.taxCategories.map((c) => {
          const active = c.id === catId;
          const catItems = DATA.checklists[c.id] || [];
          const done = catItems.filter((i) => !!state.checkedItems[i.id]).length;
          return `
            <button type="button" role="tab" aria-selected="${active}" data-chk-cat="${c.id}" class="chk-cat-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-full font-label text-label-lg border transition-all ${active ? 'bg-forest-midnight text-dark-on-surface border-forest-midnight shadow-sm' : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:border-emerald-brand hover:text-light-primary'}">
              <span aria-hidden="true" class="material-symbols-outlined text-[18px] ${active ? 'text-lime-accent' : 'text-light-primary'}">${c.icon}</span>
              <span>${escapeHtml(c.name)}</span>
              <span class="px-2 py-0.5 rounded-full text-label-sm tabular-nums ${active ? 'bg-dark-surface-container text-lime-accent' : 'bg-light-surface-container-low text-light-on-surface-variant'}">${done}/${catItems.length}</span>
            </button>`;
        }).join('')}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <!-- Progress Ring Card (Dark Focus Card) -->
        <aside class="lg:col-span-4 lg:sticky lg:top-24 dark-mesh-card rounded-3xl border border-dark-outline-variant p-6 sm:p-7 shadow-xl text-dark-on-surface flex flex-col items-center gap-5">
          <div class="w-full flex items-center justify-between gap-2">
            <span class="font-label text-label-md text-lime-accent uppercase tracking-wider">Kesiapan Berkas</span>
            <span id="chk-status-badge" class="px-3 py-1 rounded-full font-label text-label-sm ${statusBadgeClass}">${statusText}</span>
          </div>

          <div class="relative w-40 h-40 flex items-center justify-center">
            <svg viewBox="0 0 160 160" class="w-full h-full" role="img" aria-label="Progres kelengkapan dokumen ${pct}%">
              <circle cx="80" cy="80" r="${radius}" fill="transparent" stroke="#1E3F39" stroke-width="14" />
              <circle id="chk-ring-circle" class="progress-ring-circle" cx="80" cy="80" r="${radius}" fill="transparent" stroke="${pct === 100 ? '#BEF264' : '#10B981'}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${dashOffset}" />
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span id="chk-pct-text" class="font-display text-[34px] leading-none font-extrabold text-dark-on-surface tabular-nums">${pct}%</span>
              <span id="chk-count-text" class="font-body text-body-sm text-dark-on-surface-variant mt-1 tabular-nums">${checkedCount} dari ${items.length} siap</span>
            </div>
          </div>

          <div class="w-full">
            <div class="flex justify-between font-label text-label-sm text-dark-on-surface-variant mb-1.5">
              <span>${escapeHtml(cat.name)}</span>
              <span id="chk-bar-label" class="tabular-nums">${pct}%</span>
            </div>
            <div class="w-full h-2.5 rounded-full bg-dark-surface-container-low overflow-hidden">
              <div id="chk-progress-bar" class="h-full rounded-full transition-all duration-300 ${pct === 100 ? 'bg-lime-accent' : 'bg-emerald-brand'}" style="width:${pct}%"></div>
            </div>
          </div>

          <div class="w-full flex flex-col gap-2">
            <a href="#daftar-kilat" class="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-lime-accent text-on-lime hover:bg-emerald-brand transition-colors font-label text-label-lg">
              <span aria-hidden="true" class="material-symbols-outlined text-[20px]">bolt</span>
              <span>Lanjut Daftar Kilat</span>
            </a>
            <button type="button" id="chk-copy-btn" class="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-dark-surface-container-low text-dark-on-surface border border-dark-outline-variant hover:border-emerald-brand transition-colors font-label text-label-md">
              <span aria-hidden="true" class="material-symbols-outlined text-[18px]">content_copy</span>
              <span>Salin Daftar Dokumen</span>
            </button>
          </div>
        </aside>

        <!-- Dynamic Checklist Items -->
        <section class="lg:col-span-8 flex flex-col gap-4">
          <div class="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant px-5 py-3.5 shadow-xs">
            <p class="font-body text-body-md text-light-on-surface-variant">Kategori aktif: <strong class="text-light-on-surface">${escapeHtml(cat.name)}</strong></p>
            <div class="flex items-center gap-2">
              <button type="button" id="chk-check-all" class="px-3.5 py-1.5 rounded-full bg-emerald-tint text-light-primary border border-emerald-border font-label text-label-sm hover:bg-light-primary hover:text-light-on-primary transition-colors">Centang Semua</button>
              <button type="button" id="chk-reset-btn" class="px-3.5 py-1.5 rounded-full bg-light-surface text-light-on-surface-variant border border-light-outline-variant font-label text-label-sm hover:border-light-outline transition-colors">Reset</button>
            </div>
          </div>

          <div class="flex flex-col gap-3">
            ${items.map((item, idx) => {
              const checked = !!state.checkedItems[item.id];
              return `
                <label class="chk-row rounded-3xl bg-light-surface-container-lowest border p-5 cursor-pointer transition-all duration-state-change flex items-start gap-4 shadow-xs ${checked ? 'border-emerald-brand bg-emerald-tint/35' : 'border-light-outline-variant hover:border-emerald-brand'}">
                  <input type="checkbox" data-chk-id="${item.id}" class="chk-item mt-1 w-5 h-5 rounded-md border-light-outline text-emerald-brand focus:ring-emerald-brand cursor-pointer" ${checked ? 'checked' : ''}>
                  <div class="flex-1 min-w-0">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <p class="font-headline text-title-md text-light-on-surface ${checked ? 'line-through decoration-emerald-brand/70 text-light-on-surface-variant' : ''}">${idx + 1}. ${escapeHtml(item.title)}</p>
                      <div class="flex items-center gap-1.5 shrink-0">
                        <span class="px-2.5 py-0.5 rounded-full font-label text-label-sm ${item.required ? 'bg-light-surface-container-low text-light-on-surface-variant' : 'bg-amber-glow/40 text-light-on-surface'}">${item.required ? 'Wajib' : 'Opsional'}</span>
                        <span class="px-2.5 py-0.5 rounded-full bg-emerald-tint text-light-on-primary-container font-label text-label-sm tabular-nums">${escapeHtml(item.time)}</span>
                      </div>
                    </div>
                    <p class="font-body text-body-sm text-light-on-surface-variant mt-1">${escapeHtml(item.desc)}</p>
                  </div>
                </label>`;
            }).join('')}
          </div>
        </section>
      </div>
    `;
  }

  function renderPanduan() {
    const active = DATA.journeySteps.find((s) => s.step === state.activeStep) || DATA.journeySteps[0];

    return `
      ${renderPageHeader(
        'Panduan 4 Langkah',
        'Alur Resmi Izin & Pajak Usaha',
        'Ikuti empat langkah ringkas dari persiapan KTP, penerbitan NIB gratis di OSS, pendaftaran NPWPD, hingga bayar via QRIS.',
        '100% Transparan'
      )}

      <!-- Timeline Steps -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        ${DATA.journeySteps.map((s) => {
          const isCurrent = s.step === active.step;
          return `
            <button type="button" data-step-btn="${s.step}" class="step-btn text-left rounded-3xl p-5 border-2 transition-all duration-state-change flex flex-col justify-between gap-4 ${isCurrent ? 'bg-forest-midnight border-forest-midnight text-dark-on-surface shadow-lg' : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface hover:border-emerald-brand shadow-xs'}">
              <div class="flex items-center justify-between gap-2">
                <span class="w-10 h-10 rounded-2xl flex items-center justify-center font-headline text-title-md font-extrabold tabular-nums ${isCurrent ? 'bg-lime-accent text-on-lime' : 'bg-emerald-tint text-light-primary border border-emerald-border'}">
                  0${s.step}
                </span>
                <span class="px-2.5 py-1 rounded-full font-label text-label-sm ${isCurrent ? 'bg-dark-primary-container text-dark-on-primary-container' : 'bg-emerald-tint text-light-on-primary-container'}">
                  ${escapeHtml(s.fee)}
                </span>
              </div>
              <div>
                <h2 class="font-headline text-title-lg ${isCurrent ? 'text-dark-on-surface' : 'text-light-on-surface'}">${escapeHtml(s.title)}</h2>
                <p class="font-body text-body-sm mt-1 ${isCurrent ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'}">${escapeHtml(s.summary)}</p>
              </div>
              <div class="flex items-center justify-between pt-3 border-t ${isCurrent ? 'border-dark-outline-variant' : 'border-light-outline-variant'} text-label-sm font-label">
                <span class="${isCurrent ? 'text-lime-accent' : 'text-light-primary'} tabular-nums">${escapeHtml(s.duration)}</span>
                <span aria-hidden="true" class="material-symbols-outlined text-[18px] ${isCurrent ? 'text-lime-accent' : 'text-light-primary'}">${s.icon}</span>
              </div>
            </button>`;
        }).join('')}
      </div>

      <!-- Active Step Detail Card -->
      <section class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div class="lg:col-span-8 rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-6 sm:p-8 shadow-sm flex flex-col justify-between gap-6">
          <div>
            <div class="flex flex-wrap items-center gap-2 mb-3">
              <span class="px-3 py-1 rounded-full bg-forest-midnight text-lime-accent font-label text-label-sm">Langkah 0${active.step} dari 04</span>
              <span class="px-3 py-1 rounded-full bg-emerald-tint text-light-on-primary-container font-label text-label-sm tabular-nums">${escapeHtml(active.duration)}</span>
              <span class="px-3 py-1 rounded-full bg-light-surface-container-low text-light-on-surface font-label text-label-sm">${escapeHtml(active.fee)}</span>
            </div>
            <h3 class="font-headline text-headline-md text-light-on-surface">${escapeHtml(active.title)}</h3>
            <p class="font-body text-body-lg text-light-on-surface-variant mt-2">${escapeHtml(active.summary)}</p>

            <ul class="mt-5 flex flex-col gap-3">
              ${active.details.map((d) => `
                <li class="flex items-start gap-3">
                  <span aria-hidden="true" class="material-symbols-outlined text-light-primary shrink-0 mt-0.5">check_circle</span>
                  <span class="font-body text-body-md text-light-on-surface">${escapeHtml(d)}</span>
                </li>`).join('')}
            </ul>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-light-outline-variant">
            <a href="#${active.actionRoute}" class="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-light-primary text-light-on-primary hover:bg-forest-midnight transition-colors font-label text-label-lg shadow-sm">
              <span>${escapeHtml(active.actionText)}</span>
              <span aria-hidden="true" class="material-symbols-outlined text-[18px]">arrow_forward</span>
            </a>
            <div class="flex items-center gap-2">
              <button type="button" data-step-nav="${Math.max(1, active.step - 1)}" ${active.step === 1 ? 'disabled' : ''} class="px-4 py-2.5 rounded-full border border-light-outline-variant font-label text-label-md text-light-on-surface hover:border-emerald-brand disabled:opacity-40 disabled:cursor-not-allowed">Sebelumnya</button>
              <button type="button" data-step-nav="${Math.min(4, active.step + 1)}" ${active.step === 4 ? 'disabled' : ''} class="px-4 py-2.5 rounded-full border border-light-outline-variant font-label text-label-md text-light-on-surface hover:border-emerald-brand disabled:opacity-40 disabled:cursor-not-allowed">Berikutnya</button>
            </div>
          </div>
        </div>

        <aside class="lg:col-span-4 rounded-3xl bg-emerald-tint/70 border border-emerald-border p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div class="flex flex-col gap-3">
            <span class="w-12 h-12 rounded-2xl bg-light-surface-container-lowest border border-emerald-border text-light-primary flex items-center justify-center">
              <span aria-hidden="true" class="material-symbols-outlined text-[26px]">tips_and_updates</span>
            </span>
            <h4 class="font-headline text-title-lg text-light-on-primary-container">Tips Praktis UMKM</h4>
            <p class="font-body text-body-md text-light-on-surface">${escapeHtml(active.tip)}</p>
          </div>
          <div class="rounded-2xl bg-light-surface-container-lowest/90 border border-emerald-border p-4">
            <p class="font-label text-label-md text-light-primary">Bebas Pungutan Liar</p>
            <p class="font-body text-body-sm text-light-on-surface-variant mt-1">Penerbitan NIB &amp; NPWPD tidak dipungut biaya administrasi resmi. Bila menemukan kendala, hubungi Helpdesk Bapenda.</p>
          </div>
        </aside>
      </section>
    `;
  }

  function renderDaftarKilat() {
    const r = state.registration;
    const regCat = r.category || state.category;
    const regRev = r.revenue || state.revenue;
    const calc = computeTax(regCat, regRev, state.includeRetailPph);

    return `
      ${renderPageHeader(
        'Daftar Kilat Tanpa Login',
        'Registrasi Usaha Cepat Satu Halaman',
        'Tanpa buat akun dan tanpa password. Isi data ringkas di bawah untuk langsung menghasilkan kode bayar simulasi QRIS dan E-Receipt digital.',
        'Simulasi Prototipe'
      )}

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form id="quick-reg-form" class="lg:col-span-7 rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-6 sm:p-8 shadow-sm flex flex-col gap-5" novalidate>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label class="flex flex-col gap-1.5 sm:col-span-2">
              <span class="font-label text-label-md text-light-on-surface">Nama Usaha / Merek Dagang <span class="text-light-error">*</span></span>
              <input id="reg-business" name="businessName" type="text" required value="${escapeHtml(r.businessName)}" placeholder="Contoh: Kopi Way Halim" class="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low/40 px-4 py-3 font-body text-body-md text-light-on-surface focus:border-emerald-brand focus:bg-white focus:ring-2 focus:ring-emerald-brand/20 focus:outline-none">
            </label>

            <label class="flex flex-col gap-1.5">
              <span class="font-label text-label-md text-light-on-surface">Nama Pemilik / Penanggung Jawab <span class="text-light-error">*</span></span>
              <input id="reg-owner" name="ownerName" type="text" required value="${escapeHtml(r.ownerName)}" placeholder="Nama lengkap sesuai KTP" class="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low/40 px-4 py-3 font-body text-body-md text-light-on-surface focus:border-emerald-brand focus:bg-white focus:ring-2 focus:ring-emerald-brand/20 focus:outline-none">
            </label>

            <label class="flex flex-col gap-1.5">
              <span class="font-label text-label-md text-light-on-surface">Nomor WhatsApp Aktif <span class="text-light-error">*</span></span>
              <div class="relative flex items-center">
                <span aria-hidden="true" class="material-symbols-outlined absolute left-3.5 text-light-primary pointer-events-none text-[20px]">call</span>
                <input id="reg-wa" name="whatsapp" type="tel" inputmode="numeric" required value="${escapeHtml(r.whatsapp)}" placeholder="0812xxxxxxxx" class="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low/40 pl-11 pr-4 py-3 font-body text-body-md text-light-on-surface focus:border-emerald-brand focus:bg-white focus:ring-2 focus:ring-emerald-brand/20 focus:outline-none">
              </div>
            </label>

            <label class="flex flex-col gap-1.5">
              <span class="font-label text-label-md text-light-on-surface">Kategori Usaha</span>
              <select id="reg-cat" name="category" class="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low/40 px-4 py-3 font-body text-body-md text-light-on-surface focus:border-emerald-brand focus:bg-white focus:ring-2 focus:ring-emerald-brand/20 focus:outline-none">
                ${DATA.taxCategories.map((c) => `<option value="${c.id}" ${c.id === regCat ? 'selected' : ''}>${escapeHtml(c.name)} (${escapeHtml(c.rateLabel)})</option>`).join('')}
              </select>
            </label>

            <label class="flex flex-col gap-1.5">
              <span class="font-label text-label-md text-light-on-surface">Kecamatan</span>
              <select id="reg-kec" name="kecamatan" class="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low/40 px-4 py-3 font-body text-body-md text-light-on-surface focus:border-emerald-brand focus:bg-white focus:ring-2 focus:ring-emerald-brand/20 focus:outline-none">
                ${DATA.kecamatan.map((k) => `<option value="${escapeHtml(k)}" ${k === r.kecamatan ? 'selected' : ''}>${escapeHtml(k)}</option>`).join('')}
              </select>
            </label>

            <label class="flex flex-col gap-1.5 sm:col-span-2">
              <span class="font-label text-label-md text-light-on-surface">Alamat Singkat Lokasi Usaha <span class="text-light-error">*</span></span>
              <input id="reg-address" name="address" type="text" required value="${escapeHtml(r.address)}" placeholder="Jl. ..., Kelurahan ..." class="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low/40 px-4 py-3 font-body text-body-md text-light-on-surface focus:border-emerald-brand focus:bg-white focus:ring-2 focus:ring-emerald-brand/20 focus:outline-none">
            </label>

            <label class="flex flex-col gap-1.5 sm:col-span-2">
              <div class="flex justify-between gap-2">
                <span class="font-label text-label-md text-light-on-surface">Estimasi Omzet Bulanan</span>
                <span id="reg-rev-label" class="font-label text-label-md text-light-primary tabular-nums">${formatRp(regRev)}</span>
              </div>
              <input id="reg-rev-slider" name="revenue" type="range" min="1000000" max="50000000" step="500000" value="${regRev}" style="--slider-pct:${((regRev - 1000000) / (50000000 - 1000000)) * 100}%" class="fintech-slider mt-1">
            </label>
          </div>

          <p id="reg-error" hidden class="rounded-2xl bg-light-error-container text-light-on-error-container px-4 py-3 font-body text-body-sm"></p>

          <div class="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-light-outline-variant">
            <span class="inline-flex items-center gap-1.5 font-body text-body-sm text-light-on-surface-variant">
              <span aria-hidden="true" class="material-symbols-outlined text-[18px] text-light-primary">shield</span>
              Data disimpan lokal di perangkat Anda (simulasi)
            </span>
            <button type="submit" class="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-light-primary text-light-on-primary hover:bg-forest-midnight transition-colors font-label text-label-lg shadow-sm">
              <span aria-hidden="true" class="material-symbols-outlined text-[20px]">qr_code_2</span>
              <span>Buat Kode QRIS Simulasi</span>
            </button>
          </div>
        </form>

        <!-- Live Preview Card -->
        <aside class="lg:col-span-5 lg:sticky lg:top-24 dark-mesh-card rounded-3xl border border-dark-outline-variant p-6 sm:p-8 shadow-xl text-dark-on-surface flex flex-col gap-5">
          <div class="flex items-center justify-between">
            <span class="font-label text-label-md text-lime-accent uppercase tracking-wider">Pratinjau Ringkasan</span>
            <span class="px-3 py-1 rounded-full bg-dark-primary-container text-dark-on-primary-container font-label text-label-sm">Tanpa Login</span>
          </div>

          <div class="rounded-2xl bg-dark-surface-container-low/90 border border-dark-outline-variant p-5 flex flex-col gap-3">
            <div>
              <p class="font-label text-label-sm text-dark-on-surface-variant">Nama Usaha</p>
              <p id="prev-business" class="font-headline text-title-lg text-dark-on-surface mt-0.5">${escapeHtml(r.businessName || '-')}</p>
            </div>
            <div class="grid grid-cols-2 gap-3 pt-2 border-t border-dark-outline-variant">
              <div>
                <p class="font-label text-label-sm text-dark-on-surface-variant">Kategori</p>
                <p id="prev-cat" class="font-body text-body-md text-dark-on-surface">${escapeHtml(calc.cat.name)}</p>
              </div>
              <div>
                <p class="font-label text-label-sm text-dark-on-surface-variant">Kecamatan</p>
                <p id="prev-kec" class="font-body text-body-md text-dark-on-surface">${escapeHtml(r.kecamatan)}</p>
              </div>
            </div>
            <div class="pt-3 border-t border-dark-outline-variant flex items-baseline justify-between gap-2">
              <span class="font-label text-label-sm text-dark-on-surface-variant">Estimasi Setoran / Bln</span>
              <span id="prev-tax" class="font-display text-headline-md font-extrabold text-lime-accent tabular-nums">${formatRp(calc.monthlyTax)}</span>
            </div>
          </div>

          <ul class="flex flex-col gap-2.5 text-body-sm text-dark-on-surface-variant">
            <li class="flex items-start gap-2"><span aria-hidden="true" class="material-symbols-outlined text-lime-accent text-[18px] mt-0.5">check_circle</span> Tidak perlu registrasi email atau verifikasi OTP.</li>
            <li class="flex items-start gap-2"><span aria-hidden="true" class="material-symbols-outlined text-lime-accent text-[18px] mt-0.5">check_circle</span> Langsung terhubung ke simulasi QRIS &amp; E-Receipt PNG.</li>
            <li class="flex items-start gap-2"><span aria-hidden="true" class="material-symbols-outlined text-lime-accent text-[18px] mt-0.5">check_circle</span> Tidak menarik dana sungguhan dari rekening bank Anda.</li>
          </ul>
        </aside>
      </div>
    `;
  }

  function formatTimer(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function renderQris() {
    const r = state.registration;
    const cat = getCategory(r.category || state.category);
    const calc = computeTax(cat.id, r.revenue || state.revenue, state.includeRetailPph);
    const amount = calc.monthlyTax;
    const displayDate = r.paidAt || new Date().toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' }) + ' WIB';

    return `
      <div class="no-print">
        ${renderPageHeader(
          'Simulasi QRIS & E-Receipt',
          r.paid ? 'Bukti Setor Digital (Simulasi Lunas)' : 'Kode Bayar QRIS Simulasi',
          r.paid
            ? 'Transaksi simulasi selesai! Unduh struk digital (PNG) atau cetak sebagai arsip edukasi.'
            : 'Pindai simulasi QRIS di bawah atau tekan tombol "Simulasikan Bayar Sukses" untuk melihat struk digital E-Receipt.',
          r.paid ? 'Status: LUNAS (Simulasi)' : 'Menunggu Simulasi Bayar'
        )}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <!-- Main Card: QRIS or E-Receipt -->
        <section class="lg:col-span-7 flex flex-col gap-5">
          ${r.paid ? `
            <!-- E-Receipt Printable Card -->
            <div id="printable-receipt" class="rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant shadow-md overflow-hidden">
              <div class="dark-mesh-card p-6 sm:p-8 text-dark-on-surface flex flex-col gap-4">
                <div class="flex items-center justify-between gap-3">
                  <div class="flex items-center gap-2.5">
                    <span class="w-11 h-11 rounded-2xl bg-lime-accent text-on-lime flex items-center justify-center shrink-0">
                      <span aria-hidden="true" class="material-symbols-outlined text-[26px]">verified</span>
                    </span>
                    <div>
                      <p class="font-headline text-title-lg text-dark-on-surface">E-Receipt Pajak Daerah</p>
                      <p class="font-body text-body-sm text-dark-on-surface-variant">CekIzin &amp; SimulasiPajak UMKM &bull; Bandar Lampung</p>
                    </div>
                  </div>
                  <span class="px-3 py-1 rounded-full bg-lime-accent text-on-lime font-label text-label-sm">LUNAS</span>
                </div>
                <div class="pt-2">
                  <p class="font-label text-label-sm text-dark-on-surface-variant uppercase">Total Setoran Simulasi</p>
                  <p class="font-display text-[36px] leading-tight font-extrabold text-lime-accent tabular-nums mt-0.5">${formatRp(amount)}</p>
                </div>
              </div>

              <div class="p-6 sm:p-8 flex flex-col gap-4">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-body-md">
                  <div>
                    <p class="font-label text-label-sm text-light-on-surface-variant">Nomor Referensi / NTPD (Simulasi)</p>
                    <p class="font-mono text-mono-md text-light-on-surface font-semibold mt-0.5 tabular-nums">${escapeHtml(r.ntpd || 'NTPD-SIM-2026-001')}</p>
                  </div>
                  <div>
                    <p class="font-label text-label-sm text-light-on-surface-variant">Waktu Pembayaran</p>
                    <p class="font-body text-body-md text-light-on-surface mt-0.5">${escapeHtml(displayDate)}</p>
                  </div>
                  <div>
                    <p class="font-label text-label-sm text-light-on-surface-variant">Nama Usaha</p>
                    <p class="font-headline text-title-md text-light-on-surface mt-0.5">${escapeHtml(r.businessName)}</p>
                  </div>
                  <div>
                    <p class="font-label text-label-sm text-light-on-surface-variant">Pemilik &amp; Kecamatan</p>
                    <p class="font-body text-body-md text-light-on-surface mt-0.5">${escapeHtml(r.ownerName)} &bull; ${escapeHtml(r.kecamatan)}</p>
                  </div>
                </div>

                <div class="receipt-divider my-1"></div>

                <div class="flex flex-col gap-2 text-body-md">
                  <div class="flex justify-between gap-2">
                    <span class="text-light-on-surface-variant">Jenis Pajak</span>
                    <span class="font-label text-light-on-surface text-right">${escapeHtml(calc.cat.taxType)}</span>
                  </div>
                  <div class="flex justify-between gap-2">
                    <span class="text-light-on-surface-variant">NPWPD Draft (Simulasi)</span>
                    <span class="font-mono text-light-on-surface tabular-nums">${escapeHtml(r.npwpdDraft)}</span>
                  </div>
                  <div class="flex justify-between gap-2">
                    <span class="text-light-on-surface-variant">Omzet Dilaporkan</span>
                    <span class="tabular-nums text-light-on-surface">${formatRp(calc.rev)}</span>
                  </div>
                  <div class="flex justify-between gap-2">
                    <span class="text-light-on-surface-variant">Tarif Pajak</span>
                    <span class="tabular-nums text-light-on-surface">${(calc.effectiveRate * 100).toLocaleString('id-ID')}%</span>
                  </div>
                  <div class="flex justify-between gap-2 pt-2 border-t border-light-outline-variant font-headline text-title-md">
                    <span>Total Dibayar (Simulasi)</span>
                    <span class="text-light-primary tabular-nums">${formatRp(amount)}</span>
                  </div>
                </div>

                <div class="rounded-2xl bg-emerald-tint/60 border border-emerald-border p-3.5 text-body-sm text-light-on-primary-container flex items-start gap-2.5">
                  <span aria-hidden="true" class="material-symbols-outlined text-[18px] shrink-0 mt-0.5">info</span>
                  <span>Ini adalah bukti setor <strong>simulasi edukasi</strong> dan tidak berlaku sebagai bukti bayar pajak resmi ke Bapenda.</span>
                </div>

                <div class="flex flex-wrap gap-2.5 pt-2 no-print">
                  <button type="button" id="download-receipt-btn" class="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-light-primary text-light-on-primary hover:bg-forest-midnight transition-colors font-label text-label-lg shadow-sm">
                    <span aria-hidden="true" class="material-symbols-outlined text-[20px]">download</span>
                    <span>Unduh E-Receipt (PNG)</span>
                  </button>
                  <button type="button" id="print-receipt-btn" class="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:border-emerald-brand transition-colors font-label text-label-lg">
                    <span aria-hidden="true" class="material-symbols-outlined text-[20px]">print</span>
                    <span>Cetak / PDF</span>
                  </button>
                  <button type="button" id="reset-qris-btn" class="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full text-light-on-surface-variant hover:text-light-primary font-label text-label-md">
                    <span aria-hidden="true" class="material-symbols-outlined text-[18px]">replay</span>
                    <span>Ulangi QRIS</span>
                  </button>
                </div>
              </div>
            </div>
          ` : `
            <!-- QRIS Payment Card -->
            <div class="rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-6 sm:p-8 shadow-sm flex flex-col items-center gap-5">
              <div class="w-full flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span class="inline-flex items-center gap-1.5 font-headline text-title-lg text-light-on-surface">
                    <span class="px-2 py-0.5 rounded-md bg-forest-midnight text-lime-accent font-mono text-label-sm">QRIS</span>
                    <span>Bapenda Bandar Lampung</span>
                  </span>
                  <p class="font-mono text-body-sm text-light-on-surface-variant mt-0.5">NMID: ID20261871000SIM</p>
                </div>
                <span class="px-3 py-1 rounded-full bg-amber-glow/40 text-light-on-surface font-mono text-label-sm tabular-nums" id="qris-countdown">
                  Batas: ${formatTimer(qrisSecondsLeft)}
                </span>
              </div>

              <div class="p-4 rounded-3xl bg-light-surface border-2 border-light-outline-variant shadow-inner">
                ${buildQrSvg(r.payCode)}
              </div>

              <div class="w-full max-w-sm text-center">
                <p class="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">Nominal Tagihan Simulasi</p>
                <p class="font-display text-[34px] leading-tight font-extrabold text-light-on-surface tabular-nums mt-0.5">${formatRp(amount)}</p>
                <p class="font-body text-body-sm text-light-on-surface-variant mt-1">Kode Bayar: <strong class="font-mono text-light-primary">${escapeHtml(r.payCode)}</strong></p>
              </div>

              <div class="w-full flex flex-col sm:flex-row gap-2.5">
                <button type="button" id="simulate-pay-btn" class="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-light-primary text-light-on-primary hover:bg-forest-midnight transition-colors font-label text-label-lg shadow-sm">
                  <span aria-hidden="true" class="material-symbols-outlined text-[20px]">check_circle</span>
                  <span>Simulasikan Bayar Sukses</span>
                </button>
                <button type="button" id="copy-paycode-btn" class="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:border-emerald-brand transition-colors font-label text-label-lg">
                  <span aria-hidden="true" class="material-symbols-outlined text-[18px]">content_copy</span>
                  <span>Salin Kode</span>
                </button>
              </div>
            </div>
          `}
        </section>

        <!-- Right Info Summary -->
        <aside class="lg:col-span-5 flex flex-col gap-5 no-print">
          <div class="${r.paid ? 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface shadow-sm' : 'dark-mesh-card border-dark-outline-variant text-dark-on-surface shadow-xl'} rounded-3xl border p-6 sm:p-7 flex flex-col gap-4">
            <span class="font-label text-label-md ${r.paid ? 'text-light-primary' : 'text-lime-accent'} uppercase tracking-wider">Rincian Wajib Pajak</span>
            <h2 class="font-headline text-headline-sm ${r.paid ? 'text-light-on-surface' : 'text-dark-on-surface'}">${escapeHtml(r.businessName)}</h2>
            <div class="flex flex-col gap-2.5 text-body-sm border-t ${r.paid ? 'border-light-outline-variant' : 'border-dark-outline-variant'} pt-4">
              <div class="flex justify-between gap-2">
                <span class="${r.paid ? 'text-light-on-surface-variant' : 'text-dark-on-surface-variant'}">Pemilik</span>
                <span class="${r.paid ? 'text-light-on-surface' : 'text-dark-on-surface'} font-label">${escapeHtml(r.ownerName)}</span>
              </div>
              <div class="flex justify-between gap-2">
                <span class="${r.paid ? 'text-light-on-surface-variant' : 'text-dark-on-surface-variant'}">Kategori</span>
                <span class="${r.paid ? 'text-light-on-surface' : 'text-dark-on-surface'} font-label">${escapeHtml(cat.name)}</span>
              </div>
              <div class="flex justify-between gap-2">
                <span class="${r.paid ? 'text-light-on-surface-variant' : 'text-dark-on-surface-variant'}">Kecamatan</span>
                <span class="${r.paid ? 'text-light-on-surface' : 'text-dark-on-surface'} font-label">${escapeHtml(r.kecamatan)}</span>
              </div>
              <div class="flex justify-between gap-2">
                <span class="${r.paid ? 'text-light-on-surface-variant' : 'text-dark-on-surface-variant'}">WhatsApp</span>
                <span class="${r.paid ? 'text-light-on-surface' : 'text-dark-on-surface'} font-mono tabular-nums">${escapeHtml(r.whatsapp)}</span>
              </div>
              <div class="flex justify-between gap-2">
                <span class="${r.paid ? 'text-light-on-surface-variant' : 'text-dark-on-surface-variant'}">NPWPD Draft</span>
                <span class="${r.paid ? 'text-light-primary' : 'text-lime-accent'} font-mono tabular-nums">${escapeHtml(r.npwpdDraft)}</span>
              </div>
            </div>
            <a href="#daftar-kilat" class="mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border hover:border-emerald-brand font-label text-label-md transition-colors ${r.paid ? 'bg-light-surface text-light-on-surface border-light-outline-variant' : 'bg-dark-surface-container-low text-dark-on-surface border-dark-outline-variant'}">
              <span aria-hidden="true" class="material-symbols-outlined text-[18px] ${r.paid ? 'text-light-primary' : 'text-lime-accent'}">edit</span>
              <span>Ubah Data Usaha</span>
            </a>
          </div>

          <div class="rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-6 shadow-sm flex flex-col gap-2.5">
            <h3 class="font-headline text-title-md text-light-on-surface flex items-center gap-2">
              <span aria-hidden="true" class="material-symbols-outlined text-light-primary text-[20px]">verified_user</span>
              Catatan Keamanan Simulasi
            </h3>
            <p class="font-body text-body-sm text-light-on-surface-variant">
              Kode QRIS di halaman ini dibuat secara deterministik di sisi browser sebagai sarana belajar. Tidak ada koneksi ke rekening bank atau pemotongan saldo e-wallet mana pun.
            </p>
          </div>
        </aside>
      </div>
    `;
  }

  function renderEdukasi() {
    const categories = ['Semua', 'Dasar PBJT', 'Perizinan', 'Transparansi'];
    const filtered = state.eduFilter === 'Semua'
      ? DATA.articles
      : DATA.articles.filter((a) => a.category === state.eduFilter);

    return `
      ${renderPageHeader(
        'Edukasi Pajak Daerah',
        'Pahami Pajak & Izin Tanpa Pusing',
        'Artikel singkat bergaya majalah yang menjelaskan istilah PBJT, NIB gratis, dan transparansi PAD dengan bahasa yang ramah pelaku UMKM.',
        `${DATA.articles.length} Artikel Ringkas`
      )}

      <div class="flex flex-wrap gap-2" role="group" aria-label="Filter kategori artikel">
        ${categories.map((cat) => {
          const active = cat === state.eduFilter;
          return `
            <button type="button" data-edu-filter="${cat}" class="edu-filter-btn px-4 py-2 rounded-full font-label text-label-md border transition-colors ${active ? 'bg-forest-midnight text-dark-on-surface border-forest-midnight' : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:border-emerald-brand hover:text-light-primary'}">
              ${escapeHtml(cat)}
            </button>`;
        }).join('')}
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        ${filtered.map((a) => `
          <article class="group rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden shadow-sm hover:border-emerald-brand hover:shadow-md transition-all duration-state-change flex flex-col justify-between">
            <div class="h-36 dark-mesh-card p-5 flex flex-col justify-between text-dark-on-surface">
              <div class="flex items-center justify-between gap-2">
                <span class="px-3 py-1 rounded-full bg-lime-accent text-on-lime font-label text-label-sm">${escapeHtml(a.category)}</span>
                <span class="font-label text-label-sm text-dark-on-surface-variant">${escapeHtml(a.readTime)}</span>
              </div>
              <span aria-hidden="true" class="material-symbols-outlined text-[34px] text-lime-accent">${a.icon}</span>
            </div>
            <div class="p-6 flex-1 flex flex-col justify-between gap-4">
              <div>
                <h2 class="font-headline text-title-lg text-light-on-surface group-hover:text-light-primary transition-colors">${escapeHtml(a.title)}</h2>
                <p class="font-body text-body-md text-light-on-surface-variant mt-2">${escapeHtml(a.excerpt)}</p>
              </div>
              <button type="button" data-article-id="${a.id}" class="read-article-btn w-full inline-flex items-center justify-between pt-3 border-t border-light-outline-variant font-label text-label-md text-light-primary">
                <span>Baca Selengkapnya</span>
                <span aria-hidden="true" class="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform">arrow_forward</span>
              </button>
            </div>
          </article>`).join('')}
      </div>
    `;
  }

  function renderFaq() {
    const cats = [
      { id: 'semua', label: 'Semua' },
      { id: 'pajak', label: 'Pajak & PBJT' },
      { id: 'izin', label: 'Perizinan' },
      { id: 'qris', label: 'Daftar & QRIS' },
      { id: 'transparansi', label: 'Transparansi' },
    ];
    const filtered = getFilteredFaqs();

    return `
      ${renderPageHeader(
        'FAQ Interaktif',
        'Pertanyaan yang Sering Ditanyakan',
        'Cari jawaban cepat seputar PBJT, gratisnya NIB/NPWPD, penggunaan QRIS simulasi, dan transparansi data.',
        `${DATA.faqs.length} Tanya-Jawab`
      )}

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <!-- Sidebar Filter (4 col) -->
        <aside class="lg:col-span-4 lg:sticky lg:top-24 flex flex-col gap-4">
          <div class="rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-5 shadow-sm flex flex-col gap-4">
            <div class="relative">
              <span aria-hidden="true" class="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-light-primary pointer-events-none text-[20px]">search</span>
              <input id="faq-search" type="search" value="${escapeHtml(state.faqQuery)}" placeholder="Cari kata kunci (mis. PBJT, NIB, gratis)..." class="w-full rounded-full border border-light-outline-variant bg-light-surface pl-11 pr-4 py-2.5 font-body text-body-md text-light-on-surface focus:border-emerald-brand focus:ring-2 focus:ring-emerald-brand/20 focus:outline-none">
            </div>
            <div class="flex flex-wrap gap-2">
              ${cats.map((c) => `
                <button type="button" data-faq-cat="${c.id}" class="faq-cat-btn px-3.5 py-1.5 rounded-full font-label text-label-md border transition-colors ${state.faqFilter === c.id ? 'bg-forest-midnight text-dark-on-surface border-forest-midnight' : 'bg-light-surface text-light-on-surface-variant border-light-outline-variant hover:border-emerald-brand'}">
                  ${escapeHtml(c.label)}
                </button>`).join('')}
            </div>
            <div class="flex items-center justify-between pt-3 border-t border-light-outline-variant">
              <span id="faq-count-label" class="font-body text-body-sm text-light-on-surface-variant tabular-nums">Menampilkan ${filtered.length} jawaban</span>
              <div class="flex items-center gap-2">
                <button type="button" id="faq-expand-all" class="font-label text-label-sm text-light-primary hover:underline">Buka semua</button>
                <span class="text-light-outline-variant">|</span>
                <button type="button" id="faq-collapse-all" class="font-label text-label-sm text-light-on-surface-variant hover:text-light-primary">Tutup</button>
              </div>
            </div>
          </div>

          <div class="dark-mesh-card rounded-3xl border border-dark-outline-variant p-6 text-dark-on-surface flex flex-col gap-3">
            <h2 class="font-headline text-title-lg text-dark-on-surface">Belum Menemukan Jawaban?</h2>
            <p class="font-body text-body-sm text-dark-on-surface-variant">Tim Helpdesk Bapenda siap membantu pertanyaan spesifik seputar usahamu.</p>
            <a href="#kontak" class="mt-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-lime-accent text-on-lime hover:bg-emerald-brand transition-colors font-label text-label-md">
              <span aria-hidden="true" class="material-symbols-outlined text-[18px]">chat</span>
              <span>Hubungi Helpdesk</span>
            </a>
          </div>
        </aside>

        <!-- Accordion Group (8 col) -->
        <section class="lg:col-span-8 flex flex-col gap-3" id="faq-list">
          ${buildFaqItemsHtml(filtered)}
        </section>
      </div>
    `;
  }

  function getFilteredFaqs() {
    const q = (state.faqQuery || '').trim().toLowerCase();
    return DATA.faqs.filter((f) => {
      const matchCat = state.faqFilter === 'semua' || f.cat === state.faqFilter;
      const matchQ = !q || f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }

  function buildFaqItemsHtml(items) {
    if (!items.length) {
      return `
        <div class="rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-10 text-center flex flex-col items-center gap-3">
          <span aria-hidden="true" class="material-symbols-outlined text-[36px] text-light-outline">search_off</span>
          <p class="font-headline text-title-md text-light-on-surface">Pertanyaan tidak ditemukan</p>
          <p class="font-body text-body-md text-light-on-surface-variant">Coba kata kunci lain seperti "PBJT", "NIB", "retail", atau "QRIS".</p>
        </div>`;
    }
    return items.map((f, idx) => `
      <details class="faq-item group bg-light-surface-container-lowest rounded-3xl border border-light-outline-variant shadow-xs open:border-emerald-brand transition-colors" ${idx === 0 ? 'open' : ''}>
        <summary class="flex items-center justify-between gap-4 p-5 sm:p-6 cursor-pointer list-none">
          <span class="font-headline text-title-md text-light-on-surface">${escapeHtml(f.q)}</span>
          <span class="w-8 h-8 rounded-full bg-light-surface-container-low flex items-center justify-center shrink-0 text-light-primary group-open:bg-emerald-tint transition-colors">
            <span aria-hidden="true" class="material-symbols-outlined text-[20px] group-open:hidden">add</span>
            <span aria-hidden="true" class="material-symbols-outlined text-[20px] hidden group-open:inline-block">remove</span>
          </span>
        </summary>
        <div class="px-5 sm:px-6 pb-5 pt-3 border-t border-light-outline-variant">
          <p class="font-body text-body-md text-light-on-surface-variant">${escapeHtml(f.a)}</p>
        </div>
      </details>`).join('');
  }

  function renderStatistikPad() {
    const yearData = DATA.padStats.years[state.padYear] || DATA.padStats.years[2026];
    const seriesValues = yearData.series[state.padSector] || yearData.series.semua;
    const annualSum = seriesValues.reduce((acc, v) => acc + v, 0);

    return `
      ${renderPageHeader(
        'Transparansi PAD',
        'Dashboard Statistik Pendapatan Daerah',
        'Pantau ringkasan pertumbuhan PAD bulanan, sektor penyumbang terbesar, dan tingkat kepatuhan UMKM di Kota Bandar Lampung.',
        'Data Simulasi Prototipe'
      )}

      <!-- Controls -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap gap-2" role="group" aria-label="Filter sektor PAD">
          ${[
            { id: 'semua', label: 'Semua Sektor' },
            { id: 'kuliner', label: 'Kuliner & Kafe' },
            { id: 'kos', label: 'Kos-kosan' },
            { id: 'hiburan', label: 'Event & Hiburan' },
          ].map((s) => `
            <button type="button" data-pad-sector="${s.id}" class="pad-sector-btn px-4 py-2 rounded-full font-label text-label-md border transition-colors ${state.padSector === s.id ? 'bg-forest-midnight text-dark-on-surface border-forest-midnight' : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:border-emerald-brand'}">
              ${escapeHtml(s.label)}
            </button>`).join('')}
        </div>

        <div class="inline-flex p-1 rounded-full bg-light-surface-container-low border border-light-outline-variant">
          ${[2025, 2026].map((y) => `
            <button type="button" data-pad-year="${y}" class="pad-year-btn px-4 py-1.5 rounded-full font-label text-label-md tabular-nums transition-colors ${state.padYear === y ? 'bg-light-primary text-light-on-primary shadow-xs' : 'text-light-on-surface-variant hover:text-light-on-surface'}">
              ${y}
            </button>`).join('')}
        </div>
      </div>

      <!-- KPI Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div class="dark-mesh-card rounded-3xl border border-dark-outline-variant p-6 text-dark-on-surface shadow-lg">
          <p class="font-label text-label-sm text-dark-on-surface-variant uppercase tracking-wide">Total Realisasi (Sektor)</p>
          <p class="font-display text-headline-lg font-extrabold text-lime-accent mt-2 tabular-nums">Rp ${annualSum.toFixed(1).replace('.', ',')} M</p>
          <p class="font-body text-body-sm text-dark-on-surface-variant mt-1">${escapeHtml(yearData.label)}</p>
        </div>

        <div class="rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-6 shadow-sm">
          <p class="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wide">UMKM Terdaftar</p>
          <p class="font-display text-headline-lg font-extrabold text-light-on-surface mt-2 tabular-nums">${yearData.totalUmkm.toLocaleString('id-ID')}</p>
          <p class="font-body text-body-sm text-light-primary mt-1 tabular-nums">+${yearData.newUmkmMonth} usaha baru / bln</p>
        </div>

        <div class="rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-6 shadow-sm">
          <p class="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wide">Tingkat Kepatuhan</p>
          <p class="font-display text-headline-lg font-extrabold text-light-on-surface mt-2 tabular-nums">${yearData.complianceRate.toString().replace('.', ',')}%</p>
          <div class="w-full h-2 rounded-full bg-light-surface-container-low mt-2 overflow-hidden">
            <div class="h-full rounded-full bg-emerald-brand" style="width:${yearData.complianceRate}%"></div>
          </div>
        </div>

        <div class="rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-6 shadow-sm">
          <p class="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wide">Pertumbuhan YoY</p>
          <p class="font-display text-headline-lg font-extrabold text-light-primary mt-2 tabular-nums">${escapeHtml(yearData.yoyGrowth)}</p>
          <p class="font-body text-body-sm text-light-on-surface-variant mt-1">Dibanding periode sebelumnya</p>
        </div>
      </div>

      <!-- Charts Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section class="lg:col-span-8 rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-6 shadow-sm flex flex-col gap-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="font-headline text-title-lg text-light-on-surface">Tren Realisasi PAD Bulanan</h2>
              <p class="font-body text-body-sm text-light-on-surface-variant">Dalam Miliar Rupiah (data simulasi edukasi)</p>
            </div>
            <span class="px-3 py-1 rounded-full bg-emerald-tint text-light-on-primary-container font-label text-label-sm tabular-nums">Tahun ${state.padYear}</span>
          </div>
          ${buildPadBarChart(yearData.months, seriesValues)}
        </section>

        <aside class="lg:col-span-4 rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-6 shadow-sm flex flex-col gap-5">
          <div>
            <h2 class="font-headline text-title-lg text-light-on-surface">Kontribusi per Sektor</h2>
            <p class="font-body text-body-sm text-light-on-surface-variant mt-0.5">Porsi terbesar berasal dari sektor Kuliner &amp; Kafe.</p>
          </div>
          <div class="flex flex-col gap-4">
            ${yearData.sectors.map((s) => `
              <div class="flex flex-col gap-1.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-label text-label-md text-light-on-surface">${escapeHtml(s.name)}</span>
                  <span class="font-mono text-body-sm text-light-primary tabular-nums">${escapeHtml(s.value)} (${s.pct}%)</span>
                </div>
                <div class="w-full h-3 rounded-full bg-light-surface-container-low overflow-hidden">
                  <div class="h-full rounded-full transition-all duration-300" style="width:${s.pct}%; background:${s.color}"></div>
                </div>
              </div>`).join('')}
          </div>
          <a href="#kalkulator" class="mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-emerald-tint border border-emerald-border text-light-primary hover:bg-light-primary hover:text-light-on-primary transition-colors font-label text-label-md">
            <span>Hitung Kontribusi Usahamu</span>
            <span aria-hidden="true" class="material-symbols-outlined text-[18px]">arrow_forward</span>
          </a>
        </aside>
      </div>
    `;
  }

  function getFilteredTariffs() {
    const q = (state.tariffQuery || '').trim().toLowerCase();
    const list = DATA.tariffs.filter((t) => {
      const matchKind = state.tariffFilter === 'semua' || t.kind === state.tariffFilter;
      const matchQ = !q ||
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.basis.toLowerCase().includes(q) ||
        t.note.toLowerCase().includes(q);
      return matchKind && matchQ;
    });

    const { key, dir } = state.tariffSort;
    const mul = dir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      if (key === 'rate') return (a.rate - b.rate) * mul;
      return a.name.localeCompare(b.name, 'id') * mul;
    });
    return list;
  }

  function buildTariffRowsHtml(rows) {
    if (!rows.length) {
      return `<tr><td colspan="4" class="px-6 py-10 text-center font-body text-body-md text-light-on-surface-variant">Tidak ada objek pajak yang cocok dengan pencarian Anda.</td></tr>`;
    }
    return rows.map((t, idx) => `
      <tr class="${idx % 2 === 1 ? 'bg-light-surface-container-low/30' : ''} hover:bg-emerald-tint/35 transition-colors">
        <td class="px-6 py-4">
          <p class="font-headline text-title-md text-light-on-surface">${escapeHtml(t.name)}</p>
          <p class="font-body text-body-sm text-light-on-surface-variant mt-0.5">${escapeHtml(t.note)}</p>
        </td>
        <td class="px-6 py-4 font-body text-body-sm text-light-on-surface-variant whitespace-nowrap">${escapeHtml(t.category)}</td>
        <td class="px-6 py-4 tabular-nums whitespace-nowrap">
          <span class="px-3 py-1 rounded-full font-label text-label-md ${t.kind === 'pbjt' ? 'bg-emerald-tint text-light-primary border border-emerald-border' : (t.kind === 'non-pbjt' ? 'bg-light-surface-container-low text-light-on-surface-variant' : 'bg-amber-glow/40 text-light-on-surface')}">
            ${escapeHtml(t.rateText)}
          </span>
        </td>
        <td class="px-6 py-4 font-mono text-body-sm text-light-on-surface-variant whitespace-nowrap">${escapeHtml(t.basis)}</td>
      </tr>`).join('');
  }

  function renderDirektoriTarif() {
    const rows = getFilteredTariffs();

    return `
      ${renderPageHeader(
        'Direktori Tarif & Perda',
        'Referensi Tarif Pajak Daerah',
        'Cari jenis usaha atau pasal regulasi secara instan. Referensi disusun merujuk Perda Kota Bandar Lampung No. 1 Tahun 2024.',
        'Perda No. 1 Tahun 2024'
      )}

      <div class="bg-light-surface-container-lowest rounded-3xl border border-light-outline-variant shadow-sm overflow-hidden">
        <div class="p-5 sm:p-6 border-b border-light-outline-variant flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div class="relative flex-1 max-w-md">
            <span aria-hidden="true" class="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-light-primary pointer-events-none text-[20px]">search</span>
            <input id="tariff-search" type="search" value="${escapeHtml(state.tariffQuery)}" placeholder="Cari jenis usaha, kategori, atau pasal Perda..." class="w-full rounded-full border border-light-outline-variant bg-light-surface pl-11 pr-4 py-2.5 font-body text-body-md text-light-on-surface focus:border-emerald-brand focus:ring-2 focus:ring-emerald-brand/20 focus:outline-none">
          </div>
          <div class="flex flex-wrap items-center gap-2">
            ${[
              { id: 'semua', label: 'Semua' },
              { id: 'pbjt', label: 'PBJT' },
              { id: 'lainnya', label: 'Pajak Lainnya' },
              { id: 'non-pbjt', label: 'Non-PBJT / Pusat' },
            ].map((f) => `
              <button type="button" data-tariff-filter="${f.id}" class="tariff-filter-btn px-3.5 py-1.5 rounded-full font-label text-label-md border transition-colors ${state.tariffFilter === f.id ? 'bg-forest-midnight text-dark-on-surface border-forest-midnight' : 'bg-light-surface text-light-on-surface-variant border-light-outline-variant hover:border-emerald-brand'}">
                ${escapeHtml(f.label)}
              </button>`).join('')}
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead class="bg-light-surface-container-low/75 border-b border-light-outline-variant">
              <tr>
                <th class="px-6 py-4" scope="col">
                  <button type="button" data-sort-key="name" class="tariff-sort-btn inline-flex items-center gap-1 font-label text-label-md text-light-on-surface hover:text-light-primary">
                    <span>Jenis Usaha / Objek Pajak</span>
                    <span aria-hidden="true" class="material-symbols-outlined text-[16px]">${state.tariffSort.key === 'name' ? (state.tariffSort.dir === 'asc' ? 'arrow_upward' : 'arrow_downward') : 'unfold_more'}</span>
                  </button>
                </th>
                <th class="px-6 py-4 font-label text-label-md text-light-on-surface" scope="col">Kategori</th>
                <th class="px-6 py-4" scope="col">
                  <button type="button" data-sort-key="rate" class="tariff-sort-btn inline-flex items-center gap-1 font-label text-label-md text-light-on-surface hover:text-light-primary">
                    <span>Tarif</span>
                    <span aria-hidden="true" class="material-symbols-outlined text-[16px]">${state.tariffSort.key === 'rate' ? (state.tariffSort.dir === 'asc' ? 'arrow_upward' : 'arrow_downward') : 'unfold_more'}</span>
                  </button>
                </th>
                <th class="px-6 py-4 font-label text-label-md text-light-on-surface" scope="col">Dasar Hukum</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-light-outline-variant" id="tariff-rows">
              ${buildTariffRowsHtml(rows)}
            </tbody>
          </table>
        </div>

        <div class="px-6 py-3.5 bg-light-surface-container-low/50 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-2 text-body-sm text-light-on-surface-variant">
          <span id="tariff-count" class="tabular-nums">Menampilkan ${rows.length} dari ${DATA.tariffs.length} objek pajak</span>
          <span>Catatan: Untuk ketentuan khusus/pengecualian terbaru, selalu konfirmasi ke Bapenda Bandar Lampung.</span>
        </div>
      </div>
    `;
  }

  function renderKontak() {
    const c = DATA.contact;
    const waText = encodeURIComponent('Halo Helpdesk Bapenda Kota Bandar Lampung, saya ingin berkonsultasi mengenai simulasi PBJT / syarat izin UMKM.');
    const waUrl = `https://wa.me/${c.whatsappNumber}?text=${waText}`;

    return `
      ${renderPageHeader(
        'Kontak & Helpdesk',
        'Layanan Bantuan Bapenda Bandar Lampung',
        'Butuh pendampingan hitung pajak, pengecekan status NPWPD, atau kendala QRIS? Hubungi kami tanpa antre.',
        'Layanan Resmi'
      )}

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <!-- Info Card (7 col) -->
        <section class="lg:col-span-7 rounded-3xl bg-light-surface-container-lowest border border-light-outline-variant p-6 sm:p-8 shadow-sm flex flex-col justify-between gap-6">
          <div class="flex flex-col gap-5">
            <div class="flex items-start gap-4">
              <span class="w-12 h-12 rounded-2xl bg-emerald-tint border border-emerald-border text-light-primary flex items-center justify-center shrink-0">
                <span aria-hidden="true" class="material-symbols-outlined text-[26px]">account_balance</span>
              </span>
              <div>
                <h2 class="font-headline text-headline-sm text-light-on-surface">${escapeHtml(c.agency)}</h2>
                <p class="font-body text-body-md text-light-on-surface-variant mt-1">${escapeHtml(c.address)}</p>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-light-outline-variant">
              <div class="rounded-2xl bg-light-surface-container-low/60 border border-light-outline-variant p-4">
                <p class="font-label text-label-sm text-light-on-surface-variant inline-flex items-center gap-1.5">
                  <span aria-hidden="true" class="material-symbols-outlined text-[16px] text-light-primary">schedule</span>
                  Jam Layanan
                </p>
                <div class="mt-2 flex flex-col gap-1.5 text-body-sm">
                  ${c.hours.map((h) => `
                    <div class="flex justify-between gap-2">
                      <span class="text-light-on-surface-variant">${escapeHtml(h.day)}</span>
                      <span class="font-label text-light-on-surface tabular-nums text-right">${escapeHtml(h.time)}</span>
                    </div>`).join('')}
                </div>
              </div>

              <div class="rounded-2xl bg-light-surface-container-low/60 border border-light-outline-variant p-4 flex flex-col justify-between gap-3">
                <div>
                  <p class="font-label text-label-sm text-light-on-surface-variant inline-flex items-center gap-1.5">
                    <span aria-hidden="true" class="material-symbols-outlined text-[16px] text-light-primary">call</span>
                    Telepon &amp; Email
                  </p>
                  <p class="font-mono text-body-md text-light-on-surface mt-2 tabular-nums">${escapeHtml(c.phone)}</p>
                  <p class="font-body text-body-sm text-light-on-surface-variant mt-1 break-all">${escapeHtml(c.email)}</p>
                </div>
                <button type="button" id="copy-email-btn" class="self-start font-label text-label-sm text-light-primary hover:underline inline-flex items-center gap-1">
                  <span aria-hidden="true" class="material-symbols-outlined text-[16px]">content_copy</span>
                  Salin Email
                </button>
              </div>
            </div>
          </div>

          <!-- Stylized Map Preview -->
          <div class="map-grid-bg rounded-3xl border border-light-outline-variant p-6 relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="flex items-center gap-4">
              <div class="relative flex items-center justify-center w-12 h-12 shrink-0">
                <span class="ping-ring absolute inset-0 rounded-full bg-emerald-brand/40"></span>
                <span class="relative w-11 h-11 rounded-full bg-forest-midnight text-lime-accent flex items-center justify-center shadow-md">
                  <span aria-hidden="true" class="material-symbols-outlined text-[24px]">location_on</span>
                </span>
              </div>
              <div>
                <p class="font-headline text-title-md text-light-on-surface">Teluk Betung Utara, Bandar Lampung</p>
                <p class="font-body text-body-sm text-light-on-surface-variant">Pusat Pemerintahan Kota &bull; Akses parkir luas</p>
              </div>
            </div>
            <a href="${c.mapsUrl}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant hover:border-emerald-brand font-label text-label-md text-light-primary shadow-xs shrink-0">
              <span aria-hidden="true" class="material-symbols-outlined text-[18px]">map</span>
              <span>Buka Google Maps</span>
            </a>
          </div>
        </section>

        <!-- Dark WhatsApp Action Card (5 col) -->
        <aside class="lg:col-span-5 dark-mesh-card rounded-3xl border border-dark-outline-variant p-6 sm:p-8 shadow-xl text-dark-on-surface flex flex-col justify-between gap-6">
          <div class="flex flex-col gap-4">
            <div class="flex items-center justify-between">
              <span class="w-12 h-12 rounded-2xl bg-dark-primary-container text-lime-accent flex items-center justify-center">
                <span aria-hidden="true" class="material-symbols-outlined text-[26px]">chat</span>
              </span>
              <span class="px-3 py-1 rounded-full bg-dark-surface-container text-lime-accent font-label text-label-sm">Respon Cepat</span>
            </div>
            <h2 class="font-headline text-headline-sm text-dark-on-surface">WhatsApp Helpdesk</h2>
            <p class="font-body text-body-md text-dark-on-surface-variant">
              Konsultasi langsung seputar perhitungan PBJT, syarat NPWPD, atau simulasi QRIS tanpa antre di loket.
            </p>
            <div class="rounded-2xl bg-dark-surface-container-low/90 border border-dark-outline-variant p-4 flex items-center justify-between gap-3">
              <span class="font-mono text-title-md text-lime-accent tabular-nums">${escapeHtml(c.whatsappDisplay)}</span>
              <button type="button" id="copy-wa-btn" aria-label="Salin nomor WhatsApp" class="w-9 h-9 rounded-full bg-dark-surface-container text-dark-on-surface hover:text-lime-accent flex items-center justify-center transition-colors">
                <span aria-hidden="true" class="material-symbols-outlined text-[18px]">content_copy</span>
              </button>
            </div>
            <div class="flex flex-col gap-2">
              <p class="font-label text-label-sm text-dark-on-surface-variant">Topik Cepat:</p>
              <div class="flex flex-wrap gap-2">
                <a href="https://wa.me/${c.whatsappNumber}?text=${encodeURIComponent('Halo Bapenda, saya ingin tanya tarif PBJT untuk kafe/warung makan.')}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-full bg-dark-surface-container-low border border-dark-outline-variant hover:border-lime-accent text-label-sm font-label text-dark-on-surface transition-colors">Tanya Tarif PBJT</a>
                <a href="https://wa.me/${c.whatsappNumber}?text=${encodeURIComponent('Halo Bapenda, saya ingin panduan daftar NIB & NPWPD.')}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-full bg-dark-surface-container-low border border-dark-outline-variant hover:border-lime-accent text-label-sm font-label text-dark-on-surface transition-colors">Syarat NPWPD</a>
                <a href="https://wa.me/${c.whatsappNumber}?text=${encodeURIComponent('Halo Bapenda, saya mengalami kendala pembayaran QRIS pajak daerah.')}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-full bg-dark-surface-container-low border border-dark-outline-variant hover:border-lime-accent text-label-sm font-label text-dark-on-surface transition-colors">Kendala QRIS</a>
              </div>
            </div>
          </div>

          <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-lime-accent text-on-lime hover:bg-emerald-brand transition-colors font-label text-label-lg shadow-sm">
            <span aria-hidden="true" class="material-symbols-outlined text-[20px]">send</span>
            <span>Chat Helpdesk WhatsApp</span>
          </a>
        </aside>
      </div>
      <p class="font-body text-body-sm text-light-on-surface-variant text-center">
        *Nomor telepon &amp; WhatsApp di atas adalah nomor contoh prototipe. Pastikan memverifikasi kanal resmi Bapenda Kota Bandar Lampung untuk transaksi nyata.
      </p>
    `;
  }

  /* ============================================
   * Live Partial Updates & Event Bindings
   * ============================================ */

  function updateHeroSimulator() {
    const calc = computeTax(state.category, state.revenue, state.includeRetailPph);
    const pct = ((calc.rev - 1000000) / (50000000 - 1000000)) * 100;
    const slider = document.getElementById('hero-slider');
    if (slider) slider.style.setProperty('--slider-pct', pct + '%');

    const revEl = document.getElementById('hero-revenue-val');
    const taxEl = document.getElementById('hero-tax-val');
    const yearEl = document.getElementById('hero-tax-year');
    const badgeEl = document.getElementById('hero-rate-badge');
    const labelEl = document.getElementById('hero-tax-label');

    if (revEl) revEl.textContent = formatRp(calc.rev);
    if (taxEl) taxEl.innerHTML = `${formatRp(calc.monthlyTax)}<span class="text-body-md font-normal text-dark-on-surface-variant"> / bln</span>`;
    if (yearEl) yearEl.textContent = `Setara ${formatRp(calc.yearlyTax)} / tahun`;
    if (badgeEl) badgeEl.textContent = calc.cat.rateLabel;
    if (labelEl) labelEl.textContent = calc.cat.taxType;

    document.querySelectorAll('.hero-cat-btn').forEach((btn) => {
      const active = btn.dataset.heroCat === state.category;
      btn.className = `hero-cat-btn px-3 py-2 rounded-2xl text-left font-label text-label-md transition-all duration-state-change border ${active ? 'bg-lime-accent text-on-lime border-lime-accent font-semibold' : 'bg-dark-surface-container-low/90 text-dark-on-surface border-dark-outline-variant hover:border-emerald-brand'}`;
    });
  }

  function updateCalcView() {
    const calc = computeTax(state.category, state.revenue, state.includeRetailPph);
    const pct = ((calc.rev - 1000000) / (50000000 - 1000000)) * 100;

    const slider = document.getElementById('calc-slider');
    if (slider) {
      slider.value = calc.rev;
      slider.style.setProperty('--slider-pct', pct + '%');
    }

    const retailBox = document.getElementById('retail-pph-box');
    if (retailBox) retailBox.hidden = calc.cat.id !== 'retail';

    const elRev = document.getElementById('calc-revenue-display');
    const elMonth = document.getElementById('calc-monthly-tax');
    const elYear = document.getElementById('calc-yearly-tax');
    const elNet = document.getElementById('calc-net-rev');
    const elBadge = document.getElementById('calc-result-badge');
    const elSub = document.getElementById('calc-result-subtitle');
    const elSumCat = document.getElementById('calc-summary-cat');
    const elSumRate = document.getElementById('calc-summary-rate');
    const elBasis = document.getElementById('calc-basis-note');
    const elNote = document.getElementById('calc-cat-note');
    const elDonut = document.getElementById('calc-donut-wrap');
    const elBars = document.getElementById('calc-alloc-bars');

    if (elRev) elRev.textContent = formatRp(calc.rev);
    if (elMonth) elMonth.textContent = formatRp(calc.monthlyTax);
    if (elYear) elYear.textContent = formatRp(calc.yearlyTax);
    if (elNet) elNet.textContent = formatRp(calc.netRevenue);
    if (elBadge) elBadge.textContent = calc.isPphMode ? 'PPh 0,5%' : calc.cat.rateLabel;
    if (elSub) elSub.textContent = calc.isPphMode ? 'Estimasi PPh Final UMKM (Pusat)' : calc.cat.taxType;
    if (elSumCat) elSumCat.textContent = calc.cat.name;
    if (elSumRate) elSumRate.textContent = `${(calc.effectiveRate * 100).toLocaleString('id-ID')}%`;
    if (elBasis) elBasis.textContent = `${calc.cat.taxType} • ${calc.cat.basis}`;
    if (elNote) elNote.textContent = calc.cat.note;
    if (elDonut) elDonut.innerHTML = buildDonutSvg(calc.monthlyTax, 210, false);
    if (elBars) {
      elBars.innerHTML = DATA.allocations.map((a) => {
        const val = Math.round(calc.monthlyTax * (a.pct / 100));
        return `
          <div class="flex flex-col gap-1.5">
            <div class="flex items-center justify-between gap-2 text-body-md">
              <span class="inline-flex items-center gap-2 font-label text-label-md text-light-on-surface">
                <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${a.color}"></span>
                ${escapeHtml(a.label)}
              </span>
              <span class="font-label text-label-md text-light-primary tabular-nums">${formatRp(val)} <span class="text-light-on-surface-variant font-normal">(${a.pct}%)</span></span>
            </div>
            <div class="w-full h-2.5 rounded-full bg-light-surface-container-low overflow-hidden">
              <div class="h-full rounded-full transition-all duration-300" style="width:${a.pct}%; background:${a.color}"></div>
            </div>
          </div>`;
      }).join('');
    }

    document.querySelectorAll('.calc-preset-btn').forEach((btn) => {
      const active = Number(btn.dataset.calcPreset) === calc.rev;
      btn.className = `calc-preset-btn px-3.5 py-1.5 rounded-full font-label text-label-md tabular-nums border transition-colors ${active ? 'bg-forest-midnight text-dark-on-surface border-forest-midnight' : 'bg-light-surface text-light-on-surface-variant border-light-outline-variant hover:border-emerald-brand hover:text-light-primary'}`;
    });

    document.querySelectorAll('.calc-cat-card').forEach((btn) => {
      const active = btn.dataset.calcCat === state.category;
      btn.setAttribute('aria-pressed', String(active));
      btn.className = `calc-cat-card text-left rounded-2xl p-4 transition-all duration-state-change flex items-center gap-3.5 border-2 ${active ? 'border-emerald-brand bg-emerald-tint/65 shadow-xs' : 'border-light-outline-variant bg-light-surface-container-lowest hover:border-emerald-border hover:bg-light-surface-container-low/40'}`;
      const iconBox = btn.querySelector('span');
      if (iconBox) {
        iconBox.className = `w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${active ? 'bg-light-surface-container-lowest text-light-primary border-emerald-border' : 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant'}`;
      }
      const badge = btn.querySelectorAll('span.tabular-nums')[0];
      if (badge) {
        badge.className = `px-2 py-0.5 rounded-full font-label text-label-sm tabular-nums shrink-0 ${active ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container-low text-light-on-surface-variant'}`;
      }
    });
  }

  function updateChecklistProgress() {
    const catId = state.checklistCategory || 'kuliner';
    const items = DATA.checklists[catId] || DATA.checklists.kuliner;
    const done = items.filter((i) => !!state.checkedItems[i.id]).length;
    const pct = items.length ? Math.round((done / items.length) * 100) : 0;
    const radius = 64;
    const circ = 2 * Math.PI * radius;
    const offset = circ * (1 - pct / 100);

    const ring = document.getElementById('chk-ring-circle');
    const pctText = document.getElementById('chk-pct-text');
    const countText = document.getElementById('chk-count-text');
    const bar = document.getElementById('chk-progress-bar');
    const barLabel = document.getElementById('chk-bar-label');
    const badge = document.getElementById('chk-status-badge');

    if (ring) {
      ring.setAttribute('stroke-dashoffset', String(offset));
      ring.setAttribute('stroke', pct === 100 ? '#BEF264' : '#10B981');
    }
    if (pctText) pctText.textContent = `${pct}%`;
    if (countText) countText.textContent = `${done} dari ${items.length} siap`;
    if (bar) {
      bar.style.width = `${pct}%`;
      bar.className = `h-full rounded-full transition-all duration-300 ${pct === 100 ? 'bg-lime-accent' : 'bg-emerald-brand'}`;
    }
    if (barLabel) barLabel.textContent = `${pct}%`;
    if (badge) {
      if (pct === 100) {
        badge.textContent = 'Dokumen Lengkap!';
        badge.className = 'px-3 py-1 rounded-full font-label text-label-sm bg-lime-accent text-on-lime';
      } else if (pct >= 50) {
        badge.textContent = 'Hampir Siap';
        badge.className = 'px-3 py-1 rounded-full font-label text-label-sm bg-dark-primary-container text-dark-on-primary-container';
      } else {
        badge.textContent = 'Mulai Persiapan';
        badge.className = 'px-3 py-1 rounded-full font-label text-label-sm bg-dark-surface-container-low text-dark-on-surface-variant';
      }
    }

    // Update badge on category tab
    const activeTab = document.querySelector(`.chk-cat-btn[data-chk-cat="${catId}"] span.tabular-nums`);
    if (activeTab) activeTab.textContent = `${done}/${items.length}`;
  }

  function openArticleModal(articleId) {
    const a = DATA.articles.find((x) => x.id === articleId);
    const modal = document.getElementById('article-modal');
    const content = document.getElementById('article-modal-content');
    if (!a || !modal || !content) return;

    content.innerHTML = `
      <div class="dark-mesh-card p-6 sm:p-8 text-dark-on-surface flex flex-col gap-4 rounded-t-3xl relative">
        <button type="button" id="article-modal-close" aria-label="Tutup artikel" class="absolute top-5 right-5 w-10 h-10 rounded-full bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface hover:text-lime-accent flex items-center justify-center transition-colors">
          <span aria-hidden="true" class="material-symbols-outlined">close</span>
        </button>
        <div class="flex flex-wrap items-center gap-2 pr-12">
          <span class="px-3 py-1 rounded-full bg-lime-accent text-on-lime font-label text-label-sm">${escapeHtml(a.category)}</span>
          <span class="font-label text-label-sm text-dark-on-surface-variant">${escapeHtml(a.readTime)}</span>
        </div>
        <h2 id="article-modal-title" class="font-headline text-headline-md text-dark-on-surface pr-8">${escapeHtml(a.title)}</h2>
      </div>
      <div class="p-6 sm:p-8 flex flex-col gap-5">
        <div class="flex flex-col gap-3.5 font-body text-body-lg text-light-on-surface-variant leading-relaxed">
          ${a.body.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
        </div>
        <div class="rounded-2xl bg-emerald-tint/60 border border-emerald-border p-5">
          <p class="font-label text-label-md text-light-on-primary-container uppercase tracking-wide mb-2.5">Poin Penting</p>
          <ul class="flex flex-col gap-2">
            ${a.highlights.map((h) => `
              <li class="flex items-start gap-2 font-body text-body-md text-light-on-surface">
                <span aria-hidden="true" class="material-symbols-outlined text-light-primary text-[18px] mt-0.5 shrink-0">check_circle</span>
                <span>${escapeHtml(h)}</span>
              </li>`).join('')}
          </ul>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-light-outline-variant">
          <a href="#${a.ctaRoute}" id="modal-cta-link" class="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-light-primary text-light-on-primary hover:bg-forest-midnight transition-colors font-label text-label-lg">
            <span>${escapeHtml(a.ctaLabel)}</span>
            <span aria-hidden="true" class="material-symbols-outlined text-[18px]">arrow_forward</span>
          </a>
          <button type="button" id="article-modal-close-bottom" class="px-5 py-2.5 rounded-full border border-light-outline-variant font-label text-label-md text-light-on-surface hover:border-emerald-brand">Tutup</button>
        </div>
      </div>
    `;

    modal.hidden = false;
    document.body.style.overflow = 'hidden';

    const closeModal = () => {
      modal.hidden = true;
      document.body.style.overflow = '';
    };
    document.getElementById('article-modal-close')?.addEventListener('click', closeModal);
    document.getElementById('article-modal-close-bottom')?.addEventListener('click', closeModal);
    document.getElementById('modal-cta-link')?.addEventListener('click', closeModal);
  }

  function downloadReceiptPng() {
    const r = state.registration;
    const calc = computeTax(r.category || state.category, r.revenue || state.revenue, state.includeRetailPph);
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 960;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#F7F8F5';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Card
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#E2E8E0';
    ctx.lineWidth = 2;
    roundRect(ctx, 40, 40, 640, 880, 32, true, true);

    // Dark header
    ctx.fillStyle = '#0B1F1C';
    roundRect(ctx, 40, 40, 640, 220, 32, true, false);
    ctx.fillRect(40, 210, 640, 50);

    // Badge
    ctx.fillStyle = '#BEF264';
    roundRect(ctx, 510, 84, 130, 38, 19, true, false);
    ctx.fillStyle = '#0B1F1C';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LUNAS (SIM)', 575, 109);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#F7F8F5';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('E-Receipt Pajak Daerah', 80, 110);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '16px sans-serif';
    ctx.fillText('CekIzin & SimulasiPajak UMKM • Bandar Lampung', 80, 140);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '14px sans-serif';
    ctx.fillText('TOTAL SETORAN SIMULASI', 80, 190);
    ctx.fillStyle = '#BEF264';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(formatRp(calc.monthlyTax), 80, 238);

    // Detail rows
    const rows = [
      ['Nomor NTPD (Simulasi)', r.ntpd || 'NTPD-SIM-2026-001'],
      ['Waktu Pembayaran', r.paidAt || new Date().toLocaleString('id-ID')],
      ['Nama Usaha', r.businessName],
      ['Pemilik', r.ownerName],
      ['Kecamatan', r.kecamatan],
      ['Kategori Pajak', calc.cat.taxType],
      ['NPWPD Draft', r.npwpdDraft],
      ['Omzet Dilaporkan', formatRp(calc.rev)],
      ['Tarif Pajak', `${(calc.effectiveRate * 100).toLocaleString('id-ID')}%`],
      ['Total Dibayar', formatRp(calc.monthlyTax)],
    ];

    let y = 330;
    rows.forEach(([k, v], i) => {
      if (i === 5) {
        ctx.setLineDash([8, 6]);
        ctx.strokeStyle = '#CBD5E1';
        ctx.beginPath();
        ctx.moveTo(80, y - 24);
        ctx.lineTo(640, y - 24);
        ctx.stroke();
        ctx.setLineDash([]);
        y += 14;
      }
      ctx.fillStyle = '#475569';
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(k, 80, y);

      ctx.fillStyle = i === rows.length - 1 ? '#047857' : '#0B1F1C';
      ctx.font = i === rows.length - 1 ? 'bold 20px sans-serif' : '600 16px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(String(v), 640, y);
      y += 46;
    });

    // Footer disclaimer box
    ctx.fillStyle = '#ECFDF5';
    ctx.strokeStyle = '#A7F3D0';
    ctx.lineWidth = 1.5;
    roundRect(ctx, 80, 790, 560, 82, 18, true, true);
    ctx.fillStyle = '#064E3B';
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('SIMULASI EDUKASI / PROTOTIPE', 360, 824);
    ctx.font = '13px sans-serif';
    ctx.fillText('Dokumen ini bukan bukti setor pajak resmi ke Bapenda.', 360, 850);

    const a = document.createElement('a');
    a.download = `E-Receipt-${(r.businessName || 'UMKM').replace(/\s+/g, '-')}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
    showToast('E-Receipt PNG berhasil diunduh!');
  }

  function roundRect(ctx, x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  }

  function bindRouteEvents(route) {
    if (route === 'beranda') {
      document.querySelectorAll('.hero-cat-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.category = btn.dataset.heroCat;
          saveState();
          updateHeroSimulator();
        });
      });
      document.getElementById('hero-slider')?.addEventListener('input', (e) => {
        state.revenue = Number(e.target.value);
        saveState();
        updateHeroSimulator();
      });
    }

    if (route === 'kalkulator') {
      document.querySelectorAll('.calc-cat-card').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.category = btn.dataset.calcCat;
          saveState();
          updateCalcView();
        });
      });
      document.getElementById('calc-slider')?.addEventListener('input', (e) => {
        state.revenue = Number(e.target.value);
        saveState();
        updateCalcView();
      });
      document.querySelectorAll('.calc-preset-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.revenue = Number(btn.dataset.calcPreset);
          saveState();
          updateCalcView();
        });
      });
      document.getElementById('retail-pph-toggle')?.addEventListener('change', (e) => {
        state.includeRetailPph = e.target.checked;
        saveState();
        updateCalcView();
      });
      document.getElementById('calc-to-register-btn')?.addEventListener('click', () => {
        state.registration.category = state.category;
        state.registration.revenue = state.revenue;
        saveState();
        navigate('daftar-kilat');
      });
      document.getElementById('calc-to-checklist-btn')?.addEventListener('click', () => {
        state.checklistCategory = state.category;
        saveState();
        navigate('checklist');
      });
    }

    if (route === 'alokasi') {
      const refreshAlloc = () => {
        const calc = computeTax(state.category, state.revenue, state.includeRetailPph);
        const pct = ((calc.rev - 1000000) / (50000000 - 1000000)) * 100;
        const sl = document.getElementById('alloc-slider');
        if (sl) sl.style.setProperty('--slider-pct', pct + '%');
        const pill = document.getElementById('alloc-rev-pill');
        if (pill) pill.textContent = formatCompactRp(calc.rev);
        const donut = document.getElementById('alloc-donut-wrap');
        if (donut) donut.innerHTML = buildDonutSvg(calc.monthlyTax, 230, true);
        const tbody = document.getElementById('alloc-table-body');
        if (tbody) tbody.innerHTML = buildAllocTableRows(calc.monthlyTax);
        const cards = document.getElementById('alloc-impact-cards');
        if (cards) cards.innerHTML = buildImpactCards(calc.yearlyTax);
        const label = document.getElementById('alloc-table-cat');
        if (label) label.textContent = calc.cat.name;
        document.querySelectorAll('.alloc-cat-btn').forEach((b) => {
          const active = b.dataset.allocCat === state.category;
          b.className = `alloc-cat-btn px-3.5 py-2 rounded-full font-label text-label-md border transition-colors ${active ? 'bg-forest-midnight text-dark-on-surface border-forest-midnight' : 'bg-light-surface text-light-on-surface-variant border-light-outline-variant hover:border-emerald-brand'}`;
        });
      };
      document.querySelectorAll('.alloc-cat-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.category = btn.dataset.allocCat;
          saveState();
          refreshAlloc();
        });
      });
      document.getElementById('alloc-slider')?.addEventListener('input', (e) => {
        state.revenue = Number(e.target.value);
        saveState();
        refreshAlloc();
      });
    }

    if (route === 'checklist') {
      document.querySelectorAll('.chk-cat-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.checklistCategory = btn.dataset.chkCat;
          saveState();
          renderRoute('checklist');
        });
      });
      document.querySelectorAll('.chk-item').forEach((chk) => {
        chk.addEventListener('change', (e) => {
          const id = e.target.dataset.chkId;
          state.checkedItems[id] = e.target.checked;
          saveState();
          const row = e.target.closest('.chk-row');
          const title = row?.querySelector('p');
          if (row) {
            row.classList.toggle('border-emerald-brand', e.target.checked);
            row.classList.toggle('bg-emerald-tint/35', e.target.checked);
            row.classList.toggle('border-light-outline-variant', !e.target.checked);
          }
          if (title) {
            title.classList.toggle('line-through', e.target.checked);
            title.classList.toggle('decoration-emerald-brand/70', e.target.checked);
            title.classList.toggle('text-light-on-surface-variant', e.target.checked);
          }
          updateChecklistProgress();
        });
      });
      document.getElementById('chk-check-all')?.addEventListener('click', () => {
        const items = DATA.checklists[state.checklistCategory] || [];
        items.forEach((i) => { state.checkedItems[i.id] = true; });
        saveState();
        renderRoute('checklist');
        showToast('Semua dokumen ditandai siap!');
      });
      document.getElementById('chk-reset-btn')?.addEventListener('click', () => {
        const items = DATA.checklists[state.checklistCategory] || [];
        items.forEach((i) => { state.checkedItems[i.id] = false; });
        saveState();
        renderRoute('checklist');
        showToast('Checklist direset.', 'refresh');
      });
      document.getElementById('chk-copy-btn')?.addEventListener('click', () => {
        const cat = getCategory(state.checklistCategory);
        const items = DATA.checklists[state.checklistCategory] || [];
        const lines = items.map((i, idx) => `${state.checkedItems[i.id] ? '[x]' : '[ ]'} ${idx + 1}. ${i.title}`);
        copyToClipboard(`Checklist Syarat Izin — ${cat.name} (Bandar Lampung)\n${lines.join('\n')}`, 'Daftar dokumen berhasil disalin!');
      });
    }

    if (route === 'panduan') {
      document.querySelectorAll('.step-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.activeStep = Number(btn.dataset.stepBtn);
          saveState();
          renderRoute('panduan');
        });
      });
      document.querySelectorAll('[data-step-nav]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.activeStep = Number(btn.dataset.stepNav);
          saveState();
          renderRoute('panduan');
        });
      });
    }

    if (route === 'daftar-kilat') {
      const biz = document.getElementById('reg-business');
      const owner = document.getElementById('reg-owner');
      const wa = document.getElementById('reg-wa');
      const cat = document.getElementById('reg-cat');
      const kec = document.getElementById('reg-kec');
      const revSlider = document.getElementById('reg-rev-slider');
      const errBox = document.getElementById('reg-error');

      const syncPreview = () => {
        const c = computeTax(cat.value, Number(revSlider.value), state.includeRetailPph);
        const pct = ((c.rev - 1000000) / (50000000 - 1000000)) * 100;
        revSlider.style.setProperty('--slider-pct', pct + '%');
        document.getElementById('reg-rev-label').textContent = formatRp(c.rev);
        document.getElementById('prev-business').textContent = biz.value.trim() || '-';
        document.getElementById('prev-cat').textContent = c.cat.name;
        document.getElementById('prev-kec').textContent = kec.value;
        document.getElementById('prev-tax').textContent = formatRp(c.monthlyTax);
      };

      [biz, cat, kec, revSlider].forEach((el) => el?.addEventListener('input', syncPreview));
      cat?.addEventListener('change', syncPreview);
      kec?.addEventListener('change', syncPreview);

      document.getElementById('quick-reg-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const bVal = biz.value.trim();
        const oVal = owner.value.trim();
        const wVal = wa.value.trim().replace(/\s+/g, '');
        const aVal = document.getElementById('reg-address').value.trim();

        if (!bVal || !oVal || !wVal || !aVal) {
          errBox.textContent = 'Mohon lengkapi Nama Usaha, Nama Pemilik, Nomor WhatsApp, dan Alamat Singkat terlebih dahulu.';
          errBox.hidden = false;
          return;
        }
        if (!/^(\+62|62|0)8\d{7,12}$/.test(wVal)) {
          errBox.textContent = 'Format nomor WhatsApp belum sesuai (contoh: 0812xxxxxxxx).';
          errBox.hidden = false;
          return;
        }
        errBox.hidden = true;

        const rand4 = Math.floor(1000 + Math.random() * 9000);
        const rand6 = Math.floor(100000 + Math.random() * 900000);
        state.category = cat.value;
        state.revenue = Number(revSlider.value);
        state.registration = {
          businessName: bVal,
          ownerName: oVal,
          category: cat.value,
          kecamatan: kec.value,
          address: aVal,
          whatsapp: wVal,
          revenue: Number(revSlider.value),
          npwpdDraft: `NPWPD-SIM-1871-${rand4}`,
          payCode: `BLP-2026-${rand6}`,
          ntpd: '',
          paid: false,
          paidAt: '',
          createdAt: new Date().toISOString(),
        };
        qrisSecondsLeft = 15 * 60;
        saveState();
        showToast('Kode bayar QRIS simulasi berhasil dibuat!');
        navigate('qris');
      });
    }

    if (route === 'qris') {
      const r = state.registration;
      if (!r.paid) {
        stopQrisTimer();
        qrisTimerId = setInterval(() => {
          if (qrisSecondsLeft > 0) {
            qrisSecondsLeft -= 1;
            const cd = document.getElementById('qris-countdown');
            if (cd) cd.textContent = `Batas: ${formatTimer(qrisSecondsLeft)}`;
          } else {
            stopQrisTimer();
          }
        }, 1000);
      }

      document.getElementById('simulate-pay-btn')?.addEventListener('click', () => {
        stopQrisTimer();
        const suffix = Math.floor(100000 + Math.random() * 900000);
        state.registration.paid = true;
        state.registration.ntpd = `NTPD-SIM-2026-${suffix}`;
        state.registration.paidAt = new Date().toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' }) + ' WIB';
        saveState();
        showToast('Pembayaran simulasi berhasil!');
        renderRoute('qris');
      });

      document.getElementById('copy-paycode-btn')?.addEventListener('click', () => {
        copyToClipboard(state.registration.payCode, 'Kode bayar disalin!');
      });

      document.getElementById('download-receipt-btn')?.addEventListener('click', downloadReceiptPng);
      document.getElementById('print-receipt-btn')?.addEventListener('click', () => window.print());
      document.getElementById('reset-qris-btn')?.addEventListener('click', () => {
        state.registration.paid = false;
        state.registration.ntpd = '';
        state.registration.paidAt = '';
        qrisSecondsLeft = 15 * 60;
        saveState();
        renderRoute('qris');
      });
    }

    if (route === 'edukasi') {
      document.querySelectorAll('.edu-filter-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.eduFilter = btn.dataset.eduFilter;
          saveState();
          renderRoute('edukasi');
        });
      });
      document.querySelectorAll('.read-article-btn').forEach((btn) => {
        btn.addEventListener('click', () => openArticleModal(btn.dataset.articleId));
      });
    }

    if (route === 'faq') {
      const refreshFaq = () => {
        const items = getFilteredFaqs();
        const listEl = document.getElementById('faq-list');
        const countEl = document.getElementById('faq-count-label');
        if (listEl) listEl.innerHTML = buildFaqItemsHtml(items);
        if (countEl) countEl.textContent = `Menampilkan ${items.length} jawaban`;
      };
      document.getElementById('faq-search')?.addEventListener('input', (e) => {
        state.faqQuery = e.target.value;
        saveState();
        refreshFaq();
      });
      document.querySelectorAll('.faq-cat-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.faqFilter = btn.dataset.faqCat;
          saveState();
          document.querySelectorAll('.faq-cat-btn').forEach((b) => {
            const active = b.dataset.faqCat === state.faqFilter;
            b.className = `faq-cat-btn px-3.5 py-1.5 rounded-full font-label text-label-md border transition-colors ${active ? 'bg-forest-midnight text-dark-on-surface border-forest-midnight' : 'bg-light-surface text-light-on-surface-variant border-light-outline-variant hover:border-emerald-brand'}`;
          });
          refreshFaq();
        });
      });
      document.getElementById('faq-expand-all')?.addEventListener('click', () => {
        document.querySelectorAll('#faq-list details').forEach((d) => { d.open = true; });
      });
      document.getElementById('faq-collapse-all')?.addEventListener('click', () => {
        document.querySelectorAll('#faq-list details').forEach((d) => { d.open = false; });
      });
    }

    if (route === 'statistik-pad') {
      document.querySelectorAll('.pad-sector-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.padSector = btn.dataset.padSector;
          saveState();
          renderRoute('statistik-pad');
        });
      });
      document.querySelectorAll('.pad-year-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.padYear = Number(btn.dataset.padYear);
          saveState();
          renderRoute('statistik-pad');
        });
      });
      document.querySelectorAll('.pad-bar-btn').forEach((btn) => {
        const showDetail = () => {
          const idx = Number(btn.dataset.padMonthIdx);
          const yd = DATA.padStats.years[state.padYear] || DATA.padStats.years[2026];
          const val = (yd.series[state.padSector] || yd.series.semua)[idx];
          const tip = document.getElementById('pad-bar-tooltip');
          if (tip) {
            tip.innerHTML = `<span class="font-label text-light-on-surface">Bulan ${yd.months[idx]} ${state.padYear}</span><span class="font-mono text-light-primary font-semibold tabular-nums">Realisasi Simulasi: Rp ${val.toFixed(1).replace('.', ',')} Miliar</span>`;
          }
        };
        btn.addEventListener('mouseenter', showDetail);
        btn.addEventListener('click', showDetail);
      });
    }

    if (route === 'direktori-tarif') {
      const refreshTariff = () => {
        const rows = getFilteredTariffs();
        const tbody = document.getElementById('tariff-rows');
        const count = document.getElementById('tariff-count');
        if (tbody) tbody.innerHTML = buildTariffRowsHtml(rows);
        if (count) count.textContent = `Menampilkan ${rows.length} dari ${DATA.tariffs.length} objek pajak`;
      };
      document.getElementById('tariff-search')?.addEventListener('input', (e) => {
        state.tariffQuery = e.target.value;
        saveState();
        refreshTariff();
      });
      document.querySelectorAll('.tariff-filter-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.tariffFilter = btn.dataset.tariffFilter;
          saveState();
          document.querySelectorAll('.tariff-filter-btn').forEach((b) => {
            const active = b.dataset.tariffFilter === state.tariffFilter;
            b.className = `tariff-filter-btn px-3.5 py-1.5 rounded-full font-label text-label-md border transition-colors ${active ? 'bg-forest-midnight text-dark-on-surface border-forest-midnight' : 'bg-light-surface text-light-on-surface-variant border-light-outline-variant hover:border-emerald-brand'}`;
          });
          refreshTariff();
        });
      });
      document.querySelectorAll('.tariff-sort-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.sortKey;
          if (state.tariffSort.key === key) {
            state.tariffSort.dir = state.tariffSort.dir === 'asc' ? 'desc' : 'asc';
          } else {
            state.tariffSort = { key, dir: 'asc' };
          }
          saveState();
          renderRoute('direktori-tarif');
        });
      });
    }

    if (route === 'kontak') {
      document.getElementById('copy-wa-btn')?.addEventListener('click', () => {
        copyToClipboard(DATA.contact.whatsappDisplay, 'Nomor WhatsApp disalin!');
      });
      document.getElementById('copy-email-btn')?.addEventListener('click', () => {
        copyToClipboard(DATA.contact.email, 'Alamat email disalin!');
      });
    }
  }

  function renderRoute(route) {
    stopQrisTimer();
    const container = document.getElementById('app-view');
    if (!container) return;

    const rendererMap = {
      'beranda': renderBeranda,
      'kalkulator': renderKalkulator,
      'alokasi': renderAlokasi,
      'checklist': renderChecklist,
      'panduan': renderPanduan,
      'daftar-kilat': renderDaftarKilat,
      'qris': renderQris,
      'edukasi': renderEdukasi,
      'faq': renderFaq,
      'statistik-pad': renderStatistikPad,
      'direktori-tarif': renderDirektoriTarif,
      'kontak': renderKontak,
    };

    const html = (rendererMap[route] || renderBeranda)();
    container.innerHTML = `<div class="view-enter flex flex-col gap-8">${html}</div>`;
    document.title = `${ROUTE_TITLES[route] || 'Beranda'} — CekIzin & SimulasiPajak UMKM`;
    updateActiveNav(route);
    bindRouteEvents(route);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  /* ============================================
   * Global Navigation & Shell Events
   * ============================================ */

  function initShell() {
    // Mobile menu toggle
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const mobileNav = document.getElementById('mobile-nav');
    const mobileIcon = document.getElementById('mobile-menu-icon');
    mobileBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = mobileNav.hidden;
      mobileNav.hidden = !willOpen;
      mobileBtn.setAttribute('aria-expanded', String(willOpen));
      if (mobileIcon) mobileIcon.textContent = willOpen ? 'close' : 'menu';
    });

    // Desktop "Lainnya" dropdown
    const moreBtn = document.getElementById('more-menu-btn');
    const morePanel = document.getElementById('more-menu-panel');
    const moreChev = document.getElementById('more-menu-chevron');
    moreBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = morePanel.hidden;
      morePanel.hidden = !willOpen;
      moreBtn.setAttribute('aria-expanded', String(willOpen));
      if (moreChev) moreChev.style.transform = willOpen ? 'rotate(180deg)' : '';
    });

    // Close menus when clicking outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#more-menu-wrap')) {
        if (morePanel) morePanel.hidden = true;
        if (moreBtn) moreBtn.setAttribute('aria-expanded', 'false');
        if (moreChev) moreChev.style.transform = '';
      }
      if (!e.target.closest('#mobile-nav') && !e.target.closest('#mobile-menu-btn')) {
        if (mobileNav && !mobileNav.hidden) {
          mobileNav.hidden = true;
          mobileBtn?.setAttribute('aria-expanded', 'false');
          if (mobileIcon) mobileIcon.textContent = 'menu';
        }
      }
    });

    // Article modal backdrop & ESC close
    document.getElementById('article-modal-backdrop')?.addEventListener('click', () => {
      document.getElementById('article-modal').hidden = true;
      document.body.style.overflow = '';
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllMenus();
        const modal = document.getElementById('article-modal');
        if (modal && !modal.hidden) {
          modal.hidden = true;
          document.body.style.overflow = '';
        }
      }
    });

    // Route change
    window.addEventListener('hashchange', () => {
      closeAllMenus();
      renderRoute(getCurrentRoute());
    });

    // Initial render
    renderRoute(getCurrentRoute());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initShell);
  } else {
    initShell();
  }
})();
