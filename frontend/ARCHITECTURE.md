# هيكلة الواجهة: الطبقات والميزات (Layered Feature-First)

كل ما يخص ميزة أعمال واحدة يوضع في مجلدها تحت `features/` (شاشاتها، ونماذجها، واتصالها بالـ API، وبياناتها التجريبية، واختباراتها)، بينما توضع البنية التحتية المشتركة للتطبيق في `core/`، وإطار التطبيق في `shell/`، والعناصر الصغيرة العامة في `shared/`.

```text
src/app/
├─ app.config.ts, app.routes.ts      ربط الطبقات والميزات فقط، بلا منطق
├─ core/                             بنية التطبيق التحتية (تُستورد عبر @core/<area>)
│  ├─ auth/                          الدخول والجلسة والحراس والاعتراضات والصلاحيات (@core/auth)
│  │  ├─ auth.service.ts, auth.guards.ts (authGuard, capabilityGuard), auth.models.ts
│  │  ├─ permissions.ts              جدول الصلاحيات الوحيد: capability ← الأدوار
│  │  ├─ auth-api.ts, mock-auth-api.ts
│  │  └─ jwt.interceptor.ts, error.interceptor.ts
│  ├─ http/                          معالجة الأخطاء: ProblemDetails وResultHandler (@core/http)
│  ├─ lookups/                       القوائم المرجعية: LookupsApi وmock ومخزن التنبيهات الطبية (@core/lookups)
│  └─ unsaved-work/                  تأكيد ترك عمل غير محفوظ: ConfirmDialog وUnsavedWorkService وunsavedWorkGuard (@core/unsaved-work)
├─ shell/                            إطار التطبيق: الشريط الجانبي والعلوي (يُستورد عبر @shell)
│  ├─ index.ts                       الواجهة العامة (@shell)
│  ├─ nav.ts                         nav(label, icon, capability) لتعريف عنصر القائمة، وnavItems لبنائها
│  ├─ shell.routes.ts                shellRoutes(children): يغلّف الشاشات المحمية بالهيكل
│  └─ shell.ts, shell.html, shell.scss, shell.spec.ts
├─ features/                         ميزات الأعمال (تُستورد عبر @features/<name>)
│  ├─ auth/                          شاشة الدخول ومسارها فقط (login/ + auth.routes.ts)
│  ├─ dashboard/                     الرئيسية
│  └─ patients/                      المرضى (قائمة + نافذة إضافة/تعديل + API وMock)
└─ shared/                           أدوات ومكونات صغيرة لأي طبقة (تُستورد عبر @shared/...)
   ├─ logo/
   └─ ui/                           toast وترجمة المرقّم العربية وحقل كلمة المرور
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
   - للميزة مدخل عام ثانٍ اختياري `@features/<name>/ui` للشاشات التي تفتحها ميزة أخرى (مثل نافذة الحجز من الرئيسية). لا يستورده `app`، لأن `index.ts` يُحمَّل عند الإقلاع.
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

## الصلاحيات: آلية واحدة

الأدوار ثلاثة فقط (Admin وReceptionist وDoctor)، ولا تُقارَن أسماؤها خارج `core/auth`. كل شيء يمر عبر **القدرة (capability)**، مثل `patients.manage`.

- **الجدول الوحيد** في `core/auth/permissions.ts` (`CAPABILITY_ROLES`): سطر لكل قدرة مع الأدوار التي تملكها، بنفس ترتيب مصفوفة الصلاحيات في وثيقة المتطلبات (SRS القسم 2.2.1). منه تُشتق `ROLE_CAPABILITIES` و`hasCapability`.
- **في القالب والمكوّن:** `auth.can('patients.manage')`.
- **على المسار:** `canActivate: [capabilityGuard('patients.view')]`. غير المخوَّل يعود إلى `/dashboard`.
- **في القائمة:** `data: nav('المرضى', 'people', 'patients.view')`، فالعنصر يظهر لمن يملك القدرة فقط.
- **الخادم هو المرجع.** الواجهة تخفي وتمنع فتح الرابط للتجربة الأفضل فقط، والخادم يفرض نفس القواعد وما لا يُعبَّر عنه بدور (طبيب يرى مواعيده فقط، خصم الاستقبال حتى 10%).
- **ملاحظة:** الإدارة (Admin) تعرض الزيارات ولا تنشئها: `visits.manage` للطبيب وحده.

### إضافة قدرة جديدة

1. أضف سطراً في `CAPABILITY_ROLES` بأدوارها.
2. أضف الصف نفسه في `SRS_MATRIX` داخل `permissions.spec.ts`، وحدّث الـ SRS إن تغيّر المقصود. اختبار يفشل يعني أن الكود والمتطلبات تخالفا.
3. استعملها بـ `capabilityGuard` على المسار وبـ `auth.can` في الشاشة.

الفحص `npm run check:ui` يرفض أي نص `'Admin'` أو `'Receptionist'` أو `'Doctor'` خارج `core/auth` والاختبارات.

## القائمة الجانبية تُبنى من المسارات

لا تُكتب القائمة يدوياً. كل ميزة تعلن عن نفسها في `app.routes.ts` بإضافة `data: nav('المرضى', 'people', 'patients.view')` على مسارها العلوي، فتظهر لمن يملك القدرة فقط. استعمل `capabilityGuard` بالقدرة نفسها على المسار، فالإخفاء لا يمنع فتح الرابط. اختبار `app.routes.spec.ts` يقارن القائمة بالحراس لكل دور ويفشل إن اختلفا.

## أين أضع...؟

| أحتاج | المكان |
|---|---|
| عرض رسالة خطأ الخادم أو نجاح | `ResultHandler` من `@core/http` (وحده يستعمل Toast) |
| قائمة مرجعية من الخادم | `core/lookups` |
| تأكيد قبل ترك نموذج غير محفوظ | `UnsavedWorkService` من `@core/unsaved-work` |
| مكوّن صغير لا يعرف الأعمال | `shared/ui` |
