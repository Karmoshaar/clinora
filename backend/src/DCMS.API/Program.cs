
using DCMS.API.ExceptionHandlers;
using DCMS.API.Extensions;
using DCMS.Application;
using DCMS.Infrastructure;
using DCMS.Infrastructure.Persistence;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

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
// Authentication & Authorization
// ==========================================

app.UseAuthentication();
app.UseRateLimiter();
app.UseAuthorization();

// ==========================================
// Controllers - Local Development
// ==========================================

if (app.Environment.IsDevelopment() &&
    app.Configuration.GetValue<bool>(
        "EnableDevelopmentPatientApi"))
{
    app.MapControllers();
}

app.Run();
