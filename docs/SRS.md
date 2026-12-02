<!-- Text version of SRS_Dental_Clinic_v1.2.docx for AI tools and quick search. The Word file is the source; the six diagrams are only in the Word file. -->

> **مشروع مشترك: هندسة البرمجيات + قواعد البيانات (SQL)**
> **وثيقة توصيف متطلبات البرمجيات (SRS)**
> **نظام إدارة عيادة الأسنان —** **Dental Clinic Management System(DCMS)**

**Software Requirements Specification Document**

وفق المعيار القياسي IEEE Std 830 / ISO/IEC/IEEE 29148

| **البيان** | **التفاصيل** |
|---|---|
| **اسم النظام** | نظام إدارة عيادة الأسنان (Dental Clinic Management System - DCMS) |
| **المقررات المستهدفة** | هندسة البرمجيات (Software Engineering) + قواعد البيانات (SQL Databases) |
| **الجامعة / الكلية** | [اكتب اسم الجامعة والكلية / القسم هنا] |
| **إشراف الدكتور** | [اكتب اسم أستاذ مادة هندسة البرمجيات / أستاذ قواعد البيانات] |
| **مطور الواجهات الأمامية** | [اسمك] — Angular (TypeScript, Responsive UI, Arabic RTL / English LTR) |
| **مطور الخلفية والبيانات** | [اسم صديقك] — ASP.NET Core Web API + Microsoft SQL Server (T-SQL) |
| **نطاق العيادة والأدوار** | عيادة واحدة بعدة أطباء: مدير النظام (Admin)، الاستقبال/المحاسب (Receptionist)، الطبيب (Doctor) |
| **الإصدار والتاريخ** | الإصدار 1.1 — 2026-11-30 |

**جدول المحتويات (Table of Contents)**

**1. المقدمة (Introduction)— الغرض، نطاق النظام، المصطلحات، المراجع**

**2. الوصف العام (Overall Description)— المعمارية، الأدوار، حالات الاستخدام، بيئة التشغيل، القيود**

**3. المتطلبات الوظيفية التفصيلية (FR-01إلى** **FR-09)— المصادقة، الأطباء، المرضى، المواعيد، مخطط الأسنان، الأشعة، الفوترة، التقارير، التدويل**

**4. متطلبات الواجهات الخارجية (External Interfaces)— واجهات** **Angular، عقد الـ** **API، واجهات الملفات**

**5. متطلبات قاعدة البيانات (Database&** **SQL Server)— مخطط** **ERD، التطبيع** **3NF، القيود،** **Stored Procedures،** **Triggers،** **Views**

**6.المتطلبات غير الوظيفية (NFR-01إلى** **NFR-17) — الأداء، الأمان، الموثوقية، سهولة الاستخدام، القابلية للاختبار**

**7. مصفوفة تتبع المتطلبات (Requirements Traceability Matrix - RTM)**

**8. ملخص تقسيم المسؤوليات التنفيذي للفريق (Angular vs. ASP.NET&** **SQL)**

> **ملاحظة تحديث أرقام الصفحات في** **Microsoft Word**
> • تم تضمين حقل جدول محتويات تلقائي (TOC). عند فتح الملف في Microsoft Word، اضغط بزر الفأرة الأيمن على الجدول واختر Update Field ثم Update entire table لتحديث أرقام الصفحات تلقائياً.

**قائمة الأشكال والمخططات المضمنة**

| **رقم الشكل** | **عنوان المخطط** | **الموضع** |
|---|---|---|
| الشكل (1) | المعمارية العامة ثلاثية الطبقات للنظام (System Architecture) | القسم 2.1 |
| الشكل (2) | مخطط حالات الاستخدام للنظام (Use Case Diagram) | القسم 2.2 |
| الشكل (3) | مخطط التسلسل لحجز الموعد ومنع التعارض (Appointment Booking Sequence) | القسم 3 (FR-04) |
| الشكل (4) | مخطط حالات دورة حياة الموعد (Appointment State Machine) | القسم 3 (FR-04) |
| الشكل (5) | مخطط التسلسل للزيارة الطبية ومخطط الأسنان والفوترة والأقساط | القسم 3 (FR-07) |
| الشكل (6) | مخطط الكيانات والعلاقات لقاعدة البيانات (ERD — 3NF) | القسم 5.1 |

# 1. المقدمة (Introduction)

## 1.1الغرض من النظام (Purpose)

تهدف هذه الوثيقة إلى تقديم توصيف هندسي وتقني شامل لمتطلبات **نظام إدارة عيادة الأسنان (Dental Clinic Management System - DCMS)** من الناحيتين الوظيفية وغير الوظيفية، بحيث تمثل المرجع الرسمي الموحد لفريق التطوير (مطور واجهات `Angular` ومطور الخلفية وقواعد البيانات `ASP.NET Core & SQL Server`)، وتغطي متطلبات التقييم الأكاديمي لمادتي **هندسة البرمجيات** و**قواعد البيانات (SQL)** معاً.

## 1.2نطاق النظام (Scope)

النظام هو تطبيق ويب متكامل مخصص لإدارة **عيادة أسنان واحدة تضم عدة أطباء**، ويتولى أتمتة الدورة التشغيلية والطبية والمالية الكاملة داخل العيادة بدءاً من تسجيل ملف المريض وحجز الموعد دون تعارض زمني، مروراً بتوثيق الزيارة الطبية ومخطط الأسنان التفاعلي وصور الأشعة السينية، وانتهاءً بإصدار الفواتير وتحصيل الدفعات الجزئية/الأقساط واستخراج التقارير بصيغة `PDF` مع سجل تدقيق (`Audit Log`).

> **أولاً: المكونات المشمولة داخل النطاق (In-Scope)**
> • المصادقة وإدارة الصلاحيات لثلاثة أدوار داخلية: **مدير النظام (Admin)**، **موظف الاستقبال/المحاسب (Receptionist)**، و**الطبيب (Doctor)**.
> • إدارة ملفات المرضى والتاريخ الطبي والحساسية مع بحث فوري وسريع.
> • إدارة جداول دوام الأطباء وحجز/تعديل/إلغاء المواعيد مع منع التداخل الزمني على مستوى قاعدة البيانات (`sp_BookAppointment`).
> • توثيق الزيارات الطبية واستخدام **مخطط الأسنان التفاعلي بنظام** **FDI** لربط الإجراءات العلاجية بأرقام الأسنان.
> • رفع وحفظ ومعاينة صور الأشعة السينية (`X-Ray`) والمرفقات الطبية بأمان.
> • إصدار الفواتير، دعم الخصومات، الدفع الجزئي/الأقساط، وتصدير الفواتير والإيصالات والتقارير بصيغة `PDF`.
> • واجهة ثنائية اللغة (عربي `RTL` / إنجليزي `LTR`) متجاوبة مع الحاسوب والتابلت والهاتف.
> • سجل تدقيق (`Audit Log`) عبر `SQL Triggers`، ولوحة تقارير وإحصائيات مبنية على `SQL Views` و`Stored Procedures`.

> **ثانياً: المكونات المستبعدة خارج النطاق (Out-of-Scope)**
> • **بوابة المريض (Patient Portal):** لا يمتلك المرضى حسابات دخول أو حجزاً ذاتياً عبر الإنترنت في هذا الإصدار؛ تتم جميع العمليات عبر موظف الاستقبال والطبيب.
> • **إدارة المخزون (Inventory Management):** لا يشمل النظام تتبع كميات المواد المستهلكة أو الأدوات الطبية أو فواتير الموردين.
> • **تعدد الفروع (Multi-Branch):** النظام مصمم لعيادة واحدة بعدة أطباء.
> • **الربط الخارجي مع بوابات الدفع أو شركات التأمين:** تُسجل المدفوعات داخلياً (نقدي/بطاقة/تحويل) يدوياً بعد تحصيلها في العيادة.
> • خطط العلاج متعددة الجلسات (Treatment Plans): تُوثَّق كل جلسة كزيارة مستقلة ببنودها وفاتورتها، ويُشار للمتابعة في DoctorNotes.

## 1.3المصطلحات والاختصارات (Definitions& Acronyms)

