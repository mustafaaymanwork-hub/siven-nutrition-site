/* ============================================================================
   tub3d.js — علبة المكمّل الـ 3D | 3D supplement tub (Three.js)
   ----------------------------------------------------------------------------
   AR: علبة واحدة 3D بتتشارك بين كل المنتجات: لما المنتج يتغيّر العلبة بتلف
       لفة وتتبدّل. لو المنتج له موديل حقيقي (model: 'x.glb') بيتحمّل لما
       يحتاجه بس ويتحفظ. لو مالوش أو فشل (زي فتح الملف بدبل كليك)، بتظهر علبة
       مرسومة بالكود بتيكيت من بيانات المنتج.
       • مقاسات العلبة: SHAPE تحت.   • شكل التيكيت: drawLabel().
       • لو المتصفح مش بيدعم WebGL أو Three.js مااتحمّلش، script.js بيسيب
         الرسمة الـ 2D مكانها — مفيش حاجة بتبوظ.
   EN: One shared 3D jar for all products: on product change it spins once and
       swaps. Products with a real model (model: 'x.glb', front facing +Z) load
       it on demand and cache it; otherwise — or if loading fails, e.g. on
       file:// — a procedural tub with a label drawn from the data is shown.
       Tweak proportions in SHAPE and the artwork in drawLabel().

   API (used by script.js):
     const tub = await Tub3D.create(containerEl, { reduced, logoSrc, brand, brandSub, text, fontEn, fontAr })
     tub.show(spec)        // spec = { key, model?, name, subtitle, nameAr, flavor, servings, net, theme, labelSrc? }
     tub.update(spec)      // same product, new flavour → quick wiggle and swap
     tub.preload(spec)     // start downloading a model before it's needed (neighbouring slides)
     tub.hide()
     tub.setPointer(x, y)  // -1…1, gentle tilt toward the mouse
     tub.destroy()

   Three.js is loaded from a pinned CDN version through the import map in
   index.html ("three" → three@0.160.0).
   ============================================================================ */
