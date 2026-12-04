namespace DCMS.Application.Validators.Common;

public static class PatientValidationRules
{
    public const int MaximumAge = 120;

    public static bool IsValidDateOfBirth(DateOnly date)
    {
        var today =
            DateOnly.FromDateTime(DateTime.Today);

        var minimumDate =
            today.AddYears(-MaximumAge);

        return date >= minimumDate
            && date <= today;
    }
}
