
using System.Globalization;
using System.Security.Claims;
using System.Threading.RateLimiting;
using DCMS.API.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;

namespace DCMS.API.Extensions;

public static class RateLimitingExtensions
{
    public static IServiceCollection AddApiRateLimiting(
        this IServiceCollection services)
    {
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode =
                StatusCodes.Status429TooManyRequests;

            options.OnRejected = async
                (context, cancellationToken) =>
            {
                var response =
                    context.HttpContext.Response;

                if (context.Lease.TryGetMetadata(
                    MetadataName.RetryAfter,
                    out var retryAfter))
                {
                    response.Headers["Retry-After"] =
                        Math.Ceiling(retryAfter.TotalSeconds)
                            .ToString(CultureInfo.InvariantCulture);
                }

                await Results.Problem(
                    statusCode:
                        StatusCodes.Status429TooManyRequests,
                    title: "طلبات كثيرة",
                    detail: "تم تجاوز الحد المسموح للطلبات. يرجى المحاولة لاحقاً."
                ).ExecuteAsync(context.HttpContext);
            };

            // Login: 10 requests per minute per IP

            options.AddPolicy(
                RateLimitPolicies.Login,
                context => CreateLimiter(
                    GetIpAddress(context),
                    10));

            // Refresh: 20 requests per minute per IP

            options.AddPolicy(
                RateLimitPolicies.Refresh,
                context => CreateLimiter(
                    GetIpAddress(context),
                    20));

            // Logout: 20 requests per minute per IP

            options.AddPolicy(
                RateLimitPolicies.Logout,
                context => CreateLimiter(
                    GetIpAddress(context),
                    20));

            // Change Password: 5 requests per minute per user

            options.AddPolicy(
                RateLimitPolicies.ChangePassword,
                context => CreateLimiter(
                    GetUserKey(context),
                    5));

            // Patients: 120 requests per minute per user

            options.AddPolicy(
                RateLimitPolicies.Patients,
                context => CreateLimiter(
                    GetUserKey(context),
                    120));
        });

        return services;
    }

    private static RateLimitPartition<string> CreateLimiter(
        string partitionKey,
        int permitLimit)
    {
        return RateLimitPartition.GetFixedWindowLimiter(
            partitionKey,
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = permitLimit,

                Window = TimeSpan.FromMinutes(1),

                QueueLimit = 0,

                QueueProcessingOrder =
                    QueueProcessingOrder.OldestFirst,

                AutoReplenishment = true
            });
    }

    private static string GetIpAddress(HttpContext context)
    {
        return "ip:" +
            (context.Connection.RemoteIpAddress?.ToString()
                ?? "unknown");
    }

    private static string GetUserKey(HttpContext context)
    {
        if (context.User.Identity?.IsAuthenticated == true)
        {
            var userId =
                context.User.FindFirstValue("sub");

            if (!string.IsNullOrWhiteSpace(userId))
            {
                return $"user:{userId}";
            }
        }

        return GetIpAddress(context);
    }
}

