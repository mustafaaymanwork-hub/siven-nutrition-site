# Siven Nutrition — الموقع | Website

> العربي الأول، والإنجليزي تحت. — Arabic first, English below.

---

## 🇪🇬 بالعربي

### الملفات
| الملف / الفولدر | فيه إيه | بيتعدّل؟ |
|---|---|---|
| `index.html` | الصفحة العربي | نادرًا |
| `en.html` | الصفحة الإنجليزي | نادرًا |
| `data.js` | ✏️ **بيانات العربي**: المنتجات، الأسعار، الباندلز، النصوص، الروابط | **أيوه، ده المهم** |
| `data.en.js` | ✏️ **نفس البيانات بالإنجليزي** | أيوه، مع data.js |
| `script.js` | المحرّك اللي بيرسم الصفحة | لا |
| `tub3d.js` | العلبة الـ 3D (Three.js) | لا |
| `style.css` + `extras.css` | التصميم | لما تغيّر الشكل |
| `SIVEN-3D/` | موديلات العلب الحقيقية (`models/*.glb`) + `catalog.json` | لما تتعمل علبة جديدة |
| `assets/` | اللوجو + صور صغيرة للعلب (`renders/*.webp`) للمقارنة والباندلز والسلة | لما تتعمل علبة جديدة |

> ⚠️ **أي تغيير في سعر أو منتج لازم يتعمل في `data.js` و`data.en.js` الاتنين.**

### المنتجات (من catalog.json)
| المنتج | النكهات | الوزن | السكوب | السعر |
|---|---|---|---|---|
| بري ألفا | بلود · بينا كولادا | 540 g | 40 | 1,450 ج.م |
| كرياتين مونوهيدرات | — | 300 g | 60 | 900 ج.م |
| سترولين | ووتر ميلون آيس · ريد بُل بلو نيترو | 150 g | 30 | 600 ج.م |
| كارب ماكس | مانجو · تفاح أحمر | 1.5 kg | 50 | 600 ج.م |
| شيكر سيفن | — | — | — | 250 ج.م |

**الباندلز:**
- **البداية:** بري + كرياتين + شيكر = **2,210** بدل 2,600.
- **الكامل:** بري + كرياتين + كارب = **2,505** بدل 2,950، و**معاه شيكر هدية**.
- **البامب:** بري + سترولين = **1,745** بدل 2,050.
- **الحجم:** كرياتين + كارب = **1,275** بدل 1,500.

البامب والحجم مكتوبين في catalog.json إنهم "اقتراح".

### العلب الـ 3D
- كل نكهة ليها موديل حقيقي في `SIVEN-3D/models`، اتعمل من التيكيت المطبوع.
- **بيتحمّل بس لما يحتاجه:** موديل المنتج اللي على الشاشة، واللي بعده في الخلفية. يعني الموبايل مش بيحمّل الـ 6 ميجا مرة واحدة.
- **المقارنة والباندلز والسلة بتستخدم صور صغيرة للعلب** (12–20 KB للصورة)، مش الموديلات التقيلة.
- **لو فتحت `index.html` بدبل كليك:** المتصفح بيمنع تحميل الموديلات من على الجهاز، فبتظهر صور العلب الثابتة بدالها. على الاستضافة الـ 3D بيشتغل عادي.

**نكهة أو علبة جديدة:**
1. حط الـ `.glb` في `SIVEN-3D/models/`. لازم الوش الأمامي للتيكيت يبقى ناحية +Z، زي الموجودين.
2. ضيف النكهة في `flavors` جوه المنتج في `data.js` و`data.en.js`. فيها: `id` و`name` و`full` و`color` و`theme` و`model` و`thumb`.
3. لصورة الـ `thumb` الصغيرة: ممكن مؤقتًا تستخدم صورة PNG أو WebP شفافة للعلبة، أو اطلبها مني.

### لوحة التحكم (مقفولة دلوقتي)
هي أداة للفريق عشان تعدّلوا من غير كود، ومش للزوار. **متتفتحش على الموقع المرفوع.**

**الخطوات:**
1. في `data.js`، غيّر `admin: { enabled: false` لـ `true`.
2. افتح الموقع على جهازك. الأحسن من سيرفر محلي، ودبل كليك برضو ينفع للوحة.
3. اضغط **Shift + D** أو زرار ⚙️ تحت.
4. عدّل اللي انت عايزه (عام · المنتجات · الباندلز · الأقسام)، واضغط **حفظ وتطبيق**. التعديل بيتحفظ على جهازك بس.
5. **عشان التعديل يبقى في الموقع نفسه:** تبويب **تصدير** ← **نسخ** ← افتح `data.js` واستبدل كل محتواه بالكود اللي اتنسخ.
6. رجّع `enabled` لـ `false` قبل ما ترفع.

