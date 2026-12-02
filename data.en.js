/* ============================================================================
   data.en.js — بيانات النسخة الإنجليزي | Site data (English)   Siven Nutrition
   ----------------------------------------------------------------------------
   AR: نفس شكل data.js بالظبط، بس بالإنجليزي. لو غيّرت سعر أو منتج في
       data.js، غيّره هنا كمان.
   EN: Same shape as data.js, in English. When a price or product changes in
       data.js, change it here too.
   ============================================================================ */

const SITE_CONFIG = {
  brandName: 'SIVEN',
  brandTagline: 'NUTRITION',
  pageTitle: 'Siven Nutrition | Engineered for Peak Performance',
  brandColor: '#f4f4f5',

  logoSrc: 'assets/siven-logo-white.png',
  logoMark: 'S7',

  lang: 'en',
  dir: 'ltr',
  locale: 'en-US',
  currency: 'EGP',

  altLang: { label: 'العربية', href: 'index.html', lang: 'ar' },

  whatsappNumber: '201006615309',
  orderMessage: 'Hi Siven Nutrition 👋 I would like to order: {item}',

  stage: {
    snap: true,
    parallax: true,
    moreSlide: {
      enabled: true,
      title: 'Compare & choose',
      tagline: 'Every product side by side',
      description: 'See the price and servings of every product and flavour, and pick what fits your goal.',
      cta: 'See the comparison',
      target: '#catalog',
      theme: { primary: '#a1a1aa', glow: '#e4e4e7' },
    },
  },

  builder: { enabled: false, size: 2, discount: 15, title: 'Build your stack', subtitle: '' },

  // Separate keys so the Arabic and English pages don't overwrite each other
  cart: { enabled: true, storageKey: 'siven-cart-en:v1' },

  tubText: { category: 'DIETARY SUPPLEMENT', categoryAr: 'DIETARY SUPPLEMENT', facts: 'SUPPLEMENT FACTS', servings: 'SERVINGS', net: 'NET WT.' },

  admin: { enabled: false, storageKey: 'siven-site-en:v1' },

  labels: {
    order: 'Order now',
    orderWhatsapp: 'Order on WhatsApp',
    addToCart: 'Add to cart',
    added: 'Added to cart ✓',
    cart: 'Cart',
    cartTitle: 'Your cart',
    cartEmpty: 'Your cart is empty — pick a product and flavour to start.',
    total: 'Total',
    checkout: 'Checkout on WhatsApp',
    remove: 'Remove',
    flavor: 'Flavour',
    chooseFlavor: 'Choose a flavour',
    servings: 'servings',
    perServing: 'per serving',
    quickView: 'Details',
    close: 'Close',
    save: 'Save',
    youSave: 'You save',
    all: 'All',
    bundle: 'Bundle',
    items: 'products',
    pick: 'Product',
    scrollHint: 'Scroll for the next set ↓',
    call: 'Call',
    directions: 'Directions',
    email: 'Email us',
    rights: 'All rights reserved',
    menu: 'Menu',
  },
};

const SECTIONS = [
  { id: 'intro',        enabled: true,  nav: '' },
  { id: 'stage',        enabled: true,  nav: 'Products', title: 'Siven products' },
  { id: 'bundles',      enabled: true,  nav: 'Bundles',  eyebrow: 'Bundles', title: 'Stack & save', subtitle: 'Products that work together, for less than buying them separately.' },
  { id: 'catalog',      enabled: true,  nav: 'Compare',  eyebrow: 'Quick comparison', title: 'Find the right supplement for your goal', subtitle: 'Every product and flavour, with its price and servings.' },
  { id: 'about',        enabled: true,  nav: 'About',    eyebrow: 'About Siven', title: 'Clear supplements. No nonsense.' },
  { id: 'features',     enabled: true,  nav: '',         eyebrow: 'Why Siven?', title: 'Simple and clear' },
  { id: 'process',      enabled: true,  nav: '',         eyebrow: 'How to order', title: 'Four steps to your order' },
  { id: 'testimonials', enabled: false, nav: 'Reviews',  eyebrow: 'Reviews', title: 'What people say' },
  { id: 'contact',      enabled: true,  nav: 'Contact',  eyebrow: 'Contact us', title: 'Got a question?', subtitle: 'Message us on WhatsApp and we will help you pick the right bundle.' },
];

