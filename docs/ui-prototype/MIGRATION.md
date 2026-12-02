# دليل النقل إلى Angular شاشة بشاشة

الملف `dcms-ui.html` يعمل كاملاً ببيانات تجريبية محفوظة في المتصفح. انقل شاشة واحدة في كل مرة، ثم اربطها بالـ API، وأبقِ الباقي يعمل في HTML إلى أن يأتي دوره.

## القاعدة العامة لكل شاشة

1. أنشئ المكوّن (Component) وانسخ قالب HTML الخاص بالشاشة بنفس الكلاسات.
2. أنشئ خدمة (Service) تستدعي الـ API، وأعد نفس شكل المصفوفة التي تقرأ منها الشاشة.
3. استبدل الاعتماد على المصفوفة بنداء الخدمة، وأبقِ دوال العرض كما هي.
4. اجعل الحماية في Guard وفي الخادم، ولا تكتفِ بإخفاء الأزرار.

## الترتيب المقترح (يطابق أيام خطة العمل)

| الترتيب | الشاشة | المكوّن في Angular | المسارات | من الملف الحالي |
|---|---|---|---|---|
| 1 | الدخول | `LoginComponent`, `AuthGuard`, `RoleGuard` | `POST /api/auth/login` | `#login`, `setRole()`, `NAV` |
| 2 | الهيكل والقائمة | `ShellComponent` (`mat-sidenav`, `mat-toolbar`) | — | `.app`, `.side`, `.top` |
| 3 | المستخدمون والأطباء والخدمات | `UsersList`, `DoctorsList`, `ServicesList` + نوافذ `MatDialog` | `/api/users`, `/api/doctors`, `/api/services` | `adminTables()`, نوافذ `user` و`doctor` و`service` و`schedule` |
| 4 | المرضى | `PatientsList`, `PatientProfile`, `ConditionsDialog` | `/api/patients`, `/api/medical-conditions` | `patientList()`, `profileHead()`, `medical()`, `tabs()` |
| 5 | المواعيد | `AppointmentsCalendar`, `BookingDialog`, `AppointmentDialog` | `/api/appointments`, `PATCH .../status` | `calendar()`, `CHECKS.book`, `apptDialog()` |
| 6 | الزيارة ومخطط الأسنان | `VisitWorkspace`, `ToothChart` (مكوّن مستقل) | `POST /api/visits`, `/odontogram` | `draw()`, `syncVisit()`, `renderItems()`, زر الحفظ |
| 7 | الفواتير والدفعات | `InvoicesList`, `InvoiceDialog`, `PaymentDialog` | `/api/invoices`, `.../payments`, `PATCH /api/payments/{id}/void` | `invoiceList()`, `invoiceDialog()`, `#discForm`, `#voidForm` |
| 8 | لوحة التحكم والتقارير والتدقيق | `Dashboard`, `Reports`, `AuditLog` | `/api/reports/*`, `/api/audit-logs` | `dashboard()`, `reports()`, `auditList()` |

## ما الذي يتغير عند النقل

- **المصفوفات** (`appts`, `invoices`, `patients`, `DOCDATA`, `SERVICES`, `USERDATA`): تصير استجابات من الـ API. لا تُحسب الأرقام في المتصفح بعد ذلك.
- **الحسابات المالية** (`total`, `net`, `paid`, `left`, `state`, `revToday`): تنتقل إلى الخادم (المحفز `trg_Payments_UpdateInvoice` والإجراءات المخزنة). تبقى في الواجهة للعرض فقط.
- **منع التعارض** (`CHECKS.book`): يبقى في الواجهة لرسالة سريعة، لكن القرار النهائي لـ `sp_BookAppointment`.
- **الصلاحيات** (`data-roles` و`NAV`): تتحول إلى Guards و`@if` حسب الدور في الرمز. `data-role` على `body` للعرض التجريبي فقط.
- **سجل التدقيق** (`logAdd`): تحذفه، لأن محفزات SQL تسجل تلقائياً.
- **الحفظ في المتصفح** (`save()` و`restore()`): يُحذف.
- **الطباعة** (`printHtml`): تُستبدل بملف PDF يولده الخادم (`GET /api/invoices/{id}/pdf`).
- **التدويل:** استخرج النصوص العربية إلى ملفات ترجمة عند النقل، فهي اليوم داخل القوالب.

## نصائح

- انقل `ToothChart` أولاً كمكوّن مستقل بمدخلات `selected` و`done` وحدث `pick`، فهو أصعب جزء.
- لا تنسخ الكلاس `.screen`، فالتنقل يتولاه Angular Router.
- شغّل الـ API على بيانات حقيقية قبل حذف أي مصفوفة من HTML.
- للعودة للبيانات التجريبية في HTML اضغط **إعادة ضبط البيانات** في الشريط العلوي.
