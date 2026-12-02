# تاسكات المشروع — DCMS

---

## DCMS-P1-010 [Chore] الاتفاق على عقد الـ API وقواعد العمل

Assignee
Both

Due
الاثنين 30/11

Branch

```
chore/DCMS-P1-010-api-contract
```

Dependencies

* لا يوجد

Figma

* لا يوجد تصميم

Description
توثيق مسارات الـ API وأشكال الطلبات والردود قبل بدء البرمجة.

Checklist

- [ ] توثيق المسارات حسب القسم 4.2 من SRS
- [ ] تحديد أسماء الحقول وأنواعها لكل طلب ورد
- [ ] توحيد شكل الأخطاء ProblemDetails
- [ ] توحيد شكل الترقيم والبحث
- [ ] الاتفاق على فروع Git (main / dev / feature)

الاختبار اليدوي

1. مراجعة العقد من الطرفين
2. مطابقة الحقول مع قاموس البيانات

Out of Scope

* تنفيذ المسارات

---

## DCMS-P1-020 [Chore] تهيئة مشروع ASP.NET Core Web API

Assignee
Backend

Due
الاثنين 30/11

Branch

```
chore/DCMS-P1-020-api-setup
```

Dependencies

* DCMS-P1-010

Figma

* لا يوجد تصميم

Description
إنشاء هيكل الخادم بطبقات منفصلة.

Checklist

- [ ] إنشاء الطبقات Controllers / Services / Data
- [ ] إعداد الاتصال بـ SQL Server دون رفع كلمة المرور إلى Git
- [ ] تفعيل Swagger وCORS
- [ ] إضافة Global Exception Middleware

الاختبار اليدوي

1. تشغيل المشروع وفتح Swagger
2. إحداث خطأ متعمد والتأكد من شكل ProblemDetails

Out of Scope

* المصادقة ومسارات الأعمال

---

## DCMS-P1-030 [Feature] كتابة سكربت الجداول الـ 18 والقيود والفهارس

Assignee
Backend

Due
الاثنين 30/11

Branch

```
feature/DCMS-P1-030-db-schema
```

Dependencies

* DCMS-P1-010

Figma

* لا يوجد تصميم

Description
بناء قاعدة البيانات وفق قاموس البيانات في القسم 5.4.

Checklist

- [ ] إنشاء الجداول الـ 18 بالمفاتيح الأساسية والأجنبية
- [ ] قيود UNIQUE وCHECK ومنها قيد رقم السن
- [ ] الفهرس المُرشَّح UX_Patients_NationalId
- [ ] الفهرسان IX_Patients_Phone وIX_Appointments_DocDate
- [ ] ترقيم ملفات السكربت

الاختبار اليدوي

1. تنفيذ السكربت على قاعدة فارغة
2. إدخال رقم سن 19 والتأكد من رفضه
3. إدخال مريضين بلا رقم هوية

Out of Scope

* الإجراءات والمحفزات

---

## DCMS-P1-040 [Feature] بيانات البداية Seed Data

Assignee
Backend

Due
الاثنين 30/11

Branch

```
feature/DCMS-P1-040-db-seed
```

Dependencies

* DCMS-P1-030

Figma

* لا يوجد تصميم

Description
بيانات تكفي للتطوير والعرض.

Checklist

- [ ] حساب لكل دور بكلمة مرور مجزأة
- [ ] طبيبان مع تخصص ودوام
- [ ] كتالوج خدمات بالعربية والإنجليزية
- [ ] أمراض وحساسيات
- [ ] مرضى تجريبيون

الاختبار اليدوي

1. بناء القاعدة من الصفر ثم التحقق من البيانات

Out of Scope

* بيانات اختبار الأداء

---

## DCMS-P1-050 [Chore] تهيئة Angular والهيكل العام والتدويل

Assignee
Frontend

Due
الاثنين 30/11

Branch

```
chore/DCMS-P1-050-ui-setup
```

Dependencies

* DCMS-P1-010

Figma

* لا يوجد تصميم

Description
بناء أساس الواجهة بالعربية والإنجليزية.

Checklist

- [ ] تقسيم core / shared / features مع Lazy Loading
- [ ] إضافة مكتبة واجهة جاهزة
- [ ] إعداد الترجمة وتبديل RTL / LTR وحفظ اللغة
- [ ] القائمة الجانبية والشريط العلوي
- [ ] التجاوب مع الهاتف والتابلت

