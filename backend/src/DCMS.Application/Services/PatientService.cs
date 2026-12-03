using System;
using System.Collections.Generic;
using System.Text;
using DCMS.Application.DTOs.Patients;
using DCMS.Application.Exceptions;
using DCMS.Application.Interfaces.Repositories;
using DCMS.Application.Interfaces.Services;
using DCMS.Application.Mappings;
using FluentValidation;
using DCMS.Application.Common.Models;
namespace DCMS.Application.Services;

internal sealed class PatientService : IPatientService
{
    private readonly IPatientRepository _patientRepository;

    private readonly IUnitOfWork _unitOfWork;

    private readonly IValidator<CreatePatientDto>
        _createValidator;

    private readonly IValidator<UpdatePatientDto>
        _updateValidator;
    private readonly IValidator<PatientSearchParameters>
    _searchValidator;
    public PatientService(
        IPatientRepository patientRepository,
        IUnitOfWork unitOfWork,
        IValidator<CreatePatientDto> createValidator,
        IValidator<UpdatePatientDto> updateValidator,
        IValidator<PatientSearchParameters> searchValidator)
    {
        _patientRepository = patientRepository;
        _unitOfWork = unitOfWork;
        _createValidator = createValidator;
        _updateValidator = updateValidator;
        _searchValidator = searchValidator;
    }

    // Create Patient
    public async Task<PatientDto> CreateAsync(
        CreatePatientDto dto,
        CancellationToken cancellationToken = default)
    {
        await _createValidator.ValidateAndThrowAsync(
            dto,
            cancellationToken);

        var patient = dto.ToEntity();

        await EnsureNationalIdIsUniqueAsync(
            patient.NationalId,
            null,
            cancellationToken);

        _patientRepository.Add(patient);

        await _unitOfWork.SaveChangesAsync(
            cancellationToken);

        return patient.ToDto();
    }

    // Update Patient
    public async Task<PatientDto?> UpdateAsync(
        int patientId,
        UpdatePatientDto dto,
        CancellationToken cancellationToken = default)
    {
        await _updateValidator.ValidateAndThrowAsync(
            dto,
            cancellationToken);

        var patient = await _patientRepository
            .GetByIdAsync(
                patientId,
                cancellationToken);

        if (patient is null)
        {
            return null;
        }

        var nationalId =
            string.IsNullOrWhiteSpace(dto.NationalId)
                ? null
                : dto.NationalId.Trim();

        await EnsureNationalIdIsUniqueAsync(
            nationalId,
            patientId,
            cancellationToken);

        dto.UpdateEntity(patient);

        await _unitOfWork.SaveChangesAsync(
            cancellationToken);

        return patient.ToDto();
    }

    // Get Patient By Id
    public async Task<PatientDto?> GetByIdAsync(
        int patientId,
        CancellationToken cancellationToken = default)
    {
        var patient = await _patientRepository
            .GetByIdAsync(
                patientId,
                cancellationToken);

        return patient?.ToDto();
    }

    // Business Validation
    private async Task EnsureNationalIdIsUniqueAsync(
        string? nationalId,
        int? excludedPatientId,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(nationalId))
        {
            return;
        }

        var exists = await _patientRepository.AnyAsync(
            p => p.NationalId == nationalId &&
                 (!excludedPatientId.HasValue ||
                  p.PatientId != excludedPatientId.Value),
            cancellationToken);

        if (exists)
        {
            throw new ConflictException(
                "A patient with this national ID already exists.");
        }
    }
    public async Task<PagedResult<PatientSummaryDto>> SearchAsync(
    PatientSearchParameters parameters,
    CancellationToken cancellationToken = default)
    {
        // Validate search and pagination parameters
        await _searchValidator.ValidateAndThrowAsync(
            parameters,
            cancellationToken);

        // Execute search
        return await _patientRepository.SearchAsync(
            parameters,
            cancellationToken);
    }
}