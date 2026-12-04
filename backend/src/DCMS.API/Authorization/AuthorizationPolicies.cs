namespace DCMS.API.Authorization;

public static class AuthorizationPolicies
{
    public const string AdminOnly =
        "AdminOnly";

    public const string PatientRead =
        "PatientRead";

    public const string PatientWrite =
        "PatientWrite";

    public const string AppointmentRead = "AppointmentRead";
    public const string AppointmentWrite = "AppointmentWrite";
}
