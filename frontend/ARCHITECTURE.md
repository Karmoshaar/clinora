# هيكلة الواجهة: الميزة أولاً (feature-first)

كل ما يخص ميزة واحدة في مجلد واحد: شاشاتها، وخدماتها، ونماذجها، واتصالها بالـ API، وبياناتها التجريبية، واختباراتها. لا نجمع الملفات حسب النوع (services وcomponents وmodels).

```
src/app/
├─ app.config.ts, app.routes.ts   ربط الميزات فقط، بلا منطق
├─ features/
│  ├─ auth/                        الدخول والجلسة والحراس
│  │  ├─ index.ts                  الواجهة العامة (ما يراه غيرنا)
│  │  ├─ auth.routes.ts            مسارات الميزة (تُحمَّل عند الطلب)
│  │  ├─ auth.service.ts, auth.guards.ts, auth.models.ts
│  │  ├─ auth-api.ts, mock-auth-api.ts   الاتصال بالخادم وبديله التجريبي
│  │  ├─ jwt.interceptor.ts, error.interceptor.ts
│  │  └─ login/                    شاشة الدخول (ts, html, scss, spec)
│  ├─ shell/                       الهيكل: الشريط الجانبي والعلوي (الدرج على الهاتف)
│  │  ├─ nav.ts                    nav(...) لتعريف عنصر القائمة، وnavItems لبنائها حسب الدور
│  │  └─ shell.routes.ts           shellRoutes(children): يغلّف الشاشات المحمية بالهيكل
│  └─ dashboard/ ...
└─ shared/                         ما تستعمله أكثر من ميزة، بلا اعتماد على أي ميزة
   ├─ logo/   └─ ui/ (toast ...)
```

## القواعد

1. **ميزة جديدة = مجلد جديد** في `features/` بمساراتها `*.routes.ts` وتُحمَّل بـ `loadChildren`.
2. **الميزة تستورد من غيرها عبر واجهتها العامة فقط:** `import { AuthService } from '@features/auth'`. ممنوع: `@features/auth/login/login` أو `../auth/auth.service`.
3. **`shared/` لا يستورد من `features/` أبداً.** إن احتجت مكوّناً مشتركاً ضعه في `shared/`.
4. **ما لا تحتاجه ميزة أخرى لا يُصدَّر من `index.ts`.** كل تصدير التزام.
5. **الاتصال بالخادم في ملف `*-api.ts`** بديله `mock-*-api.ts`، والاختيار بمفتاح `useMock` في البيئة. الشاشات لا تعرف أيهما يعمل.
6. **الاختبار بجوار الملف** (`x.spec.ts`).
7. **أسماء الملفات:** `اسم.ts` و`اسم.html` و`اسم.scss` للمكوّن، والصنف باسم الميزة بلا لاحقة (`Login` لا `LoginComponent`).

## الفحص الآلي

```bash
npm run check:arch
```

يفشل إذا خالف أحد القواعد 2 و3، ويعمل تلقائياً مع `npm test`. ملفات `*.routes` هي الاستثناء الوحيد المسموح بالاستيراد العميق لأن `app.routes.ts` يحمّلها.

## إضافة ميزة (مثال: patients)

1. أنشئ `features/patients/` ومعها `patients.routes.ts` و`index.ts`.
2. أضف السطر في `app.routes.ts`: `loadChildren: () => import('./features/patients/patients.routes').then(m => m.PATIENTS_ROUTES)`.
3. اكتب `patients-api.ts` و`mock-patients-api.ts` وسجّلهما في `app.config.ts` بمفتاح `useMock`.
4. شغّل `npm test`.

## القائمة الجانبية تُبنى من المسارات

لا تُكتب القائمة يدوياً. كل ميزة تعلن عن نفسها في `app.routes.ts` بإضافة `data: nav('المرضى', 'people', ['Admin', 'Receptionist'])` على مسارها العلوي، فتظهر في القائمة لمن يحق له فقط. اترك الأدوار فارغة لتظهر للجميع. لا تكتفِ بإخفاء العنصر: استعمل `roleGuard` على المسار نفسه، فالإخفاء لا يمنع فتح الرابط.