const INTRO_DATA = {
  badge: 'The next generation of sports supplements — SIVEN NUTRITION',
  title: 'Pure quality. Double the power.\nBuilt for the elite.',
  text: 'Scroll to explore the Siven Nutrition line-up: Pre-Alpha, Creatine, Citrulline and Carb-Max.',
  cue: 'Scroll for the next set',
};

const PRODUCTS_DATA = [
  {
    id: 'prealpha',
    name: 'Pre-Alpha',
    nameEn: 'PRE-ALPHA',
    subtitle: 'PRE-WORKOUT',
    tagline: 'Energy and focus from the first set',
    description: 'A pre-workout that gets you ready to train: high energy, focus and pump. Two flavours: Blood and Bina Colada.',
    price: 1450,
    category: 'Pre-workout',
    servings: 40,
    netWeight: '540 g',
    badges: ['40 servings', '540 g', '2 flavours'],
    tags: ['High energy', 'Focus', 'Pump'],
    flavors: [
      { id: 'prealpha-blood', name: 'Blood', full: 'Pre-Alpha Blood', en: 'BLOOD', color: '#dc2626',
        theme: { primary: '#dc2626', glow: '#fca5a5' },
        model: 'SIVEN-3D/models/prealpha-blood.glb', thumb: 'assets/renders/prealpha-blood.webp' },
      { id: 'prealpha-binacolada', name: 'Bina Colada', full: 'Pre-Alpha Bina Colada', en: 'BINA COLADA', color: '#eab308',
        theme: { primary: '#eab308', glow: '#fde68a' },
        model: 'SIVEN-3D/models/prealpha-binacolada.glb', thumb: 'assets/renders/prealpha-binacolada.webp' },
    ],
    theme: { primary: '#dc2626', glow: '#fca5a5' },
    media: { type: '3d', art: 'tub' },
    satellites: [
      { art: 'bolt',      x: -38, y: -30, size: 96,  layer: 'back',  depth: 0.4, rotate: 12, flavor: 0 },
      { art: 'bolt',      x:  40, y:  30, size: 76,  layer: 'front', depth: 1.1, rotate: -14, flavor: 0 },
      { art: 'droplet',   x: -40, y:  34, size: 54,  layer: 'front', depth: 1.3, flavor: 0, colors: { glow: '#ef4444' } },
      { art: 'pineapple', x: -38, y: -30, size: 108, layer: 'back',  depth: 0.4, rotate: 14, flavor: 1 },
      { art: 'coconut',   x:  40, y:  30, size: 86,  layer: 'front', depth: 1.1, rotate: -10, flavor: 1 },
      { art: 'pineapple', x: -40, y:  34, size: 64,  layer: 'front', depth: 1.3, rotate: 30, flavor: 1 },
      { art: 'ice',       x:  38, y: -36, size: 70,  layer: 'back',  depth: 0.5 },
    ],
  },
  {
    id: 'creatine',
    name: 'Creatine Monohydrate',
    nameEn: 'CREATINE',
    subtitle: 'MONOHYDRATE',
    tagline: 'More strength in every rep',
    description: 'Creatine monohydrate — 5 g per scoop, 60 scoops per jar. Helps you lift heavier and recover faster.',
    price: 900,
    category: 'Strength',
    servings: 60,
    netWeight: '300 g',
    badges: ['60 servings', '300 g'],
    tags: ['5 g per scoop', '60 servings', 'Unflavoured'],
    flavors: [
      { id: 'creatine', name: 'Unflavoured', full: 'Creatine Monohydrate', en: 'UNFLAVORED', color: '#a1a1aa',
        theme: { primary: '#a1a1aa', glow: '#e4e4e7' },
        model: 'SIVEN-3D/models/creatine.glb', thumb: 'assets/renders/creatine.webp' },
    ],
    theme: { primary: '#a1a1aa', glow: '#e4e4e7' },
    media: { type: '3d', art: 'tub' },
    satellites: [
      { art: 'scoop', x: -38, y: -30, size: 110, layer: 'back',  depth: 0.4, rotate: -12 },
      { art: 'ice',   x:  38, y: -36, size: 72,  layer: 'back',  depth: 0.5 },
      { art: 'scoop', x:  40, y:  32, size: 86,  layer: 'front', depth: 1.1, rotate: 16 },
      { art: 'ice',   x: -40, y:  36, size: 60,  layer: 'front', depth: 1.3 },
    ],
  },
  {
    id: 'citrulline',
    name: 'Citrulline',
    nameEn: 'CITRULLINE',
    subtitle: 'CITRULLINE MALATE',
    tagline: 'Bigger pump, less fatigue',
    description: 'Citrulline malate, 5 g per scoop. Mix one scoop with 200–300 ml of cold water 20–30 minutes before training.',
    price: 600,
    category: 'Pump',
    servings: 30,
    netWeight: '150 g',
    badges: ['30 servings', '150 g', '2 flavours'],
    tags: ['Maximum pump', '30 servings', 'Fast absorption'],
    flavors: [
      { id: 'citrulline-watermelon', name: 'Watermelon Ice', full: 'Citrulline Watermelon Ice', en: 'WATERMELON ICE', color: '#ef4444',
        theme: { primary: '#ef4444', glow: '#fca5a5' },
        model: 'SIVEN-3D/models/citrulline-watermelon.glb', thumb: 'assets/renders/citrulline-watermelon.webp' },
      { id: 'citrulline-blue', name: 'Red Bull Blue Nitro', full: 'Citrulline Red Bull Blue Nitro', en: 'RED BULL BLUE NITRO', color: '#3b82f6',
        theme: { primary: '#3b82f6', glow: '#93c5fd' },
        model: 'SIVEN-3D/models/citrulline-blue.glb', thumb: 'assets/renders/citrulline-blue.webp' },
    ],
    theme: { primary: '#ef4444', glow: '#fca5a5' },
    media: { type: '3d', art: 'tub' },
    satellites: [
      { art: 'watermelon', x: -38, y: -30, size: 120, layer: 'back',  depth: 0.4, rotate: 14, flavor: 0 },
      { art: 'watermelon', x:  40, y:  32, size: 92,  layer: 'front', depth: 1.1, rotate: -16, flavor: 0 },
      { art: 'bolt',       x: -38, y: -30, size: 96,  layer: 'back',  depth: 0.4, rotate: 12, flavor: 1, colors: { primary: '#3b82f6', glow: '#93c5fd' } },
      { art: 'bolt',       x:  40, y:  32, size: 76,  layer: 'front', depth: 1.1, rotate: -14, flavor: 1, colors: { primary: '#3b82f6', glow: '#93c5fd' } },
      { art: 'ice',        x:  38, y: -36, size: 72,  layer: 'back',  depth: 0.5 },
      { art: 'ice',        x: -40, y:  36, size: 62,  layer: 'front', depth: 1.3 },
    ],
  },
  {
    id: 'carbmax',
    name: 'Carb-Max',
    nameEn: 'CARB-MAX',
    subtitle: 'CARBOHYDRATE',
    tagline: 'Steady energy to the last set',
    description: 'Carbohydrates for energy and recovery: 30 g of carbs per scoop, 50 scoops per jar. Mango or Red Apple.',
    price: 600,
    category: 'Energy',
    servings: 50,
    netWeight: '1.5 kg',
    badges: ['50 servings', '1.5 kg', '2 flavours'],
    tags: ['30 g carbs', 'Steady energy', 'Recovery'],
    flavors: [
      { id: 'carbmax-mango', name: 'Mango', full: 'Carb-Max Mango', en: 'MANGO', color: '#f59e0b',
        theme: { primary: '#f59e0b', glow: '#fde68a' },
        model: 'SIVEN-3D/models/carbmax-mango.glb', thumb: 'assets/renders/carbmax-mango.webp' },
      { id: 'carbmax-apple', name: 'Red Apple', full: 'Carb-Max Red Apple', en: 'RED APPLE', color: '#dc2626',
        theme: { primary: '#e11d48', glow: '#fda4af' },
        model: 'SIVEN-3D/models/carbmax-apple.glb', thumb: 'assets/renders/carbmax-apple.webp' },
    ],
    theme: { primary: '#f59e0b', glow: '#fde68a' },
    media: { type: '3d', art: 'tub' },
    satellites: [
      { art: 'mangoCube', x: -36, y: -32, size: 92,  layer: 'back',  depth: 0.4, rotate: 18, flavor: 0 },
      { art: 'mangoCube', x:  40, y:  30, size: 76,  layer: 'front', depth: 1.1, rotate: -14, flavor: 0 },
      { art: 'redApple',  x: -38, y: -30, size: 104, layer: 'back',  depth: 0.4, rotate: 14, flavor: 1 },
      { art: 'redApple',  x:  40, y:  32, size: 82,  layer: 'front', depth: 1.1, rotate: -12, flavor: 1 },
      { art: 'scoop',     x:  38, y: -36, size: 96,  layer: 'back',  depth: 0.5, rotate: -10 },
      { art: 'ice',       x: -40, y:  36, size: 60,  layer: 'front', depth: 1.3 },
    ],
  },
];

