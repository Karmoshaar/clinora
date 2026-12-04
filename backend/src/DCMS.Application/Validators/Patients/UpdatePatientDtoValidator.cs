using DCMS.Application.DTOs.Patients;
using DCMS.Application.Validators.Common;
using FluentValidation;

namespace DCMS.Application.Validators.Patients;

public sealed class UpdatePatientDtoValidator
    : AbstractValidator<UpdatePatientDto>
{
    public UpdatePatientDtoValidator()
    {
        RuleFor(x => x.FullName)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage("اسم المريض مطلوب.")
            .MaximumLength(150)
            .WithMessage("اسم المريض يجب ألا يتجاوز 150 حرفاً.");

        RuleFor(x => x.NationalId)
            .MaximumLength(30)
            .WithMessage("الرقم الوطني يجب ألا يتجاوز 30 حرفاً.");

        RuleFor(x => x.Phone)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage("رقم الهاتف مطلوب.")
            .MaximumLength(20)
            .WithMessage("رقم الهاتف يجب ألا يتجاوز 20 حرفاً.")
            .Matches(@"^\+?[0-9]{7,19}$")
            .WithMessage("صيغة رقم الهاتف غير صحيحة.");

        RuleFor(x => x.DateOfBirth)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage("تاريخ الميلاد مطلوب.")
            .Must(PatientValidationRules.IsValidDateOfBirth)
            .WithMessage(
                "يجب أن يكون تاريخ الميلاد ضمن آخر 120 سنة وألا يكون في المستقبل.");

        RuleFor(x => x.Gender)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage("الجنس مطلوب.")
            .Must(gender => gender == "M" || gender == "F")
            .WithMessage("قيمة الجنس يجب أن تكون M أو F.");

        RuleFor(x => x.Address)
            .MaximumLength(250)
            .WithMessage("العنوان يجب ألا يتجاوز 250 حرفاً.");

        // Validate conditions only when supplied

        When(x => x.HasConditionIds, () =>
        {
            RuleFor(x => x.ConditionIds)
                .Cascade(CascadeMode.Stop)
                .NotNull()
                .WithMessage("يرجى إرسال مصفوفة للحالات الطبية أو حذف الحقل من الطلب.")
                .Must(PatientValidationRules.HasUniqueConditionIds)
                .WithMessage("لا يمكن تكرار الحالة الطبية.")
                .Must(PatientValidationRules.HasValidConditionIds)
                .WithMessage("معرفات الحالات الطبية غير صالحة.");
        });
    }
}
