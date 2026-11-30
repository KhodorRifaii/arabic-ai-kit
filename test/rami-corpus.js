// Realistic input corpus for test/rami-heavy.js: 50 chat messages and 10 long AI answers
// (Lebanese and Saudi dialect, Franco-Arabic, pasted WhatsApp and PDF text, code, tables).
// Every entry was checked in Chromium. Kept as data so tests can render each one.

// 25 realistic chat messages. exp = what a reader expects for each LEAF block (h, p, li-own, td, th) in document order.
// 'any' = no expectation. Reader rule of thumb: the language the sentence is mostly written in decides.
const MSGS_A = [
 { id: 1, who: 'Lebanese', md: 'شو يا زلمة كيفك؟ شفت الماتش مبارح؟ 😂😂 ما بصدق شو صار!!', exp: ['rtl'] },
 { id: 2, who: 'Franco-Arabic', md: 'Kifak habibi? Shou el akhbar? 3am esta3jel, ba3dein bkallemak. 7aki 3a whatsapp +961 3 123 456', exp: ['ltr'] },
 { id: 3, who: 'Saudi', md: 'ابغى احجز طاولة لـ 4 اشخاص الساعة 8:30 مساء في مطعم Al Baik الخبر، رقمي 0501234567', exp: ['rtl'] },
 { id: 4, who: 'price', md: 'السعر: 1,250 SAR (حوالي $333) شامل الضريبة 15%\nالتوصيل: 25 ر.س', exp: ['rtl'] },
 { id: 5, who: 'phone first', md: '+966 50 123 4567 هذا رقمي، كلمني بأي وقت', exp: ['rtl'] },
 { id: 6, who: 'brand first (Arabic sentence)', md: 'Zoom الاجتماع اليوم الساعة ٥ العصر، لا تتأخر', exp: ['rtl'] },
 { id: 7, who: 'brand first 2', md: 'iPhone 15 Pro سعره كم بالسعودية وهل فيه ضمان؟', exp: ['rtl'] },
 { id: 8, who: 'link', md: 'شوف هالرابط https://example.com/ar/page?id=12&lang=ar وقللي رأيك', exp: ['rtl'] },
 { id: 9, who: 'inline code', md: 'جرّب `npm install` وبعدين `npm run dev` وبلّغني', exp: ['rtl'] },
 { id: 10, who: 'code block', md: 'هيك بتكتب الدالة:\n\n```python\n# طباعة الاسم\nprint("مرحبا", name)\n```\n\nوبعدها شغّلها.', exp: ['rtl', 'rtl'] },
 { id: 11, who: 'TSV from Excel', md: 'الاسم\tالسعر\tالكمية\nأحمد\t٥٠٠\t٣\nSara\t750\t٢', exp: ['rtl'] },
 { id: 12, who: 'pipe table EN header', md: '| Product | السعر | ملاحظة |\n|---|---|---|\n| قهوة | 12 SAR | ساخنة |\n| Tea | 8 SAR | cold |\n| عصير | ١٥ | - |', exp: ['ltr','rtl','rtl','rtl','rtl','rtl','ltr','ltr','ltr','rtl','rtl','rtl'] },
 { id: 13, who: 'WhatsApp bullets', md: '• الحليب\n• Bread\n• ٣ بيضات\n• Olive oil زيت زيتون', exp: ['rtl','ltr','rtl','ltr'] },
 { id: 14, who: 'PDF odd spacing', md: 'ا لسلام  عليكم و رحمة  الله وبركاته  ،\nنود إعلامكم بأن  الاجتماع  سيعقد يوم  ١٢ / ٠٣ / ٢٠٢٥  في  الساعة  ١٠ : ٣٠ .', exp: ['rtl'] },
 { id: 15, who: 'quotes «» and ""', md: 'قال المدير: «سنبدأ غداً» ثم أضاف "we will ship it on Friday" وانصرف.', exp: ['rtl'] },
 { id: 16, who: 'quote-first', md: '«Hello world» هذا أول برنامج يكتبه أي مبرمج', exp: ['rtl'] },
 { id: 17, who: 'elongation/typos', md: 'مرحبااااا كيفككك؟؟؟ شو عملتييي ســـلام يا غاااالي', exp: ['rtl'] },
 { id: 18, who: 'emoji+Arabic', md: '🔥🔥 عرض خاص اليوم فقط !!! خصم 50% على كل المنتجات', exp: ['rtl'] },
 { id: 19, who: 'N) list', md: '1) شراء الخبز\n2) Call mom\n3) ارسال التقرير', exp: ['rtl','ltr','rtl'] },
 { id: 20, who: 'Arabic-Indic numbered', md: '١. افتح الإعدادات\n٢. اختر Wi-Fi\n٣. اكتب كلمة المرور', exp: ['rtl','rtl','rtl'] },
 { id: 21, who: 'heading', md: '## 🚀 Getting Started — البداية\nالخطوة الأولى هي تثبيت الحزمة.', exp: ['ltr','rtl'] },
 { id: 22, who: 'Persian', md: 'سلام، فردا جلسه ساعت ۱۰ است. لطفاً Zoom را نصب کنید.', exp: ['rtl'] },
 { id: 23, who: 'email', md: 'راسلني على khodor@example.com أو اتصل +961 70 123 456', exp: ['rtl'] },
 { id: 24, who: 'units', md: 'الحرارة 38.5°C والضغط 120/80 mmHg والسكر 110 mg/dL', exp: ['rtl'] },
 { id: 25, who: 'bold labels', md: '**ملاحظة:** هذا مهم جداً\n\n**Note:** هذا مهم جداً\n\n**Tip** — استخدم `--force` بحذر', exp: ['rtl','ltr','ltr'] },
 { id: 26, who: 'WA quote reply', md: '> Khodor: هلا والله\n> أنا بالطريق\n\nتمام، بنتظرك', exp: ['ltr','rtl'] },
 { id: 27, who: 'html injection', md: 'اضغط <b>هنا</b> أو <script>alert(1)</script> للمتابعة', exp: ['rtl'] },
 { id: 28, who: 'parenthetical EN first', md: '(ChatGPT) أداة ممتازة للكتابة والبرمجة', exp: ['rtl'] },
 { id: 29, who: 'ordered list mixed', md: '1. Install Node.js\n2. شغّل `npm init`\n3. اكتب الكود ثم Run', exp: ['ltr','rtl','rtl'] },
 { id: 30, who: 'Arabic with English acronyms start', md: 'API هو واجهة برمجة التطبيقات، وبيسمح للتطبيقات تتواصل مع بعض', exp: ['rtl'] },
];
const MSGS_B = [
 { id: 31, who: 'year-dot start', md: '2024. كان عاماً صعباً علينا كلنا', exp: ['rtl'] },
 { id: 32, who: 'dash start', md: '- شو الأخبار؟\n- كل شي تمام', exp: ['rtl','rtl'] },
 { id: 33, who: 'emoji bullets', md: '✅ تم التسليم\n❌ Payment failed\n⏳ بانتظار الموافقة', exp: ['rtl','ltr','rtl'] },
 { id: 34, who: 'url first', md: 'https://youtu.be/abc123 شوف هالفيديو مرة', exp: ['rtl'] },
 { id: 35, who: '@mention', md: '@khodor شو رأيك بالعرض؟ #عاجل', exp: ['rtl'] },
 { id: 36, who: 'hash heading w/o space', md: '#عاجل اجتماع الليلة', exp: ['rtl'] },
 { id: 37, who: 'stars math', md: 'الناتج 5*3=15 وكمان 2*4=8 صح؟', exp: ['rtl'] },
 { id: 38, who: 'WhatsApp bold/italic', md: '*مهم* جداً و _urgent_ و ~ملغي~', exp: ['rtl'] },
 { id: 39, who: 'trailing English', md: 'الاجتماع الساعة 3:30 PM (Riyadh time)', exp: ['rtl'] },
 { id: 40, who: 'Arabic list EN labels', md: '- **Name:** خالد\n- **Age:** 30\n- **المدينة:** Khobar', exp: ['ltr','ltr','rtl'] },
 { id: 41, who: 'table all numeric RTL', md: '| الشهر | المبيعات | النسبة |\n|---|---|---|\n| يناير | 1200 | 12% |\n| فبراير | 1500 | 15% |\n| 2025 | ٣٠٠٠ | ٣٠٪ |', exp: ['rtl','rtl','rtl','rtl','rtl','rtl','rtl','rtl','rtl','rtl','rtl','rtl'] },
 { id: 42, who: 'nested list', md: '1. التحضير\n   - البصل 2 حبة\n   - Garlic ثوم\n2. Cooking\n   - سخّن الزيت', exp: ['rtl','rtl','rtl','ltr','rtl'] },
 { id: 43, who: 'RLM-led english', md: '\u200fHello world وصلني', exp: ['rtl'] },
 { id: 44, who: 'Hebrew/Arabic', md: 'שלום עולם — مرحبا بالعالم', exp: ['rtl'] },
 { id: 45, who: 'long paragraph w/ latin mid', md: 'عند استخدام Python مع مكتبة pandas يمكنك قراءة ملف CSV بالأمر `pd.read_csv("data.csv")` ثم عرض أول خمسة صفوف عبر head() ومن بعدها تنظيف القيم الفارغة.', exp: ['rtl'] },
 { id: 46, who: 'codeblock first', md: '```sql\nSELECT * FROM مستخدمين;\n```\nهذا الاستعلام يعرض الجميع', exp: ['ltr','rtl'] },
 { id: 47, who: 'numbers only', md: '٠٥٠١٢٣٤٥٦٧', exp: ['any'] },
 { id: 48, who: 'dir chars: arrows', md: '→ الخطوة التالية ← السابقة', exp: ['rtl'] },
 { id: 49, who: 'blockquote Arabic w/ English cite', md: '> الصبر مفتاح الفرج\n>\n> — Arabic proverb', exp: ['rtl','ltr'] },
 { id: 50, who: 'markdown link Arabic', md: '[اضغط هنا](https://example.com) للتسجيل أو راسلنا', exp: ['rtl'] },
];
export const ANSWERS = [
{ id: 'A1-medicine-diabetes', md: `## ما هو السكري من النوع الثاني؟

السكري من النوع الثاني (Type 2 Diabetes) هو حالة مزمنة يعجز فيها الجسم عن استخدام الإنسولين بكفاءة، فيرتفع مستوى الغلوكوز في الدم. تظهر الأعراض تدريجياً وقد لا يلاحظها المريض لسنوات.

### الأعراض الشائعة

1. العطش الشديد وكثرة التبول
2. التعب المستمر وتشوش الرؤية
3. بطء التئام الجروح
4. **Neuropathy**: تنميل في القدمين أو اليدين

### الأدوية الشائعة

| الدواء | الجرعة المعتادة | ملاحظات |
|---|---|---|
| Metformin | 500–2000 mg يومياً | يؤخذ مع الطعام |
| Glimepiride | 1–4 mg | خطر هبوط السكر |
| Empagliflozin | 10 mg | يقلل الوزن |

> **تنبيه:** هذه المعلومات تثقيفية فقط ولا تغني عن استشارة الطبيب.

### فحوصات المتابعة
- HbA1c كل 3 أشهر (الهدف أقل من 7%)
- فحص قاع العين سنوياً
- قياس ضغط الدم: 130/80 mmHg أو أقل
` },
{ id: 'A2-medicine-headache', md: `# الصداع النصفي (Migraine)

الصداع النصفي ليس مجرد صداع عادي؛ فهو اضطراب عصبي يسبب نوبات متكررة من الألم النابض، غالباً في جانب واحد من الرأس، ويصاحبه غثيان وحساسية من الضوء (Photophobia) والصوت.

## خطوات التعامل مع النوبة

1. اجلس أو استلقِ في غرفة **مظلمة** وهادئة.
2. خذ المسكّن مبكراً، مثل \`Ibuprofen 400 mg\` أو Paracetamol 1 g.
3. ضع كمادة باردة على الجبهة لمدة 15 دقيقة.
4. إذا استمرت النوبة أكثر من 72 ساعة (Status Migrainosus) فراجع الطوارئ.

## متى تقلق؟

- صداع مفاجئ وشديد جداً ("thunderclap headache")
- ضعف في أحد الأطراف أو صعوبة في الكلام
- حمى مع تيبس الرقبة

## جدول المحفزات

| المحفز | مثال | تجنّب؟ |
|---|---|---|
| Food | الشوكولاتة، الجبن المعتق | غالباً |
| Sleep | قلة النوم أو الإفراط فيه | نعم |
| Stress | ضغط العمل | قدر الإمكان |
` },
{ id: 'A3-finance-invest', md: `## كيف تبدأ الاستثمار في الأسهم السعودية (Tadawul)؟

قبل أن تشتري أول سهم، تأكد أن لديك **صندوق طوارئ** يغطي 6 أشهر على الأقل من مصاريفك. بعدها اتبع الخطوات التالية:

1. افتح حساب استثمار لدى شركة وساطة مرخصة (مثل Al Rajhi Capital أو SNB Capital).
2. حدّد هدفك: نمو طويل الأجل أم توزيعات أرباح (Dividends)؟
3. ابدأ بصناديق المؤشرات (ETFs) لأنها تقلل المخاطر.
4. استثمر مبلغاً شهرياً ثابتاً، وهذه الطريقة تسمى Dollar-Cost Averaging (DCA).

### مقارنة سريعة

| الأداة | العائد المتوقع | المخاطرة |
|---|---|---|
| Savings account | 3–4% | منخفضة |
| ETF | 7–9% | متوسطة |
| Single stock | متغيّر | عالية |

### معادلة مفيدة

العائد المركب يحسب هكذا:

\`\`\`python
principal = 10000      # رأس المال بالريال
rate = 0.08            # 8% سنوياً
years = 10
final = principal * (1 + rate) ** years
print(f"القيمة بعد {years} سنوات: {final:,.0f} SAR")
\`\`\`

**الخلاصة:** ابدأ صغيراً، نوّع محفظتك، ولا تستثمر إلا ما تستطيع الاستغناء عنه.
` },
{ id: 'A4-finance-budget', md: `# قاعدة 50/30/20 لإدارة الميزانية

هذه القاعدة بسيطة: وزّع دخلك الشهري الصافي (Net Income) على ثلاث فئات.

## التوزيع

- **50%** للاحتياجات الأساسية: الإيجار، الفواتير، الطعام
- **30%** للرغبات: الترفيه، السفر، المطاعم
- **20%** للادخار وسداد الديون

### مثال عملي

إذا كان راتبك 12,000 SAR شهرياً:

| الفئة | النسبة | المبلغ (SAR) |
|---|---|---|
| Needs | 50% | 6,000 |
| Wants | 30% | 3,600 |
| Savings | 20% | 2,400 |

## نصائح لتطبيقها

1. سجّل كل مصروف لمدة شهر باستخدام تطبيق مثل YNAB أو Excel.
2. فعّل **التحويل التلقائي** للادخار يوم نزول الراتب.
3. راجع اشتراكاتك (Subscriptions) كل 3 أشهر.

> ملاحظة: إن كانت التزاماتك أعلى من 50%، جرّب نسبة 60/20/20 مؤقتاً.
` },
{ id: 'A5-code-fetch', md: `## كيف أستدعي API باستخدام JavaScript؟

تستخدم الدالة \`fetch()\` لإرسال طلبات HTTP، وهي مدمجة في المتصفح وفي Node.js 18 وما فوق.

### الخطوات

1. أنشئ دالة \`async\` لتستطيع استخدام \`await\`.
2. أرسل الطلب وتحقق من \`response.ok\`.
3. حوّل الرد إلى JSON.
4. تعامل مع الأخطاء داخل \`try/catch\`.

\`\`\`javascript
async function getUser(id) {
  try {
    const res = await fetch(\`https://api.example.com/users/\${id}\`);
    if (!res.ok) throw new Error('فشل الطلب: ' + res.status);
    return await res.json();
  } catch (err) {
    console.error('حدث خطأ', err);
  }
}
\`\`\`

### أخطاء شائعة

| الخطأ | السبب | الحل |
|---|---|---|
| CORS error | السيرفر لا يسمح بالمصدر | أضف header مناسب |
| 401 Unauthorized | التوكن ناقص | أرسل Authorization |
| undefined | نسيت await | أضف \`await\` |

**ملاحظة:** لا تضع الـ API key في كود الواجهة الأمامية أبداً.
` },
{ id: 'A6-code-react', md: `# Debugging في React: لماذا لا يتحدث الـ state؟

الـ state في React يتحدث بشكل **غير متزامن** (asynchronous)، ولذلك قد ترى القيمة القديمة مباشرة بعد \`setState\`.

## الأسباب المحتملة

- تعديل الـ state مباشرة بدل استخدام \`setCount\`
- نسيان وضع المتغير في مصفوفة الاعتمادات (dependency array)
- Closure قديمة داخل \`useEffect\`

## الحل خطوة بخطوة

1. استخدم الشكل الوظيفي: \`setCount(c => c + 1)\`.
2. أضف المتغيرات المفقودة إلى \`useEffect\`.
3. فعّل قاعدة ESLint: \`react-hooks/exhaustive-deps\`.

\`\`\`jsx
function Counter() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setCount(c => c + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return <p>العدّاد: {count}</p>;
}
\`\`\`

- Tip: استخدم React DevTools لتتبع إعادة الرسم.
- Warning: لا تستدعِ الـ hooks داخل الشروط.
` },
{ id: 'A7-travel-istanbul', md: `## رحلة إلى إسطنبول لمدة 5 أيام

إسطنبول من أجمل الوجهات للسياح العرب، فهي تجمع التاريخ والتسوق والطعام الرائع. إليك برنامجاً مقترحاً:

### الجدول اليومي

| اليوم | النشاط | التكلفة التقريبية |
|---|---|---|
| Day 1 | آيا صوفيا والمسجد الأزرق | 25 USD |
| Day 2 | رحلة بوسفور بالباخرة | 15 USD |
| Day 3 | Grand Bazaar والسوق المصري | حسب التسوق |
| Day 4 | جزر الأميرات (Princes' Islands) | 20 USD |
| Day 5 | برج غلطة وشارع Istiklal | 10 USD |

### نصائح مهمة

1. احجز الفندق في منطقة **Sultanahmet** أو Taksim.
2. اشترِ بطاقة Istanbulkart للمواصلات (متوفرة في المطار).
3. قارن أسعار الصرف: 1 USD ≈ 34 TRY (تقريبي).
4. احمل جواز السفر، فالسعوديون يحتاجون eVisa أو إقامة سارية حسب الجنسية.

> تنبيه: تأكد من الأسعار والتأشيرة قبل السفر، فقد تتغير.

- أفضل وقت للزيارة: أبريل–مايو أو سبتمبر–أكتوبر
- رقم الطوارئ: 112
` },
{ id: 'A8-travel-packing', md: `# قائمة التجهيز للسفر (Packing List)

لا تحمل أكثر مما تحتاج. اتبع هذه القائمة لرحلة من 7 أيام بحقيبة واحدة (Carry-on).

## الأساسيات

- جواز السفر + نسخة PDF على الهاتف
- بطاقة السفر (Boarding pass)
- شاحن + Power bank (أقل من 100 Wh)
- Adapter مناسب للبلد
- محفظة صغيرة وقفل حقيبة (TSA lock) وكيس للغسيل

## الملابس

1. 3 قمصان
2. بنطالان
3. جاكيت خفيف
4. حذاء مريح (Sneakers)

## الأوراق والمال

| الغرض | الأفضل | بديل |
|---|---|---|
| الدفع | Apple Pay | نقد 100 USD |
| الاتصال | eSIM | Roaming |

\`\`\`text
Checklist قبل الخروج:
[ ] الجواز
[ ] التذكرة
[ ] المفاتيح
\`\`\`

**نصيحة:** صوّر الجواز وأرسله لنفسك عبر Email.
` },
{ id: 'A9-cooking-kabsa', md: `## طريقة عمل الكبسة السعودية بالدجاج

الكبسة أكلة شعبية في الخليج، وتحتاج إلى نحو **ساعة ونصف** من التحضير.

### المقادير

- 1 دجاجة مقطعة (حوالي 1.2 kg)
- 3 أكواب أرز بسمتي
- 2 حبة بصل، 3 حبات طماطم
- 2 ملعقة كبيرة Kabsa spice (بهارات الكبسة)
- ليمون أسود (Loomi) 2 حبة

### الخطوات

1. اغسل الأرز وانقعه 30 دقيقة.
2. قلّي البصل في 3 ملاعق زيت حتى يذبل.
3. أضف الدجاج والبهارات وقلّب 5 دقائق.
4. أضف الطماطم و 4 أكواب ماء، واتركها تغلي 40 دقيقة.
5. اسلق الأرز في المرق (Broth) على نار هادئة 20 دقيقة.

| المكوّن | الكمية | بديل |
|---|---|---|
| Rice | 3 cups | أرز مصري |
| Chicken | 1.2 kg | لحم غنم |

> **سر الطعم:** اترك الكبسة مغطاة 10 دقائق بعد الإطفاء.

*بالهناء والشفاء!* 🍗
` },
{ id: 'A10-cooking-baking', md: `# أخطاء شائعة في خبز الكيك

هل كيكتك تنهار أو تخرج جافة؟ إليك الأسباب والحلول.

## أهم الأسباب

1. **Oven temperature**: الفرن أسخن أو أبرد من المعروض، استخدم ميزان حرارة.
2. فتح باب الفرن قبل مرور 25 دقيقة.
3. الإفراط في خفق العجين بعد إضافة الدقيق (Overmixing).
4. استعمال بيكنج باوڈر منتهي الصلاحية.

### جدول المقاييس

| المكوّن | كوب | جرام |
|---|---|---|
| طحين (Flour) | 1 | 125 g |
| سكر (Sugar) | 1 | 200 g |
| زبدة (Butter) | 1 | 227 g |

### وصفة سريعة

\`\`\`bash
# ضبط الفرن
oven --temp 175C --mode "حرارة علوية وسفلية"
\`\`\`

- اخبز لمدة 30–35 دقيقة
- اختبر النضج بعود خشبي (Toothpick)
- Tip: برّد الكيكة 15 دقيقة قبل إخراجها من القالب

**ملاحظة:** إن كنت في مكان مرتفع، قلّل البيكنج باودر قليلاً.
` },
];
export const MESSAGES = [...MSGS_A, ...MSGS_B];
