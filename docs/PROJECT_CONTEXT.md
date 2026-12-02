# CLINORA: سياق المشروع (للمطورين وأدوات الذكاء الاصطناعي)

اقرأ هذا الملف أولاً. التفاصيل الكاملة في [SRS.md](SRS.md) و[TASKS.md](TASKS.md). حالة العمل الفعلية تؤخذ من `git log` والفروع، لا من هذا الملف وحده.

## 1. ما هو المشروع

نظام ويب لإدارة **عيادة أسنان واحدة بعدة أطباء** (DCMS)، اسمه التجاري **CLINORA**. مشروع جامعي مشترك لمادتي هندسة البرمجيات وقواعد البيانات، **موعد التسليم والمناقشة: الخميس 2026-12-10**.

| الطرف | المسؤولية |
|---|---|
| مطور الواجهة (صاحب هذا المستودع محلياً) | Angular 21 + Angular Material، عربي RTL |
| مطور الخلفية | ASP.NET Core Web API + SQL Server (T-SQL)، يضع كوده في `backend/` |

مستبعد من النطاق: بوابة المريض، المخزون، تعدد الفروع، الدفع الإلكتروني والتأمين.

## 2. خريطة المستودع

| المسار | المحتوى |
|---|---|
| `frontend/` | تطبيق Angular. قواعد الهيكلة في `frontend/ARCHITECTURE.md` |
| `backend/` | الـ API والقاعدة (يضيفه مطور الخلفية) |
| `docs/SRS.md` | وثيقة المتطلبات كاملة (نص). المصدر الأصلي Word فيه 6 مخططات |
| `docs/TASKS.md` | 42 تاسكاً بصيغة بطاقات، لكل منها فرع واعتماديات وقائمة تحقق واختبار يدوي |
| `docs/ui-prototype/` | نموذج HTML كامل للواجهات: **المرجع البصري لكل شاشة** (`dcms-ui.html`) |

## 3. الأدوار والصلاحيات

ثلاثة أدوار: `Admin` و`Receptionist` و`Doctor`. الخادم هو الحكم النهائي، والواجهة تخفي وتمنع فقط.

| العملية | Admin | Receptionist | Doctor |
|---|---|---|---|
| المستخدمون، الأطباء، الدوام، الخدمات | كامل | قراءة الأطباء والخدمات | قراءة الأطباء والخدمات |
| المرضى | كامل | إضافة وتعديل وبحث | عرض وبحث لكل المرضى |
| التاريخ الطبي | كامل | إضافة وتعديل | إضافة وتعديل |
| المواعيد | كامل | حجز وتعديل وإلغاء وتحديث الحالة | مواعيده فقط وبدء الكشف |
| الزيارة ومخطط الأسنان | عرض | عرض | إنشاء، وتعديل ملاحظات زياراته فقط |
| المرفقات والأشعة | رفع وعرض وحذف | رفع وعرض | رفع وعرض |
| الفواتير والدفعات | كامل مع إلغاء الدفعات | عرض وتسجيل دفعات | عرض فواتير زياراته فقط |
| الخصم | حتى إجمالي الفاتورة | حتى 10% | لا يملك |
| التقارير | الكل | مواعيد اليوم والإيراد اليومي والمستحقات | إحصائياته فقط |
| سجل التدقيق | عرض وبحث | لا | لا |

## 4. قواعد أعمال يجب ألا تُكسر

