
using Microsoft.OpenApi;

namespace DCMS.API.Extensions;

public static class OpenApiExtensions
{
    public static IServiceCollection AddOpenApiWithJwt(
        this IServiceCollection services)
    {
        services.AddOpenApi(options =>
        {
            options.AddDocumentTransformer(
                (document, context, cancellationToken) =>
                {
                    document.Components ??=
                        new OpenApiComponents();

                    document.Components.SecuritySchemes ??=
                        new Dictionary<string, IOpenApiSecurityScheme>();

                    document.Components.SecuritySchemes["Bearer"] =
                        new OpenApiSecurityScheme
                        {
                            Type = SecuritySchemeType.Http,

                            Scheme = "bearer",

                            In = ParameterLocation.Header,

                            BearerFormat = "JWT",

                            Description =
                                "Enter your JWT access token."
                        };

                    foreach (var path in document.Paths)
                    {
                        // Skip public authentication endpoints
                        if (path.Key.Equals(
                                "/api/auth/login",
                                StringComparison.OrdinalIgnoreCase) ||

                            path.Key.Equals(
                                "/api/auth/refresh",
                                StringComparison.OrdinalIgnoreCase) ||

                            path.Key.Equals(
                                "/api/auth/logout",
                                StringComparison.OrdinalIgnoreCase))
                        {
                            continue;
                        }

                        // Apply JWT security requirements
                        foreach (var operation in path.Value.Operations!)
                        {
                            operation.Value.Security =
                            [
                                new OpenApiSecurityRequirement
                                {
                                    [new OpenApiSecuritySchemeReference(
                                        "Bearer",
                                        document)] = []
                                }
                            ];
                        }
                    }

                    return Task.CompletedTask;
                });
        });

        return services;
    }
}
