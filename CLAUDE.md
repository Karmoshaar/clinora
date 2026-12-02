# CLINORA

نظام إدارة عيادة الأسنان. المستودع: `frontend/` (Angular 21)، و`backend/` (ASP.NET Core، يضيفه مطور الخلفية)، و`docs/ui-prototype/` (مرجع التصميم بـ HTML).

**ابدأ بقراءة `docs/PROJECT_CONTEXT.md`** (المشروع والصلاحيات وقواعد الأعمال والخطة) و`AGENTS.md` للأدوات الأخرى.

## الواجهة (frontend)

- **الأسلوب: feature-first.** اقرأ `frontend/ARCHITECTURE.md` قبل أي تعديل. القواعد باختصار: كل ميزة في `src/app/features/<name>/`، وتستورد الميزات من بعضها عبر `@features/<name>` فقط، و`shared/` لا يستورد من الميزات، والاتصال بالخادم في `*-api.ts` وبديله `mock-*-api.ts` بمفتاح `useMock`.
- بعد أي تعديل شغّل من `frontend/`: `npm test` (يشمل فحص الهيكلة) و`ng build`.
- الواجهة عربية RTL. النصوص للمستخدم بجمل واضحة، ومرجع شكل كل شاشة في `docs/ui-prototype/dcms-ui.html`.
- لا تضع كلمات مرور أو مفاتيح في المستودع.

## Git

- لا كتابة على `main`. فرع لكل مهمة باسم `feature/DCMS-P<مرحلة>-<رقم>-<وصف>`.
- رسالة الـ commit تبدأ برقم المهمة.
- لا commit ولا push إلا بطلب صريح من المالك.
