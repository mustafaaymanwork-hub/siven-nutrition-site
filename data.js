/* ============================================================================
   data.js — بيانات الموقع (عربي) | Site data (Arabic)          Siven Nutrition
   ----------------------------------------------------------------------------
   AR: ده الملف اللي بيتعدّل: المنتجات، الأسعار، الباندلز، النصوص، الروابط.
       النسخة الإنجليزي ليها ملف تاني بنفس الشكل: data.en.js.
       المحرّك (script.js) والعلبة الـ 3D (tub3d.js) مش محتاجين تعديل.
   EN: The file you edit: products, prices, bundles, copy, links. The English
       site uses data.en.js with the same shape. Prices/products come from
       SIVEN-3D/catalog.json.

   Rules / قواعد:
   • Plain data only (no functions) so the dashboard can export it.
   • Bundle items are product ids ('prealpha', 'creatine', … 'shaker').
   ============================================================================ */


/* ---------------------------------------------------------------------------
   A1. SITE_CONFIG — إعدادات عامة | Global settings
   --------------------------------------------------------------------------- */
const SITE_CONFIG = {
  brandName: 'SIVEN',
  brandTagline: 'NUTRITION',
  pageTitle: 'Siven Nutrition | سيفن نيوترشن — مكملات بأسلوب القوة',
  brandColor: '#f4f4f5',

  logoSrc: 'assets/siven-logo-white.png',   // white logo, transparent background
  logoMark: 'S7',                           // shown only if logoSrc is empty

  lang: 'ar',
  dir: 'rtl',
  locale: 'ar-EG',
  currency: 'ج.م',

  // Language switch in the header (the other page)
  altLang: { label: 'English', href: 'en.html', lang: 'en' },

  // رقم واتساب بالصيغة الدولية من غير + (01006615309 → 201006615309)
  whatsappNumber: '201006615309',
  orderMessage: 'مرحبًا Siven Nutrition 👋 حابب أطلب: {item}',

  stage: {
    snap: true,
    parallax: true,
    moreSlide: {
      enabled: true,
      title: 'قارن واختار',
      tagline: 'كل المنتجات جنب بعض',
      description: 'شوف السعر وعدد السكوبات لكل منتج ونكهة، واختار اللي يناسب هدفك.',
      cta: 'شوف المقارنة',
      target: '#catalog',
      theme: { primary: '#a1a1aa', glow: '#e4e4e7' },
    },
  },

  // "Build your own" picker — off: Siven sells the 4 fixed bundles below
  builder: { enabled: false, size: 2, discount: 15, title: 'كوّن الستاك بتاعك', subtitle: '' },

  cart: { enabled: true, storageKey: 'siven-cart:v1' },

  // Words printed on the drawn label (only used if a real 3D model can't load)
  tubText: { category: 'DIETARY SUPPLEMENT', categoryAr: 'مكمل غذائي رياضي', facts: 'SUPPLEMENT FACTS', servings: 'SERVINGS', net: 'NET WT.' },

  // لوحة التحكم مقفولة. عشان تفتحها: خليها true، افتح الموقع على جهازك، Shift + D.
  // (الخطوات كاملة في README.md)
  admin: { enabled: false, storageKey: 'siven-site:v1' },

  labels: {
    order: 'اطلب الآن',
    orderWhatsapp: 'اطلب على واتساب',
    addToCart: 'أضف للسلة',
    added: 'اتضاف للسلة ✓',
    cart: 'السلة',
    cartTitle: 'سلة المشتريات',
    cartEmpty: 'السلة فاضية — اختار منتج وطعم وابدأ.',
    total: 'الإجمالي',
    checkout: 'إتمام الطلب على واتساب',
    remove: 'حذف',
    flavor: 'الطعم',
    chooseFlavor: 'اختار الطعم',
    servings: 'سكوب',
    perServing: 'للسكوب',
    quickView: 'التفاصيل',
    close: 'إغلاق',
    save: 'وفّر',
    youSave: 'هتوفّر',
    all: 'الكل',
    bundle: 'باندل',
    items: 'منتجات',
    pick: 'المنتج',
    scrollHint: 'انزل للسيت الجاي ↓',
    call: 'اتصال',
    directions: 'الاتجاهات',
    email: 'راسلنا',
    rights: 'جميع الحقوق محفوظة',
    menu: 'القائمة',
  },
};