| **المصطلح / الاختصار** | **التعريف التقني والأكاديمي** |
|---|---|
| `SRS` | Software Requirements Specification — وثيقة توصيف متطلبات البرمجيات. |
| `FDI Notation` | نظام ترقيم الأسنان العالمي المكون من رقمين: الأول للربع والثاني لموقع السن. الدائمة: الأرباع 1–4 والمواقع 1–8، واللبنية: الأرباع 5–8 والمواقع 1–5. |
| `Odontogram` | مخطط الأسنان التفاعلي الذي يوضح حالة كل سن والعلاجات المسجلة عليه. |
| `RBAC` | Role-Based Access Control — التحكم بالوصول المبني على الدور الوظيفي. |
| `JWT` | JSON Web Token — رمز التحقق الرقمي لتأمين جلسات الـ API بين `Angular` و`ASP.NET Core`. |
| `3NF` | Third Normal Form — الصيغة الطبيعية الثالثة لتصميم جداول قاعدة البيانات دون تكرار. |
| `SP / Trigger / View` | كائنات برمجية داخل `SQL Server` لتنفيذ منطق الأعمال، الأتمتة التلقائية، واستخراج التقارير. |
| `RTL / LTR` | اتجاه عرض الواجهة من اليمين لليسار (العربية) ومن اليسار لليمين (الإنجليزية). |
| MoSCoW | تصنيف أولوية المتطلبات: Must (إلزامي)، Should (مهم)، Could (اختياري). |

## 1.4المراجع (References)

- معيار **IEEE Std 830-1998 / ISO/IEC/IEEE 29148** لتوصيف متطلبات البرمجيات.
- نظام ترقيم الأسنان القياسي للاتحاد الدولي لطب الأسنان (**FDI Two-Digit System**).
- التوثيق الرسمي لـ **Microsoft SQL Server (T-SQL)**، **ASP.NET Core Web API**، و**Angular**.

# 2. الوصف العام (Overall Description)

## 2.1منظور النظام والمعمارية العامة (System Perspective)

يعتمد النظام معمارية ثلاثية الطبقات مفصولة (**Decoupled Client-Server Architecture**) وفق منهج **Database-First**:

- **طبقة العرض (Presentation Layer - Angular):** تطبيق أحادي الصفحة (`SPA`) يتواصل مع الخادم عبر بروتوكول `HTTPS` وتنسيق `JSON` مع دعم اللغتين العربية والإنجليزية.
- **طبقة التطبيق والمنطق (Application Layer - ASP.NET Core Web API):** توفر واجهات `RESTful API` مؤمنة بـ `JWT` و`RBAC`، وتنفذ التحقق من المدخلات وتوليد ملفات الـ `PDF`، وتتصل بقاعدة البيانات عبر `EF Core` و`Stored Procedures`.
- **طبقة البيانات (Data Layer - Microsoft SQL Server):** تحتوي الجداول المطبعة (`3NF`)، القيود، الفهارس، الإجراءات المخزنة، المناظير، والمحفزات (`Triggers`).

*[رسم توضيحي موجود في ملف Word الأصلي]*

**الشكل (1): المعمارية العامة ثلاثية الطبقات للنظام (System Architecture)**

## 2.2فئات المستخدمين والأدوار (User Classes& Characteristics)

| **الدور (Actor)** | **الوصف والمسؤوليات الأساسية** | **المستوى التقني** |
|---|---|---|
| **مدير النظام (`Admin`)** | إدارة حسابات الأطباء والموظفين وتفعيلها/تعطيلها، ضبط جداول دوام الأطباء، إدارة كتالوج الخدمات العلاجية وأسعارها، متابعة سجل التدقيق (`AuditLogs`)، واستعراض وتصدير كافة التقارير المالية والإدارية. | متوسط إلى متقدم |
| **الاستقبال / المحاسب (`Receptionist`)** | تسجيل ملفات المرضى والبحث عنها، حجز/تعديل/إلغاء المواعيد، تسجيل حضور المريض (`CheckedIn`)، إصدار الفواتير، تسجيل الدفعات الكاملة والجزئية، وطباعة الفواتير والإيصالات `PDF`. | متوسط (يحتاج واجهة سريعة) |
| **الطبيب (`Doctor`)** | الاطلاع على جدول مواعيده اليومية، مراجعة التاريخ الطبي وصور الأشعة للمريض، فتح الزيارة الطبية، تسجيل التشخيص والعلاجات على مخطط الأسنان `FDI`، رفع صور الأشعة، ومتابعة إحصائيات زياراته. | متوسط |

## 2.2.1مصفوفة الصلاحيات (Permissions Matrix)

هذه المصفوفة هي المرجع المعتمد للصلاحيات في المتطلبات الوظيفية وعقد الـ API ومصفوفة التتبع.

| **العملية** | **Admin** | **Receptionist** | **Doctor** |
|---|---|---|---|
| **إدارة المستخدمين، الأطباء، الدوام، الإجازات والخدمات** | كامل | عرض الأطباء والدوام والخدمات | عرض الأطباء والدوام والخدمات |
| **ملفات المرضى** | كامل | إضافة وتعديل وبحث | عرض وبحث لجميع المرضى |
| **التاريخ الطبي والحساسية** | كامل | إضافة وتعديل | إضافة وتعديل |
| **المواعيد** | كامل | حجز وتعديل وإلغاء وتحديث الحالة | عرض مواعيده فقط وبدء الكشف (InProgress) |
| **الزيارات ومخطط الأسنان** | عرض | عرض | إنشاء، وتعديل ملاحظات زياراته فقط |
| **الأشعة والمرفقات** | رفع وعرض وحذف | رفع وعرض | رفع وعرض |
| **الفواتير والدفعات** | كامل مع إلغاء الدفعات | عرض وتسجيل دفعات | عرض فواتير زياراته فقط |
| **الخصم** | أي نسبة حتى إجمالي الفاتورة | حتى 10% من إجمالي الفاتورة | لا يملك |
| **التقارير ولوحة التحكم** | جميع التقارير | مواعيد اليوم والإيراد اليومي والمستحقات | إحصائيات زياراته فقط |
| **سجل التدقيق** | عرض وبحث | لا يملك | لا يملك |

*[رسم توضيحي موجود في ملف Word الأصلي]*

**الشكل (2): مخطط حالات الاستخدام للنظام (Use Case Diagram)**

## 2.3بيئة التشغيل (Operating Environment)

- **المتصفحات المدعومة (Client Side):** أحدث إصدارات Google Chrome، Microsoft Edge، Mozilla Firefox، وApple Safari على الحاسوب والتابلت والهاتف.
- **بيئة الخادم (Server Side):** `.NET 8` (أو أحدث إصدار LTS) على نظام التشغيل Windows أو Linux.
- **محرك قاعدة البيانات:** `Microsoft SQL Server 2019 / 2022` (أو SQL Server Express / Docker Container).

## 2.4قيود التصميم والتنفيذ (Design& Implementation Constraints)

- **منهجية** **Database-First:** تُكتب وتُنفذ سكربتات `SQL` (`DDL`, `Constraints`, `Stored Procedures`, `Views`, `Triggers`) على `SQL Server` كمرجع أساسي لإثبات متطلبات مادة قواعد البيانات.
- **فصل الواجهة عن الخادم:** لا يتصل تطبيق `Angular` بقاعدة البيانات مباشرة؛ تمر كافة العمليات عبر `REST API` موثق بـ `Swagger / OpenAPI`.
- **دعم اللغتين:** تدعم جميع شاشات `Angular` وقوالب الـ `PDF` التحويل الفوري بين العربية (`RTL`) والإنجليزية (`LTR`)، مع تخزين أسماء الخدمات والتخصصات باللغتين.
- **دقة الحسابات المالية:** تُخزن جميع المبالغ والأسعار بصيغة `DECIMAL(10, 2)` لمنع أخطاء التقريب في الفاصلة العائمة.
- **توحيد التوقيت:** تُتبادل التواريخ والأوقات بين `Angular` و`ASP.NET Core` وفق صيغة `ISO-8601` الموحدة.