- **منع تعارض المواعيد** على مستوى القاعدة: `sp_BookAppointment` بعزل `SERIALIZABLE`، يفحص الدوام والإجازات وتعارض الطبيب والمريض. الخطأ يعود 409.
- **حالات الموعد:** `Scheduled` ← `CheckedIn` ← `InProgress` ← `Completed`، ومنها `Cancelled` و`NoShow`.
- **الزيارة والفاتورة ذرياً** داخل Transaction: `sp_CreateVisitWithInvoice`. الفاتورة = رسوم الكشف + بنود العلاج. الأسعار تُثبَّت وقت الزيارة (`UnitPrice`).
- **المبالغ** `DECIMAL(10,2)`. `PaidAmount` و`Status` مشتقان ويحدّثهما المحفز `trg_Payments_UpdateInvoice`. لا دفعة تتجاوز المتبقي.
- **الدفعات لا تُحذف**، تُلغى بـ `IsVoided = 1` مع سبب (للمدير فقط).
- **التعطيل بدل الحذف** (`IsActive`) للأطباء والخدمات والمستخدمين. لا تعطيل لطبيب لديه مواعيد قائمة.
- **رقم السن (FDI):** رقمان، الدائمة أرباع 1 إلى 4 ومواقع 1 إلى 8، واللبنية أرباع 5 إلى 8 ومواقع 1 إلى 5. رقم الهوية اختياري وفريد عند وجوده.
- **المرفقات:** JPG وPNG وPDF فقط، حتى 10 MB، تُحفظ بأسماء GUID خارج المجلد العام وتُقدَّم عبر مسار محمي.
- **سجل التدقيق** للإضافة فقط (Append-Only)، تكتبه محفزات SQL مع هوية المنفذ عبر `SESSION_CONTEXT`.
- **كلمات المرور** مجزأة، ولا تُرجع في أي استجابة. رمز الدخول JWT (مدته يوم عمل مؤقتاً).

## 5. قاعدة البيانات (18 جدولاً، 3NF)

`Users`, `RefreshTokens`, `Specialties`, `Doctors`, `DoctorSchedules`, `DoctorLeaves`, `Patients`, `MedicalConditions`, `PatientConditions`, `Services`, `Appointments`, `Visits`, `VisitTreatments`, `PatientTeeth`, `Invoices`, `Payments`, `MedicalAttachments`, `AuditLogs`. الأعمدة والقيود في `SRS.md` القسم 5.4. إجراءات: `sp_BookAppointment`, `sp_CreateVisitWithInvoice`, `sp_GetRevenueReport`. محفزات: دفعات (تحديث الفاتورة + تدقيق)، ومواعيد، وفواتير، ومرضى. مناظير: `vw_TodayAppointments`, `vw_DoctorPerformance`, `vw_TopServices`.

## 6. عقد الـ API (القسم 4.2 من الـ SRS)

JSON وREST، موثق بـ Swagger. الأخطاء بصيغة ProblemDetails.

| المجموعة | المسارات |
|---|---|
| Auth | `POST /api/auth/login` (رد: `{ token, role, fullName }`)، `POST /api/auth/change-password` |
| Users | `GET/POST /api/users`، `PUT /api/users/{id}`، `PATCH /api/users/{id}/status` |
| Doctors | `GET/POST /api/doctors`، `PUT /api/doctors/{id}`، `PUT /api/doctors/{id}/schedules`، `/leaves`، `GET /api/specialties` |
| Services | `GET/POST /api/services`، `PUT /api/services/{id}` |
| Patients | `GET/POST /api/patients`، `GET/PUT /api/patients/{id}`، `PUT .../conditions`، `GET .../history`، `GET /api/medical-conditions` |
| Appointments | `GET/POST /api/appointments`، `PUT /{id}`، `PATCH /{id}/status` |
| Visits | `POST /api/visits`، `GET/PUT /api/visits/{id}`، `GET /api/patients/{id}/odontogram` |
| Attachments | `GET/POST /api/patients/{id}/attachments`، `GET /api/attachments/{id}/file`، `DELETE` |
| Billing | `GET /api/invoices`، `GET /{id}`، `PATCH /{id}/discount`، `POST /{id}/payments`، `PATCH /api/payments/{id}/void`، `GET /{id}/pdf` |
| Reports | `GET /api/reports/dashboard`، `/revenue`، `/doctor-performance`، `/top-services`، `/{type}/pdf`، `GET /api/audit-logs` |

## 7. الواجهة: كيف نبني

