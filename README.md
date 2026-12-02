# CLINORA

نظام إدارة عيادة الأسنان: مواعيد، ملفات مرضى، مخطط أسنان، فواتير وأقساط، وتقارير.

| المجلد | المحتوى |
|---|---|
| `frontend/` | تطبيق Angular (الواجهات) |
| `backend/` | ASP.NET Core API وقاعدة SQL Server (يضيفه مطور الخلفية) |
| `docs/ui-prototype/` | نموذج الواجهات الكامل بـ HTML، المرجع البصري لكل شاشة |

## للمطورين وأدوات الذكاء الاصطناعي

ابدأ من [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md) ثم [docs/SRS.md](docs/SRS.md) و[docs/TASKS.md](docs/TASKS.md).

## تشغيل الواجهة

```bash
cd frontend
npm install
npm start
```

الوضع الافتراضي في التطوير `useMock: true` (ملف `frontend/src/environments/environment.development.ts`): كل شاشة تعمل على بيانات تجريبية داخل المتصفح دون خادم. لربطها بالـ API غيّر `useMock` إلى `false` وضع رابط الخادم في `apiUrl`.

حسابات النسخة التجريبية تظهر في صفحة الدخول (وضع Mock فقط).

## هيكلة الواجهة

الميزة أولاً: راجع [frontend/ARCHITECTURE.md](frontend/ARCHITECTURE.md). تشغيل الفحص: `npm run check:arch`.

## العمل على Git

- `main`: النسخة المستقرة. لا نكتب عليها مباشرة.
- فرع لكل مهمة باسم مثل `feature/DCMS-P1-050-frontend-setup-login`.
- رسالة الـ commit تبدأ برقم المتطلب أو المهمة.
