using DCMS.Application.DTOs.Patients;
using DCMS.Application.Validators.Common;
using FluentValidation;

namespace DCMS.Application.Validators.Patients;

public sealed class UpdatePatientConditionsDtoValidator
    : AbstractValidator<UpdatePatientConditionsDto>
{
    public UpdatePatientConditionsDtoValidator()
    {
        RuleFor(x => x.ConditionIds)
            .Cascade(CascadeMode.Stop)
            .NotNull()
            .WithMessage("قائمة الحالات الطبية مطلوبة.")
            .Must(PatientValidationRules.HasUniqueConditionIds)
            .WithMessage("لا يمكن تكرار الحالة الطبية.")
            .Must(PatientValidationRules.HasValidConditionIds)
            .WithMessage("معرفات الحالات الطبية غير صالحة.");
    }
}