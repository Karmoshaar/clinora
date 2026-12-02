# CLINORA

نظام إدارة عيادة الأسنان. المستودع: `frontend/` (Angular 21)، و`backend/` (ASP.NET Core، يضيفه مطور الخلفية)، و`docs/ui-prototype/` (مرجع التصميم بـ HTML).

## الواجهة (frontend)

- **الأسلوب: طبقات وميزات (layered feature-first).** اقرأ `frontend/ARCHITECTURE.md` قبل أي تعديل. القواعد باختصار: النواة في `src/app/core/<area>/` (`@core/<area>`)، والهيكل في `src/app/shell/` (`@shell`)، وكل ميزة في `src/app/features/<name>/` (`@features/<name>`)، والمشترك في `src/app/shared/` (`@shared/...`) ولا يعتمد على أي طبقة أخرى. الاتصال بالخادم في `*-api.ts` وبديله `mock-*-api.ts` بمفتاح `useMock`.
- **قواعد الشكل والسلوك:** `.claude/rules/ui.md`.
- الواجهة عربية RTL، ومرجع شكل كل شاشة في `docs/ui-prototype/dcms-ui.html`.

### الأوامر (من `frontend/`)

| الأمر | وظيفته |
|---|---|
| `npm start` | تشغيل محلي على http://localhost:4200 |
| `npm test` | فحص الهيكلة ثم الاختبارات (وضع المراقبة) |
| `npm run test:ci` | الفحص والاختبارات مرة واحدة |
| `npm run check:arch` | فحص قواعد feature-first وحده |
| `npm run format` / `format:check` | تنسيق Prettier (عرض 100، اقتباس مفرد) |
| `npm run verify` | **قبل أي commit:** التنسيق، فالاختبارات، فالبناء الإنتاجي |

لا تعتبر العمل منتهياً قبل أن ينجح `npm run verify` وتجرّب ما بنيته في المتصفح.

## Git

- لا كتابة على `main`. فرع لكل مهمة باسم `feature/DCMS-P<مرحلة>-<رقم>-<وصف>`.
- رسالة الـ commit تبدأ برقم المهمة.
- لا commit ولا push إلا بطلب صريح من المالك.
- **لا تذكر أي أداة ذكاء اصطناعي في رسائل الـ commit**: لا `Co-Authored-By` ولا «Generated with». ولا force في أي رفع.
