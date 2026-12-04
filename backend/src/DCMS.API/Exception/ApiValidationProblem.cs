using System.Text.Json;
using Microsoft.AspNetCore.Mvc;

namespace DCMS.API.ExceptionHandlers;

internal static class ApiValidationProblem
{
    public static ValidationProblemDetails Create(
        IDictionary<string, string[]> errors)
    {
        return new ValidationProblemDetails(errors)
        {
            Status = StatusCodes.Status400BadRequest,
            Title = "بيانات غير صالحة",
            Detail = "يرجى التحقق من البيانات المدخلة."
        };
    }

    public static IActionResult FromModelState(ActionContext context)
    {
        var errors = context.ModelState
            .Where(entry => entry.Value?.Errors.Count > 0)
            .Select(entry => ToJsonFieldName(entry.Key))
            .Distinct()
            .ToDictionary(field => field, field => new[]
            {
                field switch
                {
                    "body" => "يرجى إرسال محتوى طلب صالح.",
                    "conditions" => "استخدم الحقل conditionIds لإرسال معرّفات الحالات الطبية.",
                    _ => "قيمة الحقل غير صالحة أو مفقودة."
                }
            });

        var problem = Create(errors);
        problem.Instance = context.HttpContext.Request.Path.Value;
        problem.Extensions["traceId"] = context.HttpContext.TraceIdentifier;

        return new BadRequestObjectResult(problem)
        {
            ContentTypes = { "application/problem+json" }
        };
    }

    public static string ToJsonFieldName(string propertyPath)
    {
        if (string.IsNullOrEmpty(propertyPath) || propertyPath == "$")
        {
            return "body";
        }

        var path = propertyPath.StartsWith("$.", StringComparison.Ordinal)
            ? propertyPath[2..]
            : propertyPath;

        return string.Join('.', path.Split('.').Select(JsonNamingPolicy.CamelCase.ConvertName));
    }
}