const BUNDLES_DATA = [
  { items: ['prealpha', 'creatine', 'shaker'],  price: 2210, title: 'Starter Bundle',  tag: 'Just getting started' },
  { items: ['prealpha', 'creatine', 'carbmax'], price: 2505, title: 'Full Bundle',     tag: 'Best value', gift: 'Free shaker' },
  { items: ['prealpha', 'citrulline'],          price: 1745, title: 'Pump Bundle',     tag: 'Pre-workout' },
  { items: ['creatine', 'carbmax'],             price: 1275, title: 'Size Bundle',     tag: 'Strength & energy' },
];

const MORE_CATALOG = [
  { id: 'shaker', name: 'SIVEN Shaker', nameEn: 'SIVEN SHAKER', category: 'Accessories', price: 250,
    description: 'The SIVEN shaker — mix your scoop easily at the gym or at home.',
    theme: { primary: '#a1a1aa', glow: '#e4e4e7' }, media: { art: 'shaker' } },
];

const ABOUT_DATA = {
  paragraphs: [
    'Siven Nutrition started with one idea: supplements you understand, with flavours that make you look forward to training.',
    'Every jar shows its formula and how to use it clearly — and you can order your whole bundle in a single WhatsApp message.',
  ],
  stats: [
    { value: 4,  suffix: '', label: 'Product lines' },
    { value: 7,  suffix: '', label: 'Products & flavours' },
    { value: 60, suffix: '', label: 'Servings in the creatine jar' },
    { value: 1,  suffix: '', label: 'WhatsApp message to order' },
  ],
};