الاختبار اليدوي

1. تبديل اللغة وتحديث الصفحة
2. تصغير الشاشة إلى 360px

Out of Scope

* شاشات الأعمال

---

## DCMS-P1-060 [Chore] البيانات الوهمية Mock حسب العقد

Assignee
Frontend

Due
الاثنين 30/11

Branch

```
chore/DCMS-P1-060-mock-data
```

Dependencies

* DCMS-P1-010
* DCMS-P1-050

Figma

* لا يوجد تصميم

Description
تمكين الواجهة من العمل قبل جاهزية المسارات.

Checklist

- [ ] نماذج TypeScript مطابقة للعقد
- [ ] خدمة Mock لكل مجموعة مسارات
- [ ] مفتاح بيئة للتبديل بين Mock وAPI الحقيقي

الاختبار اليدوي

1. تشغيل الواجهة دون خادم
2. التبديل إلى الرابط الحقيقي

Out of Scope

* منطق الأعمال في الخادم

---

## DCMS-P2-070 [Feature] المصادقة والصلاحيات

Assignee
Backend

Due
الثلاثاء 1/12

Branch

```
feature/DCMS-P2-070-auth-api
```

Dependencies

* DCMS-P1-030
* DCMS-P1-040

Figma

* لا يوجد تصميم

Description
تسجيل الدخول وإصدار JWT وفرض الأدوار.

Checklist

- [ ] مسار login ومسار change-password
- [ ] تجزئة كلمات المرور
- [ ] رفض الحساب المعطل
- [ ] JWT مؤقتاً بمدة يوم عمل
- [ ] تطبيق Authorize حسب مصفوفة الصلاحيات

الاختبار اليدوي

1. دخول صحيح وخاطئ (401)
2. دخول حساب معطل
3. طلب مسار خارج الصلاحية (403)

Out of Scope

* Refresh Token وقفل الحساب

---

## DCMS-P2-080 [Feature] الإجراء sp_BookAppointment

Assignee
Backend

Due
الثلاثاء 1/12

Branch

```
feature/DCMS-P2-080-sp-booking
```

Dependencies

* DCMS-P1-030

Figma

* لا يوجد تصميم

Description
حجز وتعديل المواعيد دون تعارض.

Checklist

- [ ] التحقق من دوام الطبيب
- [ ] منع تعارض الطبيب والمريض
- [ ] عزل SERIALIZABLE مع UPDLOCK وHOLDLOCK
- [ ] استخدام الإجراء للتعديل أيضاً
- [ ] رسائل خطأ مميزة

الاختبار اليدوي

1. حجز متداخل
2. حجز خارج الدوام
3. طلبان متزامنان من نافذتين

Out of Scope

* الإجازات وWalk-in

---

## DCMS-P2-090 [Feature] الإجراءان sp_CreateVisitWithInvoice وsp_GetRevenueReport

Assignee
Backend

Due
الثلاثاء 1/12

Branch

```
feature/DCMS-P2-090-sp-visit-revenue
```

Dependencies

* DCMS-P1-030

Figma

* لا يوجد تصميم

Description
إنشاء الزيارة وفاتورتها ذرياً، وتقرير الإيرادات.

Checklist

- [ ] استقبال البنود عبر Table-Valued Parameter
- [ ] تثبيت UnitPrice ورسوم الكشف
- [ ] تحديث الموعد إلى Completed
- [ ] Transaction مع Rollback
- [ ] تقرير الإيرادات دون الدفعات الملغاة

الاختبار اليدوي

1. حفظ زيارة صحيحة
2. إفشال بند والتأكد من عدم حفظ شيء
3. مطابقة أرقام التقرير

Out of Scope

* مسارات الـ API

---

## DCMS-P2-100 [Feature] المحفزات والمناظير

Assignee
Backend

Due
الثلاثاء 1/12

Branch

```
feature/DCMS-P2-100-triggers-views
```

Dependencies

* DCMS-P1-030

Figma

* لا يوجد تصميم

Description
أتمتة حالة الفاتورة والتدقيق وعرض التقارير.

Checklist

