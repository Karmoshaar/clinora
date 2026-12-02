# هيكلة الواجهة: الطبقات والميزات (Layered Feature-First)

كل ما يخص ميزة أعمال واحدة يوضع في مجلدها تحت `features/` (شاشاتها، ونماذجها، واتصالها بالـ API، وبياناتها التجريبية، واختباراتها)، بينما توضع البنية التحتية المشتركة للتطبيق في `core/`، وإطار التطبيق في `shell/`، والعناصر الصغيرة العامة في `shared/`.

```text
src/app/
├─ app.config.ts, app.routes.ts      ربط الطبقات والميزات فقط، بلا منطق
├─ core/                             بنية التطبيق التحتية (تُستورد عبر @core/<area>)
│  └─ auth/                          الدخول والجلسة والحراس والاعتراضات
│     ├─ index.ts                    الواجهة العامة (@core/auth)
│     ├─ auth.service.ts, auth.guards.ts, auth.models.ts
│     ├─ auth-api.ts, mock-auth-api.ts
│     └─ jwt.interceptor.ts, error.interceptor.ts
├─ shell/                            إطار التطبيق: الشريط الجانبي والعلوي (يُستورد عبر @shell)
│  ├─ index.ts                       الواجهة العامة (@shell)
│  ├─ nav.ts                         nav(...) لتعريف عنصر القائمة، وnavItems لبنائها حسب الدور
│  ├─ shell.routes.ts                shellRoutes(children): يغلّف الشاشات المحمية بالهيكل
│  └─ shell.ts, shell.html, shell.scss, shell.spec.ts
├─ features/                         ميزات الأعمال (تُستورد عبر @features/<name>)
│  ├─ auth/                          شاشة الدخول ومسارها فقط (login/ + auth.routes.ts)
│  ├─ dashboard/                     الرئيسية
│  └─ patients/                      المرضى (قائمة + نافذة إضافة/تعديل + API وMock)
└─ shared/                           أدوات ومكونات صغيرة لأي طبقة (تُستورد عبر @shared/...)
   ├─ logo/
   └─ ui/ (toast ...)
```

## جدول الطبقات (من يعتمد على من)

| الطبقة | المسار | المسموح باستيراده |
|---|---|---|
| `app` | `src/app/*.ts` | جميع الطبقات (`features`, `shell`, `core`, `shared`) |
| `features` | `src/app/features/<name>/` | `core`, `shared`, وميزات `features` الأخرى |
| `shell` | `src/app/shell/` | `core`, `shared` |
| `core` | `src/app/core/<area>/` | مجالات `core` الأخرى، `shared` |
| `shared` | `src/app/shared/` | `shared` فقط (لا يعتمد على أي طبقة أخرى) |

## القواعد

1. **ميزة جديدة = مجلد جديد** في `features/<name>/` بمساراتها `*.routes.ts` وتُحمَّل بـ `loadChildren`.
2. **العبور بين الوحدات عبر واجهتها العامة فقط:**
   - الميزات عبر `@features/<name>`، ومجالات النواة عبر `@core/<area>`، والهيكل عبر `@shell` (من `index.ts`).
   - يُسمح باستيراد `@shared/...` بالمسار مباشرة.
   - ملفات `*.routes` هي الاستثناء الوحيد للاستيراد العميق لأن `app.routes.ts` و`shell.routes.ts` يحمّلانها كسولاً.
   - ممنوع الاستيراد النسبي (`../`) عبر حدود الوحدات.
3. **ما لا تحتاجه وحدة أخرى لا يُصدَّر من `index.ts`.** كل تصدير التزام.
4. **الاتصال بالخادم في ملف `*-api.ts`** بديله `mock-*-api.ts`، والاختيار بمفتاح `useMock` في البيئة. الشاشات لا تعرف أيهما يعمل.
5. **الاختبار بجوار الملف** (`x.spec.ts`).
6. **أسماء الملفات:** `اسم.ts` و`اسم.html` و`اسم.scss` للمكوّن، والصنف باسم الميزة بلا لاحقة (`Login` لا `LoginComponent`).

## الفحص الآلي

```bash
npm run check:arch
```

يتحقق من جدول الطبقات، والواجهات العامة (`index.ts`)، ومنع الاستيراد النسبي بين الوحدات، ويعمل تلقائياً ضمن `npm test` و`npm run test:ci` و`npm run verify`.

## إضافة ميزة (مثال: patients)

1. أنشئ `features/patients/` ومعها `patients.routes.ts` و`index.ts`.
2. أضف السطر في `app.routes.ts` داخل `shellRoutes([...])`: `loadChildren: () => import('./features/patients/patients.routes').then((m) => m.PATIENTS_ROUTES)`.
3. اكتب `patients-api.ts` و`mock-patients-api.ts` وسجّلهما في `app.config.ts` بمفتاح `useMock`.
4. شغّل `npm run verify`.

## القائمة الجانبية تُبنى من المسارات

لا تُكتب القائمة يدوياً. كل ميزة تعلن عن نفسها في `app.routes.ts` بإضافة `data: nav('المرضى', 'people', ['Admin', 'Receptionist'])` على مسارها العلوي، فتظهر في القائمة لمن يحق له فقط. اترك الأدوار فارغة لتظهر للجميع. لا تكتفِ بإخفاء العنصر: استعمل `roleGuard` على المسار نفسه، فالإخفاء لا يمنع فتح الرابط.
