/* ############################################################################
   ZONE B — المحرّك | ENGINE
   AR: مش محتاج تعدّل هنا عشان تغيّر محتوى. الأجزاء:
       B1 أدوات · B2 الرسومات SVG · B3 الأيقونات · B4 الحالة والحفظ ·
       B5 مكوّنات مشتركة · B6 الأقسام · B7 الرسم الكامل · B8 لوحة التحكم · B9 التشغيل
   EN: No edits needed here for content changes. Parts:
       B1 helpers · B2 SVG art · B3 icons · B4 state & storage ·
       B5 shared pieces · B6 sections · B7 render loop · B8 dashboard · B9 boot
   ############################################################################ */
(function engine() {
  'use strict';

  /* ==========================================================================
     B1. HELPERS
     ========================================================================== */
  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const num = (v, fallback = 0) => (Number.isFinite(+v) && v !== '' && v !== null ? +v : fallback);
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE_POINTER = matchMedia('(pointer: fine)').matches;

  // Escape text before putting it into HTML (keeps data from breaking markup)
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Unique ids for SVG gradients (many copies of the same art live on one page)
  let uidCounter = 0;
  const uid = () => `g${++uidCounter}`;

  // Small string hash: detects when ZONE A changed since dashboard edits were saved
  const hash = (str) => { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };

  // Picks black or white text for the best contrast on a given background colour
  function inkFor(hex) {
    const m = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(String(hex).trim());
    if (!m) return '#14110a';
    const full = m[1].length === 3 ? m[1].split('').map((c) => c + c).join('') : m[1];
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return (L + 0.05) / 0.055 >= 1.05 / (L + 0.05) ? '#14110a' : '#ffffff';
  }

  const t = (key) => state.site.labels?.[key] ?? key;                      // UI label lookup
  const fmtNumber = (n, opts) => new Intl.NumberFormat(state.site.locale || undefined, opts).format(n);
  const fmtPrice = (n) => `${fmtNumber(n)} ${state.site.currency}`;
  const pad = (n) => fmtNumber(n, { minimumIntegerDigits: 2, useGrouping: false });

  function waLink(text) {
    const number = String(state.site.whatsappNumber || '').replace(/\D/g, '');
    return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
  }
  const orderText = (item) => String(state.site.orderMessage || '{item}').replace('{item}', item);


  /* ==========================================================================
     B2. ART LIBRARY — self-contained SVG illustrations
     AR: كل رسمة دالة بتاخد ألوان المنتج { primary, glow } وبترجع SVG.
         عشان تضيف رسمة: ضيف مفتاح جديد هنا واستخدم اسمه في art: 'اسمك'.
         وعشان تستخدم صورة حقيقية بدل الرسمة: حط src: 'images/x.png'.
     EN: Each entry receives the product colours { primary, glow } and returns
         an SVG string. Add a key here and reference it with art: 'yourKey'.
         To use a real image instead, set src: 'images/x.png' on the item.
     ========================================================================== */
  const svg = (viewBox, body) => `<svg viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${body}</svg>`;

  function citrus(rind, pith, flesh) {
    const spokes = Array.from({ length: 8 }, (_, k) => {
      const a = (k * Math.PI) / 4;
      return `<line x1="50" y1="50" x2="${(50 + 36 * Math.cos(a)).toFixed(1)}" y2="${(50 + 36 * Math.sin(a)).toFixed(1)}"/>`;
    }).join('');
    return svg('0 0 100 100', `
      <circle cx="50" cy="50" r="47" fill="${rind}"/>
      <circle cx="50" cy="50" r="41" fill="${pith}"/>
      <circle cx="50" cy="50" r="37" fill="${flesh}"/>
      <g stroke="${pith}" stroke-width="3" stroke-linecap="round">${spokes}</g>
      <circle cx="50" cy="50" r="5" fill="${pith}"/>
      <circle cx="37" cy="35" r="10" fill="#fff" opacity=".18"/>`);
  }

  function leafShape(color, vein = 'rgba(0,0,0,.18)') {
    return `<path d="M18 82C18 42 44 16 86 14c0 42-26 68-68 68z" fill="${color}"/>
            <path d="M18 82 68 32" stroke="${vein}" stroke-width="3" stroke-linecap="round"/>`;
  }

  const ART = {
    // Hero glass with juice, straw and highlights
    cup(c) {
      const juice = uid(), glass = uid();
      return svg('0 0 200 260', `
        <defs>
          <linearGradient id="${juice}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.glow}"/><stop offset="1" stop-color="${c.primary}"/></linearGradient>
          <linearGradient id="${glass}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#fff" stop-opacity=".18"/></linearGradient>
        </defs>
        <path d="M130 6 113 150" stroke="#f6f1e7" stroke-width="10" stroke-linecap="round"/>
        <path d="M130 6 113 150" stroke="${c.primary}" stroke-width="10" stroke-linecap="round" stroke-dasharray="9 14" opacity=".85"/>
        <path d="M46 78q54 12 108 0l-7 158q-1 14-15 14H68q-14 0-15-14z" fill="url(#${juice})"/>
        <ellipse cx="100" cy="78" rx="54" ry="9" fill="${c.glow}"/>
        <g fill="#fff" opacity=".35"><circle cx="80" cy="140" r="4"/><circle cx="120" cy="176" r="3"/><circle cx="96" cy="208" r="5"/><circle cx="128" cy="118" r="2.5"/></g>
        <path d="M38 46h124l-10 190q-1 18-19 18H67q-18 0-19-18z" fill="url(#${glass})" stroke="rgba(255,255,255,.55)" stroke-width="2.5"/>
        <ellipse cx="100" cy="46" rx="62" ry="9" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="2.5"/>
        <path d="M56 70l8 160" stroke="#fff" stroke-opacity=".3" stroke-width="7" stroke-linecap="round"/>`);
    },

    // Family bottle with label
    bottle(c) {
      const juice = uid();
      const body = 'M86 30h28v24q0 9 9 15l13 10q12 10 12 26v124q0 16-16 16H68q-16 0-16-16V105q0-16 12-26l13-10q9-6 9-15z';
      return svg('0 0 200 260', `
        <defs><linearGradient id="${juice}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.glow}"/><stop offset="1" stop-color="${c.primary}"/></linearGradient></defs>
        <rect x="82" y="8" width="36" height="24" rx="6" fill="${c.primary}"/>
        <rect x="82" y="8" width="36" height="7" rx="3" fill="#fff" opacity=".25"/>
        <path d="${body}" fill="url(#${juice})"/>
        <rect x="58" y="128" width="84" height="74" rx="12" fill="#fff" opacity=".93"/>
        <circle cx="100" cy="158" r="16" fill="${c.primary}"/>
        <path d="M100 150c6 0 9 4 9 8-6 0-9-4-9-8z" fill="#3fbf5a"/>
        <rect x="76" y="182" width="48" height="6" rx="3" fill="${c.primary}" opacity=".5"/>
        <path d="M66 112v106" stroke="#fff" stroke-opacity=".35" stroke-width="7" stroke-linecap="round"/>
        <path d="${body}" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="2.5"/>`);
    },

    orangeSlice: () => citrus('#f57c00', '#fff1d6', '#ffa53a'),
    lemonSlice:  () => citrus('#e1cf22', '#fdf8d0', '#f6e65a'),
    limeSlice:   () => citrus('#4f9e33', '#eef8d8', '#9bd65a'),

    kiwiSlice() {
      const seeds = Array.from({ length: 14 }, (_, k) => {
        const a = (k * 2 * Math.PI) / 14;
        const x = (50 + 20 * Math.cos(a)).toFixed(1), y = (50 + 20 * Math.sin(a)).toFixed(1);
        return `<ellipse cx="${x}" cy="${y}" rx="1.8" ry="3.6" transform="rotate(${((a * 180) / Math.PI + 90).toFixed(0)} ${x} ${y})"/>`;
      }).join('');
      return svg('0 0 100 100', `
        <circle cx="50" cy="50" r="47" fill="#7a5a2e"/>
        <circle cx="50" cy="50" r="43" fill="#86c94a"/>
        <circle cx="50" cy="50" r="30" fill="#a6dd63"/>
        <ellipse cx="50" cy="50" rx="12" ry="10" fill="#f1f6d6"/>
        <g fill="#2b2117">${seeds}</g>
        <circle cx="36" cy="34" r="9" fill="#fff" opacity=".15"/>`);
    },

    strawberry: () => svg('0 0 100 100', `
      <path d="M50 94C25 80 12 60 16 42c3-13 16-19 34-19s31 6 34 19c4 18-9 38-34 52z" fill="#ff3b5c"/>
      <path d="M30 40c2-6 8-9 14-9" stroke="#fff" stroke-opacity=".35" stroke-width="4" stroke-linecap="round" fill="none"/>
      <g fill="#ffe08a"><ellipse cx="34" cy="50" rx="1.8" ry="3"/><ellipse cx="50" cy="44" rx="1.8" ry="3"/><ellipse cx="66" cy="50" rx="1.8" ry="3"/><ellipse cx="42" cy="62" rx="1.8" ry="3"/><ellipse cx="58" cy="62" rx="1.8" ry="3"/><ellipse cx="50" cy="76" rx="1.8" ry="3"/><ellipse cx="30" cy="62" rx="1.6" ry="2.6"/><ellipse cx="70" cy="62" rx="1.6" ry="2.6"/></g>
      <path d="M50 30 32 18l13 2 5-14 5 14 13-2z" fill="#3fbf5a" stroke="#3fbf5a" stroke-width="3" stroke-linejoin="round"/>`),

    mangoCube: () => svg('0 0 100 100', `
      <g stroke-width="6" stroke-linejoin="round">
        <path d="M50 12 86 31 50 50 14 31z" fill="#ffd25e" stroke="#ffd25e"/>
        <path d="M14 31 50 50v40L14 71z" fill="#ffb627" stroke="#ffb627"/>
        <path d="M86 31 50 50v40l36-19z" fill="#f29b12" stroke="#f29b12"/>
      </g>
      <path d="M36 26l14-7" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>`),

    watermelon: () => svg('0 0 100 100', `
      <g transform="translate(0 8)">
        <path d="M6 30a44 44 0 0 0 88 0z" fill="#3a9a4a"/>
        <path d="M12 30a38 38 0 0 0 76 0z" fill="#e8f5d0"/>
        <path d="M16 30a34 34 0 0 0 68 0z" fill="#ff4f5e"/>
        <g fill="#2a1a1a"><ellipse cx="34" cy="42" rx="2" ry="3.4"/><ellipse cx="50" cy="50" rx="2" ry="3.4"/><ellipse cx="66" cy="42" rx="2" ry="3.4"/><ellipse cx="42" cy="56" rx="2" ry="3.4"/><ellipse cx="58" cy="56" rx="2" ry="3.4"/></g>
      </g>`),

    berry() {
      const g = uid();
      return svg('0 0 100 100', `
        <defs><radialGradient id="${g}" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#8f7cf0"/><stop offset="1" stop-color="#3b2a8c"/></radialGradient></defs>
        <circle cx="50" cy="52" r="40" fill="url(#${g})"/>
        <path d="M50 20l4 8 8-3-4 8 8 4-9 2 1 8-8-5-8 5 1-8-9-2 8-4-4-8 8 3z" fill="#2a1d63"/>
        <circle cx="36" cy="40" r="7" fill="#fff" opacity=".22"/>`);
    },

    leaf: () => svg('0 0 100 100', leafShape('#46c46a')),
    mint: () => svg('0 0 100 100', `<g transform="translate(-6 6) scale(.8)">${leafShape('#2fae6b')}</g><g transform="translate(36 -2) scale(.62) rotate(30 50 50)">${leafShape('#3cc77b')}</g>`),

    ice: () => svg('0 0 100 100', `
      <g transform="rotate(12 50 50)">
        <rect x="14" y="14" width="72" height="72" rx="16" fill="#dff4ff" fill-opacity=".5" stroke="#fff" stroke-opacity=".8" stroke-width="2.5"/>
        <rect x="26" y="26" width="48" height="48" rx="10" fill="#fff" fill-opacity=".14"/>
        <path d="M28 34q8-9 22-7" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".85"/>
      </g>`),

    droplet: (c) => svg('0 0 100 100', `
      <path d="M50 8S20 44 20 64a30 30 0 0 0 60 0C80 44 50 8 50 8z" fill="${c.glow}" opacity=".92"/>
      <ellipse cx="40" cy="62" rx="6" ry="10" fill="#fff" opacity=".5"/>`),

    pineapple: () => svg('0 0 100 100', `
      <circle cx="50" cy="50" r="46" fill="#c98a12"/>
      <circle cx="50" cy="50" r="40" fill="#ffd84a"/>
      <g stroke="#f2b705" stroke-width="2.5" stroke-linecap="round">${Array.from({ length: 12 }, (_, k) => { const a = (k * Math.PI) / 6; return `<line x1="${(50 + 12 * Math.cos(a)).toFixed(1)}" y1="${(50 + 12 * Math.sin(a)).toFixed(1)}" x2="${(50 + 36 * Math.cos(a)).toFixed(1)}" y2="${(50 + 36 * Math.sin(a)).toFixed(1)}"/>`; }).join('')}</g>
      <circle cx="50" cy="50" r="11" fill="#fff3b0"/>
      <circle cx="38" cy="36" r="9" fill="#fff" opacity=".2"/>`),

    coconut: () => svg('0 0 100 100', `
      <circle cx="50" cy="52" r="42" fill="#5b3a21"/>
      <circle cx="50" cy="52" r="35" fill="#fbf7ee"/>
      <circle cx="50" cy="52" r="26" fill="#f1ebdd"/>
      <path d="M22 30c6-8 16-12 26-12" stroke="#fff" stroke-opacity=".35" stroke-width="4" stroke-linecap="round" fill="none"/>`),

    redApple: () => svg('0 0 100 100', `
      <path d="M50 22c-7-7-19-9-29-3C7 27 7 50 15 66c8 16 21 26 35 22 14 4 27-6 35-22 8-16 8-39-6-47-10-6-22-4-29 3z" fill="#d62839"/>
      <path d="M50 30c-6-5-15-6-23-2-10 6-10 24-4 37 6 13 16 20 27 17 11 3 21-4 27-17 6-13 6-31-4-37-8-4-17-3-23 2z" fill="#fbf1d8"/>
      <g fill="#4a2c17"><ellipse cx="44" cy="54" rx="3" ry="5" transform="rotate(-20 44 54)"/><ellipse cx="56" cy="54" rx="3" ry="5" transform="rotate(20 56 54)"/></g>
      <path d="M50 24c0-8 2-13 6-16" stroke="#6b4423" stroke-width="4" stroke-linecap="round" fill="none"/>
      <path d="M56 12c8-6 16-4 20 0-6 6-14 6-20 0z" fill="#46c46a"/>`),

    // Lightning bolt in the product colour (energy / "nitro" flavours)
    bolt: (c) => svg('0 0 100 100', `
      <path d="M58 6 22 56h24l-8 38 40-54H52z" fill="${c.primary}" stroke="${c.glow}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M54 16 34 46" stroke="#fff" stroke-opacity=".55" stroke-width="4" stroke-linecap="round"/>`),

    // Shaker bottle (accessories)
    shaker(c) {
      const g = uid();
      return svg('0 0 200 240', `
        <defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1b1b1f"/><stop offset=".45" stop-color="#2b2b31"/><stop offset="1" stop-color="#121215"/></linearGradient></defs>
        <rect x="86" y="10" width="28" height="20" rx="6" fill="#0d0d0f"/>
        <path d="M58 30h84l-4 26H62z" fill="#161618"/>
        <path d="M62 56h76l-8 160q-1 14-15 14H85q-14 0-15-14z" fill="url(#${g})"/>
        <path d="M66 70h68" stroke="${c.primary}" stroke-width="3" opacity=".8"/>
        <text x="100" y="140" text-anchor="middle" style="font-family:var(--font-en)" font-style="italic" font-weight="900" font-size="24" fill="#f5f5f5">${esc(state.site.brandName || '')}</text>
        <g fill="#71717a" style="font-family:var(--font-en)" font-size="8" font-weight="700"><text x="122" y="178">400</text><text x="122" y="198">300</text></g>
        <g stroke="#52525b" stroke-width="2"><line x1="110" y1="175" x2="118" y2="175"/><line x1="110" y1="195" x2="118" y2="195"/></g>
        <path d="M74 66l6 140" stroke="#fff" stroke-opacity=".12" stroke-width="6" stroke-linecap="round"/>`);
    },

    bubble: () => svg('0 0 100 100', `
      <circle cx="50" cy="50" r="40" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>
      <path d="M30 40a22 22 0 0 1 14-14" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round" fill="none"/>`),

    /* ----- Supplements ----- */

    // 2D supplement tub: thumbnails, bundles, and the fallback when 3D can't run.
    // Receives the item too, so the label shows its English name.
    tub(c, item = {}) {
      const body = uid(), sweep = uid(), sheen = uid();
      const name = esc(item.nameEn || item.name || '');
      const fit = name.length > 9 ? 'textLength="104" lengthAdjust="spacingAndGlyphs"' : '';
      const brand = esc(state.site.brandName || '');
      const brandFit = brand.length > 7 ? 'textLength="104" lengthAdjust="spacingAndGlyphs"' : '';
      const ridges = Array.from({ length: 21 }, (_, k) => `<line x1="${40 + k * 6}" y1="16" x2="${40 + k * 6}" y2="48"/>`).join('');
      return svg('0 0 200 240', `
        <defs>
          <linearGradient id="${body}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f1f23"/><stop offset="1" stop-color="#0a0a0c"/></linearGradient>
          <linearGradient id="${sweep}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c.primary}" stop-opacity="0"/><stop offset=".35" stop-color="${c.primary}"/><stop offset="1" stop-color="${c.glow}" stop-opacity="0"/></linearGradient>
          <linearGradient id="${sheen}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".18" stop-color="#fff" stop-opacity=".16"/><stop offset=".32" stop-color="#fff" stop-opacity="0"/><stop offset=".85" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".08"/></linearGradient>
        </defs>
        <rect x="34" y="14" width="132" height="36" rx="7" fill="#161618"/>
        <g stroke="#000" stroke-opacity=".55" stroke-width="2">${ridges}</g>
        <rect x="38" y="50" width="124" height="7" fill="#0c0c0e"/>
        <rect x="40" y="57" width="120" height="170" rx="9" fill="url(#${body})"/>
        <polygon points="40,182 160,138 160,152 40,196" fill="url(#${sweep})" opacity=".6"/>
        <rect x="40" y="57" width="120" height="3" fill="${c.primary}"/>
        <rect x="40" y="223" width="120" height="3" fill="${c.primary}"/>
        <text x="100" y="98" text-anchor="middle" style="font-family:var(--font-en)" font-style="italic" font-weight="900" font-size="27" fill="#f5f5f5" ${brandFit}>${brand}</text>
        <text x="100" y="110" text-anchor="middle" style="font-family:var(--font-en)" font-weight="700" font-size="7" letter-spacing="3" fill="${c.glow}">${esc(state.site.brandTagline || '')}</text>
        <text x="100" y="146" text-anchor="middle" style="font-family:var(--font-en)" font-weight="900" font-size="19" fill="#fff" ${fit}>${name}</text>
        <text x="100" y="210" text-anchor="middle" style="font-family:var(--font-en)" font-weight="700" font-size="9" letter-spacing="2" fill="#a1a1aa">${esc(item.servings ? `${item.servings} SERVINGS` : '')}</text>
        <rect x="40" y="57" width="120" height="170" rx="9" fill="url(#${sheen})"/>`);
    },

    appleSlice: () => svg('0 0 100 100', `
      <path d="M50 22c-7-7-19-9-29-3C7 27 7 50 15 66c8 16 21 26 35 22 14 4 27-6 35-22 8-16 8-39-6-47-10-6-22-4-29 3z" fill="#7cc242"/>
      <path d="M50 30c-6-5-15-6-23-2-10 6-10 24-4 37 6 13 16 20 27 17 11 3 21-4 27-17 6-13 6-31-4-37-8-4-17-3-23 2z" fill="#f3f6d2"/>
      <g fill="#4a2c17"><ellipse cx="44" cy="54" rx="3" ry="5" transform="rotate(-20 44 54)"/><ellipse cx="56" cy="54" rx="3" ry="5" transform="rotate(20 56 54)"/></g>
      <path d="M50 24c0-8 2-13 6-16" stroke="#6b4423" stroke-width="4" stroke-linecap="round" fill="none"/>
      <path d="M56 12c8-6 16-4 20 0-6 6-14 6-20 0z" fill="#46c46a"/>`),

    chocolate: () => svg('0 0 100 100', `
      <g transform="rotate(-14 50 50)">
        <path d="M16 26h68v40l-12 8H16z" fill="#4a2a19"/>
        <g fill="#6a3d24">${[0, 1, 2].map((col) => [0, 1].map((row) => `<rect x="${20 + col * 22}" y="${30 + row * 20}" width="18" height="16" rx="3"/>`).join('')).join('')}</g>
        <g fill="#fff" opacity=".18">${[0, 1, 2].map((col) => `<rect x="${21 + col * 22}" y="31" width="16" height="3" rx="1.5"/>`).join('')}</g>
      </g>`),

    vanilla: () => svg('0 0 100 100', `
      <path d="M14 86C34 70 58 44 88 14" stroke="#3b2414" stroke-width="5" stroke-linecap="round" fill="none"/>
      <g transform="translate(46 50)">${[0, 72, 144, 216, 288].map((a) => `<ellipse rx="11" ry="22" cy="-18" fill="#f8efcf" transform="rotate(${a})"/>`).join('')}
        <circle r="10" fill="#f2c94c"/><circle r="4" fill="#e0a526"/></g>`),

    scoop: (c) => svg('0 0 100 100', `
      <g transform="rotate(-24 50 50)">
        <rect x="56" y="44" width="40" height="11" rx="5.5" fill="#d4d4d8"/>
        <ellipse cx="34" cy="50" rx="27" ry="23" fill="#e4e4e7"/>
        <ellipse cx="34" cy="44" rx="22" ry="14" fill="#f4f4f5"/>
        <path d="M14 44c4-14 34-16 40 0-10-6-30-6-40 0z" fill="${c.glow}" opacity=".45"/>
        <ellipse cx="26" cy="58" rx="9" ry="4" fill="#fff" opacity=".5"/>
      </g>`),

    powder(c) {
      const g = uid();
      const puffs = [[50, 52, 30], [30, 58, 20], [70, 60, 22], [42, 36, 18], [62, 38, 16], [24, 44, 12], [78, 44, 12]];
      return svg('0 0 100 100', `
        <defs><radialGradient id="${g}"><stop offset="0" stop-color="${c.glow}" stop-opacity=".75"/><stop offset=".6" stop-color="${c.glow}" stop-opacity=".25"/><stop offset="1" stop-color="${c.glow}" stop-opacity="0"/></radialGradient></defs>
        ${puffs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${g})"/>`).join('')}
        <g fill="#fff" opacity=".7"><circle cx="20" cy="30" r="1.6"/><circle cx="84" cy="28" r="1.2"/><circle cx="88" cy="70" r="1.6"/><circle cx="12" cy="70" r="1.2"/><circle cx="50" cy="18" r="1.4"/></g>`);
    },
  };

  // item (optional) lets art show product-specific text, e.g. the tub label
  function renderArt(key, colors, item) {
    const fn = ART[key];
    if (!fn) console.warn(`[art] Unknown art "${key}". Available: ${Object.keys(ART).join(', ')}`);
    return (fn || ART.bubble)(colors || { primary: state.site.brandColor, glow: state.site.brandColor }, item);
  }


  /* ==========================================================================
     B3. ICONS — simple line icons (24×24, use currentColor)
     ========================================================================== */
  const ICONS = {
    leaf:   '<path d="M5 19c0-8 6-14 15-14 0 9-6 15-14 15"/><path d="M5 19l8-8"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    bolt:   '<path d="M13 3 5 14h6l-1 7 8-11h-6l1-7z"/>',
    truck:  '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/>',
    heart:  '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    clock:  '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    pin:    '<path d="M12 21s7-6.3 7-12a7 7 0 0 0-14 0c0 5.7 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    phone:  '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    mail:   '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    chat:   '<path d="M4 20l1.4-4A8 8 0 1 1 8.5 19z"/><path d="M9 10.5c.5 2 2 3.5 4 4"/>',
    camera: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/>',
    note:   '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.5 2.6 2.4 4.5 5 5"/>',   // TikTok-style note
    fb:     '<path d="M14 21v-7h2.5l.5-3H14V9.2c0-.9.3-1.6 1.6-1.6H17V5a17 17 0 0 0-2.2-.1C12.4 4.9 11 6.3 11 8.9V11H8.5v3H11v7"/>',
    globe:  '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    arrow:  '<path d="M5 12h14M13 6l6 6-6 6"/>',
    cart:   '<path d="M16 11V7a4 4 0 0 0-8 0v4"/><path d="M5 9h14l1 12H4z"/>',
    plus:   '<path d="M12 5v14M5 12h14"/>',
    minus:  '<path d="M5 12h14"/>',
    rotate: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    eye:    '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  };
  const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] || ICONS.leaf}</svg>`;


  /* ==========================================================================
     B4. STATE & STORAGE
     `state` is the live copy of ZONE A. The dashboard edits a draft of it and
     can save the editable parts to localStorage. If ZONE A changes later
     (fingerprint mismatch), old local edits are discarded automatically so
     the team never sees stale data by surprise.
     ========================================================================== */
  const DEFAULTS = {
    site: SITE_CONFIG, sections: SECTIONS, intro: INTRO_DATA, products: PRODUCTS_DATA, bundles: BUNDLES_DATA,
    catalogExtras: MORE_CATALOG, about: ABOUT_DATA, features: FEATURES_DATA,
    process: PROCESS_DATA, testimonials: TESTIMONIALS_DATA, contact: CONTACT_DATA,
  };
  // state key → constant name in ZONE A (used by the dashboard export)
  const EXPORT_NAMES = {
    site: 'SITE_CONFIG', sections: 'SECTIONS', intro: 'INTRO_DATA', products: 'PRODUCTS_DATA', bundles: 'BUNDLES_DATA',
    catalogExtras: 'MORE_CATALOG', about: 'ABOUT_DATA', features: 'FEATURES_DATA',
    process: 'PROCESS_DATA', testimonials: 'TESTIMONIALS_DATA', contact: 'CONTACT_DATA',
  };
  const EDITABLE = ['site', 'sections', 'products', 'bundles'];   // what the dashboard can change
  const FINGERPRINT = hash(JSON.stringify(DEFAULTS));
  const ADMIN = SITE_CONFIG.admin || {};
  let usingLocalEdits = false;

  // Fill in missing fields so half-written data never crashes the page
  function normalizeItem(item, i, prefix) {
    item.id = item.id || `${prefix}${i + 1}`;
    item.name = item.name ?? '';
    item.price = num(item.price, 0);
    item.tags = Array.isArray(item.tags) ? item.tags : [];
    item.theme = { primary: state.site.brandColor, glow: state.site.brandColor, ...(item.theme || {}) };
    item.media = { type: 'image', art: 'cup', ...(item.media || {}) };
    item.satellites = Array.isArray(item.satellites) ? item.satellites : [];
    item.flavors = Array.isArray(item.flavors) ? item.flavors : [];
    item.badges = Array.isArray(item.badges) ? item.badges : [];
    return item;
  }
  function normalize() {
    state.products.forEach((p, i) => normalizeItem(p, i, 'p'));
    state.catalogExtras.forEach((p, i) => normalizeItem(p, i, 'x'));
    state.bundles.forEach((b) => { b.items = Array.isArray(b.items) ? b.items : []; b.discount = num(b.discount, 0); });
  }

  function loadState() {
    const s = clone(DEFAULTS);
    if (!ADMIN.enabled) return s;
    try {
      const saved = JSON.parse(localStorage.getItem(ADMIN.storageKey) || 'null');
      if (saved && saved.fingerprint === FINGERPRINT) {
        EDITABLE.forEach((k) => { if (saved.data?.[k]) s[k] = saved.data[k]; });
        usingLocalEdits = true;
      } else if (saved) {
        localStorage.removeItem(ADMIN.storageKey);
        console.info('[dashboard] script.js changed since local edits were saved — local edits were discarded.');
      }
    } catch { /* storage blocked (private mode) → just use script.js data */ }
    return s;
  }
  function saveState() {
    const data = Object.fromEntries(EDITABLE.map((k) => [k, state[k]]));
    try {
      localStorage.setItem(ADMIN.storageKey, JSON.stringify({ fingerprint: FINGERPRINT, savedAt: Date.now(), data }));
      usingLocalEdits = true;
      return true;
    } catch { return false; }
  }
  function clearState() {
    try { localStorage.removeItem(ADMIN.storageKey); } catch { /* ignore */ }
    usingLocalEdits = false;
  }

  let state = loadState();
  normalize();


  /* ==========================================================================
     B5. SHARED PIECES — used by several sections
     ========================================================================== */

  // Products + catalog-only extras, in that order
  const catalogItems = () => [...state.products, ...state.catalogExtras];

  // Catalog cards: a product whose flavours have their own id (a real SKU, e.g. its own jar)
  // gets one card per flavour; everything else gets one card. → [{ item, k, title }]
  const catalogCards = () => catalogItems().flatMap((item) =>
    item.flavors?.length && item.flavors.every((f) => f.id)
      ? item.flavors.map((f, k) => ({ item, k, title: f.full || `${item.name} — ${f.name}` }))
      : [{ item, k: undefined, title: item.name }]);

  // A bundle reference: number = 1-based product position, string = id
  function resolveRef(ref) {
    if (typeof ref === 'number' || /^\d+$/.test(String(ref))) return state.products[Number(ref) - 1];
    return catalogItems().find((p) => p.id === ref);
  }

  // Small static picture of an item (catalog cards, bundles, quick view).
  // Flavours with their own `thumb` image win: pass k for a fixed flavour, or leave it out
  // to follow the chosen flavour (those images update live via data-thumb-for).
  function thumbMarkup(item, k) {
    const m = item.media || {};
    const f = item.flavors?.length ? item.flavors[k ?? flavorIndex(item)] : null;
    if (f?.thumb) {
      const live = k === undefined ? `data-thumb-for="${esc(item.id)}"` : '';
      return `<img src="${esc(f.thumb)}" alt="${esc(f.full || item.name)}" loading="lazy" decoding="async" ${live}>`;
    }
    if (m.type === '3d') return renderArt(m.art || 'tub', item.theme, item);
    if (m.type === 'video') return m.poster ? `<img src="${esc(m.poster)}" alt="" loading="lazy">` : renderArt(m.art, item.theme);
    if (m.src && m.type !== 'card') return `<img src="${esc(m.src)}" alt="" loading="lazy">`;
    return renderArt(m.art, item.theme, item);
  }

  function sectionHead(sec, center = false) {
    if (!sec.title && !sec.eyebrow) return '';
    return `
      <header class="section__head ${center ? 'section__head--center' : ''} reveal">
        ${sec.eyebrow ? `<span class="eyebrow">${esc(sec.eyebrow)}</span>` : ''}
        ${sec.title ? `<h2 class="section__title">${esc(sec.title)}</h2>` : ''}
        ${sec.subtitle ? `<p class="section__subtitle">${esc(sec.subtitle)}</p>` : ''}
      </header>`;
  }

  // Wraps a section body; every other section gets the softer background
  let sectionCount = 0;
  const sectionShell = (sec, inner) =>
    `<section class="section ${sectionCount++ % 2 ? 'section--soft' : ''}" id="${esc(sec.id)}">
       <div class="container">${inner}</div>
     </section>`;

  const orderButton = (label, text, cls = 'btn--primary') =>
    `<a class="btn ${cls}" href="${esc(waLink(text))}" target="_blank" rel="noopener">${icon('chat')}${esc(label)}</a>`;

  /* ---------- Flavours: one choice per product, shared by stage / quick view / cart / 3D ---------- */
  const flavorChoice = {};                                   // product id → chosen flavour index
  const flavorIndex = (p) => clamp(flavorChoice[p.id] ?? 0, 0, Math.max(0, p.flavors.length - 1));
  const currentFlavor = (p) => p.flavors[flavorIndex(p)];
  // A flavour may carry its own theme (stage colours follow the chosen flavour)
  const themeOf = (p) => currentFlavor(p)?.theme || p.theme;

  function flavorPicker(p) {
    if (p.flavors.length < 2) return '';                       // a single flavour needs no picker
    const sel = flavorIndex(p);
    return `<div class="flavors" role="group" aria-label="${esc(t('chooseFlavor'))}">${p.flavors.map((f, k) => `
      <button class="flavor" type="button" data-flavor="${esc(p.id)}" data-flavor-index="${k}" aria-pressed="${k === sel}" style="--f:${esc(f.color || p.theme.primary)}">
        <span class="flavor__dot" aria-hidden="true"></span>${esc(f.name)}
      </button>`).join('')}
    </div>`;
  }

  // Listeners that react to a flavour change (the stage registers one for satellites + 3D label)
  const flavorListeners = new Set();
  function setFlavor(productId, index) {
    flavorChoice[productId] = index;
    $$(`[data-flavor="${CSS.escape(productId)}"]`).forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.flavorIndex) === index)));
    // Thumbnails that follow the chosen flavour (bundles, quick view)
    const p = catalogItems().find((x) => x.id === productId);
    const thumb = p?.flavors[index]?.thumb;
    if (thumb) $$(`img[data-thumb-for="${CSS.escape(productId)}"]`).forEach((img) => { img.src = thumb; });
    flavorListeners.forEach((fn) => fn(productId, index));
  }

  /* ---------- Buy buttons: "add to cart" when the cart is on, otherwise direct WhatsApp ---------- */
  const cartOn = () => !!state.site.cart?.enabled;
  // kind: 'product' | 'bundle' | 'builder' — ref: product id / bundle index
  function buyButton(kind, ref, waText, cls = 'btn--primary') {
    if (!cartOn()) return orderButton(t('order'), waText, cls);
    return `<button class="btn ${cls}" type="button" data-add="${kind}" data-ref="${esc(ref)}">${icon('cart')}${esc(t('addToCart'))}</button>`;
  }


  /* ==========================================================================
     B6. SECTIONS
     Each section type = { render(sec) → HTML string, init(sec, signal)? }.
     AR: عشان تضيف نوع قسم جديد: ضيفه في SECTION_TYPES، وضيف سطر في SECTIONS.
     EN: To add a new section type, add it to SECTION_TYPES and list it in SECTIONS.
     ========================================================================== */

  /* ---------- B6.1 STAGE — pinned product story ---------- */

  // One slide per product, plus the optional "More" slide at the end
  function stageSlides() {
    const slides = state.products.map((p) => ({ kind: 'product', item: p, theme: p.theme }));
    const more = state.site.stage?.moreSlide;
    if (more?.enabled) slides.push({ kind: 'more', item: more, theme: more.theme || { primary: state.site.brandColor, glow: state.site.brandColor } });
    return slides;
  }

  // sel = chosen flavour index; satellites tagged with another flavour start hidden (is-off)
  function satelliteMarkup(s, i, colors, sel = -1) {
    const back = s.layer === 'back';
    const style = [
      `--x:${num(s.x)}`, `--y:${num(s.y)}`, `--size:${num(s.size, 80)}`,
      `--depth:${num(s.depth, back ? 0.4 : 1)}`, `--rot:${num(s.rotate, 10)}deg`, `--i:${i}`,
      `--float-dur:${num(s.speed, 4 + (i % 3))}s`, `--float-delay:${(-i * 0.7).toFixed(1)}s`,
    ].join(';');
    const art = s.src ? `<img src="${esc(s.src)}" alt="" loading="lazy">` : renderArt(s.art, { ...colors, ...(s.colors || {}) });
    const tagged = s.flavor !== undefined && s.flavor !== '';
    const flavor = tagged ? `data-flavor-sat="${num(s.flavor)}"` : '';
    const off = tagged && num(s.flavor) !== sel ? 'is-off' : '';
    return `<div class="sat ${back ? 'sat--back' : ''} ${off}" ${flavor} style="${style}"><div class="sat__parallax"><div class="sat__burst"><div class="sat__float">${art}</div></div></div></div>`;
  }

  function heroMarkup(slide) {
    if (slide.kind === 'more') {
      return `<div class="hero-more"><strong>+${fmtNumber(catalogCards().length)}</strong><span>${esc(t('items'))}</span></div>`;
    }
    const p = slide.item, m = p.media;
    // 3D: the 2D tub shows until tub3d.js is ready (and stays if WebGL isn't available)
    if (m.type === '3d') return `<div class="hero__fallback">${thumbMarkup(p)}</div>`;   // render image or 2D tub
    if (m.type === 'card') {
      const badges = (m.badges || []).map((b) => `<span class="chip">${esc(b)}</span>`).join('');
      return `<div class="hero-card"><div class="hero-card__art">${renderArt(m.art, p.theme)}</div><p class="hero-card__title">${esc(p.name)}</p><div class="hero-card__badges">${badges}</div></div>`;
    }
    if (m.type === 'video' && m.src) {
      return `<video src="${esc(m.src)}" ${m.poster ? `poster="${esc(m.poster)}"` : ''} muted loop playsinline preload="metadata"></video>`;
    }
    if (m.src && m.type === 'image') return `<img src="${esc(m.src)}" alt="">`;
    return renderArt(m.art, p.theme);   // image without src, or video without src → SVG art
  }

  function visualMarkup(slide, i) {
    let sats = slide.kind === 'product' ? slide.item.satellites : [];
    let satColors = slide.theme;
    // "More" slide: mini pictures of the first catalog items orbit the counter
    if (slide.kind === 'more') {
      const spots = [[-36, -30, 'back'], [36, -32, 'back'], [-40, 26, 'front'], [40, 28, 'front'], [0, -46, 'back'], [0, 46, 'front']];
      return `<div class="slide-visual" data-slide="${i}">
          ${catalogCards().slice(0, spots.length).map((card, k) => {
            const [x, y, layer] = spots[k];
            const style = `--x:${x};--y:${y};--size:110;--depth:${layer === 'back' ? 0.4 : 1};--rot:8deg;--i:${k};--float-dur:${4 + (k % 3)}s;--float-delay:${-k * 0.6}s`;
            return `<div class="sat ${layer === 'back' ? 'sat--back' : ''}" style="${style}"><div class="sat__parallax"><div class="sat__burst"><div class="sat__float">${thumbMarkup(card.item, card.k)}</div></div></div></div>`;
          }).join('')}
          <div class="hero"><div class="hero__float">${heroMarkup(slide)}</div></div>
        </div>`;
    }
    const sel = slide.item.flavors?.length ? flavorIndex(slide.item) : -1;
    return `<div class="slide-visual ${slide.item.media.type === '3d' ? 'slide-visual--3d' : ''}" data-slide="${i}">
        ${sats.map((s, k) => satelliteMarkup(s, k, satColors, sel)).join('')}
        <div class="hero"><div class="hero__float">${heroMarkup(slide)}</div></div>
      </div>`;
  }

  function textMarkup(slide, i, total) {
    const p = slide.item;
    if (slide.kind === 'more') {
      return `<article class="slide-text" data-slide="${i}">
          <p class="slide-text__index" style="--d:0">${pad(i + 1)} / ${pad(total)}</p>
          <h3 class="slide-text__name" style="--d:1">${esc(p.title)}</h3>
          <p class="slide-text__tagline" style="--d:2">${esc(p.tagline)}</p>
          <p class="slide-text__desc" style="--d:3">${esc(p.description)}</p>
          <div class="slide-text__footer" style="--d:4">
            <a class="btn btn--theme" href="${esc(p.target || '#catalog')}">${esc(p.cta)} ${icon('arrow')}</a>
          </div>
        </article>`;
    }
    // Optional blocks (badges, English line, flavours) appear only when the data has them
    return `<article class="slide-text ${p.flavors.length > 1 ? 'slide-text--flavors' : ''}" data-slide="${i}">
        <div class="slide-text__index" style="--d:0">
          <span><span class="font-en">${pad(i + 1)}</span> — ${esc(p.category)}</span>
          ${p.badges.map((b) => `<span class="chip">${esc(b)}</span>`).join('')}
        </div>
        <h3 class="slide-text__name" style="--d:1">${esc(p.name)}</h3>
        ${p.subtitle ? `<p class="slide-text__sub font-en" style="--d:1">${esc(p.subtitle)}</p>` : ''}
        <p class="slide-text__tagline" style="--d:2">${esc(p.tagline)}</p>
        <p class="slide-text__desc" style="--d:3">${esc(p.description)}</p>
        <div class="slide-text__tags" style="--d:4">${p.tags.map((tag) => `<span class="chip">${esc(tag)}</span>`).join('')}</div>
        ${p.flavors.length ? `<div class="slide-text__flavors" style="--d:4">${flavorPicker(p)}</div>` : ''}
        <div class="slide-text__footer" style="--d:5">
          <span class="price">${fmtPrice(p.price)}</span>
          ${buyButton('product', p.id, orderText(`${p.name} — ${fmtPrice(p.price)}`), 'btn--theme')}
          <button class="btn btn--ghost" type="button" data-quickview="${esc(p.id)}">${esc(t('quickView'))}</button>
        </div>
      </article>`;
  }

  // Spec handed to tub3d.js for the label of product p (with its chosen flavour)
  function tubSpec(p) {
    const flavor = currentFlavor(p);
    return {
      key: flavor?.id || `${p.id}|${flavorIndex(p)}`, productId: p.id,
      model: flavor?.model || p.media.model,                    // real jar (.glb) if there is one
      name: p.nameEn || p.name, subtitle: p.subtitle, nameAr: p.name,
      flavor, servings: p.servings, net: p.netWeight, theme: themeOf(p),
      labelSrc: p.media.label,
    };
  }

  function renderStage(sec) {
    const slides = stageSlides();
    if (!slides.length) return '';
    const N = slides.length;
    const dots = slides.map((s, i) =>
      `<button class="stage__dot" type="button" data-goto="${i}" aria-label="${esc(s.kind === 'more' ? s.item.title : s.item.name)}" aria-current="false"></button>`).join('');
    return `
      <section class="stage" id="${esc(sec.id)}" style="--slides:${N}" aria-label="${esc(sec.title || sec.nav || '')}">
        <div class="stage__sticky">
          <div class="stage__bg">
            <div class="stage__marks" aria-hidden="true">${slides.map((s) => `<span class="stage__mark font-en">${esc(s.item.nameEn || '')}</span>`).join('')}</div>
          </div>
          <div class="container stage__layout">
            <div class="stage__texts">${slides.map((s, i) => textMarkup(s, i, N)).join('')}</div>
            <div class="stage__visuals" aria-hidden="true">
              ${slides.map(visualMarkup).join('')}
              ${slides.some((s) => s.item.media?.type === '3d') ? '<div class="stage__tub is-off"></div>' : ''}
            </div>
          </div>
          <p class="stage__hint">${esc(t('scrollHint'))}</p>
          <div class="stage__hud">
            <div class="container stage__hud-inner">
              <p class="stage__counter" aria-hidden="true"><b data-current>${pad(1)}</b> / ${pad(N)}</p>
              <div class="stage__progress" aria-hidden="true"><span></span></div>
              <div class="stage__dots" role="group" aria-label="${esc(sec.title || '')}">${dots}</div>
            </div>
          </div>
        </div>
      </section>`;
  }

  function initStage(sec, signal) {
    const stage = document.getElementById(sec.id);
    if (!stage) return;
    const slides = stageSlides();
    const texts = $$('.slide-text', stage);
    const visuals = $$('.slide-visual', stage);
    const dots = $$('.stage__dot', stage);
    const counter = $('[data-current]', stage);
    const bar = $('.stage__progress span', stage);
    const hint = $('.stage__hint', stage);
    const marks = $$('.stage__mark', stage);
    const N = slides.length;
    let current = -1;
    let tub = null;                 // tub3d.js controller once it's ready

    // Videos with a broken src fall back to the SVG art
    $$('video', stage).forEach((video) => {
      video.addEventListener('error', () => {
        const i = Number(video.closest('.slide-visual').dataset.slide);
        const p = slides[i].item;
        console.warn(`[stage] Video for "${p.name}" failed to load (${p.media.src}) — showing the art instead.`);
        video.replaceWith(document.createRange().createContextualFragment(renderArt(p.media.art, p.theme)));
      }, { once: true, signal });
    });

    function setActive(i) {
      if (i === current) return;
      current = i;
      texts.forEach((el, k) => el.classList.toggle('is-active', k === i));
      visuals.forEach((el, k) => {
        el.classList.toggle('is-active', k === i);
        const video = el.querySelector('video');
        if (video) { if (k === i) video.play().catch(() => {}); else video.pause(); }
      });
      dots.forEach((d, k) => d.setAttribute('aria-current', String(k === i)));
      marks.forEach((el, k) => el.classList.toggle('is-active', k === i));
      syncTub();
      if (counter) counter.textContent = pad(i + 1);
      applyTheme(slides[i]);
      if (i > 0) hint?.classList.add('is-hidden');
    }

    // Theme morph: CSS animates the registered custom properties (flavour theme wins)
    function applyTheme(slide) {
      const theme = slide.kind === 'product' ? themeOf(slide.item) : slide.theme;
      stage.style.setProperty('--theme-primary', theme.primary);
      stage.style.setProperty('--theme-glow', theme.glow);
      stage.style.setProperty('--theme-ink', inkFor(theme.primary));
    }

    const range = () => Math.max(1, stage.offsetHeight - window.innerHeight);
    const progressNow = () => clamp(-stage.getBoundingClientRect().top / range(), 0, 1);
    function update(progress) {
      bar?.style.setProperty('--p', progress.toFixed(4));
      setActive(N > 1 ? Math.round(progress * (N - 1)) : 0);
    }

    if (window.gsap && window.ScrollTrigger) {
      // GSAP path: precise progress + snapping to the nearest product
      const snap = state.site.stage?.snap && N > 1 && !REDUCED
        ? { snapTo: 1 / (N - 1), duration: { min: 0.25, max: 0.7 }, delay: 0.08, ease: 'power2.inOut' }
        : false;
      window.ScrollTrigger.create({ trigger: stage, start: 'top top', end: 'bottom bottom', snap, onUpdate: (self) => update(self.progress) });
    } else {
      // Fallback path (GSAP not loaded): plain scroll listener, same result minus snapping
      let ticking = false;
      window.addEventListener('scroll', () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => { ticking = false; update(progressNow()); });
      }, { passive: true, signal });
      window.addEventListener('resize', () => update(progressNow()), { signal });
    }
    update(progressNow());

    // 3D tub: one shared canvas. It shows on 3D slides and hides on the others.
    function syncTub() {
      if (!tub || current < 0) return;
      const slide = slides[current];
      if (slide.kind === 'product' && slide.item.media.type === '3d') tub.show(tubSpec(slide.item));
      else tub.hide();
      // Warm up the next/previous jar while the browser is idle (models are ~1 MB each)
      const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 600));
      idle(() => [current + 1, current - 1].forEach((k) => {
        const s = slides[k];
        if (tub && s?.kind === 'product' && s.item.media.type === '3d') tub.preload(tubSpec(s.item));
      }));
    }
    const tubBox = $('.stage__tub', stage);
    // Three.js + models are only downloaded when the stage is about to be seen
    const startTub = () => window.Tub3D.create(tubBox, {
        reduced: REDUCED, logoSrc: state.site.logoSrc,
        brand: state.site.brandName, brandSub: state.site.brandTagline,
        text: state.site.tubText,            // optional: words printed on the label (see tub3d.js → TEXT)
        onFirstShow: () => stage.classList.add('has-3d'),   // hide the 2D fallback only once a jar is on screen
      })
        .then((controller) => {
          if (signal.aborted) { controller.destroy(); return; }    // page was re-rendered meanwhile
          tub = controller;
          signal.addEventListener('abort', () => controller.destroy());
          syncTub();
        })
        .catch((err) => console.info('[stage] 3D tub unavailable — showing the 2D tub instead.', err?.message || err));
    // Opened by double-click (file://)? Browsers block loading .glb models there, so if this site uses
    // real models we keep the static render images instead of a less realistic drawn jar.
    const usesModels = slides.some((sl) => sl.kind === 'product' && (sl.item.media.model || sl.item.flavors.some((f) => f.model)));
    if (location.protocol === 'file:' && usesModels) console.info('[stage] Opened from file:// — showing jar images; 3D models load when the site is served (hosting or a local server).');
    else if (tubBox && window.Tub3D) {
      const near = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        startTub();
      }, { rootMargin: '600px 0px' });
      near.observe(stage);
      observers.push(near);
    }

    // Flavour change: swap satellites + redraw the 3D label for that product
    const onFlavor = (productId, index) => {
      slides.forEach((slide, k) => {
        if (slide.kind !== 'product' || slide.item.id !== productId) return;
        $$('.sat[data-flavor-sat]', visuals[k]).forEach((sat) => sat.classList.toggle('is-off', Number(sat.dataset.flavorSat) !== index));
        if (k === current) applyTheme(slide);
        if (tub && k === current && slide.item.media.type === '3d') tub.update(tubSpec(slide.item));
      });
    };
    flavorListeners.add(onFlavor);
    signal.addEventListener('abort', () => flavorListeners.delete(onFlavor));

    // Dots jump to their product
    dots.forEach((dot) => dot.addEventListener('click', () => {
      const i = Number(dot.dataset.goto);
      const top = stage.getBoundingClientRect().top + window.scrollY + (N > 1 ? (i / (N - 1)) * range() : 0);
      window.scrollTo({ top, behavior: REDUCED ? 'auto' : 'smooth' });
    }, { signal }));

    // Mouse parallax: writes --mx / --my (-1…1); CSS moves each satellite by its depth
    if (state.site.stage?.parallax && !REDUCED && FINE_POINTER) {
      const sticky = $('.stage__sticky', stage);
      let raf = 0;
      sticky.addEventListener('pointermove', (e) => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          sticky.style.setProperty('--mx', ((e.clientX / window.innerWidth - 0.5) * 2).toFixed(3));
          sticky.style.setProperty('--my', ((e.clientY / window.innerHeight - 0.5) * 2).toFixed(3));
          tub?.setPointer((e.clientX / window.innerWidth - 0.5) * 2, (e.clientY / window.innerHeight - 0.5) * 2);
        });
      }, { signal });
      sticky.addEventListener('pointerleave', () => { sticky.style.setProperty('--mx', 0); sticky.style.setProperty('--my', 0); tub?.setPointer(0, 0); }, { signal });
    }
  }


  /* ---------- B6.2 BUNDLES + "build your own" ---------- */

  // Background that blends the colours of every product in the bundle
  function blendBackground(items) {
    const colors = items.map((p) => p.theme.primary);
    if (colors.length === 1) colors.push(colors[0]);
    const stops = colors.map((c, k) => `color-mix(in srgb, ${c} 24%, var(--surface)) ${Math.round((k / (colors.length - 1)) * 100)}%`);
    return `linear-gradient(135deg, ${stops.join(', ')})`;
  }

  function bundleVisual(items) {
    return items.map((p) => `<div class="bundle__item">${thumbMarkup(p)}</div>`).join('<span class="bundle__plus" aria-hidden="true">+</span>');
  }

  // A bundle may set its final price directly (price), or a % discount (discount)
  function bundlePricing(items, discount, fixedPrice) {
    const original = items.reduce((sum, p) => sum + p.price, 0);
    const final = num(fixedPrice, 0) > 0 ? num(fixedPrice) : Math.round(original * (1 - discount / 100));
    return { original, final, saved: original - final, percent: original ? Math.round((1 - final / original) * 100) : 0 };
  }
  const fmtPercent = (n) => fmtNumber(n / 100, { style: 'percent' });

  function bundleCard(b, index) {
    const items = b.items.map(resolveRef);
    if (!items.length || items.some((p) => !p)) {
      console.warn(`[bundles] Bundle #${index + 1} (${JSON.stringify(b.items)}) points to a product that doesn't exist — skipped.`);
      return '';
    }
    const title = b.title || items.map((p) => p.name).join(' + ');
    const { original, final, saved, percent } = bundlePricing(items, b.discount, b.price);
    // Items with more than one flavour get a small picker ("any flavour" bundles)
    const pickers = items.filter((p) => p.flavors.length > 1).map((p) => `
      <div class="bundle__pick"><span>${esc(p.name)}</span>${flavorPicker(p)}</div>`).join('');
    return `
      <article class="bundle reveal" style="--bundle-bg:${esc(blendBackground(items))}">
        ${percent > 0 ? `<span class="bundle__badge">${esc(t('save'))} ${fmtPercent(percent)}</span>` : ''}
        ${b.tag ? `<span class="bundle__tag">${esc(b.tag)}</span>` : ''}
        <div class="bundle__visual">${bundleVisual(items)}</div>
        <h3 class="bundle__title">${esc(title)}</h3>
        <p class="bundle__items">${items.map((p) => esc(p.name)).join(' + ')}</p>
        ${b.gift ? `<p class="bundle__gift">${icon('heart')}${esc(b.gift)}</p>` : ''}
        ${pickers ? `<div class="bundle__picks">${pickers}</div>` : ''}
        <p class="bundle__tag">${esc(t('youSave'))} ${fmtPrice(saved)}</p>
        <div class="bundle__footer">
          <p class="price">${fmtPrice(final)}<del>${fmtPrice(original)}</del></p>
          ${buyButton('bundle', index, orderText(`${title} — ${fmtPrice(final)}`), 'btn--primary btn--sm')}
        </div>
      </article>`;
  }

  function renderBundles(sec) {
    const builder = state.site.builder || {};
    const size = clamp(num(builder.size, 2), 2, 4);
    const options = state.products.map((p, i) => `<option value="${i}">${esc(p.name)} — ${fmtPrice(p.price)}</option>`).join('');
    const pickers = Array.from({ length: size }, (_, k) => `
      <label class="field"><span>${esc(t('pick'))} ${fmtNumber(k + 1)}</span>
        <select data-builder-pick>${options}</select>
      </label>`).join('');
    return sectionShell(sec, `
      ${sectionHead(sec)}
      <div class="bundles__grid">${state.bundles.map(bundleCard).join('')}</div>
      ${builder.enabled && state.products.length ? `
        <div class="builder reveal" id="builder">
          <div>
            <h3 class="section__title" style="font-size:var(--fs-lg)">${esc(builder.title)}</h3>
            <p class="section__subtitle" style="font-size:var(--fs-base)">${esc(builder.subtitle)}</p>
            <div class="builder__pickers">${pickers}</div>
          </div>
          <div class="builder__result" data-builder-result aria-live="polite"></div>
        </div>` : ''}`);
  }

  function initBundles(sec, signal) {
    const box = $('#builder');
    if (!box) return;
    const selects = $$('[data-builder-pick]', box);
    const result = $('[data-builder-result]', box);
    const discount = num(state.site.builder.discount, 0);
    selects.forEach((s, k) => { s.value = String(k % state.products.length); });   // sensible defaults: 1st, 2nd …

    function draw() {
      const items = selects.map((s) => state.products[Number(s.value)]);
      const { original, final } = bundlePricing(items, discount);
      const names = items.map((p) => p.name).join(' + ');
      box.style.background = blendBackground(items);
      result.innerHTML = `
        <div class="bundle__visual">${bundleVisual(items)}</div>
        <p class="bundle__title">${esc(names)}</p>
        <p class="price">${fmtPrice(final)}<del>${fmtPrice(original)}</del></p>
        ${buyButton('builder', '', orderText(`${names} — ${fmtPrice(final)}`))}`;
    }
    selects.forEach((s) => s.addEventListener('change', draw, { signal }));
    draw();
  }


  /* ---------- B6.3 CATALOG + quick view ---------- */

  function renderCatalog(sec) {
    const cards = catalogCards();
    const categories = [...new Set(cards.map((c) => c.item.category).filter(Boolean))];
    const chips = [`<button class="chip" type="button" data-filter="*" aria-pressed="true">${esc(t('all'))}</button>`,
      ...categories.map((c) => `<button class="chip" type="button" data-filter="${esc(c)}" aria-pressed="false">${esc(c)}</button>`)].join('');
    const cardsHtml = cards.map(({ item: p, k, title }) => `
      <article class="card reveal" data-category="${esc(p.category)}" style="--c:${esc((k !== undefined && p.flavors[k].theme?.primary) || p.theme.primary)}">
        <div class="card__media">${thumbMarkup(p, k)}</div>
        <div class="card__body">
          ${p.category ? `<span class="chip" style="align-self:flex-start">${esc(p.category)}</span>` : ''}
          <h3 class="card__title">${esc(title)}</h3>
          ${p.servings ? `<p class="card__note">${fmtNumber(p.servings)} ${esc(t('servings'))} · ${fmtPrice(Math.round(p.price / p.servings))} ${esc(t('perServing'))}</p>` : ''}
          <div class="card__meta">
            <span class="price">${fmtPrice(p.price)}</span>
            <button class="btn btn--ghost btn--sm" type="button" data-quickview="${esc(p.id)}" ${k !== undefined ? `data-qv-flavor="${k}"` : ''}>${icon('eye')}${esc(t('quickView'))}</button>
          </div>
        </div>
      </article>`).join('');
    return sectionShell(sec, `
      ${sectionHead(sec)}
      ${categories.length > 1 ? `<div class="catalog__filters" role="group" aria-label="${esc(sec.title || '')}">${chips}</div>` : ''}
      <div class="catalog__grid">${cardsHtml}</div>`);
  }

  function initCatalog(sec, signal) {
    const root = document.getElementById(sec.id);
    if (!root) return;
    const chips = $$('[data-filter]', root);
    const cards = $$('.card', root);
    chips.forEach((chip) => chip.addEventListener('click', () => {
      const f = chip.dataset.filter;
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      cards.forEach((card) => {
        card.hidden = f !== '*' && card.dataset.category !== f;
        card.classList.add('is-visible');   // filtered-in cards appear immediately
      });
    }, { signal }));
  }

  function openQuickView(id, k) {
    const p = catalogItems().find((x) => x.id === id);
    const dialog = $('#quickview');
    if (!p || !dialog) return;
    if (k !== undefined && p.flavors[k]) setFlavor(p.id, k);  // opened from a flavour's card
    dialog.style.setProperty('--c', p.theme.primary);
    dialog.innerHTML = `
      <button class="icon-btn quickview__close" type="button" data-close aria-label="${esc(t('close'))}">✕</button>
      <div class="quickview__inner">
        <div class="quickview__media">${thumbMarkup(p)}</div>
        <div class="quickview__body">
          ${p.category ? `<span class="chip" style="align-self:flex-start">${esc(p.category)}</span>` : ''}
          <h2 id="quickview-title" class="section__title">${esc(p.name)}</h2>
          ${p.subtitle ? `<p class="slide-text__sub font-en" style="margin:0">${esc(p.subtitle)}</p>` : ''}
          ${p.tagline ? `<p style="color:${esc(p.theme.glow)}">${esc(p.tagline)}</p>` : ''}
          <p style="color:var(--muted)">${esc(p.description)}</p>
          ${p.tags.length ? `<div class="slide-text__tags" style="margin:0">${p.tags.map((tag) => `<span class="chip">${esc(tag)}</span>`).join('')}</div>` : ''}
          ${flavorPicker(p)}
          <p class="price">${fmtPrice(p.price)}</p>
          ${buyButton('product', p.id, orderText(`${p.name} — ${fmtPrice(p.price)}`), 'btn--primary btn--block')}
        </div>
      </div>`;
    dialog.showModal();
  }


  /* ---------- B6.4 ABOUT + counters ---------- */

  function renderAbout(sec) {
    const a = state.about || {};
    const stats = (a.stats || []).map((s) => {
      const final = `${s.prefix || ''}${fmtNumber(num(s.value))}${s.suffix || ''}`;
      return `<div class="stat">
          <span class="stat__value"><span class="sr-only">${esc(final)}</span><span aria-hidden="true" data-count="${num(s.value)}" data-prefix="${esc(s.prefix || '')}" data-suffix="${esc(s.suffix || '')}">${esc(final)}</span></span>
          <span class="stat__label">${esc(s.label)}</span>
        </div>`;
    }).join('');
    return sectionShell(sec, `
      <div class="about__grid">
        <div class="about__text reveal">
          ${sectionHead(sec).replace(' reveal', '')}
          ${(a.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join('')}
        </div>
        <div class="stats reveal">${stats}</div>
      </div>`);
  }

  function initCounters(sec) {
    const els = $$(`#${CSS.escape(sec.id)} [data-count]`);
    if (!els.length || REDUCED) return;              // reduced motion: final numbers stay as they are
    const io = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      countUp(entry.target);
    }), { threshold: 0.6 });
    observers.push(io);
    els.forEach((el) => { el.textContent = `${el.dataset.prefix}${fmtNumber(0)}${el.dataset.suffix}`; io.observe(el); });
  }

  function countUp(el) {
    const to = Number(el.dataset.count);
    const decimals = (String(to).split('.')[1] || '').length;
    const start = performance.now(), duration = 1600;
    const tick = (now) => {
      const p = clamp((now - start) / duration, 0, 1);
      const value = to * (1 - (1 - p) ** 3);          // ease-out cubic
      el.textContent = `${el.dataset.prefix}${fmtNumber(value, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${el.dataset.suffix}`;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }


  /* ---------- B6.5 FEATURES / PROCESS / TESTIMONIALS / CONTACT ---------- */

  const renderFeatures = (sec) => sectionShell(sec, `
    ${sectionHead(sec, true)}
    <div class="bento">${(state.features || []).map((f) => `
      <article class="bento__item ${f.size && f.size !== 'normal' ? `bento__item--${esc(f.size)}` : ''} reveal">
        <span class="bento__icon">${icon(f.icon)}</span>
        <h3>${esc(f.title)}</h3>
        <p>${esc(f.text)}</p>
      </article>`).join('')}
    </div>`);

  const renderProcess = (sec) => sectionShell(sec, `
    ${sectionHead(sec)}
    <ol class="steps">${(state.process || []).map((s) => `
      <li class="step reveal"><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join('')}
    </ol>`);

  const renderTestimonials = (sec) => sectionShell(sec, `
    ${sectionHead(sec, true)}
    <div class="quotes">${(state.testimonials || []).map((q) => {
      const r = clamp(num(q.rating, 5), 0, 5);
      return `<figure class="quote reveal">
          <span class="quote__stars" role="img" aria-label="${fmtNumber(r)} / ${fmtNumber(5)}">${'★'.repeat(r)}${'☆'.repeat(5 - r)}</span>
          <blockquote>“${esc(q.quote)}”</blockquote>
          <figcaption><b>${esc(q.name)}</b>${esc(q.role)}</figcaption>
        </figure>`;
    }).join('')}
    </div>`);

  const socialUrl = (url) => (url === 'whatsapp' ? waLink(orderText('')) : url);

  function renderContact(sec) {
    const c = state.contact || {};
    const branches = (c.branches || []).map((b) => `
      <article class="branch reveal">
        <h3>${esc(b.name)}</h3>
        <p>${icon('pin')}<span>${esc(b.address)}</span></p>
        <p>${icon('clock')}<span>${esc(b.hours)}</span></p>
        ${b.phone ? `<p>${icon('phone')}<a href="tel:${esc(String(b.phone).replace(/[^\d+]/g, ''))}" dir="ltr">${esc(b.phone)}</a></p>` : ''}
        ${b.mapUrl ? `<p>${icon('arrow')}<a href="${esc(b.mapUrl)}" target="_blank" rel="noopener">${esc(t('directions'))}</a></p>` : ''}
      </article>`).join('');
    return sectionShell(sec, `
      ${sectionHead(sec)}
      ${branches ? `<div class="branches">${branches}</div>` : ''}
      <div class="contact__cta reveal">
        ${orderButton(t('orderWhatsapp'), orderText(''))}
        ${c.email ? `<a class="btn btn--ghost" href="mailto:${esc(c.email)}">${icon('mail')}${esc(t('email'))}</a>` : ''}
      </div>`);
  }

  /* ---------- B6.6 INTRO — opening hero above the stage (its title is the page <h1>) ---------- */
  function renderIntro(sec) {
    const d = state.intro || {};
    const lines = String(d.title || '').split('\n').map(esc).join('<br>');
    return `
      <section class="intro" id="${esc(sec.id)}">
        <div class="intro__glow" aria-hidden="true"></div>
        <div class="container intro__inner">
          ${d.badge ? `<span class="intro__badge"><span class="intro__pulse" aria-hidden="true"></span>${esc(d.badge)}</span>` : ''}
          <h1 class="intro__title">${lines}</h1>
          ${d.text ? `<p class="intro__text">${esc(d.text)}</p>` : ''}
          ${d.cue ? `<a class="intro__cue" href="#stage"><span>${esc(d.cue)}</span><span class="intro__mouse" aria-hidden="true"><i></i></span></a>` : ''}
        </div>
      </section>`;
  }

  // Registry: section type → renderer (+ optional init that wires behaviour)
  const SECTION_TYPES = {
    intro:        { render: renderIntro },
    stage:        { render: renderStage,   init: initStage },
    bundles:      { render: renderBundles, init: initBundles },
    catalog:      { render: renderCatalog, init: initCatalog },
    about:        { render: renderAbout,   init: initCounters },
    features:     { render: renderFeatures },
    process:      { render: renderProcess },
    testimonials: { render: renderTestimonials },
    contact:      { render: renderContact },
  };


  /* ==========================================================================
     B7. RENDER LOOP — draws the whole page from `state`
     Safe to call again (the dashboard does after every save): previous
     listeners, observers and ScrollTriggers are cleaned up first.
     ========================================================================== */
  let lifecycle = null;          // AbortController: removes the previous render's listeners
  let observers = [];            // IntersectionObservers to disconnect on re-render

  function applySiteSettings() {
    const s = state.site, html = document.documentElement;
    html.lang = s.lang || 'ar';
    html.dir = s.dir || 'rtl';
    document.title = s.pageTitle || s.brandName || document.title;
    html.style.setProperty('--brand', s.brandColor);
    html.style.setProperty('--brand-ink', inkFor(s.brandColor));
  }

  function renderHeader(sections) {
    const s = state.site;
    // Logo image if set, otherwise a text mark (logoMark) or the default drop icon
    const mark = s.logoSrc
      ? `<img class="brand__logo" src="${esc(s.logoSrc)}" alt="${esc(s.brandName)}">`
      : s.logoMark
        ? `<span class="brand__badge font-en" aria-hidden="true">${esc(s.logoMark)}</span>`
        : `<svg class="brand__mark" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3S6 14 6 20a10 10 0 0 0 20 0C26 14 16 3 16 3z" fill="${esc(s.brandColor)}"/><path d="M12 20a4 4 0 0 0 4 4" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".7"/></svg>`;
    $('#brand').classList.toggle('brand--wordmark', !s.logoSrc && !!s.logoMark);   // Latin wordmark styling
    $('#brand').innerHTML = s.logoSrc ? mark : `${mark}<span class="brand__text">${esc(s.brandName)} <small>${esc(s.brandTagline)}</small></span>`;
    $('#nav-links').innerHTML = sections.filter((sec) => sec.nav)
      .map((sec) => `<li><a href="#${esc(sec.id)}" data-nav="${esc(sec.id)}">${esc(sec.nav)}</a></li>`).join('');
    // Header action: cart button when the cart is on, otherwise a WhatsApp order link
    const lang = $('#lang-link');                                 // e.g. العربية ⇄ English
    if (lang) { lang.hidden = !s.altLang?.href; lang.href = s.altLang?.href || '#'; lang.textContent = s.altLang?.label || ''; lang.lang = s.altLang?.lang || ''; }
    const cta = $('#header-cta'), cartBtn = $('#cart-btn');
    cta.hidden = cartOn();
    cartBtn.hidden = !cartOn();
    cta.href = waLink(orderText(''));
    cta.textContent = t('order');
    cartBtn.setAttribute('aria-label', t('cartTitle'));
    $('#cart-label').textContent = t('cart');
    updateCartCount();
    $('#nav-toggle').setAttribute('aria-label', t('menu'));
  }

  function renderFooter() {
    const s = state.site, socials = state.contact?.socials || [];
    $('#site-footer').innerHTML = `
      <div class="container site-footer__inner">
        <p>© ${fmtNumber(new Date().getFullYear(), { useGrouping: false })} ${esc(s.brandName)} — ${esc(t('rights'))}</p>
        <div class="socials">${socials.map((so) => `<a href="${esc(socialUrl(so.url))}" target="_blank" rel="noopener" aria-label="${esc(so.label)}">${icon(so.icon)}</a>`).join('')}</div>
      </div>`;
  }

  // Fade sections in as they scroll into view
  function initReveal() {
    const els = $$('.reveal');
    if (REDUCED || !('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('is-visible')); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
    }), { rootMargin: '0px 0px -10% 0px' });
    observers.push(io);
    els.forEach((el) => io.observe(el));
  }

  // Highlights the header link of the section currently on screen
  function initNavSpy() {
    const links = $$('[data-nav]');
    if (!links.length) return;
    // Every section is watched, so a section without a menu link clears the highlight
    const io = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((a) => a.setAttribute('aria-current', String(a.dataset.nav === entry.target.id)));
    }), { rootMargin: '-45% 0px -50% 0px' });
    observers.push(io);
    $$('#main > section').forEach((section) => io.observe(section));
  }

  function renderAll() {
    lifecycle?.abort();
    lifecycle = new AbortController();
    observers.forEach((o) => o.disconnect());
    observers = [];
    if (window.ScrollTrigger) window.ScrollTrigger.getAll().forEach((st) => st.kill());

    const sections = state.sections.filter((sec) => {
      if (!sec.enabled) return false;
      if (SECTION_TYPES[sec.type || sec.id]) return true;
      console.warn(`[sections] No section type "${sec.type || sec.id}" — add it to SECTION_TYPES or fix the id.`);
      return false;
    });

    applySiteSettings();
    renderHeader(sections);
    sectionCount = 0;
    const hasIntro = sections.some((sec) => (sec.type || sec.id) === 'intro');   // the intro title is the visible <h1>
    $('#main').innerHTML =
      (hasIntro ? '' : `<h1 class="sr-only">${esc(state.site.brandName)} — ${esc(state.site.brandTagline)}</h1>`) +
      sections.map((sec) => SECTION_TYPES[sec.type || sec.id].render(sec)).join('');
    renderFooter();
    renderCart();

    sections.forEach((sec) => SECTION_TYPES[sec.type || sec.id].init?.(sec, lifecycle.signal));
    initReveal();
    initNavSpy();
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    if (ADMIN.enabled) updateAdminBanner();
  }


  /* ==========================================================================
     B7.5 CART — kept in this browser (localStorage); checkout sends ONE
     WhatsApp message with every line, flavour and the total.
     AR: السلة بتتحفظ في المتصفح، و"إتمام الطلب" بيفتح واتساب برسالة فيها كل حاجة.
     ========================================================================== */
  let cart = loadCart();

  function loadCart() {
    try { const v = JSON.parse(localStorage.getItem(state.site.cart?.storageKey) || '[]'); return Array.isArray(v) ? v : []; }
    catch { return []; }
  }
  function saveCart() { try { localStorage.setItem(state.site.cart.storageKey, JSON.stringify(cart)); } catch { /* storage blocked: cart lives until reload */ } }
  const cartTotal = () => cart.reduce((sum, line) => sum + line.price * line.qty, 0);
  function updateCartCount() {
    const el = $('#cart-count');
    if (el) el.textContent = fmtNumber(cart.reduce((n, line) => n + line.qty, 0));
  }
  const withFlavor = (p) => (p.flavors.length > 1 ? `${p.name} (${currentFlavor(p).name})` : p.name);

  // Turns a buy button (data-add = kind, data-ref = ref) into a cart line
  function lineFor(kind, ref) {
    if (kind === 'product') {
      const p = catalogItems().find((x) => x.id === ref);
      if (!p) return null;
      const f = currentFlavor(p);
      const choice = p.flavors.length > 1;
      return { key: `${p.id}|${f ? flavorIndex(p) : ''}`, name: p.name, detail: choice ? `${t('flavor')}: ${f.name}` : '', price: p.price };
    }
    let items, discount, title, price, gift;
    if (kind === 'bundle') {
      const b = state.bundles[Number(ref)];
      items = b ? b.items.map(resolveRef) : [];
      discount = b?.discount || 0;
      title = b?.title; price = b?.price; gift = b?.gift;
    } else if (kind === 'builder') {
      items = $$('[data-builder-pick]').map((s) => state.products[Number(s.value)]);
      discount = num(state.site.builder?.discount, 0);
    }
    if (!items?.length || items.some((p) => !p)) return null;
    return {
      key: `${kind}:${ref}:${items.map((p) => `${p.id}.${flavorIndex(p)}`).join(',')}`,
      // a named bundle keeps its own title; a built one is labelled "Stack «A + B»"
      name: title || `${t('bundle')}: ${items.map((p) => p.name).join(' + ')}`,
      detail: items.map(withFlavor).join(' + ') + (gift ? ` + ${gift}` : ''),
      price: bundlePricing(items, discount, price).final,
    };
  }

  function addToCart(kind, ref) {
    const line = lineFor(kind, ref);
    if (!line) return;
    const existing = cart.find((l) => l.key === line.key);
    if (existing) existing.qty += 1;
    else cart.push({ ...line, qty: 1 });
    saveCart(); updateCartCount(); renderCart();
    toast(t('added'));
    const btn = $('#cart-btn');
    btn.classList.remove('is-bump'); void btn.offsetWidth; btn.classList.add('is-bump');   // restart the bump animation
  }

  function renderCart() {
    const list = $('#cart-items');
    if (!list) return;
    $('#cart-title').textContent = t('cartTitle');
    $('#cart-total-label').textContent = t('total');
    $('#cart-checkout').textContent = t('checkout');
    $('#cart-close').setAttribute('aria-label', t('close'));
    list.innerHTML = cart.length ? cart.map((l, i) => `
      <li class="cart__line">
        <div class="cart__info">
          <b>${esc(l.name)}</b>
          ${l.detail ? `<span>${esc(l.detail)}</span>` : ''}
          <span class="price">${fmtPrice(l.price * l.qty)}</span>
        </div>
        <div class="cart__qty">
          <button class="icon-btn" type="button" data-cart="inc" data-i="${i}" aria-label="+1">${icon('plus')}</button>
          <output aria-live="polite">${fmtNumber(l.qty)}</output>
          <button class="icon-btn" type="button" data-cart="dec" data-i="${i}" aria-label="${l.qty > 1 ? '-1' : esc(t('remove'))}">${icon('minus')}</button>
        </div>
      </li>`).join('') : `<li class="cart__empty">${esc(t('cartEmpty'))}</li>`;
    $('#cart-total').textContent = fmtPrice(cartTotal());
    $('#cart-checkout').disabled = !cart.length;
  }

  function checkout() {
    if (!cart.length) return;
    const lines = cart.map((l, i) => `${fmtNumber(i + 1)}- ${l.name}${l.detail ? ` — ${l.detail}` : ''} × ${fmtNumber(l.qty)} = ${fmtPrice(l.price * l.qty)}`).join('\n');
    window.open(waLink(orderText(`\n${lines}\n\n${t('total')}: ${fmtPrice(cartTotal())}`)), '_blank', 'noopener');
  }

  function toast(message) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-on');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove('is-on'), 1800);
  }


  /* ==========================================================================
     B8. DASHBOARD — live editor (Shift + D or the ⚙️ button)
     AR: التعديلات بتتحفظ في المتصفح ده بس (localStorage). عشان تبقى دائمة
         لكل الفريق: تبويب "تصدير" ← انسخ الكود ← الصقه مكان ZONE A.
     EN: Edits are saved in this browser only (localStorage). To make them
         permanent for the team: Export tab → copy → paste over ZONE A.
     ========================================================================== */
  let draft = null;
  let adminTab = 'products';
  let openItem = -1;             // which product <details> stays open after a re-draw

  const TABS = { general: 'عام', products: 'المنتجات', bundles: 'العروض', sections: 'الأقسام', export: 'تصدير' };

  // Form helpers: every input carries data-path="products.0.name" (+ data-type)
  const field = (label, path, value, type = 'text') =>
    `<label class="field"><span>${label}</span><input type="${type}" data-path="${path}" ${type === 'number' ? 'data-type="number" step="any"' : ''} value="${esc(value ?? '')}"></label>`;
  const area = (label, path, value, type = 'text') =>
    `<label class="field"><span>${label}</span><textarea data-path="${path}" data-type="${type}" ${type === 'text' ? 'style="font-family:inherit;direction:inherit;text-align:start;font-size:var(--fs-sm)"' : ''}>${esc(value ?? '')}</textarea></label>`;
  const select = (label, path, value, options) =>
    `<label class="field"><span>${label}</span><select data-path="${path}">${options.map((o) => `<option ${o === value ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
  const btn = (action, text, index = '', label = '') =>
    `<button class="icon-btn" type="button" data-admin="${action}" data-index="${index}" ${label ? `aria-label="${label}" title="${label}"` : ''}>${text}</button>`;

  const PANELS = {
    general: () => `
      ${field('اسم البراند', 'site.brandName', draft.site.brandName)}
      ${field('الجملة التعريفية', 'site.brandTagline', draft.site.brandTagline)}
      <div class="admin__row">
        ${field('رقم واتساب (دولي بدون +)', 'site.whatsappNumber', draft.site.whatsappNumber)}
        ${field('العملة', 'site.currency', draft.site.currency)}
      </div>
      ${field('لون البراند', 'site.brandColor', draft.site.brandColor, 'color')}
      ${field('رسالة الطلب ({item} = اسم المنتج)', 'site.orderMessage', draft.site.orderMessage)}`,

    products: () => `
      <p class="admin__note">تحريك أو حذف منتج بيغيّر أرقام المنتجات اللي في العروض — راجع تبويب العروض بعدها.</p>
      ${draft.products.map((p, i) => {
        const path = `products.${i}`;
        return `<details ${i === openItem ? 'open' : ''} data-item="${i}">
          <summary><span class="swatch" style="background:${esc(p.theme.primary)}"></span>${fmtNumber(i + 1)}. ${esc(p.name)}</summary>
          <div class="admin__fields">
            <div class="admin__row">${field('الاسم', `${path}.name`, p.name)}${field('المعرّف (id)', `${path}.id`, p.id)}</div>
            ${field('السطر التعريفي', `${path}.tagline`, p.tagline)}
            ${area('الوصف', `${path}.description`, p.description)}
            <div class="admin__row">${field('السعر', `${path}.price`, p.price, 'number')}${field('التصنيف', `${path}.category`, p.category)}</div>
            <div class="admin__row">${field('اللون الأساسي', `${path}.theme.primary`, p.theme.primary, 'color')}${field('لون التوهّج', `${path}.theme.glow`, p.theme.glow, 'color')}</div>
            <div class="admin__row">${select('نوع العرض', `${path}.media.type`, p.media.type, ['image', 'video', 'card', '3d'])}${select('الرسمة', `${path}.media.art`, p.media.art, Object.keys(ART))}</div>
            ${field('رابط صورة / فيديو (اختياري)', `${path}.media.src`, p.media.src)}
            ${area('الوسوم tags (JSON)', `${path}.tags`, JSON.stringify(p.tags), 'json')}
            ${area('الأشكال الطايرة satellites (JSON)', `${path}.satellites`, JSON.stringify(p.satellites, null, 1), 'json')}
            <div class="admin__actions">
              ${btn('p-up', '↑', i, 'لفوق')}${btn('p-down', '↓', i, 'لتحت')}${btn('p-dup', '⧉', i, 'نسخ')}${btn('p-del', '🗑', i, 'حذف')}
            </div>
          </div>
        </details>`;
      }).join('')}
      <button class="btn btn--ghost" type="button" data-admin="p-add">+ إضافة منتج</button>`,

    bundles: () => `
      <p class="admin__note">اكتب أرقام المنتجات مفصولة بفاصلة، مثلًا: 1, 3 — أو الـ id زي: orange, mango</p>
      ${draft.bundles.map((b, i) => {
        const names = b.items.map((r) => resolveRefIn(draft, r)?.name || '⚠️ غير موجود').join(' + ');
        return `<details open><summary>${fmtNumber(i + 1)}. ${esc(b.title || names)}</summary>
          <div class="admin__fields">
            <p class="admin__note">${esc(names)}</p>
            <div class="admin__row">${field('المنتجات', `bundles.${i}.items`, b.items.join(', ')).replace('data-path', 'data-type="refs" data-path')}${field('الخصم ٪', `bundles.${i}.discount`, b.discount, 'number')}</div>
            <div class="admin__row">${field('العنوان (اختياري)', `bundles.${i}.title`, b.title)}${field('الوسم', `bundles.${i}.tag`, b.tag)}</div>
            <div class="admin__actions">${btn('b-del', '🗑', i, 'حذف')}</div>
          </div></details>`;
      }).join('')}
      <button class="btn btn--ghost" type="button" data-admin="b-add">+ إضافة عرض</button>`,

    sections: () => `
      <p class="admin__note">علّم على القسم عشان يظهر، واستخدم الأسهم للترتيب.</p>
      ${draft.sections.map((sec, i) => `
        <div class="admin__section-row">
          <label><input type="checkbox" data-path="sections.${i}.enabled" data-type="bool" ${sec.enabled ? 'checked' : ''}> ${esc(sec.title || sec.id)} <small style="color:var(--muted)">(${esc(sec.id)})</small></label>
          ${btn('s-up', '↑', i, 'لفوق')}${btn('s-down', '↓', i, 'لتحت')}
        </div>`).join('')}`,

    export: () => `
      <p class="admin__note">ده كود ZONE A كامل بآخر تعديلات في اللوحة. انسخه والصقه في script.js مكان كل الجزء من SITE_CONFIG لحد CONTACT_DATA. (التعليقات مش بتتصدّر.)</p>
      <label class="field"><span>الكود</span><textarea class="admin__export" readonly id="admin-export">${esc(exportConfig(draft))}</textarea></label>
      <div class="admin__actions">
        <button class="btn btn--primary btn--sm" type="button" data-admin="copy">نسخ</button>
        <button class="btn btn--ghost btn--sm" type="button" data-admin="download">تحميل ملف .js</button>
      </div>`,
  };

  const resolveRefIn = (data, ref) => (/^\d+$/.test(String(ref)) ? data.products[Number(ref) - 1] : [...data.products, ...data.catalogExtras].find((p) => p.id === ref));

  function exportConfig(data) {
    const date = new Date().toISOString().slice(0, 10);
    const head = `/* ===== ZONE A — exported from the dashboard on ${date} =====\n` +
      `   AR: الصق ده مكان محتوى ملف البيانات (data.js أو data.en.js) — من SITE_CONFIG لحد CONTACT_DATA.\n` +
      `   EN: Paste over the data file (data.js / data.en.js) — SITE_CONFIG … CONTACT_DATA. */\n\n`;
    return head + Object.entries(EXPORT_NAMES).map(([key, name]) => `const ${name} = ${JSON.stringify(data[key], null, 2)};`).join('\n\n') + '\n';
  }

  function setPath(obj, path, value) {
    const keys = path.split('.');
    const last = keys.pop();
    const target = keys.reduce((o, k) => o[k], obj);
    target[last] = value;
  }

  function drawPanel() {
    const body = $('#admin-body');
    body.innerHTML = PANELS[adminTab]();
    $$('[data-admin^="tab:"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.admin === `tab:${adminTab}`)));
  }

  function updateAdminBanner() {
    const banner = $('#admin-banner');
    if (banner) banner.hidden = !usingLocalEdits;
  }

  function toggleAdmin(open) {
    const panel = $('#admin'), fab = $('#admin-fab');
    const willOpen = open ?? panel.hidden;
    panel.hidden = !willOpen;
    fab.setAttribute('aria-expanded', String(willOpen));
    if (willOpen) { draft = clone(state); drawPanel(); $('[data-admin="close"]', panel).focus(); }
    else fab.focus();
  }

  function flash(button, text) {
    const old = button.textContent;
    button.textContent = text;
    setTimeout(() => { button.textContent = old; }, 1500);
  }

  const ADMIN_ACTIONS = {
    close: () => toggleAdmin(false),
    save: (el) => {
      state = clone(draft);
      normalize();
      const ok = saveState();
      renderAll();
      draft = clone(state);
      drawPanel();
      flash(el, ok ? 'تم الحفظ ✓' : 'اتطبّق (الحفظ مش متاح)');
    },
    reset: () => {
      clearState();
      state = clone(DEFAULTS);
      normalize();
      draft = clone(state);
      renderAll();
      if (!$('#admin').hidden) drawPanel();
    },
    'p-up':   (el, i) => { if (i > 0) { [draft.products[i - 1], draft.products[i]] = [draft.products[i], draft.products[i - 1]]; openItem = i - 1; } },
    'p-down': (el, i) => { if (i < draft.products.length - 1) { [draft.products[i + 1], draft.products[i]] = [draft.products[i], draft.products[i + 1]]; openItem = i + 1; } },
    'p-dup':  (el, i) => { const copy = clone(draft.products[i]); copy.id = `${copy.id}-copy`; draft.products.splice(i + 1, 0, copy); openItem = i + 1; },
    'p-del':  (el, i) => { draft.products.splice(i, 1); openItem = -1; },
    'p-add':  () => {
      draft.products.push({ id: `product-${draft.products.length + 1}`, name: 'منتج جديد', tagline: '', description: '', price: 0, category: '', tags: [],
        theme: { primary: '#8ab4ff', glow: '#c5dbff' }, media: { type: 'image', art: 'cup', src: '' },
        satellites: [{ art: 'ice', x: -36, y: -30, size: 80, layer: 'back' }, { art: 'droplet', x: 38, y: 30, size: 50, layer: 'front' }] });
      openItem = draft.products.length - 1;
    },
    'b-add':  () => { draft.bundles.push({ items: [1, 2], discount: 10, title: '', tag: '' }); },
    'b-del':  (el, i) => { draft.bundles.splice(i, 1); },
    's-up':   (el, i) => { if (i > 0) [draft.sections[i - 1], draft.sections[i]] = [draft.sections[i], draft.sections[i - 1]]; },
    's-down': (el, i) => { if (i < draft.sections.length - 1) [draft.sections[i + 1], draft.sections[i]] = [draft.sections[i], draft.sections[i + 1]]; },
    copy: async (el) => {
      const text = $('#admin-export').value;
      try { await navigator.clipboard.writeText(text); }
      catch { $('#admin-export').select(); document.execCommand('copy'); }
      flash(el, 'اتنسخ ✓');
    },
    download: () => {
      const url = URL.createObjectURL(new Blob([exportConfig(draft)], { type: 'text/javascript' }));
      const a = Object.assign(document.createElement('a'), { href: url, download: 'zone-a-config.js' });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  };

  function initAdmin() {
    if (!ADMIN.enabled) return;
    $('#admin-root').innerHTML = `
      <button class="admin-fab" id="admin-fab" type="button" aria-controls="admin" aria-expanded="false" aria-label="لوحة التحكم (Shift + D)" title="لوحة التحكم (Shift + D)">⚙️</button>
      <div class="admin-banner" id="admin-banner" hidden>
        <span>⚠️ شغّال بتعديلات محلية من لوحة التحكم</span>
        <button class="btn btn--ghost btn--sm" type="button" data-admin="reset">استرجاع الأصل</button>
      </div>
      <aside class="admin" id="admin" hidden aria-labelledby="admin-title">
        <div class="admin__head">
          <div><h2 id="admin-title">لوحة التحكم</h2><kbd>Shift + D</kbd></div>
          <button class="icon-btn" type="button" data-admin="close" aria-label="إغلاق">✕</button>
        </div>
        <div class="admin__tabs">${Object.entries(TABS).map(([k, label]) => `<button class="chip" type="button" data-admin="tab:${k}" aria-pressed="false">${label}</button>`).join('')}</div>
        <div class="admin__body" id="admin-body"></div>
        <div class="admin__foot">
          <button class="btn btn--primary" type="button" data-admin="save">حفظ وتطبيق</button>
          <button class="btn btn--ghost" type="button" data-admin="reset">استرجاع الأصل</button>
        </div>
      </aside>`;

    const root = $('#admin-root');
    $('#admin-fab').addEventListener('click', () => toggleAdmin());

    // Buttons inside the dashboard (tabs, save, reset, move, delete …)
    root.addEventListener('click', (e) => {
      const el = e.target.closest('[data-admin]');
      if (!el) return;
      const action = el.dataset.admin;
      if (action.startsWith('tab:')) { adminTab = action.slice(4); drawPanel(); return; }
      const fn = ADMIN_ACTIONS[action];
      if (!fn) return;
      fn(el, Number(el.dataset.index));
      if (/^[pbs]-/.test(action)) drawPanel();   // structural change → redraw the list
    });

    // Typing in any field updates the draft (applied on "Save")
    root.addEventListener('input', (e) => {
      const el = e.target;
      if (!el.dataset.path) return;
      let value = el.value;
      try {
        if (el.dataset.type === 'number') value = num(value, 0);
        if (el.dataset.type === 'bool') value = el.checked;
        if (el.dataset.type === 'json') value = JSON.parse(value);
        if (el.dataset.type === 'refs') value = value.split(',').map((s) => s.trim()).filter(Boolean).map((s) => (/^\d+$/.test(s) ? Number(s) : s));
        el.removeAttribute('aria-invalid');
      } catch {
        el.setAttribute('aria-invalid', 'true');   // bad JSON: keep the last valid value
        return;
      }
      setPath(draft, el.dataset.path, value);
    });
    root.addEventListener('change', (e) => { if (e.target.type === 'checkbox' || e.target.tagName === 'SELECT') e.target.dispatchEvent(new Event('input', { bubbles: true })); });

    // Remember which product card is open so a redraw keeps it open
    root.addEventListener('toggle', (e) => { if (e.target.dataset?.item && e.target.open) openItem = Number(e.target.dataset.item); }, true);

    // Keyboard: Shift + D toggles (ignored while typing), Esc closes
    document.addEventListener('keydown', (e) => {
      const typing = e.target.closest?.('input, textarea, select, [contenteditable="true"]');
      if (e.shiftKey && e.code === 'KeyD' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); toggleAdmin(); }
      if (e.key === 'Escape' && !$('#admin').hidden && !$('#quickview').open && !$('#cart').open) toggleAdmin(false);
    });
  }


  /* ==========================================================================
     B9. BOOT — global listeners (bound once) + first render
     ========================================================================== */
  function boot() {
    document.documentElement.classList.add('js');

    // Quick view: any element with data-quickview="<id>" opens the popup
    // Delegated clicks (work for anything rendered now or later):
    //   data-quickview → popup · data-flavor → pick flavour · data-add → add to cart
    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-quickview]');
      if (trigger) openQuickView(trigger.dataset.quickview, trigger.dataset.qvFlavor === undefined ? undefined : Number(trigger.dataset.qvFlavor));
      const flavor = e.target.closest('[data-flavor]');
      if (flavor) setFlavor(flavor.dataset.flavor, Number(flavor.dataset.flavorIndex));
      const add = e.target.closest('[data-add]');
      if (add) addToCart(add.dataset.add, add.dataset.ref);
    });

    // Cart drawer
    const cartDialog = $('#cart');
    $('#cart-btn').addEventListener('click', () => { renderCart(); cartDialog.showModal(); });
    cartDialog.addEventListener('click', (e) => {
      if (e.target === cartDialog || e.target.closest('#cart-close')) return cartDialog.close();
      const btn = e.target.closest('[data-cart]');
      if (btn) {
        const line = cart[Number(btn.dataset.i)];
        if (!line) return;
        line.qty += btn.dataset.cart === 'inc' ? 1 : -1;
        if (line.qty <= 0) cart.splice(Number(btn.dataset.i), 1);
        saveCart(); updateCartCount(); renderCart();
      }
      if (e.target.closest('#cart-checkout')) checkout();
    });
    const dialog = $('#quickview');
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog || e.target.closest('[data-close]')) dialog.close();   // backdrop or ✕
    });

    // Mobile menu
    const toggle = $('#nav-toggle'), nav = $('#site-nav');
    const setMenu = (open) => { nav.classList.toggle('is-open', open); toggle.setAttribute('aria-expanded', String(open)); };
    toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });

    initAdmin();
    renderAll();
  }

  boot();
})();