- [ ] trg_Payments_UpdateInvoice
- [ ] محفزات التدقيق للمرضى والمواعيد والفواتير والدفعات
- [ ] استخدام SESSION_CONTEXT لهوية المنفذ
- [ ] المناظير vw_TodayAppointments وvw_DoctorPerformance وvw_TopServices
- [ ] منع UPDATE وDELETE على AuditLogs

الاختبار اليدوي

1. إضافة دفعة ثم إلغاؤها
2. تعديل عدة صفوف دفعة واحدة
3. فحص AuditLogs

Out of Scope

* واجهة عرض التدقيق

---

## DCMS-P2-110 [Feature] تسجيل الدخول وحماية المسارات

Assignee
Frontend

Due
الثلاثاء 1/12

Branch

```
feature/DCMS-P2-110-auth-ui
```

Dependencies

* DCMS-P1-050
* DCMS-P1-060

Figma

* لا يوجد تصميم

Description
شاشة الدخول والتحكم بالوصول حسب الدور.

Checklist

- [ ] شاشة الدخول وتغيير كلمة المرور
- [ ] JwtInterceptor
- [ ] AuthGuard وRoleGuard
- [ ] قائمة جانبية حسب الدور
- [ ] معالج أخطاء موحد (401 / 403 / 409)
- [ ] الربط مع API عند جاهزية DCMS-P2-070

الاختبار اليدوي

1. دخول بكل دور
2. كتابة رابط غير مسموح يدوياً
3. انتهاء صلاحية الرمز

Out of Scope

* Refresh Token والخروج التلقائي

---

## DCMS-P3-120 [Feature] مسارات المستخدمين والأطباء والخدمات

Assignee
Backend

Due
الأربعاء 2/12

Branch

```
feature/DCMS-P3-120-admin-api
```

Dependencies

* DCMS-P2-070

Figma

* لا يوجد تصميم

Description
واجهات الإدارة وجداول الدوام.

Checklist

- [ ] مسارات users مع التفعيل والتعطيل
- [ ] مسارات doctors وspecialties
- [ ] مسار الدوام الأسبوعي
- [ ] مسارات services
- [ ] ترقيم من الخادم ومنع التكرار (409)

الاختبار اليدوي

1. رقم ترخيص مكرر
2. رمز خدمة مكرر
3. تعطيل خدمة
4. طلب الإضافة بدور غير Admin

Out of Scope

* الإجازات

---

## DCMS-P3-130 [Feature] مكون الجدول الموحد وشاشة المستخدمين

Assignee
Frontend

Due
الأربعاء 2/12

Branch

```
feature/DCMS-P3-130-shared-table-users
```

Dependencies

* DCMS-P2-110

Figma

* لا يوجد تصميم

Description
جدول قابل لإعادة الاستخدام وإدارة الحسابات.

Checklist

- [ ] ترقيم وبحث من الخادم
- [ ] حالات Loading وEmpty وError
- [ ] إضافة وتعديل مستخدم
- [ ] تفعيل وتعطيل مع تأكيد
- [ ] التحقق من الحقول

الاختبار اليدوي

1. إضافة مستخدم بكل دور
2. بريد مكرر
3. تعطيل حساب

Out of Scope

* حذف المستخدمين

---

## DCMS-P3-140 [Feature] شاشات الأطباء والدوام والخدمات

Assignee
Frontend

Due
الأربعاء 2/12

Branch

```
feature/DCMS-P3-140-doctors-services-ui
```

Dependencies

* DCMS-P3-130

Figma

* لا يوجد تصميم

Description
إدارة الأطباء وجداولهم وكتالوج الخدمات.

Checklist

- [ ] قائمة الأطباء ونموذجهم
- [ ] محرر الدوام الأسبوعي
- [ ] قائمة الخدمات ونموذجها بالاسمين
- [ ] التعطيل بدل الحذف
- [ ] الربط مع DCMS-P3-120

الاختبار اليدوي

1. إضافة طبيب بدوام
2. وقت نهاية قبل البداية
3. تعديل سعر خدمة

Out of Scope

* شاشة الإجازات

---

## DCMS-P3-150 [Feature] مكون مخطط الأسنان FDI

Assignee
Frontend

Due
الأربعاء 2/12

Branch

```
feature/DCMS-P3-150-tooth-chart
```