(function () {
  'use strict';

  const ROOM_ENV_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/environments/RoomEnvironment.js';
  const GLTF_LOADER_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

  // Tub proportions (1 unit = tub radius). Real 2 kg tubs are roughly this shape.
  const SHAPE = {
    radius: 1,
    bodyHeight: 1.9,
    shoulder: 0.06,     // dark ring between label and cap
    capRadius: 1.045,
    capHeight: 0.42,
    capRidges: 110,     // grip ridges around the cap
  };

  // Words printed on the label. Override per site with Tub3D.create(el, { text: { … } }).
  const TEXT = {
    category: 'DIETARY SUPPLEMENT',
    categoryAr: 'مكمل غذائي رياضي',
    facts: 'SUPPLEMENT FACTS',
    servings: 'SERVINGS',
    net: 'NET WT.',
  };

  // Fonts come from the page's CSS tokens (--font-en / --font) so the label matches the site
  const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const firstFamily = (stack) => stack.split(',')[0].trim().replace(/['"]/g, '');

  // Label canvas: width/height ratio matches the body (circumference / height)
  const LABEL_W = 2048;
  const LABEL_H = Math.round(LABEL_W / ((2 * Math.PI * SHAPE.radius) / SHAPE.bodyHeight));

  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function inkFor(hex) {
    const m = /^#?([\da-f]{6})$/i.exec(hex || '');
    if (!m) return '#111';
    const n = parseInt(m[1], 16);
    const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    return lum > 0.6 ? '#111' : '#fff';
  }

  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  // Shrinks the font until the text fits maxWidth
  function fitText(ctx, text, maxWidth, size, weight, family) {
    let s = size;
    do { ctx.font = `${weight} ${s}px ${family}`; s -= 4; } while (ctx.measureText(text).width > maxWidth && s > 20);
  }

  function setSpacing(ctx, px) { if ('letterSpacing' in ctx) ctx.letterSpacing = `${px}px`; }

  // Arabic must never be letter-spaced (it breaks the joined letters) and needs RTL direction
  function spaced(ctx, text, px) {
    const arabic = /[؀-ۿ]/.test(text || '');
    ctx.direction = arabic ? 'rtl' : 'ltr';
    setSpacing(ctx, arabic ? 0 : px);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* --------------------------------------------------------------------------
     LABEL ARTWORK — drawn on a 2D canvas, then wrapped around the cylinder.
     x = W/2 is the front of the tub; x = 0 / W is the back seam.
     -------------------------------------------------------------------------- */
  function drawLabel(spec, logo, cfg) {
    const W = LABEL_W, H = LABEL_H;
    const c = canvas(W, H), ctx = c.getContext('2d');
    const primary = spec.theme.primary, glow = spec.theme.glow;
    const flavor = spec.flavor || { en: '', name: '', color: primary };
    const { EN, AR, text: T } = cfg;
    const cx = W / 2;

    // Background: deep matte black with a soft vertical sheen
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1c1c20'); bg.addColorStop(0.55, '#0e0e11'); bg.addColorStop(1, '#08080a');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // Accent swoosh behind the product name (product colour → flavour colour)
    const sw = ctx.createLinearGradient(cx - 520, 0, cx + 520, 0);
    sw.addColorStop(0, 'rgba(0,0,0,0)'); sw.addColorStop(0.3, primary); sw.addColorStop(0.7, flavor.color); sw.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(cx - 560, H * 0.66); ctx.lineTo(cx + 420, H * 0.40); ctx.lineTo(cx + 560, H * 0.47); ctx.lineTo(cx - 420, H * 0.73);
    ctx.closePath(); ctx.fillStyle = sw; ctx.fill(); ctx.restore();

    // Top & bottom bands
    ctx.fillStyle = primary; ctx.fillRect(0, 0, W, 8); ctx.fillRect(0, H - 8, W, 8);
    ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(0, 8, W, 2); ctx.fillRect(0, H - 10, W, 2);

    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';

    // Brand: the real logo when available, otherwise a heavy wordmark
    if (logo) {
      const lw = 340, lh = lw * (logo.naturalHeight / logo.naturalWidth);
      ctx.drawImage(logo, cx - lw / 2, 38, lw, lh);
    } else {
      ctx.fillStyle = '#f5f5f5'; spaced(ctx, cfg.brand, 10);
      ctx.font = `italic 900 112px ${EN}`; ctx.fillText(cfg.brand, cx, 140);
    }
    spaced(ctx, cfg.brandSub, 14); ctx.fillStyle = glow; ctx.font = `700 22px ${EN}`;
    ctx.fillText(cfg.brandSub, cx, 178);

    // Product name + subtitle
    spaced(ctx, spec.name, 2); ctx.fillStyle = '#ffffff';
    // max 600px keeps the name inside the front ±50° of the tub
    fitText(ctx, spec.name, 600, 112, 900, EN); ctx.fillText(spec.name, cx, 318);
    spaced(ctx, spec.subtitle, 7); ctx.fillStyle = '#d4d4d8'; ctx.font = `700 26px ${EN}`;
    ctx.fillText(spec.subtitle || '', cx, 362);

    // Flavour pill
    const pillText = flavor.en || flavor.name || '';
    spaced(ctx, pillText, 5); ctx.font = `800 26px ${EN}`;
    const pw = Math.max(240, ctx.measureText(pillText).width + 70), ph = 52, py = 392;
    roundRect(ctx, cx - pw / 2, py, pw, ph, ph / 2); ctx.fillStyle = flavor.color; ctx.fill();
    ctx.fillStyle = inkFor(flavor.color); ctx.fillText(pillText, cx, py + 36);

    // Servings line (only when the product has the data)
    ctx.direction = 'ltr';
    if (spec.servings) {
      setSpacing(ctx, 4); ctx.fillStyle = '#e4e4e7'; ctx.font = `800 30px ${EN}`;
      ctx.fillText(`${spec.servings} ${T.servings}`, cx, H - 72);
    }
    setSpacing(ctx, 6); ctx.fillStyle = '#71717a'; ctx.font = `600 17px ${EN}`;
    ctx.fillText(spec.net ? `${T.category}  ·  ${T.net} ${spec.net}` : T.category, cx, H - 38);

    // Left side panel: Arabic name & flavour
    const lx = W * 0.19;   // side panels sit well away from the front text
    ctx.save(); ctx.direction = 'rtl';
    ctx.fillStyle = '#fafafa'; setSpacing(ctx, 0);
    fitText(ctx, spec.nameAr || '', 300, 60, 800, AR); ctx.fillText(spec.nameAr || '', lx, 250);
    ctx.fillStyle = flavor.color; ctx.font = `700 40px ${AR}`; ctx.fillText(flavor.name || '', lx, 320);
    ctx.fillStyle = '#8b8b93'; ctx.font = `600 26px ${AR}`; ctx.fillText(T.categoryAr, lx, 380);
    ctx.restore();
    ctx.fillStyle = primary; ctx.fillRect(lx - 60, 410, 120, 5);

    // Right side panel: facts box (sample layout — replace with the real panel)
    ctx.direction = 'ltr';
    const rx = W * 0.81, bw = 300, bx = rx - bw / 2, by = 120, bh = 360;
    ctx.strokeStyle = '#6b6b72'; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, bh);
    ctx.textAlign = 'left'; ctx.fillStyle = '#e4e4e7'; setSpacing(ctx, 2);
    ctx.font = `800 26px ${EN}`; ctx.fillText(T.facts, bx + 18, by + 42);
    ctx.fillRect(bx + 18, by + 56, bw - 36, 5);
    ctx.font = `500 19px ${EN}`; setSpacing(ctx, 0);
    ctx.fillText(`Servings Per Container ${spec.servings || ''}`, bx + 18, by + 92);
    ctx.fillStyle = '#6b6b72'; ctx.fillRect(bx + 18, by + 108, bw - 36, 2);
    ctx.fillStyle = '#e4e4e7'; ctx.font = `700 19px ${EN}`;
    ctx.fillText(spec.name, bx + 18, by + 140);
    ctx.fillStyle = '#6b6b72'; ctx.fillRect(bx + 18, by + 156, bw - 36, 2);
    for (let i = 0; i < 5; i++) ctx.fillRect(bx + 18, by + 186 + i * 26, (bw - 36) * (0.55 + ((i * 37) % 40) / 100), 8);
    ctx.textAlign = 'center'; ctx.font = `600 15px ${EN}`; ctx.fillStyle = '#5b5b62';
    ctx.fillText('SAMPLE LAYOUT', rx, by + bh - 22);

    // Back seam: barcode
    ctx.fillStyle = '#e4e4e7';
    const bcX = W * 0.035, bcY = H * 0.36;
    ctx.fillRect(bcX - 10, bcY - 10, 150, 130);
    ctx.fillStyle = '#111';
    for (let i = 0, x = bcX; x < bcX + 130; i++) { const w = [2, 4, 1, 3, 2, 1, 5][i % 7]; ctx.fillRect(x, bcY, w, 92); x += w + 3; }

    return c;
  }

  function drawLid(logo, cfg) {
    const S = 512, c = canvas(S, S), ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, '#26262a'); g.addColorStop(0.38, '#1f1f23'); g.addColorStop(0.39, '#141417');
    g.addColorStop(0.7, '#18181b'); g.addColorStop(0.71, '#222226'); g.addColorStop(0.93, '#1a1a1d'); g.addColorStop(1, '#0c0c0e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    if (logo) {
      ctx.globalAlpha = 0.28; const lw = 260, lh = lw * (logo.naturalHeight / logo.naturalWidth);
      ctx.drawImage(logo, S / 2 - lw / 2, S / 2 - lh / 2, lw, lh); ctx.globalAlpha = 1;
    } else {
      ctx.textAlign = 'center'; ctx.font = `italic 900 64px ${cfg.EN}`;
      ctx.fillStyle = '#000'; ctx.fillText(cfg.brand, S / 2, S / 2 + 24);
      ctx.fillStyle = '#323237'; ctx.fillText(cfg.brand, S / 2, S / 2 + 22);
    }
    return c;
  }

  // One ridge period of a normal map (tilts the surface normal left → right)
  function drawRidges() {
    const c = canvas(32, 4), ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 32, 0);
    g.addColorStop(0, 'rgb(40,128,255)'); g.addColorStop(0.5, 'rgb(128,128,255)'); g.addColorStop(1, 'rgb(216,128,255)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 4);
    return c;
  }

  function drawShadow() {
    const S = 256, c = canvas(S, S), ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(0.5, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    return c;
  }

  function loadImage(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      // file:// images "taint" WebGL in Chrome — only data: URLs are safe there
      if (location.protocol === 'file:' && !src.startsWith('data:')) return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => { console.warn(`[tub3d] Could not load image: ${src}`); resolve(null); };
      img.src = src;
    });
  }

  function fontsReady(cfg) {
    if (!document.fonts) return Promise.resolve();
    const en = firstFamily(cfg.EN), ar = firstFamily(cfg.AR);
    const wait = Promise.all([
      document.fonts.load(`900 100px "${en}"`), document.fonts.load(`italic 900 100px "${en}"`),
      document.fonts.load(`800 60px "${ar}"`, 'ع'), document.fonts.load(`700 40px "${ar}"`, 'ع'),
    ]).catch(() => {});
    return Promise.race([wait, new Promise((r) => setTimeout(r, 2000))]);
  }

  /* --------------------------------------------------------------------------
     CREATE
     The jar shown is either a real model (spec.model → .glb, loaded on demand
     and cached) or the procedural tub with a drawn label (fallback / no model).
     -------------------------------------------------------------------------- */
  async function create(container, options = {}) {
    const reduced = !!options.reduced;
    const THREE = await import('three');
    const { RoomEnvironment } = await import(ROOM_ENV_URL);
    const cfg = {
      brand: options.brand || '',
      brandSub: options.brandSub || '',
      EN: options.fontEn || cssVar('--font-en') || 'Arial Black, Arial, sans-serif',
      AR: options.fontAr || cssVar('--font') || 'Tahoma, sans-serif',
      text: { ...TEXT, ...(options.text || {}) },
    };
    const [logo] = await Promise.all([loadImage(options.logoSrc), fontsReady(cfg)]);

    // --- Renderer / scene / camera ---
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;     // filmic highlights on the glossy lid/label
    renderer.toneMappingExposure = 1.0;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
    scene.environment = envTex;                               // reflections for every material

    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
    camera.position.set(0, 1.25, 7.4);
    camera.lookAt(0, -0.05, 0);

    // Lights: neutral key from the front-left, coloured rim from behind (follows the product)
    scene.add(new THREE.AmbientLight(0xffffff, 0.25));
    const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(-3, 4, 5); scene.add(key);
    const rim = new THREE.DirectionalLight(0xffffff, 3.2); rim.position.set(3.5, 2.2, -3.5); scene.add(rim);
    const rimTarget = new THREE.Color(0xffffff);

    // --- Scene graph: tilt (pointer + bob) > spin (Y rotation) > holder (the current jar) ---
    const anisotropy = renderer.capabilities.getMaxAnisotropy();
    const R = SHAPE.radius, H = SHAPE.bodyHeight;
    const tilt = new THREE.Group();
    const spin = new THREE.Group();
    const holder = new THREE.Group();
    tilt.add(spin); spin.add(holder); scene.add(tilt);

    // --- Procedural tub (fallback when a product has no model or it fails to load) ---
    const proc = new THREE.Group();
    const labelMat = new THREE.MeshPhysicalMaterial({ roughness: 0.38, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.22, envMapIntensity: 0.7 });
    // thetaStart = PI puts the texture seam at the back, so the label centre faces the camera
    const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 128, 1, true, Math.PI, Math.PI * 2), labelMat);
    body.position.y = H / 2;
    proc.add(body);

    const plastic = new THREE.MeshPhysicalMaterial({ color: 0x111113, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 0.6 });
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(R, 64), plastic);
    bottom.rotation.x = Math.PI / 2; proc.add(bottom);

    const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.985, R, SHAPE.shoulder, 128, 1, true), plastic);
    shoulder.position.y = H + SHAPE.shoulder / 2; proc.add(shoulder);

    const ridgeTex = new THREE.CanvasTexture(drawRidges());
    ridgeTex.wrapS = THREE.RepeatWrapping; ridgeTex.repeat.set(SHAPE.capRidges, 1);
    const capMat = new THREE.MeshPhysicalMaterial({ color: 0x141416, roughness: 0.5, normalMap: ridgeTex, normalScale: new THREE.Vector2(1.2, 1.2), clearcoat: 0.3, envMapIntensity: 0.6 });
    const capY = H + SHAPE.shoulder + SHAPE.capHeight / 2;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(SHAPE.capRadius, SHAPE.capRadius, SHAPE.capHeight, 160, 1, true), capMat);
    cap.position.y = capY; proc.add(cap);

    const topY = capY + SHAPE.capHeight / 2;
    const lidTex = new THREE.CanvasTexture(drawLid(logo, cfg));
    lidTex.colorSpace = THREE.SRGBColorSpace; lidTex.anisotropy = anisotropy;
    const lid = new THREE.Mesh(new THREE.CircleGeometry(SHAPE.capRadius - 0.03, 96), new THREE.MeshPhysicalMaterial({ map: lidTex, roughness: 0.5, clearcoat: 0.4, envMapIntensity: 0.6 }));
    lid.rotation.x = -Math.PI / 2; lid.position.y = topY; proc.add(lid);

    const rimEdge = new THREE.Mesh(new THREE.TorusGeometry(SHAPE.capRadius - 0.03, 0.03, 12, 128), plastic);
    rimEdge.rotation.x = Math.PI / 2; rimEdge.position.y = topY - 0.005; proc.add(rimEdge);

    const totalH = topY;                                       // every jar is fitted into this height
    spin.position.y = -totalH / 2;

    // Soft contact shadow under the jar
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 3.2),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(drawShadow()), transparent: true, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = -totalH / 2 - 0.12;
    scene.add(shadow);

    // --- Drawn labels for the procedural tub (cached per key) ---
    const labels = new Map();
    async function labelFor(spec) {
      if (labels.has(spec.key)) return labels.get(spec.key);
      let tex = null;
      const img = await loadImage(spec.labelSrc);
      if (img) tex = new THREE.Texture(img);
      else tex = new THREE.CanvasTexture(drawLabel(spec, logo, cfg));
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = anisotropy; tex.needsUpdate = true;
      labels.set(spec.key, tex);
      return tex;
    }

    // --- Real models (.glb): loaded only when needed, then cached ---
    // Each model is scaled to fit the same box as the procedural tub and stood on its base,
    // so jars of different real sizes all frame nicely. Models must face +Z (label front).
    let loaderPromise = null;
    const models = new Map();                                  // url → Promise<Group>
    function loadModel(url) {
      if (models.has(url)) return models.get(url);
      loaderPromise = loaderPromise || import(GLTF_LOADER_URL).then(({ GLTFLoader }) => new GLTFLoader());
      const p = loaderPromise.then((loader) => loader.loadAsync(url)).then((gltf) => {
        const obj = gltf.scene;
        obj.traverse((o) => { if (o.isMesh && o.material?.map) o.material.map.anisotropy = anisotropy; });
        const size = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
        const s = Math.min(totalH / size.y, (SHAPE.capRadius * 2.1) / Math.max(size.x, size.z));
        obj.scale.setScalar(s);
        obj.position.y = (totalH - size.y * s) / 2;           // centre short jars vertically
        const wrap = new THREE.Group(); wrap.add(obj);
        return wrap;
      });
      p.catch(() => models.delete(url));                       // allow a retry later
      models.set(url, p);
      return p;
    }

    // Resolves what to display for a spec: the model, or the procedural tub with its label
    async function jarFor(spec) {
      if (spec.model) {
        try { return { obj: await loadModel(spec.model) }; }
        catch (err) { console.warn(`[tub3d] Model failed (${spec.model}) — using the drawn tub instead.`, err?.message || err); }
      }
      return { obj: proc, tex: await labelFor(spec) };
    }
    function apply(jar) {
      if (jar.tex) { labelMat.map = jar.tex; labelMat.needsUpdate = true; }
      holder.clear(); holder.add(jar.obj);
    }

    // --- Animation state ---
    const st = {
      rot: -0.35, vel: 0, dragging: false, lastX: 0, lastT: 0,
      swap: null,          // { t, dur, from, to, jar, applied, wiggle }
      px: 0, py: 0, tx: 0, ty: 0,
      visible: false, inView: true, running: false, time: 0, offTimer: 0,
      key: null, productId: null, req: 0,
    };

    function size() {
      const w = container.clientWidth, h = container.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    const ro = new ResizeObserver(() => { size(); if (!st.running) renderer.render(scene, camera); });
    ro.observe(container);
    size();

    const io = new IntersectionObserver(([entry]) => { st.inView = entry.isIntersecting; wake(); });
    io.observe(container);
    const onVisibility = () => wake();
    document.addEventListener('visibilitychange', onVisibility);

    // Drag to rotate (horizontal only; vertical swipes still scroll the page)
    const el = renderer.domElement;
    el.style.touchAction = 'pan-y';
    const onDown = (e) => { st.dragging = true; st.lastX = e.clientX; st.lastT = performance.now(); el.setPointerCapture(e.pointerId); container.classList.add('is-dragging'); };
    const onMove = (e) => {
      if (!st.dragging) return;
      const now = performance.now(), dx = e.clientX - st.lastX;
      st.rot += dx * 0.012;
      st.vel = (dx * 0.012) / Math.max(0.016, (now - st.lastT) / 1000);
      st.lastX = e.clientX; st.lastT = now;
    };
    const onUp = () => { st.dragging = false; container.classList.remove('is-dragging'); };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);

    // --- Loop ---
    let last = performance.now(), raf = 0;
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; st.time += dt;

      if (st.swap) {
        const s = st.swap; s.t += dt;
        const p = Math.min(1, s.t / s.dur), e = easeInOut(p);
        st.rot = s.from + (s.to - s.from) * e;
        const dip = s.wiggle ? 0.04 : 0.1;
        tilt.scale.setScalar(1 - dip * Math.sin(Math.PI * p));
        if (p >= 0.5 && !s.applied) { apply(s.jar); s.applied = true; }   // swap while mid-spin
        if (p >= 1) st.swap = null;
      } else if (!st.dragging) {
        st.vel *= Math.exp(-dt * 3);
        st.rot += st.vel * dt + (reduced ? 0 : dt * 0.3);   // idle turn + drag inertia
      }
      spin.rotation.y = st.rot;

      // Pointer tilt (smoothed) + gentle bob
      st.px += (st.tx - st.px) * (1 - Math.exp(-dt * 5));
      st.py += (st.ty - st.py) * (1 - Math.exp(-dt * 5));
      tilt.rotation.x = st.py * 0.12;
      tilt.rotation.z = -st.px * 0.06;
      const bob = reduced ? 0 : Math.sin(st.time * 1.3) * 0.05;
      tilt.position.y = bob;
      shadow.scale.setScalar(1 - bob * 1.5);

      rim.color.lerp(rimTarget, 1 - Math.exp(-dt * 4));
      renderer.render(scene, camera);

      if (shouldRun()) raf = requestAnimationFrame(frame);
      else st.running = false;
    }
    const shouldRun = () => st.visible && st.inView && document.visibilityState === 'visible';
    function wake() {
      if (st.running || !shouldRun()) return;
      st.running = true; last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    // Next angle (≥ one half-turn ahead) where the label front faces the camera
    function frontAngleAfter(rot) {
      const front = -0.35, full = Math.PI * 2;
      return front + Math.ceil((rot + Math.PI - front) / full) * full;
    }

    // Shared by show() and update(): load, then spin-and-swap (or swap instantly)
    async function present(spec, wiggle) {
      const req = ++st.req;
      const jar = await jarFor(spec);
      if (req !== st.req) return;                              // a newer show/hide happened while loading
      rimTarget.set(spec.theme.primary);
      clearTimeout(st.offTimer);
      container.classList.remove('is-off');
      const firstTime = st.key === null && !holder.children.length;
      const changed = st.key !== spec.key;
      st.key = spec.key; st.productId = spec.productId;
      if (firstTime || reduced) {
        apply(jar);
        if (firstTime) { rim.color.set(spec.theme.primary); options.onFirstShow?.(); }
      } else if (changed) {
        st.swap = wiggle
          ? { t: 0, dur: 0.6, from: st.rot, to: frontAngleAfter(st.rot - Math.PI * 0.6), jar, applied: false, wiggle: true }
          : { t: 0, dur: 0.9, from: st.rot, to: frontAngleAfter(st.rot), jar, applied: false };
      }
      st.visible = true; wake();
    }

    return {
      show: (spec) => present(spec, false),
      update: (spec) => present(spec, true),                   // same product, new flavour → quick wiggle
      preload(spec) { if (spec?.model) loadModel(spec.model).catch(() => {}); },
      hide() {
        st.req++;
        container.classList.add('is-off');
        st.key = null; st.productId = null;
        st.offTimer = setTimeout(() => { st.visible = false; }, 600);
      },
      setPointer(x, y) { st.tx = x; st.ty = y; },
      destroy() {
        cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
        document.removeEventListener('visibilitychange', onVisibility);
        labels.forEach((t) => t.dispose());
        const dispose = (o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } };
        scene.traverse(dispose); proc.traverse(dispose);
        models.forEach((p) => p.then((g) => g.traverse(dispose)).catch(() => {}));
        envTex.dispose(); pmrem.dispose(); renderer.dispose();
        el.remove();
      },
    };
  }

  window.Tub3D = { create, SHAPE };
})();
