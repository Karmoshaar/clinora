using DCMS.Application.DTOs.Patients;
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
            .Must(ids => ids!.Distinct().Count() == ids.Length)
            .WithMessage("لا يمكن تكرار الحالة الطبية.");

        When(x => x.ConditionIds is not null, () =>
        {
            RuleForEach(x => x.ConditionIds!)
                .GreaterThan(0)
                .WithMessage("معرف الحالة الطبية غير صالح.");
        });
    }
}