Dependencies

* DCMS-P1-050

Figma

* لا يوجد تصميم

Description
مكون SVG مستقل لاختيار الأسنان.

Checklist

- [ ] الأسنان الدائمة واللبنية
- [ ] تحديد سن بالنقر
- [ ] تلوين الأسنان المعالجة
- [ ] عرض ملخص الإجراءات
- [ ] عدم انعكاس ترتيب الأسنان مع RTL

الاختبار اليدوي

1. اختيار أسنان من الأرباع الأربعة
2. التبديل للأسنان اللبنية
3. التجربة على الهاتف

Out of Scope

* حالة السن وتحديد الأسطح بالرسم

---

## DCMS-P4-160 [Feature] مسارات المرضى والتاريخ الطبي

Assignee
Backend

Due
الخميس 3/12

Branch

```
feature/DCMS-P4-160-patients-api
```

Dependencies

* DCMS-P2-070
* DCMS-P2-100

Figma

* لا يوجد تصميم

Description
إدارة المرضى والبحث والسجل الشامل.

Checklist

- [ ] مسارات patients مع الترقيم
- [ ] البحث بالاسم والهاتف والهوية
- [ ] مسارا medical-conditions وconditions
- [ ] مسار history
- [ ] تطبيق الصلاحيات

الاختبار اليدوي

1. رقم هوية مكرر (409)
2. مريض بلا هوية
3. البحث بالطرق الثلاث

Out of Scope

* اختبار 50,000 سجل

---

## DCMS-P4-170 [Feature] قائمة المرضى ونموذج المريض

Assignee
Frontend

Due
الخميس 3/12

Branch

```
feature/DCMS-P4-170-patients-ui
```

Dependencies

* DCMS-P3-130

Figma

* لا يوجد تصميم

Description
تسجيل المرضى والبحث عنهم.

Checklist

- [ ] بحث فوري مع debounce
- [ ] نموذج إضافة وتعديل
- [ ] اختيار الأمراض والحساسيات
- [ ] التحقق من الحقول
- [ ] الربط مع DCMS-P4-160

الاختبار اليدوي

1. إضافة مريض
2. رقم هوية مكرر
3. بحث بلا نتائج

Out of Scope

* حذف المرضى

---

## DCMS-P4-180 [Feature] ملف المريض الموحد

Assignee
Frontend

Due
الخميس 3/12

Branch

```
feature/DCMS-P4-180-patient-profile
```

Dependencies

* DCMS-P4-170

Figma

* لا يوجد تصميم

Description
عرض كل ما يخص المريض في شاشة واحدة.

Checklist

- [ ] البيانات والتنبيهات
- [ ] تنبيه حساسية بارز
- [ ] تبويبات المواعيد والزيارات والفواتير
- [ ] مخطط الأسنان التراكمي
- [ ] إخفاء ما لا يسمح به الدور

الاختبار اليدوي

1. فتح مريض له حساسية
2. فتح ملف بكل دور

Out of Scope

* تبويب المرفقات (DCMS-P8-360)

---

## DCMS-P5-190 [Feature] مسارات المواعيد

Assignee
Backend

Due
الجمعة 4/12

Branch

```
feature/DCMS-P5-190-appointments-api
```

Dependencies

* DCMS-P2-080
* DCMS-P4-160

Figma

* لا يوجد تصميم

Description
الحجز والتعديل ودورة حياة الموعد.

Checklist

- [ ] ربط sp_BookAppointment
- [ ] الفلترة بالتاريخ والطبيب والحالة
- [ ] التحقق من انتقالات الحالة
- [ ] الطبيب يرى مواعيده فقط
- [ ] إرجاع 409 عند التعارض

الاختبار اليدوي

1. حجز وتعديل وإلغاء
2. انتقال حالة غير مسموح
3. دخول طبيب آخر

Out of Scope

* Walk-in

---

## DCMS-P5-200 [Feature] جدول المواعيد اليومي والأسبوعي

Assignee
Frontend

Due
الجمعة 4/12

Branch

```
feature/DCMS-P5-200-appointments-calendar
```

Dependencies

* DCMS-P4-180

Figma

* لا يوجد تصميم

Description
عرض المواعيد ومتابعة المنتظرين.

Checklist