/* ---------------------------------------------------------------------------
   A2. SECTIONS — ترتيب الأقسام وعناوينها | Section order, visibility, headings
   --------------------------------------------------------------------------- */
const SECTIONS = [
  { id: 'intro',        enabled: true,  nav: '' },
  { id: 'stage',        enabled: true,  nav: 'المنتجات', title: 'منتجات سيفن' },
  { id: 'bundles',      enabled: true,  nav: 'الباندلز', eyebrow: 'باندلز', title: 'اجمع واوفّر', subtitle: 'منتجات بتشتغل مع بعض، بسعر أقل من شرائها لوحدها.' },
  { id: 'catalog',      enabled: true,  nav: 'المقارنة', eyebrow: 'مقارنة سريعة', title: 'اختار المكمل المناسب لهدفك', subtitle: 'كل منتج بنكهته، بسعره وعدد سكوباته.' },
  { id: 'about',        enabled: true,  nav: 'عن سيفن', eyebrow: 'عن سيفن', title: 'مكملات واضحة… من غير لف ودوران' },
  { id: 'features',     enabled: true,  nav: '',         eyebrow: 'ليه سيفن؟', title: 'بسيطة وواضحة' },
  { id: 'process',      enabled: true,  nav: '',         eyebrow: 'إزاي تطلب', title: 'أربع خطوات وطلبك عندك' },
  // مقفول لحد ما يبقى فيه آراء عملاء حقيقية
  { id: 'testimonials', enabled: false, nav: 'الآراء',   eyebrow: 'آراء العملاء', title: 'بيقولوا إيه' },
  { id: 'contact',      enabled: true,  nav: 'تواصل',    eyebrow: 'تواصل معنا', title: 'عندك سؤال؟', subtitle: 'كلمنا على واتساب ونساعدك تختار الباندل المناسب.' },
];


/* ---------------------------------------------------------------------------
   A3. INTRO_DATA — الافتتاحية | Opening hero
   --------------------------------------------------------------------------- */
const INTRO_DATA = {
  badge: 'الجيل الجديد من المكملات الرياضية — SIVEN NUTRITION',
  title: 'نقاء فائق. قوة مضاعفة.\nصُمم لأبطال النخبة.',
  text: 'انزل بالسكرول لاستكشاف تشكيلة سيفن نيوترشن: بري ألفا، كرياتين، سترولين، وكارب ماكس.',
  cue: 'انزل للسيت الجاي',
};


/* ---------------------------------------------------------------------------
   A4. PRODUCTS_DATA — المنتجات | Products (from SIVEN-3D/catalog.json)
   Each product = one slide. Each flavour = one real jar (its own SKU):
     flavors[]: { id, name, full, en, color, theme, model, thumb }
       id     the SKU id from catalog.json (one catalog card per flavour)
       full   full Arabic name shown in the catalog and cart
       model  the real 3D jar (.glb); thumb = a small render of it (fast)
       theme  stage colours while this flavour is selected
   satellites[].flavor = index of the flavour it belongs to.
   --------------------------------------------------------------------------- */