> التصدير بيشيل التعليقات اللي جوه الملف. لو التعديل صغير (سعر مثلًا)، أسهل تفتح `data.js` وتغيّر الرقم بإيدك.
> النسخة الإنجليزي ليها لوحتها بنفس الطريقة، بتتفتح من `en.html` وبتتصدّر لـ `data.en.js`.

### الرفع على Hostinger
1. ادخل **hPanel** ← **Websites** ← اختار الدومين ← **File Manager**.
2. افتح فولدر **`public_html`**. لو فيه صفحة افتراضية من Hostinger (`default.php` أو `index.php`) امسحها.
3. ارفع **كل اللي جوه فولدر `site`**، مش الفولدر نفسه. الأسهل: اضغط الفولدر zip على جهازك، ارفعه، وبعدين **Extract** جوه `public_html`.
   - لازم `index.html` يبقى جوه `public_html` على طول، مش جوه فولدر تاني.
   - ممكن تستغنى عن `SIVEN-3D/labels/` و`SIVEN-3D/build_glb.py` (حوالي 3.6 ميجا)، الموقع مش بيستخدمهم.
4. من hPanel فعّل **SSL** (https). الموديلات والسلة شغالين أحسن على https.
5. افتح الدومين. النسخة الإنجليزي هتبقى على `/en.html`.

**لما تعدّل حاجة بعدين:** ارفع الملف اللي اتغيّر بس (غالبًا `data.js` و`data.en.js`) واعمل استبدال.

### لسه محتاج يتراجع
- [ ] **وزن السترولين:** المكتوب **150 g** زي التيكيت المطبوع وcatalog.json (30 سكوب × 5 جرام)، مع إن الرسالة كان فيها 130 g. لو 130 هو الصح، غيّر `netWeight` والـ badge في الملفين.
- [ ] **الوصف والمميزات:** اتكتبوا من التيكيتات ومن الكلام اللي اتقال. راجعوا الصياغة، خصوصًا وصف بري ألفا.
- [ ] قسم آراء العملاء مقفول لحد ما يبقى فيه آراء حقيقية.

---

## 🇬🇧 English

**Files**
- `data.js` holds the Arabic data and `data.en.js` the English data (same shape). Edit these.
- `index.html` / `en.html` are the two pages.
- `script.js` is the engine and `tub3d.js` the 3D jar.
- `SIVEN-3D/` holds the real GLB models and catalog.json.
- `assets/` holds the logo and small WebP renders of each jar.
- **Change prices and products in both data files.**

**Catalog:** the 7 SKUs plus the shaker, with prices, weights and servings from catalog.json, and 4 bundles with fixed prices. The Full Bundle includes a free shaker. A bundle's add-to-cart adds one line listing all its items, their chosen flavours and the gift, and the WhatsApp message lists them all.

**3D**
- Each flavour has its own GLB, loaded with GLTFLoader.
- Uses RoomEnvironment + PMREM, ACES filmic tone mapping and sRGB output.
- Models are lazy-loaded: the visible product plus the next one, while idle. Three.js only loads when the product stage is near the viewport.
- Catalog, bundles and cart use 12–20 KB WebP renders.
- On `file://` the static renders are shown because browsers block local model loading. 3D works once hosted.

**Dashboard** (off by default)
1. Set `admin.enabled: true` in `data.js` and open the site locally.
2. Press Shift+D, edit, then Save & apply. Edits are saved in this browser only.
3. Export → Copy, and paste over the contents of `data.js`.
4. Set `admin.enabled` back to `false` before uploading.
- The English page works the same way and exports to `data.en.js`.

**Hostinger**
1. Go to hPanel → File Manager → `public_html`.
2. Upload the *contents* of `site` (zip, upload, Extract) so that `index.html` sits directly in `public_html`.
3. Enable SSL.
4. `SIVEN-3D/labels/` and `build_glb.py` are optional (not used by the site).

**To check**
- Citrulline weight shows 150 g (printed label + catalog.json); the message said 130 g.
- Review the copy.
- Testimonials stay off until real reviews exist.