- [ ] العرض اليومي والأسبوعي
- [ ] الفلترة
- [ ] أزرار الحالة حسب الدور
- [ ] تنبيه المنتظرين CheckedIn
- [ ] الربط مع DCMS-P5-190

الاختبار اليدوي

1. تغيير الحالة خطوة بخطوة
2. الفلترة حسب الطبيب

Out of Scope

* السحب والإفلات

---

## DCMS-P5-210 [Feature] شاشة حجز وتعديل الموعد

Assignee
Frontend

Due
الجمعة 4/12

Branch

```
feature/DCMS-P5-210-booking-ui
```

Dependencies

* DCMS-P5-200

Figma

* لا يوجد تصميم

Description
حجز الموعد في شاشة واحدة خلال أقل من 30 ثانية.

Checklist

- [ ] بحث واختيار المريض
- [ ] اختيار الطبيب والتاريخ والوقت
- [ ] حساب وقت النهاية
- [ ] رسالة تعارض واضحة ومترجمة
- [ ] منع الإرسال المكرر

الاختبار اليدوي

1. حجز ناجح
2. حجز متعارض
3. حقول ناقصة

Out of Scope

* تذكير المريض برسائل

---

## DCMS-P6-220 [Feature] مسارات الزيارة ومخطط الأسنان

Assignee
Backend

Due
السبت 5/12

Branch

```
feature/DCMS-P6-220-visits-api
```

Dependencies

* DCMS-P2-090
* DCMS-P5-190

Figma

* لا يوجد تصميم

Description
توثيق الزيارة وإنشاء الفاتورة.

Checklist

- [ ] مسار POST visits
- [ ] عرض الزيارة وتعديل ملاحظاتها للطبيب صاحبها
- [ ] مسار odontogram
- [ ] منع الزيارة لموعد غير CheckedIn أو InProgress

الاختبار اليدوي

1. زيارة صحيحة
2. زيارة ثانية لنفس الموعد
3. تعديل زيارة طبيب آخر

Out of Scope

* تعديل بنود العلاج

---

## DCMS-P6-230 [Feature] شاشة الزيارة الطبية

Assignee
Frontend

Due
السبت 5/12

Branch

```
feature/DCMS-P6-230-visit-workspace
```

Dependencies

* DCMS-P3-150
* DCMS-P5-210

Figma

* لا يوجد تصميم

Description
تسجيل التشخيص والعلاجات على مخطط الأسنان.

Checklist

- [ ] التشخيص والملاحظات
- [ ] إضافة بنود: خدمة وسن وكمية وسعر
- [ ] معاينة الإجمالي
- [ ] تأكيد قبل الحفظ
- [ ] تحذير عند المغادرة دون حفظ
- [ ] الربط مع DCMS-P6-220

الاختبار اليدوي

1. حفظ زيارة بعدة بنود
2. إجراء عام بلا سن
3. فشل الحفظ

Out of Scope

* خطط العلاج متعددة الجلسات

---

## DCMS-P7-240 [Feature] مسارات الفواتير والدفعات

Assignee
Backend

Due
الأحد 6/12

Branch

```
feature/DCMS-P7-240-billing-api
```

Dependencies

* DCMS-P2-100
* DCMS-P6-220

Figma

* لا يوجد تصميم

Description
إدارة الفواتير والأقساط والخصم.

Checklist

- [ ] عرض الفواتير مع الترقيم
- [ ] خصم 10% للاستقبال وأكثر للمدير
- [ ] تسجيل دفعة ومنع تجاوز المتبقي
- [ ] إلغاء دفعة للمدير مع السبب
- [ ] الطبيب يرى فواتير زياراته فقط

الاختبار اليدوي

1. دفعة جزئية ثم كاملة
2. دفعة زائدة
3. خصم 15% بدور الاستقبال (403)

Out of Scope

* بوابات الدفع

---

## DCMS-P7-250 [Feature] قائمة الفواتير وتفاصيلها

Assignee
Frontend

Due
الأحد 6/12

Branch

```
feature/DCMS-P7-250-invoices-ui
```

Dependencies

* DCMS-P3-130
* DCMS-P6-230

Figma

* لا يوجد تصميم

Description
متابعة الفواتير وحالاتها.

Checklist

