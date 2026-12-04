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

builder.Services.AddControllers();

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