## 2.5الافتراضات والاعتماديات (Assumptions& Dependencies)

- توفر اتصال شبكة محلي أو إنترنت مستقر داخل العيادة بين متصفحات الموظفين وخادم `ASP.NET Core` وخادم `SQL Server`.
- امتلاك كل طبيب حساباً في جدول المستخدمين مرتبطاً بسجل تخصصي في جدول الأطباء (`Doctors`).
- الاعتماد على مكتبة تدعم الخطوط العربية واتجاه `RTL` عند توليد ملفات الـ `PDF` في الخادم (مثل `QuestPDF`).

# 3. المتطلبات الوظيفية التفصيلية (Functional Requirements)

## FR-01: المصادقة وإدارة الحسابات والصلاحيات (Authentication& RBAC)

الأولوية: حرجة (Must) | الأدوار المخولة: Admin، Receptionist، Doctor

| **المعرف** | **الوصف التفصيلي للمتطلب** |
|---|---|
| **FR-01.1** | يتيح النظام تسجيل الدخول بالبريد الإلكتروني وكلمة المرور وإصدار رمز `JWT` يحتوي معرف المستخدم ودوره الوظيفي (`Role`). |
| **FR-01.2** | يتحقق النظام من حالة الحساب (`IsActive = 1`) عند الدخول؛ الحسابات المعطلة تُرفض برسالة خطأ واضحة. |
| **FR-01.3** | يتيح النظام للمستخدم المسجل تغيير كلمة مروره الحالية بعد التحقق من كلمة المرور القديمة. |
| **FR-01.4** | يقتصر إنشاء وتعديل وتعطيل حسابات المستخدمين وتعيين الأدوار على **مدير النظام (Admin)** فقط. |
| **FR-01.5** | تمنع واجهة `Angular` (`AuthGuard` و`RoleGuard`) والخادم (`[Authorize(Roles=...)]`) أي وصول غير مصرح به. |
| **FR-01.6** | يصدر النظام رمز وصول (JWT) صلاحيته 15 دقيقة ورمز تجديد (Refresh Token) صلاحيته 7 أيام يُخزَّن مجزأً ويُلغى عند تسجيل الخروج أو تعطيل الحساب. |

**معايير القبول (Acceptance Criteria):** إدخال بيانات خاطئة يُرجع `401 Unauthorized`، ومحاولات الوصول لمسار خارج صلاحيات الدور تُرجع `403 Forbidden`.

## FR-02: إدارة الأطباء وجداول الدوام وكتالوج الخدمات (Doctors, Schedules& Services)

الأولوية: عالية (Must) | الأدوار المخولة: Admin (إدارة)، Receptionist وDoctor (قراءة)

| **المعرف** | **الوصف التفصيلي للمتطلب** |
|---|---|
| **FR-02.1** | يتيح النظام للمدير إضافة وتعديل الطبيب: الاسم (عربي/إنجليزي)، التخصص من جدول Specialties، رقم الترخيص (UNIQUE)، رسوم الكشف، ورقم الهاتف. |
| **FR-02.2** | يتيح النظام ضبط جدول الدوام الأسبوعي لكل طبيب (`DoctorSchedules`): يوم الأسبوع، وقت البدء والانتهاء، ومدة الموعد الافتراضية (`15/20/30` دقيقة). |
| **FR-02.3** | يتيح النظام إدارة كتالوج الخدمات العلاجية (`Services`): رمز الخدمة (`Code`)، الاسم عربي/إنجليزي، التصنيف، السعر الافتراضي، المدة التقديرية، والتفعيل. |
| **FR-02.4** | يُمنع حذف أي طبيب أو خدمة مرتبطة بسجلات تاريخية؛ يُستعاض عن الحذف بالتعطيل (`IsActive = 0`) لحماية الفواتير القديمة. |
| **FR-02.5** | (Should) تسجيل إجازات الأطباء (DoctorLeaves)، ويُمنع الحجز خلالها. وعند تسجيل إجازة تتعارض مع مواعيد قائمة تُعرض هذه المواعيد لإعادة جدولتها. |

**معايير القبول (Acceptance Criteria):** إضافة طبيب برقم ترخيص مكرر تُرجع 409 Conflict، وحذف خدمة مستخدمة غير ممكن بل تُعطَّل ولا تظهر في الزيارات الجديدة.

## FR-03: إدارة ملفات المرضى والتاريخ الطبي (Patient Management)

الأولوية: حرجة (Must) | الأدوار المخولة: Receptionist وAdmin (إدارة)، Doctor (عرض وتحديث التاريخ الطبي)

| **المعرف** | **الوصف التفصيلي للمتطلب** |
|---|---|
| **FR-03.1** | تسجيل مريض جديد بالبيانات: الاسم الكامل، رقم الهوية (اختياري للأطفال والأجانب، وفريد عند إدخاله)، رقم الهاتف، تاريخ الميلاد، الجنس، والعنوان. |
| **FR-03.2** | تسجيل وتحديث التاريخ الطبي باختيار الأمراض المزمنة والحساسيات من كتالوج MedicalConditions وربطها بالمريض عبر PatientConditions، مع تنبيه نصي للطبيب. |
| **FR-03.3** | بحث فوري وسريع عن المرضى بالاسم، رقم الهاتف، أو رقم الهوية مع دعم الفهرس `IX_Patients_Phone`. |
| **FR-03.4** | عرض ملف المريض في شاشة موحدة تضم: البيانات والتنبيهات، سجل المواعيد، الزيارات ومخطط الأسنان التراكمي، صور الأشعة، وكشف الفواتير. |

**معايير القبول (Acceptance Criteria):** رقم هوية مكرر يُرجع 409 Conflict، ويمكن تسجيل أكثر من مريض بلا رقم هوية، وتظهر الحساسيات كتنبيه بارز أعلى ملف المريض.

## FR-04: إدارة المواعيد ومنع التعارض التلقائي (Appointment Scheduling)

الأولوية: حرجة (Must) | الأدوار المخولة: Receptionist وAdmin (إدارة)، Doctor (عرض مواعيده وبدء الكشف)

| **المعرف** | **الوصف التفصيلي للمتطلب** |
|---|---|
| **FR-04.1** | حجز موعد بتحديد المريض، الطبيب، التاريخ، وقت البداية (`StartTime`)، وقت النهاية (`EndTime`)، والملاحظات. |
| **FR-04.2** | التحقق عبر sp_BookAppointment من وقوع الوقت ضمن دوام الطبيب وخارج إجازاته، وعدم وجود موعد متداخل للطبيب أو للمريض نفسه حالته ليست Cancelled أو NoShow. يُنفَّذ الفحص والإدراج داخل Transaction بمستوى عزل SERIALIZABLE مع UPDLOCK وHOLDLOCK لمنع الحجز المزدوج المتزامن، ويطبَّق الفحص نفسه عند تعديل الموعد. |
| **FR-04.3** | عرض جدول المواعيد اليومي والأسبوعي مع الفلترة حسب الطبيب والحالة والتاريخ بالاعتماد على `vw_TodayAppointments`. |
| **FR-04.4** | إدارة دورة حياة الموعد عبر الحالات: `Scheduled`، `CheckedIn`، `InProgress`، `Completed`، `Cancelled`، و`NoShow`. |
| **FR-04.5** | عرض تنبيهات داخل الواجهة للمواعيد القادمة خلال اليوم والمرضى المنتظرين (`CheckedIn`). |
| **FR-04.6** | (Should) تسجيل المريض القادم دون موعد (Walk-in): يُنشأ له موعد في أقرب وقت متاح بحالة CheckedIn مباشرة مع IsWalkIn = 1. |

**معايير القبول (Acceptance Criteria):** عند إرسال طلبي حجز متزامنين للوقت نفسه ينجح واحد فقط ويُرجع الآخر 409 Conflict، والحجز خارج الدوام أو أثناء الإجازة مرفوض.

*[رسم توضيحي موجود في ملف Word الأصلي]*

**الشكل (3): مخطط التسلسل لحجز الموعد ومنع التعارض (Appointment Booking Sequence)**