- [ ] قائمة مع فلترة الحالة
- [ ] تفاصيل البنود والدفعات
- [ ] عرض المدفوع والمتبقي
- [ ] الربط مع DCMS-P7-240

الاختبار اليدوي

1. فتح فاتورة بكل حالة
2. الدخول بدور الطبيب

Out of Scope

* تقارير الإيرادات

---

## DCMS-P7-260 [Feature] نافذة الدفعات والخصم والإلغاء

Assignee
Frontend

Due
الأحد 6/12

Branch

```
feature/DCMS-P7-260-payment-modal
```

Dependencies

* DCMS-P7-250

Figma

* لا يوجد تصميم

Description
تنفيذ العمليات المالية على الفاتورة.

Checklist

- [ ] تسجيل دفعة بوسيلتها
- [ ] تطبيق خصم ضمن الصلاحية
- [ ] إلغاء دفعة مع السبب
- [ ] تحديث الأرقام فوراً
- [ ] منع الإرسال المكرر

الاختبار اليدوي

1. دفعة جزئية
2. مبلغ زائد
3. إلغاء دفعة

Out of Scope

* الدفع الإلكتروني

---

## DCMS-P8-270 [Feature] فاتورة وإيصال PDF

Assignee
Backend

Due
الاثنين 7/12

Branch

```
feature/DCMS-P8-270-invoice-pdf
```

Dependencies

* DCMS-P7-240

Figma

* لا يوجد تصميم

Description
توليد PDF بالعربية والإنجليزية بمكتبة QuestPDF.

Checklist

- [ ] قالب الفاتورة A4
- [ ] إيصال الدفع A4
- [ ] دعم العربية وRTL
- [ ] اختيار اللغة من الطلب

الاختبار اليدوي

1. تنزيل باللغتين
2. فاتورة بعدة بنود ودفعات

Out of Scope

* القالب الحراري

---

## DCMS-P8-280 [Feature] مسارات لوحة التحكم والتقارير والتدقيق

Assignee
Backend

Due
الاثنين 7/12

Branch

```
feature/DCMS-P8-280-reports-audit-api
```

Dependencies

* DCMS-P2-100
* DCMS-P7-240

Figma

* لا يوجد تصميم

Description
بيانات المؤشرات وسجل التدقيق.

Checklist

- [ ] مسار dashboard حسب الدور
- [ ] مسار تقرير الإيرادات
- [ ] مسارا أداء الأطباء وأكثر الخدمات
- [ ] مسار audit-logs للمدير مع الترقيم

الاختبار اليدوي

1. مطابقة المؤشرات مع القاعدة
2. طلب التدقيق بدور آخر

Out of Scope

* تقارير PDF الإضافية

---

## DCMS-P8-290 [Feature] لوحة التحكم المبسطة

Assignee
Frontend

Due
الاثنين 7/12

Branch

```
feature/DCMS-P8-290-dashboard-ui
```

Dependencies

* DCMS-P5-200
* DCMS-P7-250

Figma

* لا يوجد تصميم

Description
مؤشرات اليوم حسب الدور.

Checklist

- [ ] مواعيد اليوم وعدد المرضى
- [ ] الإيراد اليومي والشهري والمستحقات
- [ ] حالات Loading وEmpty وError
- [ ] الربط مع DCMS-P8-280

الاختبار اليدوي

1. فتح اللوحة بكل دور

Out of Scope

* الرسوم المتقدمة

---

## DCMS-P8-300 [Feature] تنزيل PDF وشاشة سجل التدقيق

Assignee
Frontend

Due
الاثنين 7/12

Branch

```
feature/DCMS-P8-300-pdf-audit-ui
```

Dependencies

* DCMS-P7-260
* DCMS-P8-290

Figma

* لا يوجد تصميم

Description
طباعة الفاتورة ومراجعة السجل.

Checklist

- [ ] أزرار تنزيل الفاتورة والإيصال
- [ ] تمرير اللغة المختارة
- [ ] شاشة التدقيق مع بحث وترقيم
- [ ] حماية المسار للمدير
- [ ] الربط مع DCMS-P8-270 وDCMS-P8-280

الاختبار اليدوي

1. تنزيل باللغتين
2. البحث في السجل

Out of Scope

* تعديل السجل

---

