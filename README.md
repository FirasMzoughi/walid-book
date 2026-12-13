# المكتبة المدرسية — School Library

Next.js + TypeScript. Arabic / French / English, light and dark mode.

## تشغيل الموقع

```
npm install
npm run dev
```

ثم افتح http://localhost:3000 — في أول مرة ستظهر صفحة إنشاء حساب المدير.

للإنتاج: `npm run build` ثم `npm start`.

## طريقة العمل

1. **المشترك** يدخل بحساب Google (حاسوب، هاتف أو لوحة). يُنشأ حسابه تلقائيًا في أول دخول.
2. في **المتجر** يختار القسم (السنة 3 إلى 6) والمادة (رياضيات، إيقاظ علمي…) والثلاثي، ويرى سعر كل كتاب مع عبارة «مدى الحياة».
3. يضغط **«اطلب هذا الكتاب»**؛ لا يمكنه فتح الكتاب قبل موافقة المدير.
4. **المدير** يرى الطلبات في «الطلبات» ولوحة القيادة، ويوافق يدويًا بعد استلام الدفع ← يظهر الكتاب فورًا في «كتبي».

### صفحات المدير
- **لوحة القيادة**: الطلبات المنتظرة، المبيعات المؤكدة، الكتب الأكثر طلبًا، المشتركون الجدد.
- **الطلبات**: موافقة / رفض، مع تصفية حسب الحالة.
- **الأقسام والكتب**: إضافة كتاب PDF مع المادة والثلاثي والسعر والوصف.
- **المشتركون**: كتب كل مشترك وطلباته، ومنح الكتب يدويًا.
- **الإعدادات**: طريقة الدفع ورقم الهاتف والبريد، وتظهر تحت زر الطلب.

## Supabase (قاعدة البيانات والملفات وتسجيل الدخول)

كل شيء في مشروع Supabase واحد:
- **قاعدة البيانات** (Postgres): الجداول تُنشأ تلقائيًا عند أول تشغيل.
- **Storage**: ملفات PDF في حاوية خاصة `books`، والصفحات المرسومة في `page-cache`. تُنشآن تلقائيًا.
- **Auth**: تسجيل الدخول عبر Google يمر عبر Supabase.

### الإعداد
1. انسخ `.env.example` إلى `.env.local` واملأ القيم من لوحة Supabase:
   - `DATABASE_URL`: ‏Connect ← **Session pooler** (ضع كلمة سر قاعدة البيانات مكان `[YOUR-PASSWORD]`).
   - `SUPABASE_URL` و`SUPABASE_PUBLISHABLE_KEY` و`SUPABASE_SECRET_KEY`: ‏Project Settings ← API Keys.
2. **Google**: في [Google Cloud Console](https://console.cloud.google.com/apis/credentials) أنشئ
   **OAuth client ID** من نوع **Web application**، وفي **Authorized redirect URIs** ضع:
   `https://<project-ref>.supabase.co/auth/v1/callback`
3. في Supabase: ‏Authentication ← Sign In / Providers ← **Google**: فعّله والصق Client ID وClient Secret.
4. في Supabase: ‏Authentication ← URL Configuration ← **Redirect URLs** أضف:
   - `http://localhost:3000/api/auth/google/callback`
   - `https://your-domain/api/auth/google/callback` (للموقع المنشور)
5. أعد تشغيل الموقع.

`SUPABASE_SECRET_KEY` وكلمة سر قاعدة البيانات سريتان: لا تضعهما في git ولا في المتصفح.
الحد الأقصى لحجم الملف في خطة Supabase المجانية 50 ميغابايت لكل PDF.

## الحماية

- ملف PDF لا يُرسل أبدًا إلى المتصفح؛ الخادم يرسل صورة لكل صفحة بعد التحقق من الصلاحية.
- لا تُكتب أي علامة مائية (اسم أو بريد) على الصفحات، بطلب من صاحب الموقع.
- لا يمكن لأي موقع منع تصوير الشاشة.

## البيانات

كل البيانات (قاعدة البيانات وملفات الكتب) في Supabase، لا شيء على قرص الخادم.

## النشر على الإنترنت

بما أن البيانات في Supabase، يمكن النشر على أي خادم Node.js مع HTTPS. على الاستضافات «بلا خادم» مثل Vercel
تُرسم صفحات الكتاب عند أول فتح بدل رسمها مسبقًا بعد الرفع.
أنشئ حساب المدير فور تشغيل الموقع، قبل إعطاء رابطه لأي أحد.

## نسخة تجريبية

سكربتات `scripts/demo.mjs` و`scripts/seed-demo.mjs` كُتبت للنسخة القديمة (SQLite) ولا تعمل مع Supabase.