*[رسم توضيحي موجود في ملف Word الأصلي]*

**الشكل (4): مخطط حالات دورة حياة الموعد (Appointment State Machine)**

## FR-05: الزيارات الطبية ومخطط الأسنان التفاعلي (Clinical Visits& FDI Tooth Chart)

الأولوية: حرجة (Must) | الأدوار المخولة: Doctor (إدارة)، Receptionist وAdmin (عرض)

| **المعرف** | **الوصف التفصيلي للمتطلب** |
|---|---|
| **FR-05.1** | فتح زيارة طبية (`Visit`) انطلاقاً من موعد حالته `CheckedIn` أو `InProgress` (علاقة `1:1` بين الموعد والزيارة). |
| **FR-05.2** | عرض **مخطط الأسنان التفاعلي (FDI Odontogram)** للأسنان الدائمة (`11–48`) مع خيار التبديل للأسنان اللبنية (`51–85`). |
| **FR-05.3** | إضافة خدمة أو أكثر من الكتالوج وربطها برقم السن (`ToothNumber` اختياري للإجراءات العامة)، الكمية، السعر الفعلي، والملاحظات. |
| **FR-05.4** | توثيق التشخيص الرئيسي (`Diagnosis`) والملاحظات السريرية وخطة المتابعة (`DoctorNotes`). |
| **FR-05.5** | حفظ الزيارة والعلاجات وتحديث الموعد إلى Completed وإنشاء الفاتورة (رسوم الكشف + بنود العلاج) ذرياً داخل SQL Transaction عبر sp_CreateVisitWithInvoice. |
| **FR-05.6** | (Should) تسجيل الحالة الحالية لكل سن (سليم، مسوس، محشو، تاج، علاج عصب، مفقود، زرعة) في PatientTeeth، وتحديد أسطح السن المعالجة. |
| **FR-05.7** | يستطيع الطبيب تعديل التشخيص والملاحظات لزياراته فقط. بنود العلاج لا تُعدَّل بعد إصدار الفاتورة، وأي علاج إضافي يُسجَّل في زيارة جديدة. |

**معايير القبول (Acceptance Criteria):** فشل أي خطوة في حفظ الزيارة يلغي العملية كاملة (Rollback)، ورقم سن غير صالح مثل 19 أو 56 مرفوض.

## FR-06: إدارة صور الأشعة والمرفقات الطبية (X-Ray& Attachments)

الأولوية: عالية (Should) | الأدوار المخولة: Doctor وReceptionist (رفع وعرض)، Admin (رفع وعرض وحذف)

| **المعرف** | **الوصف التفصيلي للمتطلب** |
|---|---|
| **FR-06.1** | رفع صور الأشعة (`JPEG`, `PNG`) أو تقارير الأشعة (`PDF`) وربطها بالمريض (واختيارياً بزيارة محددة). |
| **FR-06.2** | التحقق من نوع الملف الحقيقي (`MIME Type` / توقيع الملف) وحجمه الأقصى (لا يتجاوز `10 MB` للملف الواحد). |
| **FR-06.3** | حفظ الملفات بأسماء فريدة (`GUID`) خارج المجلد العام، وتسجيل البيانات الوصفية في جدول `MedicalAttachments`. |
| **FR-06.4** | معاينة صور الأشعة مع ميزة التكبير/التصغير (`Zoom`) داخل المتصفح وتحميلها عبر مسار محمي بـ `JWT`. |
| **FR-06.5** | عرض قائمة مرفقات المريض، وحذف المرفق حذفاً منطقياً (IsDeleted = 1) من قبل المدير فقط. |

**معايير القبول (Acceptance Criteria):** ملف تنفيذي بامتداد مزيف أو أكبر من 10 MB يُرفض، ورابط الملف دون JWT يُرجع 401 Unauthorized.

## FR-07: الفوترة، الدفع الجزئي/الأقساط، وتصدير PDF(Billing& Installments)

الأولوية: حرجة (Must) | الأدوار المخولة: Admin (كامل)، Receptionist (دفعات)، Doctor (عرض فواتير زياراته)

| **المعرف** | **الوصف التفصيلي للمتطلب** |
|---|---|
| **FR-07.1** | إنشاء الفاتورة تلقائياً: TotalAmount = رسوم الكشف + مجموع (Quantity × UnitPrice) لبنود VisitTreatments. يمنح الاستقبال خصماً حتى 10%، وما زاد من صلاحية المدير. ولا يجوز أن يجعل الخصمُ الصافيَ أقل من المدفوع. |
| **FR-07.2** | حساب الصافي (`NetAmount = TotalAmount - Discount`) ومنع أن يتجاوز الخصم إجمالي الفاتورة. |
| **FR-07.3** | دعم الدفع الكامل أو الجزئي على دفعات/أقساط عبر جدول `Payments` بوسائل الدفع: `Cash`، `Card`، و`BankTransfer`. |
| **FR-07.4** | منع تسجيل أي دفعة تتجاوز المبلغ المتبقي (RemainingAmount = NetAmount - PaidAmount) على مستوى الـ API وعبر قيد CHECK على Invoices. |
| **FR-07.5** | تحديث PaidAmount وحالة الفاتورة (Unpaid / PartiallyPaid / Paid) تلقائياً عبر SQL Trigger عند إضافة دفعة أو إلغائها. لا تُحذف الدفعات، بل يلغيها المدير بتعيين IsVoided = 1 مع تسجيل السبب. |
| **FR-07.6** | تصدير وطباعة الفاتورة التفصيلية (A4) وإيصال الدفع (A4 أو قالب حراري 80mm) بصيغة PDF باللغتين العربية والإنجليزية. |

**معايير القبول (Acceptance Criteria):** دفعة أكبر من المتبقي مرفوضة، وإلغاء دفعة يعيد حساب المدفوع والحالة، وخصم الاستقبال فوق 10% يُرجع 403 Forbidden.

*[رسم توضيحي موجود في ملف Word الأصلي]*

**الشكل (5): مخطط التسلسل للزيارة الطبية ومخطط الأسنان والفوترة والأقساط**

## FR-08: التقارير ولوحة التحكم وسجل التدقيق (Reports, Dashboard& Audit Log)

الأولوية: عالية (Should) | الأدوار المخولة: Admin، Receptionist، Doctor (حسب مصفوفة الصلاحيات)

| **المعرف** | **الوصف التفصيلي للمتطلب** |
|---|---|
| **FR-08.1** | عرض مؤشرات لوحة التحكم الفورية (`KPIs`): مواعيد اليوم، إجمالي المرضى، الإيرادات اليومية/الشهرية، والمستحقات غير المدفوعة. |
| **FR-08.2** | تقارير تحليلية مبنية على `Views` وإجراءات مخزنة: الإيرادات بين تاريخين، أداء الأطباء، وأكثر العلاجات طلباً. |
| **FR-08.3** | تصدير كافة التقارير المالية والطبية بصيغة `PDF` باللغة المختارة. |
| **FR-08.4** | تسجيل تلقائي عبر SQL Triggers لعمليات الإضافة والتعديل والحذف على الجداول الحساسة (Patients, Appointments, Invoices, Payments) في AuditLogs مع القيم قبل وبعد، ويمرر الـ API هوية المستخدم عبر SESSION_CONTEXT، مع واجهة عرض وبحث للمدير. |

**معايير القبول (Acceptance Criteria):** تطابق أرقام التقرير مجموع الدفعات غير الملغاة للفترة نفسها، ويظهر كل تعديل على الجداول الحساسة في AuditLogs.

## FR-09: التدويل وتعدد اللغات (Localization& RTL/LTR)

الأولوية: عالية (Must) | الأدوار المخولة: جميع المستخدمين

| **المعرف** | **الوصف التفصيلي للمتطلب** |
|---|---|
| **FR-09.1** | زر تبديل فوري في `Angular` بين العربية (`ar` / `RTL`) والإنجليزية (`en` / `LTR`) مع حفظ اللغة المختارة. |
| **FR-09.2** | ترجمة كافة القوائم، العناوين، رسائل التحقق والأخطاء، التنبيهات، وقوالب الـ `PDF`. |
| **FR-09.3** | تخزين أسماء المستخدمين والخدمات والتخصصات والحالات الطبية باللغتين (Ar / En) لتعرض باللغة النشطة تلقائياً. |