## DCMS-P8-350 [Feature] رفع المرفقات وعرضها (إن بقي وقت)

Assignee
Backend

Due
الاثنين 7/12

Branch

```
feature/DCMS-P8-350-attachments-api
```

Dependencies

* DCMS-P4-160

Figma

* لا يوجد تصميم

Description
حفظ صور الأشعة بأمان.

Checklist

- [ ] فحص توقيع الملف والحجم 10 MB
- [ ] اسم GUID خارج المجلد العام
- [ ] مسارا القائمة والتحميل المحمي
- [ ] حذف منطقي للمدير

الاختبار اليدوي

1. ملف تنفيذي بامتداد صورة
2. ملف كبير
3. تحميل دون رمز

Out of Scope

* معالجة الصور

---

## DCMS-P8-360 [Feature] عارض الأشعة والمرفقات (إن بقي وقت)

Assignee
Frontend

Due
الاثنين 7/12

Branch

```
feature/DCMS-P8-360-attachments-ui
```

Dependencies

* DCMS-P4-180
* DCMS-P8-350

Figma

* لا يوجد تصميم

Description
رفع ومعاينة مرفقات المريض.

Checklist

- [ ] رفع مع شريط تقدم
- [ ] قائمة المرفقات
- [ ] تكبير وتصغير الصورة
- [ ] فتح PDF
- [ ] تحميل الملف عبر API المحمية

الاختبار اليدوي

1. رفع صورة وPDF
2. ملف مرفوض

Out of Scope

* قراءة DICOM

---

## DCMS-P9-400 [Test] اختبارات الخلفية وفحص الأمان

Assignee
Backend

Due
الثلاثاء 8/12

Branch

```
test/DCMS-P9-400-backend-tests
```

Dependencies

* DCMS-P8-270
* DCMS-P8-280

Figma

* لا يوجد تصميم

Description
التحقق من المنطق الحرج وإصلاح الأخطاء.

Checklist

- [ ] اختبارات xUnit للتعارض وحساب الفواتير
- [ ] مجموعة Postman
- [ ] مراجعة الصلاحيات لكل مسار
- [ ] التأكد من استخدام Parameterized Queries

الاختبار اليدوي

1. تشغيل كل الاختبارات
2. سيناريو كامل عبر Swagger

Out of Scope

* اختبار الأداء

---

## DCMS-P9-410 [Test] اختبار الواجهة والترجمة والتجاوب

Assignee
Frontend

Due
الثلاثاء 8/12

Branch

```
test/DCMS-P9-410-ui-qa
```

Dependencies

* DCMS-P8-300

Figma

* لا يوجد تصميم

Description
اختبار شامل للأدوار الثلاثة.

Checklist

- [ ] كتابة Test Cases برقم المتطلب
- [ ] مراجعة النصوص المترجمة
- [ ] فحص الهاتف والتابلت
- [ ] إزالة كل Mock
- [ ] إصلاح الأخطاء

الاختبار اليدوي

1. سيناريو من تسجيل المريض حتى الدفع
2. تكراره بالإنجليزية

Out of Scope

* ميزات جديدة

---

## DCMS-P10-420 [Chore] سكربت القاعدة النهائي والتوثيق

Assignee
Backend

Due
الأربعاء 9/12

Branch

```
chore/DCMS-P10-420-db-delivery
```

Dependencies

* DCMS-P9-400

Figma

* لا يوجد تصميم

Description
تجهيز تسليم الخلفية.

Checklist

- [ ] سكربت يبني القاعدة من الصفر
- [ ] ملف README
- [ ] نسخة احتياطية وتجربة استعادتها
- [ ] شرائح ERD والإجراءات والمحفزات

الاختبار اليدوي

1. التشغيل على جهاز نظيف

Out of Scope

* النشر الخارجي

---

## DCMS-P10-430 [Chore] دليل المستخدم والعرض التقديمي

Assignee
Frontend

Due
الأربعاء 9/12

Branch

```
chore/DCMS-P10-430-ui-delivery
```

Dependencies

* DCMS-P9-410

Figma

* لا يوجد تصميم

Description
تجهيز تسليم الواجهة.

Checklist

- [ ] ملف README
- [ ] دليل مستخدم مختصر بالصور
- [ ] شرائح المعمارية والواجهات
- [ ] فيديو احتياطي