- **feature-first:** كل ميزة في `frontend/src/app/features/<name>/`، تستورد الميزات من بعضها عبر `@features/<name>` فقط، و`shared/` لا يستورد من الميزات. يفرضه `npm run check:arch` (يعمل مع `npm test`).
- **كل ميزة:** `*.routes.ts` (يُحمَّل عند الطلب)، و`*-api.ts` للاتصال بالخادم، و`mock-*-api.ts` ببيانات تجريبية. المفتاح `useMock` في `frontend/src/environments/environment.development.ts` يختار بينهما. الشاشات لا تعرف أيهما يعمل.
- **القائمة الجانبية** تُبنى من المسارات: `data: nav('المرضى', 'people', ['Admin', ...])` في `app.routes.ts`. وكل مسار مقيّد يحتاج `roleGuard` أيضاً.
- **المرجع البصري:** `docs/ui-prototype/dcms-ui.html` (الألوان والمكونات والنصوص). الهوية: كحلي `#0F2E35`، فيروزي `#0E7C7B`، نعناعي `#D5F0EA`، أبيض `#F4F9F8`، أكوا `#2FCBBA`، مرجاني للتنبيه `#C23F58`. الخطوط: Alexandria للعناوين وIBM Plex Sans Arabic للنص.
- **كل شاشة:** حالات التحميل والفراغ والخطأ والتحقق من المدخلات، وعربي RTL وعرض هاتف 360px، ولا تكرار لإرسال الطلب (الزر يُعطَّل أثناء الإرسال).
- **الأرقام المالية والتحقق النهائي من الخادم:** الواجهة تعرض ما يرجعه ولا تحسبه.

## 8. الخطة (من الأربعاء 2026-12-02 إلى التسليم)

الباك يسلّم مسارات الشاشة مساء اليوم السابق، والفرونت يبنيها على Mock ثم يربطها صباحاً.

| اليوم | الفرونت | الباك يسلّم مساءً |
|---|---|---|
| 12/02 أربعاء | الأساس والهيكل والدخول | مشروع الـ API، سكربت القاعدة، `POST /api/auth/login` |
| 12/03 خميس | المرضى: قائمة ونموذج | `/api/patients`، `/api/medical-conditions` |
| 12/04 جمعة | ملف المريض + الأطباء والخدمات والمستخدمون | `/api/doctors`، `/services`، `/users`، `/specialties` |
| 12/05 سبت | المواعيد | `/api/appointments` + `sp_BookAppointment` |
| 12/06 أحد | الزيارة ومخطط الأسنان | `/api/visits` + `sp_CreateVisitWithInvoice` |
| 12/07 اثنين | الفواتير والدفعات وPDF | `/api/invoices` والدفعات |
| 12/08 ثلاثاء | لوحة التحكم والتقارير والتدقيق (تجميد الميزات مساءً) | `/api/reports`، `/api/audit-logs` |
| 12/09 أربعاء | اختبار وإصلاح وتوثيق | إصلاحات |
| 12/10 خميس | التسليم والمناقشة | تشغيل الخادم |

**ما يُحذف أولاً إن ضاق الوقت:** عارض الأشعة، شاشة التدقيق، رسوم لوحة التحكم، العرض الأسبوعي، شاشة المستخدمين. **لا يُحذف أبداً:** الدخول، المرضى، المواعيد، الزيارة، الفواتير.

**مؤجل بعد التسليم:** الإجازات، الحضور دون موعد، حالة السن وأسطحه، تجديد الرمز وقفل الحساب والخروج عند الخمول، الإيصال الحراري، اختبار الأداء، النشر الخارجي.

## 9. الحالة (حتى 2026-12-02)

- منجز في `main`: مشروع Angular، شاشة الدخول (بحركتها)، الحراس والاعتراضات، فحص الهيكلة.
- فرع `feature/DCMS-P1-050-app-shell`: الهيكل والقائمة الجانبية (مرفوع، بانتظار الدمج).
- التالي: قائمة المرضى (`DCMS-P1-170`).
- تاسكات الخلفية عند مطورها.

## 10. طريقة العمل

```bash
cd frontend
npm install
npm start          # http://localhost:4200
npm test           # فحص الهيكلة + الاختبارات
ng build           # يجب أن ينجح قبل أي commit
```

- لا كتابة على `main`. فرع لكل تاسك: `feature/DCMS-P<مرحلة>-<رقم>-<وصف>`، ورسالة الـ commit تبدأ برقم التاسك.
- لا commit ولا push إلا بطلب صريح من صاحب المستودع.
- لا كلمات مرور ولا مفاتيح في المستودع. حسابات الـ Mock وهمية وتظهر في وضع `useMock` فقط، وبيئة الإنتاج `useMock: false`.
- النصوص الظاهرة للمستخدم: جمل واضحة بالعربية، وكل إجراء له اسم ثابت عبر الشاشة والرسالة.