**معايير القبول (Acceptance Criteria):** تبديل اللغة يغيّر النصوص والاتجاه دون إعادة تسجيل الدخول، ويظهر النص العربي في PDF متصلاً وبالاتجاه الصحيح.

# 4. متطلبات الواجهات الخارجية (External Interface Requirements)

## 4.1واجهات المستخدم (User Interfaces - Angular)

- تصميم متجاوب (`Responsive Design`) يعمل بكفاءة على سطح المكتب (`>= 1280px`)، التابلت (`768–1024px`)، والهاتف (`>= 360px`).
- قائمة جانبية ديناميكية تعرض فقط الشاشات المسموح بها حسب دور المستخدم (`Admin / Receptionist / Doctor`).
- مخطط أسنان تفاعلي بصري (`SVG FDI Chart`) يلوّن الأسنان المعالجة ويعرض ملخص إجراءاتها عند التمرير أو النقر.

## 4.2واجهات البرمجة والتكامل (API Contract— Angular& ASP.NET Core)

يتبادل الجانبان البيانات بصيغة `JSON` وفق عقد `RESTful` موثق عبر **Swagger / OpenAPI**:

| **المجموعة** | **مسارات الـ** **APIالمعتمدة** | **الوظيفة الأساسية** | **الأدوار المخولة** |
|---|---|---|---|
| **Auth** | `POST /api/auth/login` `POST /api/auth/refresh` `POST /api/auth/logout` `POST /api/auth/change-password` | تسجيل الدخول والخروج وتجديد الرمز وتغيير كلمة المرور | الجميع |
| **Users** | `GET/POST /api/users` `PUT /api/users/{id}` `PATCH /api/users/{id}/status` | إدارة الحسابات والأدوار والتفعيل | Admin |
| **Doctors** | `GET/POST /api/doctors` `PUT /api/doctors/{id}` `PUT /api/doctors/{id}/schedules` `GET/POST /api/doctors/{id}/leaves` `GET /api/specialties` | الأطباء والدوام والإجازات والتخصصات | Admin (إدارة) الجميع (قراءة) |
| **Services** | `GET/POST /api/services` `PUT /api/services/{id}` | كتالوج الخدمات والأسعار والتعطيل | Admin (إدارة) الجميع (قراءة) |
| **Patients** | `GET/POST /api/patients` `GET/PUT /api/patients/{id}` `PUT /api/patients/{id}/conditions` `GET /api/patients/{id}/history` `GET /api/medical-conditions` | المرضى والبحث والتاريخ الطبي | Rec, Admin Doc (عرض وتاريخ طبي) |
| **Appointments** | `GET/POST /api/appointments` `PUT /api/appointments/{id}` `PATCH /api/appointments/{id}/status` | الحجز والتعديل (sp_BookAppointment) وتحديث الحالة | Rec, Admin Doc (مواعيده) |
| **Visits & Chart** | `POST /api/visits` `GET/PUT /api/visits/{id}` `GET /api/patients/{id}/odontogram` `PUT /api/patients/{id}/teeth/{no}` | الزيارة ومخطط الأسنان وإنشاء الفاتورة | Doc (إنشاء وتعديل) Admin, Rec (عرض) |
| **Attachments** | `GET/POST /api/patients/{id}/attachments` `GET /api/attachments/{id}/file` `DELETE /api/attachments/{id}` | رفع وعرض وتحميل وحذف المرفقات | Doc, Rec, Admin الحذف: Admin |
| **Billing & PDF** | `GET /api/invoices` `GET /api/invoices/{id}` `PATCH /api/invoices/{id}/discount` `POST /api/invoices/{id}/payments` `PATCH /api/payments/{id}/void` `GET /api/invoices/{id}/pdf` `GET /api/payments/{id}/receipt` | الفواتير والخصم والدفعات والإلغاء وPDF | Rec, Admin Doc (عرض فواتيره) الإلغاء: Admin |
| **Reports & Audit** | `GET /api/reports/dashboard` `GET /api/reports/revenue` `GET /api/reports/doctor-performance` `GET /api/reports/top-services` `GET /api/reports/{type}/pdf` `GET /api/audit-logs` | المؤشرات والتقارير وسجل التدقيق | Admin (الكل) Doc, Rec (محدود) التدقيق: Admin |

## 4.3واجهات الأجهزة والملفات (Hardware& File Interfaces)

- دعم تنزيل وطباعة الفواتير والتقارير بصيغة PDF على مقاس A4، مع قالب إيصال مستقل بعرض 80mm للطابعات الحرارية.
- دعم استيراد ورفع صور الأشعة الطبية (`JPG / PNG / PDF`) من جهاز الحاسوب أو وحدة الأشعة في العيادة.

# 5. متطلبات قاعدة البيانات (Database& SQL Requirements)

## 5.1مخطط الكيانات والعلاقات (Entity-Relationship Diagram - 3NF)

صُممت قاعدة البيانات على Microsoft SQL Server بحيث تتكون من 18 جدولاً مطبعاً حتى الصيغة الطبيعية الثالثة (3NF)، مع استثناء مقصود وموثق في القسم 5.2.

*[رسم توضيحي موجود في ملف Word الأصلي]*

**الشكل (6): مخطط الكيانات والعلاقات لقاعدة البيانات (ERD—** **3NF)**

## 5.2قواعد التطبيع والقيود (Normalization& SQL Constraints)

- التطبيع (3NF): فصل Users عن Doctors وSpecialties وDoctorSchedules، وفصل Invoices عن Payments، وحل العلاقة M:N بين المرضى والحالات الطبية عبر PatientConditions، وبين الزيارات والخدمات عبر VisitTreatments مع تثبيت UnitPrice وقت العلاج.
- قيود التفرد (UNIQUE): Users(Email)، Doctors(UserId, LicenseNumber)، Specialties(NameAr, NameEn)، Services(Code)، Visits(AppointmentId)، Invoices(VisitId). وPatients(NationalId) عبر فهرس فريد مُرشَّح: `CREATE UNIQUE INDEX UX_Patients_NationalId ON Patients(NationalId) WHERE NationalId IS NOT NULL`
- قيود التحقق (CHECK): الأسعار >= 0؛ الكمية ومبلغ الدفعة > 0؛ Discount <= TotalAmount؛ PaidAmount <= TotalAmount - Discount؛ EndTime > StartTime؛ وحصر قيم Status ضمن القيم المعتمدة.
- قيد رقم السن (FDI): `ToothNumber IS NULL OR (ToothNumber/10 BETWEEN 1 AND 4 AND ToothNumber%10 BETWEEN 1 AND 8) OR (ToothNumber/10 BETWEEN 5 AND 8 AND ToothNumber%10 BETWEEN 1 AND 5)`
- Denormalization مقصود: PaidAmount وStatus في Invoices قيم مشتقة من Payments، خُزِّنت لتسريع التقارير والبحث، ويضمن اتساقها المحفز trg_Payments_UpdateInvoice. أما ConsultationFee وUnitPrice فهي قيم تاريخية مثبتة وقت الزيارة.

## 5.3الكائنات البرمجية الإلزامية في SQL Server