const FEATURES_DATA = [
  { icon: 'shield', size: 'wide',   title: 'Clear formulas',         text: 'Every jar lists its ingredients and how to use it — no empty marketing words.' },
  { icon: 'heart',  size: 'normal', title: 'Pick your flavour',      text: 'Most products come in two flavours, and your pick goes straight into your order.' },
  { icon: 'bolt',   size: 'normal', title: 'Ready-made bundles',     text: 'Products that complement each other at 15% off — the Full Bundle comes with a free shaker.' },
  { icon: 'chat',   size: 'normal', title: 'Order in one message',   text: 'Your whole cart is sent as one WhatsApp message.' },
  { icon: 'eye',    size: 'normal', title: 'See the real jar',       text: 'Spin the jar and read the label before you order.' },
  { icon: 'leaf',   size: 'wide',   title: 'Your goal decides',      text: 'Pre-workout, strength, pump or energy — filter the comparison by your goal and pick in seconds.' },
];

const PROCESS_DATA = [
  { title: 'Pick your goal',      text: 'Pre-workout, strength, pump or energy.' },
  { title: 'Choose a flavour',    text: 'On the product or in the comparison.' },
  { title: 'Add to cart',         text: 'A single product or a full bundle at a discount.' },
  { title: 'Send on WhatsApp',    text: 'Your order is written for you — just hit send.' },
];

const TESTIMONIALS_DATA = [
  { quote: 'Put a real customer review here.', name: 'Customer name', role: 'City', rating: 5 },
];

const CONTACT_DATA = {
  email: '',
  branches: [],
  socials: [
    { icon: 'camera', label: 'Instagram', url: 'https://www.instagram.com/sivennutrition' },
    { icon: 'fb',     label: 'Facebook',  url: 'https://www.facebook.com/profile.php?id=100071932106231' },
    { icon: 'note',   label: 'TikTok',    url: 'https://www.tiktok.com/@sivennutrition' },
    { icon: 'chat',   label: 'WhatsApp',  url: 'whatsapp' },
  ],
};
