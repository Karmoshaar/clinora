using DCMS.Infrastructure;
using DCMS.Application;
using DCMS.API.ExceptionHandlers;

var builder = WebApplication.CreateBuilder(args);

// OpenAPI
builder.Services.AddOpenApi();

// Clean Architecture Layers
builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddApplication();

// Controllers
builder.Services.AddControllers();

// Global Exception Handling
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddProblemDetails();

var app = builder.Build();

// Global Exception Handler Middleware
app.UseExceptionHandler();

// Development Environment
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();

    // Swagger UI
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint(
            "/openapi/v1.json",
            "DCMS API V1");

        options.RoutePrefix = "swagger";

        options.DocumentTitle =
            "Dental Clinic Management System";
    });

    // Enable Controllers for local testing
    if (app.Configuration.GetValue<bool>(
        "EnableDevelopmentPatientApi"))
    {
        app.MapControllers();
    }
}

app.Run();