| **النوع** | **الاسم البرمجي** | **الوظيفة والمتطلب المرتبط** |
|---|---|---|
| `Stored Procedure` | `sp_BookAppointment` | التحقق من الدوام والإجازات + منع تعارض الطبيب والمريض بعزل SERIALIZABLE + إدراج أو تعديل الموعد (FR-04.2). |
| `Stored Procedure` | `sp_CreateVisitWithInvoice` | حفظ الزيارة + بنود العلاج + تحديث الموعد لـ `Completed` + إنشاء الفاتورة داخل `TRANSACTION` (`FR-05.5`). |
| `Stored Procedure` | `sp_GetRevenueReport` | تجميع الإيرادات والدفعات غير الملغاة والمتبقي بين تاريخين حسب الطبيب أو اليوم (FR-08.2). |
| `Trigger` | `trg_Payments_UpdateInvoice` | AFTER INSERT/UPDATE على Payments: إعادة حساب PaidAmount من الدفعات غير الملغاة (IsVoided = 0) وتحديث الحالة (FR-07.5). |
| `Trigger` | `trg_Appointments_Audit` | `AFTER INSERT/UPDATE/DELETE` على `Appointments`: تسجيل الحدث في `AuditLogs` (`FR-08.4`). |
| `Trigger` | `trg_Invoices_Audit` | AFTER INSERT/UPDATE/DELETE على Invoices: توثيق الإنشاء وتعديل الخصومات والحالات في AuditLogs (FR-08.4). |
| Trigger | trg_Patients_Audit | AFTER INSERT/UPDATE/DELETE على Patients: تسجيل التغييرات في AuditLogs (FR-08.4). |
| Trigger | trg_Payments_Audit | AFTER INSERT/UPDATE/DELETE على Payments: توثيق تسجيل الدفعات وإلغائها (FR-08.4). |
| `View` | `vw_TodayAppointments` | دمج المواعيد مع بيانات المرضى والأطباء لعرض جدول اليوم بسرعة (`FR-04.3`). |
| `View` | `vw_DoctorPerformance` | تجميع عدد الزيارات المكتملة وإجمالي الإيرادات لكل طبيب (`FR-08.2`). |
| `View` | `vw_TopServices` | ترتيب الخدمات العلاجية الأكثر تنفيذاً وإيراداتها (`FR-08.2`). |
| `Index` | `IX_Patients_Phone`, `IX_Appointments_DocDate` | فهارس غير عنقودية لتسريع البحث برقم الهاتف وجدول مواعيد الطبيب (`NFR-01`). |
| Index | UX_Patients_NationalId | فهرس فريد مُرشَّح يسمح بتعدد القيم الفارغة (FR-03.1). |

## 5.4قاموس البيانات (Data Dictionary)

الرموز: PK مفتاح أساسي، FK مفتاح أجنبي. جميع التواريخ والأوقات من نوع DATETIME2 تُخزَّن بتوقيت UTC، أما تاريخ الموعد ووقته فبالتوقيت المحلي للعيادة.

### 5.4.1 Users— حسابات الدخول

| **العمود** | **النوع** | **القيود** | **الوصف** |
|---|---|---|---|
| UserId | INT IDENTITY | PK | المعرف |
| FullNameAr | NVARCHAR(150) | NOT NULL | الاسم بالعربية |
| FullNameEn | NVARCHAR(150) | NOT NULL | الاسم بالإنجليزية |
| Email | NVARCHAR(256) | NOT NULL, UNIQUE | بريد الدخول |
| PasswordHash | NVARCHAR(256) | NOT NULL | تجزئة كلمة المرور |
| Role | NVARCHAR(20) | NOT NULL, CHECK (Admin, Receptionist, Doctor) | الدور |
| IsActive | BIT | NOT NULL, DEFAULT 1 | حالة الحساب |
| FailedLoginCount | TINYINT | NOT NULL, DEFAULT 0 | محاولات الدخول الفاشلة |
| LockoutEndAt | DATETIME2 | NULL | نهاية القفل المؤقت |

### 5.4.2 RefreshTokens— رموز تجديد الجلسة

| **العمود** | **النوع** | **القيود** | **الوصف** |
|---|---|---|---|
| TokenId | INT IDENTITY | PK | المعرف |
| UserId | INT | NOT NULL, FK → Users | صاحب الرمز |
| TokenHash | NVARCHAR(256) | NOT NULL, UNIQUE | تجزئة الرمز |
| ExpiresAt | DATETIME2 | NOT NULL | تاريخ الانتهاء |
| RevokedAt | DATETIME2 | NULL | تاريخ الإلغاء |

### 5.4.3 Specialties— التخصصات

| **العمود** | **النوع** | **القيود** | **الوصف** |
|---|---|---|---|
| SpecialtyId | INT IDENTITY | PK | المعرف |
| NameAr | NVARCHAR(100) | NOT NULL, UNIQUE | الاسم بالعربية |
| NameEn | NVARCHAR(100) | NOT NULL, UNIQUE | الاسم بالإنجليزية |

### 5.4.4 Doctors— بيانات الأطباء

| **العمود** | **النوع** | **القيود** | **الوصف** |
|---|---|---|---|
| DoctorId | INT IDENTITY | PK | المعرف |
| UserId | INT | NOT NULL, FK → Users, UNIQUE | حساب الطبيب |
| SpecialtyId | INT | NOT NULL, FK → Specialties | التخصص |
| LicenseNumber | NVARCHAR(50) | NOT NULL, UNIQUE | رقم الترخيص |
| Phone | NVARCHAR(20) | NOT NULL | الهاتف |
| ConsultationFee | DECIMAL(10,2) | NOT NULL, CHECK >= 0 | رسوم الكشف |

### 5.4.5 DoctorSchedules— الدوام الأسبوعي

| **العمود** | **النوع** | **القيود** | **الوصف** |
|---|---|---|---|
| ScheduleId | INT IDENTITY | PK | المعرف |
| DoctorId | INT | NOT NULL, FK → Doctors | الطبيب |
| DayOfWeek | TINYINT | NOT NULL, CHECK 0–6 | يوم الأسبوع (0 = الأحد) |
| StartTime | TIME(0) | NOT NULL | بداية الدوام |
| EndTime | TIME(0) | NOT NULL, CHECK > StartTime | نهاية الدوام |
| SlotMinutes | TINYINT | NOT NULL, CHECK IN (15,20,30) | مدة الموعد |

### 5.4.6 DoctorLeaves— إجازات الأطباء

| **العمود** | **النوع** | **القيود** | **الوصف** |
|---|---|---|---|
| LeaveId | INT IDENTITY | PK | المعرف |
| DoctorId | INT | NOT NULL, FK → Doctors | الطبيب |
| StartDate | DATE | NOT NULL | من تاريخ |
| EndDate | DATE | NOT NULL, CHECK >= StartDate | إلى تاريخ |
| Reason | NVARCHAR(200) | NULL | السبب |

### 5.4.7 Patients— ملفات المرضى

| **العمود** | **النوع** | **القيود** | **الوصف** |
|---|---|---|---|
| PatientId | INT IDENTITY | PK | المعرف |
| FullName | NVARCHAR(150) | NOT NULL | الاسم الكامل |
| NationalId | NVARCHAR(30) | NULL, Filtered UNIQUE | رقم الهوية |
| Phone | NVARCHAR(20) | NOT NULL, INDEX | الهاتف |
| DateOfBirth | DATE | NOT NULL | تاريخ الميلاد |
| Gender | CHAR(1) | NOT NULL, CHECK (M, F) | الجنس |
| Address | NVARCHAR(250) | NULL | العنوان |
| DoctorAlert | NVARCHAR(500) | NULL | تنبيه حر للطبيب |

### 5.4.8 MedicalConditions— كتالوج الأمراض والحساسيات

| **العمود** | **النوع** | **القيود** | **الوصف** |
|---|---|---|---|
| ConditionId | INT IDENTITY | PK | المعرف |
| ConditionType | NVARCHAR(20) | NOT NULL, CHECK (Chronic, Allergy) | النوع |
| NameAr | NVARCHAR(100) | NOT NULL | الاسم بالعربية |
| NameEn | NVARCHAR(100) | NOT NULL, UNIQUE | الاسم بالإنجليزية |

### 5.4.9 PatientConditions— التاريخ الطبي للمريض

| **العمود** | **النوع** | **القيود** | **الوصف** |
|---|---|---|---|
| PatientId | INT | PK, FK → Patients | المريض |
| ConditionId | INT | PK, FK → MedicalConditions | الحالة |
| Notes | NVARCHAR(250) | NULL | ملاحظات |

### 5.4.10 Services— كتالوج الخدمات

