using DCMS.Application.Interfaces.Services;
using DCMS.Application.Services;
using DCMS.Application.Validators.Patients;
using FluentValidation;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace DCMS.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(
        this IServiceCollection services)
    {
        services.TryAddSingleton<TimeProvider>(TimeProvider.System);

        services.AddValidatorsFromAssemblyContaining<
            CreatePatientDtoValidator>(
                ServiceLifetime.Scoped);

        services.AddScoped<IPatientService, PatientService>();

        services.AddScoped<IAuthService, AuthService>();

        services.AddScoped<IUserService, UserService>();
        services.AddScoped<ILookupService, LookupService>();
        services.AddScoped<IAppointmentService, AppointmentService>();
        return services;
    }
}