const PRODUCTS_DATA = [
  {
    id: 'prealpha',
    name: 'بري ألفا',
    nameEn: 'PRE-ALPHA',
    subtitle: 'PRE-WORKOUT',
    tagline: 'طاقة وتركيز من أول سيت',
    description: 'بري وركاوت بيجهزك للتمرينة: طاقة عالية، تركيز، وبامب. متوفر بطعمين: بلود وبينا كولادا.',
    price: 1450,
    category: 'قبل التمرين',
    servings: 40,
    netWeight: '540 g',
    badges: ['40 سكوب', '540 جرام', 'متوفر بطعمين'],
    tags: ['طاقة عالية', 'تركيز', 'بامب'],
    flavors: [
      { id: 'prealpha-blood', name: 'بلود', full: 'بري ألفا - بلود', en: 'BLOOD', color: '#dc2626',
        theme: { primary: '#dc2626', glow: '#fca5a5' },
        model: 'SIVEN-3D/models/prealpha-blood.glb', thumb: 'assets/renders/prealpha-blood.webp' },
      { id: 'prealpha-binacolada', name: 'بينا كولادا', full: 'بري ألفا - بينا كولادا', en: 'BINA COLADA', color: '#eab308',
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
    name: 'كرياتين مونوهيدرات',
    nameEn: 'CREATINE',
    subtitle: 'MONOHYDRATE',
    tagline: 'قوة أكتر في كل ريب',
    description: 'كرياتين مونوهيدرات، ٥ جرام في السكوب و٦٠ سكوب في العلبة. بيساعدك ترفع أوزان أعلى وتستشفي أسرع.',
    price: 900,
    category: 'قوة',
    servings: 60,
    netWeight: '300 g',
    badges: ['60 سكوب', '300 جرام'],
    tags: ['٥ جرام للسكوب', '60 سكوب', 'بدون طعم'],
    flavors: [
      { id: 'creatine', name: 'بدون طعم', full: 'كرياتين مونوهيدرات', en: 'UNFLAVORED', color: '#a1a1aa',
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
    name: 'سترولين',
    nameEn: 'CITRULLINE',
    subtitle: 'CITRULLINE MALATE',
    tagline: 'بامب أعلى، وتعب أقل',
    description: 'سترولين ماليت ٥ جرام في السكوب. اخلط سكوب مع ٢٠٠–٣٠٠ مل مية ساقعة قبل التمرين بـ ٢٠–٣٠ دقيقة.',
    price: 600,
    category: 'بامب',
    servings: 30,
    // ⚠️ التيكيت المطبوع وcatalog.json مكتوب فيهم 150 جرام (30 سكوب × 5 جرام)
    netWeight: '150 g',
    badges: ['30 سكوب', '150 جرام', 'متوفر بطعمين'],
    tags: ['ضخ دم عالي', '30 حصة تدريبية', 'امتصاص سريع'],
    flavors: [
      { id: 'citrulline-watermelon', name: 'ووتر ميلون آيس', full: 'سترولين - ووتر ميلون آيس', en: 'WATERMELON ICE', color: '#ef4444',
        theme: { primary: '#ef4444', glow: '#fca5a5' },
        model: 'SIVEN-3D/models/citrulline-watermelon.glb', thumb: 'assets/renders/citrulline-watermelon.webp' },
      { id: 'citrulline-blue', name: 'ريد بُل بلو نيترو', full: 'سترولين - ريد بُل بلو نيترو', en: 'RED BULL BLUE NITRO', color: '#3b82f6',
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
    name: 'كارب ماكس',
    nameEn: 'CARB-MAX',
    subtitle: 'CARBOHYDRATE',
    tagline: 'طاقة ثابتة لآخر سيت',
    description: 'كربوهيدرات للطاقة والاستشفاء: ٣٠ جرام كارب في السكوب و٥٠ سكوب في العلبة. متوفر مانجو وتفاح أحمر.',
    price: 600,
    category: 'طاقة',
    servings: 50,
    netWeight: '1.5 kg',
    badges: ['50 سكوب', '1.5 كيلو', 'متوفر بطعمين'],
    tags: ['٣٠ جرام كارب', 'طاقة مستدامة', 'استشفاء'],
    flavors: [
      { id: 'carbmax-mango', name: 'مانجو', full: 'كارب ماكس - مانجو', en: 'MANGO', color: '#f59e0b',
        theme: { primary: '#f59e0b', glow: '#fde68a' },
        model: 'SIVEN-3D/models/carbmax-mango.glb', thumb: 'assets/renders/carbmax-mango.webp' },
      { id: 'carbmax-apple', name: 'تفاح أحمر', full: 'كارب ماكس - تفاح أحمر', en: 'RED APPLE', color: '#dc2626',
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


/* ---------------------------------------------------------------------------
   A5. BUNDLES_DATA — الباندلز | Bundles (prices from catalog.json)
   price = final bundle price (the crossed-out sum is calculated).
   gift  = shown as a gift line and sent in the WhatsApp order.
   Items with two flavours get a flavour picker inside the bundle card.
   --------------------------------------------------------------------------- */
const BUNDLES_DATA = [
  { items: ['prealpha', 'creatine', 'shaker'],  price: 2210, title: 'باندل البداية', tag: 'لو لسه بادئ' },
  { items: ['prealpha', 'creatine', 'carbmax'], price: 2505, title: 'الباندل الكامل', tag: 'الأوفر', gift: 'شيكر هدية' },
  { items: ['prealpha', 'citrulline'],          price: 1745, title: 'باندل البامب',  tag: 'قبل التمرين' },
  { items: ['creatine', 'carbmax'],             price: 1275, title: 'باندل الحجم',   tag: 'قوة وطاقة' },
];


/* ---------------------------------------------------------------------------
   A6. MORE_CATALOG — منتجات من غير 3D | Catalog-only products
   --------------------------------------------------------------------------- */
const MORE_CATALOG = [
  { id: 'shaker', name: 'شيكر سيفن', nameEn: 'SIVEN SHAKER', category: 'إكسسوارات', price: 250,
    description: 'شيكر سيفن لخلط السكوب بسهولة في الجيم أو البيت.',
    theme: { primary: '#a1a1aa', glow: '#e4e4e7' }, media: { art: 'shaker' } },
];


/* ---------------------------------------------------------------------------
   A7. ABOUT_DATA — عن سيفن (الأرقام من التشكيلة نفسها، مش أرقام مبيعات)
   --------------------------------------------------------------------------- */
const ABOUT_DATA = {
  paragraphs: [
    'سيفن نيوترشن بدأت بفكرة واحدة: مكمل تعرف هو مصنوع من إيه، بطعم يخليك تستنى التمرينة.',
    'كل علبة عليها التركيبة وطريقة الاستخدام بوضوح، وتقدر تطلب الباندل بتاعك كامل في رسالة واحدة على واتساب.',
  ],
  stats: [
    { value: 4,  suffix: '', label: 'خطوط منتجات' },
    { value: 7,  suffix: '', label: 'منتجات بنكهاتها' },
    { value: 60, suffix: '', label: 'سكوب في علبة الكرياتين' },
    { value: 1,  suffix: '', label: 'رسالة واتساب للطلب' },
  ],
};


/* ---------------------------------------------------------------------------
   A8. FEATURES_DATA — المميزات
   --------------------------------------------------------------------------- */
const FEATURES_DATA = [
  { icon: 'shield', size: 'wide',   title: 'التركيبة مكتوبة بوضوح', text: 'كل علبة مكتوب عليها المكونات وطريقة الاستخدام — من غير مصطلحات تسويقية فاضية.' },
  { icon: 'heart',  size: 'normal', title: 'اختار طعمك',            text: 'أغلب المنتجات متوفرة بطعمين، والطعم بيتكتب في طلبك على طول.' },
  { icon: 'bolt',   size: 'normal', title: 'باندلز جاهزة',          text: 'منتجات بتكمّل بعض بخصم ١٥٪ — والكامل معاه شيكر هدية.' },
  { icon: 'chat',   size: 'normal', title: 'طلب في رسالة',          text: 'السلة كلها بتتبعت في رسالة واتساب واحدة.' },
  { icon: 'eye',    size: 'normal', title: 'شوف العلبة الحقيقية',    text: 'لف العلبة بإيدك واقرا التيكيت قبل ما تطلب.' },
  { icon: 'leaf',   size: 'wide',   title: 'هدفك هو اللي بيحدد',    text: 'قبل التمرين، قوة، بامب، أو طاقة — فلتر المقارنة حسب هدفك واختار في ثانية.' },
];


/* ---------------------------------------------------------------------------
   A9. PROCESS_DATA — خطوات الطلب
   --------------------------------------------------------------------------- */
const PROCESS_DATA = [
  { title: 'حدد هدفك',        text: 'قبل التمرين، قوة، بامب، أو طاقة.' },
  { title: 'اختار الطعم',     text: 'من الصفحة أو من المقارنة.' },
  { title: 'ضيف للسلة',       text: 'منتج لوحده أو باندل كامل بخصم.' },
  { title: 'ابعت على واتساب', text: 'الطلب بيتكتب لوحده، انت بس تبعت.' },
];


/* ---------------------------------------------------------------------------
   A10. TESTIMONIALS_DATA — (القسم مقفول في SECTIONS لحد ما تبقى آراء حقيقية)
   --------------------------------------------------------------------------- */
const TESTIMONIALS_DATA = [
  { quote: 'ضع هنا رأي عميل حقيقي.', name: 'اسم العميل', role: 'المدينة', rating: 5 },
];


/* ---------------------------------------------------------------------------
   A11. CONTACT_DATA — التواصل
   --------------------------------------------------------------------------- */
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