| **العمود** | **النوع** | **القيود** | **الوصف** |
|---|---|---|---|
| ServiceId | INT IDENTITY | PK | المعرف |
| Code | NVARCHAR(20) | NOT NULL, UNIQUE | رمز الخدمة |
| NameAr | NVARCHAR(150) | NOT NULL | الاسم بالعربية |
| NameEn | NVARCHAR(150) | NOT NULL | الاسم بالإنجليزية |
| Category | NVARCHAR(50) | NOT NULL | التصنيف |
| DefaultPrice | DECIMAL(10,2) | NOT NULL, CHECK >= 0 | السعر الافتراضي |
| DurationMinutes | SMALLINT | NOT NULL, CHECK > 0 | المدة التقديرية |
| IsActive | BIT | NOT NULL, DEFAULT 1 | التفعيل |

### 5.4.11 Appointments— المواعيد

| **العمود** | **النوع** | **القيود** | **الوصف** |
|---|---|---|---|
| AppointmentId | INT IDENTITY | PK | المعرف |
| PatientId | INT | NOT NULL, FK → Patients | المريض |
| DoctorId | INT | NOT NULL, FK → Doctors | الطبيب |
| AppointmentDate | DATE | NOT NULL | التاريخ |
| StartTime | TIME(0) | NOT NULL | البداية |
| EndTime | TIME(0) | NOT NULL, CHECK > StartTime | النهاية |
| Status | NVARCHAR(20) | NOT NULL, CHECK (حالات FR-04.4) | الحالة |
| IsWalkIn | BIT | NOT NULL, DEFAULT 0 | حضور بدون موعد |
| Notes | NVARCHAR(500) | NULL | ملاحظات |
| CreatedByUserId | INT | NOT NULL, FK → Users | منشئ الحجز |

### 5.4.12 Visits— الزيارات الطبية

| **العمود** | **النوع** | **القيود** | **الوصف** |
|---|---|---|---|
| VisitId | INT IDENTITY | PK | المعرف |
| AppointmentId | INT | NOT NULL, FK → Appointments, UNIQUE | الموعد |
| Diagnosis | NVARCHAR(1000) | NOT NULL | التشخيص |
| DoctorNotes | NVARCHAR(2000) | NULL | ملاحظات وخطة المتابعة |
| VisitDate | DATETIME2 | NOT NULL, DEFAULT SYSUTCDATETIME() | وقت الزيارة |

### 5.4.13 VisitTreatments— بنود العلاج

| **العمود** | **النوع** | **القيود** | **الوصف** |
|---|---|---|---|
| VisitTreatmentId | INT IDENTITY | PK | المعرف |
| VisitId | INT | NOT NULL, FK → Visits | الزيارة |
| ServiceId | INT | NOT NULL, FK → Services | الخدمة |
| ToothNumber | TINYINT | NULL, CHECK FDI | رقم السن |
| Surface | NVARCHAR(5) | NULL | أسطح السن (M,O,D,B,L) |
| Quantity | SMALLINT | NOT NULL, CHECK > 0 | الكمية |
| UnitPrice | DECIMAL(10,2) | NOT NULL, CHECK >= 0 | السعر وقت العلاج |
| Notes | NVARCHAR(500) | NULL | ملاحظات |

### 5.4.14 PatientTeeth— الحالة الحالية للأسنان

| **العمود** | **النوع** | **القيود** | **الوصف** |
|---|---|---|---|
| PatientId | INT | PK, FK → Patients | المريض |
| ToothNumber | TINYINT | PK, CHECK FDI | رقم السن |
| ToothStatus | NVARCHAR(20) | NOT NULL, CHECK (Healthy, Decayed, Filled, Crown, RootCanal, Missing, Implant) | حالة السن |
| UpdatedAt | DATETIME2 | NOT NULL | آخر تحديث |

### 5.4.15 Invoices— الفواتير

| **العمود** | **النوع** | **القيود** | **الوصف** |
|---|---|---|---|
| InvoiceId | INT IDENTITY | PK | المعرف |
| VisitId | INT | NOT NULL, FK → Visits, UNIQUE | الزيارة |
| ConsultationFee | DECIMAL(10,2) | NOT NULL, CHECK >= 0 | رسوم الكشف وقت الزيارة |
| TotalAmount | DECIMAL(10,2) | NOT NULL, CHECK >= 0 | الكشف + بنود العلاج |
| Discount | DECIMAL(10,2) | NOT NULL, DEFAULT 0, CHECK 0..TotalAmount | الخصم |
| NetAmount | AS (TotalAmount - Discount) PERSISTED | Computed | الصافي |
| PaidAmount | DECIMAL(10,2) | NOT NULL, DEFAULT 0, CHECK 0..(TotalAmount - Discount) | المدفوع (مشتق يحدّثه Trigger) |
| Status | NVARCHAR(20) | NOT NULL, CHECK (Unpaid, PartiallyPaid, Paid) | الحالة (مشتقة يحدّثها Trigger) |
| CreatedAt | DATETIME2 | NOT NULL | تاريخ الإصدار |

### 5.4.16 Payments— الدفعات

| **العمود** | **النوع** | **القيود** | **الوصف** |
|---|---|---|---|
| PaymentId | INT IDENTITY | PK | المعرف |
| InvoiceId | INT | NOT NULL, FK → Invoices | الفاتورة |
| Amount | DECIMAL(10,2) | NOT NULL, CHECK > 0 | المبلغ |
| PaymentMethod | NVARCHAR(20) | NOT NULL, CHECK (Cash, Card, BankTransfer) | وسيلة الدفع |
| ReceivedByUserId | INT | NOT NULL, FK → Users | المستلم |
| PaymentDate | DATETIME2 | NOT NULL | تاريخ الدفع |
| IsVoided | BIT | NOT NULL, DEFAULT 0 | ملغاة |
| VoidedByUserId | INT | NULL, FK → Users | من ألغاها |
| VoidedAt | DATETIME2 | NULL | وقت الإلغاء |
| VoidReason | NVARCHAR(250) | NULL | سبب الإلغاء |

### 5.4.17 MedicalAttachments— الأشعة والمرفقات

| **العمود** | **النوع** | **القيود** | **الوصف** |
|---|---|---|---|
| AttachmentId | INT IDENTITY | PK | المعرف |
| PatientId | INT | NOT NULL, FK → Patients | المريض |
| VisitId | INT | NULL, FK → Visits | الزيارة (اختياري) |
| Title | NVARCHAR(150) | NOT NULL | العنوان |
| StoredFileName | NVARCHAR(100) | NOT NULL, UNIQUE | اسم الملف (GUID) |
| ContentType | NVARCHAR(100) | NOT NULL | نوع الملف |
| SizeBytes | BIGINT | NOT NULL, CHECK 1..10485760 | الحجم |
| UploadedByUserId | INT | NOT NULL, FK → Users | الرافع |
| UploadedAt | DATETIME2 | NOT NULL | وقت الرفع |
| IsDeleted | BIT | NOT NULL, DEFAULT 0 | حذف منطقي |

### 5.4.18 AuditLogs— سجل التدقيق

| **العمود** | **النوع** | **القيود** | **الوصف** |
|---|---|---|---|
| LogId | BIGINT IDENTITY | PK | المعرف |
| TableName | NVARCHAR(128) | NOT NULL | الجدول |
| ActionType | NVARCHAR(10) | NOT NULL, CHECK (INSERT, UPDATE, DELETE) | العملية |
| RecordId | NVARCHAR(50) | NOT NULL | معرف السجل |
| OldValues | NVARCHAR(MAX) | NULL | القيم قبل (JSON) |
| NewValues | NVARCHAR(MAX) | NULL | القيم بعد (JSON) |
| PerformedByUserId | INT | NULL, FK → Users | المنفذ |
| ChangedAt | DATETIME2 | NOT NULL, DEFAULT SYSUTCDATETIME() | الوقت |

# 6. المتطلبات غير الوظيفية (Non-Functional Requirements)

