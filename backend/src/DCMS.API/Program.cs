using DCMS.API.ExceptionHandlers;
using DCMS.API.Extensions;
using DCMS.Application;
using DCMS.Infrastructure;
using Microsoft.AspNetCore.RateLimiting;

var builder = WebApplication.CreateBuilder(args);

const string FrontendCorsPolicy = "FrontendCors";

// ==========================================
// Register Services
// ==========================================

builder.Services.AddControllers()
    .ConfigureApiBehaviorOptions(options =>
        options.InvalidModelStateResponseFactory = ApiValidationProblem.FromModelState);

builder.Services.AddOpenApiWithJwt();

builder.Services.AddProblemDetails();

builder.Services.AddApiRateLimiting();

builder.Services.AddApplication();

builder.Services.AddInfrastructure(
    builder.Configuration);

builder.Services.AddExceptionHandler<
    GlobalExceptionHandler>();

builder.Services.AddJwtAuthentication();

// ==========================================
// CORS
// ==========================================

builder.Services.AddCors(options =>
{
    options.AddPolicy(
        FrontendCorsPolicy,
        policy =>
        {
            policy
                .WithOrigins("http://localhost:4200")
                .WithHeaders(
                    "Authorization",
                    "Content-Type")
                .WithMethods(
                    "GET",
                    "POST",
                    "PUT",
                    "PATCH",
                    "DELETE",
                    "OPTIONS");
        });
});

var app = builder.Build();

// ==========================================
// HTTP Request Pipeline
// ==========================================

app.UseExceptionHandler();
app.UseStatusCodePages(async context =>
{
    var httpContext = context.HttpContext;
    var statusCode = httpContext.Response.StatusCode;

    var (title, detail) = statusCode switch
    {
        400 => (
            "طلب غير صالح",
            "يرجى التحقق من البيانات المدخلة."),

        401 => (
            "غير مصرح",
            "يرجى تسجيل الدخول مجدداً."),

        403 => (
            "الوصول ممنوع",
            "ليس لديك صلاحية لتنفيذ هذه العملية."),

        404 => (
            "غير موجود",
            "المورد المطلوب غير موجود."),

        405 => (
            "طريقة غير مسموحة",
            "طريقة الطلب غير مدعومة."),

        _ => (
            "تعذر تنفيذ الطلب",
            "لم يتم تنفيذ الطلب بنجاح.")
    };

    await Results.Problem(
        statusCode: statusCode,
        title: title,
        detail: detail,
        instance: httpContext.Request.Path.Value
    ).ExecuteAsync(httpContext);
});

// ==========================================
// Swagger & OpenAPI
// ==========================================

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();

    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint(
            "/openapi/v1.json",
            "DCMS API V1");

        options.RoutePrefix = "swagger";

        options.DocumentTitle =
            "Dental Clinic Management System";
    });
}

// ==========================================
// Routing & CORS
// ==========================================

app.UseRouting();

app.UseCors(FrontendCorsPolicy);

// ==========================================
// Authentication & Authorization
// ==========================================

app.UseAuthentication();

app.UseRateLimiter();

app.UseAuthorization();

// ==========================================
// Controllers
// ==========================================

app.MapControllers();

app.Run();