الاختبار اليدوي

1. تجربة العرض كاملاً مع الزميل

Out of Scope

* تعديلات على الميزات

---

## DCMS-P11-440 [Chore] التسليم والمناقشة

Assignee
Both

Due
الخميس 10/12

Branch

```
chore/DCMS-P11-440-final-delivery
```

Dependencies

* DCMS-P10-420
* DCMS-P10-430

Figma

* لا يوجد تصميم

Description
تسليم الملفات وعرض المشروع.

Checklist

- [ ] وسم النسخة النهائية في Git
- [ ] تسليم SRS والكود والسكربت
- [ ] تشغيل القاعدة والـ API قبل الموعد

الاختبار اليدوي

1. تنفيذ سيناريو العرض مرة واحدة

Out of Scope

* أي تعديل على الكود

---

## DCMS-P12-500 [Feature] الإجازات وWalk-in وحالة السن (API)

Assignee
Backend

Due
مؤجلة (بعد التسليم)

Branch

```
feature/DCMS-P12-500-leaves-walkin-api
```

Dependencies

* DCMS-P5-190

Figma

* لا يوجد تصميم

Description
متطلبات Should المؤجلة.

Checklist

- [ ] مسارات إجازات الأطباء
- [ ] منع الحجز خلال الإجازة
- [ ] دعم Walk-in
- [ ] مسار حالة السن

الاختبار اليدوي

1. حجز أثناء إجازة
2. تسجيل Walk-in

Out of Scope

* الواجهة

---

## DCMS-P12-510 [Feature] الإجازات وWalk-in وحالة السن (واجهة)

Assignee
Frontend

Due
مؤجلة (بعد التسليم)

Branch

```
feature/DCMS-P12-510-leaves-walkin-ui
```

Dependencies

* DCMS-P12-500

Figma

* لا يوجد تصميم

Description
شاشات المتطلبات المؤجلة.

Checklist

- [ ] شاشة الإجازات
- [ ] زر Walk-in
- [ ] تحديد حالة السن

الاختبار اليدوي

1. إضافة إجازة
2. تغيير حالة سن

Out of Scope

* منطق الخادم

---

## DCMS-P12-520 [Feature] تجديد الرمز وقفل الحساب

Assignee
Backend

Due
مؤجلة (بعد التسليم)

Branch

```
feature/DCMS-P12-520-session-security-api
```

Dependencies

* DCMS-P2-070

Figma

* لا يوجد تصميم

Description
استكمال أمان الجلسة.

Checklist

- [ ] Refresh Token مع الإلغاء
- [ ] رمز وصول 15 دقيقة
- [ ] قفل بعد 5 محاولات

الاختبار اليدوي

1. تجديد الرمز
2. خمس محاولات خاطئة

Out of Scope

* المصادقة الثنائية

---

## DCMS-P12-530 [Feature] التجديد التلقائي والخروج عند الخمول

Assignee
Frontend

Due
مؤجلة (بعد التسليم)

Branch

```
feature/DCMS-P12-530-session-security-ui
```

Dependencies

* DCMS-P12-520
* DCMS-P2-110

Figma

* لا يوجد تصميم

Description
استكمال أمان الجلسة في الواجهة.

Checklist

- [ ] تجديد تلقائي في Interceptor
- [ ] خروج بعد 30 دقيقة خمول
- [ ] رسالة قفل الحساب

الاختبار اليدوي

1. الانتظار حتى الخمول
2. انتهاء الرمز

Out of Scope

* منطق الخادم

---

## DCMS-P12-540 [Feature] الإيصال الحراري وتقارير PDF واختبار الأداء

Assignee
Backend

Due
مؤجلة (بعد التسليم)

Branch

```
feature/DCMS-P12-540-extra-pdf-performance
```

Dependencies

* DCMS-P8-270
* DCMS-P8-280

Figma

* لا يوجد تصميم

Description
استكمال التقارير وقياس الأداء.

Checklist

- [ ] قالب 80mm
- [ ] تصدير التقارير PDF
- [ ] بيانات 50,000 سجل
- [ ] قياس p95

الاختبار اليدوي

1. طباعة إيصال
2. قياس البحث والمواعيد

Out of Scope

* النشر الخارجي