| **المعرف** | **التصنيف** | **التوصيف ومؤشر القياس (Acceptance Metric)** |
|---|---|---|
| **NFR-01** | الأداء | يكون زمن استجابة استعلامات البحث بالمرضى وجدول المواعيد أقل من 500 ms لـ 95% من الطلبات (p95)، على 50,000 سجل مريض و50,000 موعد مع 20 مستخدماً متزامناً. |
| **NFR-02** | الأداء | دعم الترقيم من جهة الخادم (**Server-side Pagination**) في قوائم المرضى، الفواتير، وسجل التدقيق. |
| **NFR-03** | الأداء | زمن التحميل الأولي لتطبيق `Angular` لا يتجاوز `3 ثوانٍ` باستخدام `AOT` و`Lazy Loading`. |
| **NFR-04** | الأمان | تشفير كافة كلمات المرور أحادياً مع `Salt` (`BCrypt` أو `ASP.NET Identity PBKDF2`) وعدم إرجاعها في أي استجابة. |
| **NFR-05** | الأمان | تأمين المسارات المحمية بـ JWT عمره 15 دقيقة مع Refresh Token قابل للإلغاء، وفرض صلاحيات الأدوار (RBAC) على الخادم والواجهة. |
| **NFR-06** | الأمان | الحماية التامة من `SQL Injection` عبر `Parameterized Queries` و`Stored Procedures`، ومن `XSS` عبر تشفير العرض والتحقق. |
| **NFR-07** | الأمان | التحقق من امتداد ومحتوى ملفات الأشعة المرفوعة (`File Signature`) وحظر أي ملفات تنفيذية. |
| **NFR-08** | التدقيق | حماية AuditLogs بنمط الإضافة فقط (Append-Only): DENY UPDATE, DELETE على مستخدم التطبيق، ولا واجهة للتعديل أو الحذف. |
| **NFR-09** | الموثوقية | ضمان خصائص **ACID** عبر `SQL Transactions` في العمليات المركبة (الزيارة والفاتورة والدفعات). |
| **NFR-10** | النسخ الاحتياطي | نسخ احتياطي يومي لقاعدة البيانات ومجلد المرفقات يُحفظ خارج الخادم، بحيث RPO ≤ 24 ساعة وRTO ≤ 4 ساعات، مع تجربة استعادة قبل التسليم. |
| **NFR-11** | سهولة الاستخدام | تصميم متجاوب (`Responsive`) يلائم الحاسوب والتابلت والهاتف، مع إنجاز حجز الموعد في شاشة واحدة خلال أقل من `30 ثانية`. |
| **NFR-12** | التدويل | دعم كامل ومستمر للاتجاهين `RTL` و`LTR` في الواجهات والتنبيهات وملفات الـ `PDF`. |
| **NFR-13** | الصيانة | اتباع بنية طبقية نظيفة (`Controllers -> Services -> Data`) في `ASP.NET` وتقسيم معياري (`core/shared/features`) في `Angular`. |
| **NFR-14** | الاختبار | كتابة اختبارات وحدات (`xUnit`) لمنطق منع التعارض وحساب الفواتير + توثيق `Swagger` لاختبار كافة الـ Endpoints. |
| **NFR-15** | الموثوقية | معالجة الأخطاء مركزياً عبر Global Exception Middleware بصيغة ProblemDetails دون كشف تفاصيل داخلية. |
| **NFR-16** | الأمان | قفل الحساب 15 دقيقة بعد 5 محاولات دخول فاشلة، وإنهاء الجلسة بعد 30 دقيقة خمول. |
| **NFR-17** | الخصوصية | البيانات الطبية متاحة للمخولين فقط، وتُشفَّر أثناء النقل (HTTPS) وأقراص الخادم والنسخ الاحتياطية، ولا تُكتب في سجلات الأخطاء. |

# 7. مصفوفة تتبع المتطلبات (Requirements Traceability Matrix - RTM)

تربط هذه المصفوفة كل متطلب وظيفي بمكوناته في الواجهة الأمامية والخادم وقاعدة البيانات لضمان شمولية الاختبار والتسليم:

| **المتطلب** | **الميزة** | **الأدوار** | **مكون** **Angular** | **نقطة** **ASP.NET API** | **كائن** **SQL Server** |
|---|---|---|---|---|---|
| **FR-01** | المصادقة والصلاحيات | All | LoginComponent, UsersList, Guards | /api/auth/*, /api/users/* | Users, RefreshTokens |
| **FR-02** | الأطباء والخدمات والدوام | Admin | `DoctorsList`, `ServicesList` | /api/doctors/*, /api/services/*, /api/specialties | Doctors, Specialties, DoctorSchedules, DoctorLeaves, Services |
| **FR-03** | المرضى والتاريخ الطبي | Rec, Doc, Admin | `PatientsList`, `PatientProfile` | /api/patients/*, /api/medical-conditions | Patients, PatientConditions, MedicalConditions, IX_Patients_Phone, UX_Patients_NationalId |
| **FR-04** | المواعيد ومنع التعارض | Rec, Doc, Admin | `AppointmentsCalendar` | `/api/appointments/*` | `Appointments`, `sp_BookAppointment`, `vw_TodayAppointments` |
| **FR-05** | الزيارات ومخطط الأسنان | Doc (إنشاء) Admin, Rec (عرض) | `VisitWorkspace`, `ToothChart` | /api/visits/*, /api/patients/{id}/odontogram, /teeth | Visits, VisitTreatments, PatientTeeth, sp_CreateVisitWithInvoice |
| **FR-06** | صور الأشعة والمرفقات | Doc, Rec, Admin | `PatientAttachments` | /api/patients/{id}/attachments, /api/attachments/* | `MedicalAttachments` |
| **FR-07** | الفوترة والأقساط وPDF | Rec, Admin Doc (عرض) | `InvoicesList`, `PaymentModal` | /api/invoices/*, /api/payments/* | Invoices, Payments, trg_Payments_UpdateInvoice |
| **FR-08** | التقارير والتدقيق | Admin, Doc, Rec | `Dashboard`, `Reports`, `AuditLogs` | `/api/reports/*`, `/api/audit-logs` | vw_DoctorPerformance, vw_TopServices, sp_GetRevenueReport, AuditLogs, Audit Triggers |
| **FR-09** | تعدد اللغات RTL/LTR | All | `LanguageSwitcher` (`i18n`) | Header `Accept-Language` | حقول `NameAr / NameEn` |

# 8. ملخص تقسيم المسؤوليات التنفيذي للفريق

> **قاعدة التنسيق والانطلاق المشترك**
> • يعتمد الطرفان **نموذج قاعدة البيانات (الشكل 6)** و**عقد الـ** **API(القسم** **4.2)** كمرجع مشترك قبل بدء البرمجة.
> • يُفعّل مطور الخادم **Swagger** و**CORS** منذ اليوم الأول ليتمكن مطور `Angular` من ربط الشاشات فور جاهزية كل Endpoint.

| **مجال المسؤولية** | **مطور الواجهات الأمامية (أنت —** **Angular)** | **مطور الخلفية والبيانات (صديقك —** **ASP.NET&** **SQL)** |
|---|---|---|
| **البنية والتجهيز** | تهيئة Angular، دعم `RTL/LTR`، `JwtInterceptor`، و`Auth/Role Guards`. | تهيئة ASP.NET Core، تفعيل `JWT + RBAC + CORS + Swagger`. |
| **قاعدة البيانات** | مراجعة الحقول والتأكد من توافق النماذج (`Forms`) مع قيود الحقول. | كتابة وتنفيذ سكربت SQL الكامل (الجداول الـ 18 + Constraints + Indexes + SPs + Triggers + Views + Seed Data). |
| **الوحدات الأساسية** | شاشات الدخول، لوحة التحكم، المرضى، تقويم المواعيد، والإدارة. | Controllers & Services للمصادقة، الأطباء، الخدمات، المرضى، والمواعيد (`sp_BookAppointment`). |
| **العيادة والمالية** | مخطط الأسنان التفاعلي (`SVG FDI`)، عارض الأشعة، شاشة الفواتير والأقساط. | تنفيذ `sp_CreateVisitWithInvoice`، رفع الأشعة بأمان، وتوليد فواتير وتقارير `PDF`. |
| **الاختبار والتسليم** | توثيق اختبار الشاشات وسيناريوهات المستخدم (`Test Cases`). | كتابة اختبارات `xUnit` للخدمات الحرجة ومجموعة اختبارات `Swagger/Postman`. |
