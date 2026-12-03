using DCMS.Application.Exceptions;
using FluentValidation;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace DCMS.API.ExceptionHandlers;

internal sealed class GlobalExceptionHandler
    : IExceptionHandler
{
    private readonly ILogger<GlobalExceptionHandler> _logger;

    public GlobalExceptionHandler(
        ILogger<GlobalExceptionHandler> logger)
    {
        _logger = logger;
    }

    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        var problemDetails = exception switch
        {
            ValidationException validationException =>
                CreateValidationProblem(validationException),
            AuthenticationException authException =>
                new ProblemDetails
                {
                    Status = StatusCodes.Status401Unauthorized,

                    Title = "Authentication Failed",

                    Detail = authException.Message
                },

            NotFoundException => new ProblemDetails
            {
                Status = StatusCodes.Status404NotFound,
                Title = "Resource Not Found",
                Detail = exception.Message
            },

            ConflictException => new ProblemDetails
            {
                Status = StatusCodes.Status409Conflict,
                Title = "Conflict",
                Detail = exception.Message
            },

            BadHttpRequestException badRequest =>
                new ProblemDetails
                {
                    Status = badRequest.StatusCode,
                    Title = "Invalid Request",
                    Detail = "The request could not be processed."
                },
            ConcurrencyException =>
new ProblemDetails
{
    Status = StatusCodes.Status409Conflict,

    Title = "Concurrency Conflict",

    Detail = "The resource was modified by another request."
},

            _ => new ProblemDetails
            {
                Status = StatusCodes.Status500InternalServerError,
                Title = "Internal Server Error",
                Detail = "An unexpected error occurred."
            }
        };

        problemDetails.Instance =
            httpContext.Request.Path.Value;

        problemDetails.Extensions["traceId"] =
            httpContext.TraceIdentifier;

        httpContext.Response.StatusCode =
            problemDetails.Status ??
            StatusCodes.Status500InternalServerError;

        if (httpContext.Response.StatusCode >= 500)
        {
            _logger.LogError(
                "Unhandled exception of type {ExceptionType}. " +
                "TraceId: {TraceId}",
                exception.GetType().Name,
                httpContext.TraceIdentifier);
        }

        await httpContext.Response.WriteAsJsonAsync(
               problemDetails,
               problemDetails.GetType(),
               options: null,
               contentType: "application/problem+json",
               cancellationToken: cancellationToken);
        return true;
    }  

    private static ValidationProblemDetails
        CreateValidationProblem(
            ValidationException exception)
    {
        var errors = exception.Errors
            .GroupBy(error => error.PropertyName)
            .ToDictionary(
                group => group.Key,
                group => group
                    .Select(error => error.ErrorMessage)
                    .Distinct()
                    .ToArray());

        return new ValidationProblemDetails(errors)
        {
            Status = StatusCodes.Status400BadRequest,
            Title = "Validation Failed",
            Detail = "One or more validation errors occurred."
        };
    }
}