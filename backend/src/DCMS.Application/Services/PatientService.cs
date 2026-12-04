using DCMS.Application.DTOs.Patients;
using DCMS.Application.Exceptions;
using DCMS.Application.Interfaces.Repositories;
using DCMS.Application.Interfaces.Services;
using DCMS.Application.Mappings;
using DCMS.Application.Common.Models;
using DCMS.Domain.Entities;
using FluentValidation;
using FluentValidation.Results;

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

    private readonly IValidator<UpdatePatientConditionsDto>
        _conditionsValidator;

    public PatientService(
        IPatientRepository patientRepository,
        IUnitOfWork unitOfWork,
        IValidator<CreatePatientDto> createValidator,
        IValidator<UpdatePatientDto> updateValidator,
        IValidator<PatientSearchParameters> searchValidator,
        IValidator<UpdatePatientConditionsDto> conditionsValidator)
    {
        _patientRepository = patientRepository;
        _unitOfWork = unitOfWork;
        _createValidator = createValidator;
        _updateValidator = updateValidator;
        _searchValidator = searchValidator;
        _conditionsValidator = conditionsValidator;
    }

    // ==================================================
    // CREATE PATIENT
    // ==================================================

    public async Task<PatientDto> CreateAsync(
        CreatePatientDto dto,
        CancellationToken cancellationToken = default)
    {
        await _createValidator.ValidateAndThrowAsync(
            dto,
            cancellationToken);

        return await _unitOfWork
            .ExecuteInTransactionAsync<PatientDto>(
                async token =>
                {
                    var patient = dto.ToEntity();

                    await EnsureNationalIdIsUniqueAsync(
                        patient.NationalId,
                        null,
                        token);

                    await EnsureConditionsExistAsync(
                        dto.ConditionIds!,
                        token);

                    foreach (var conditionId in dto.ConditionIds!)
                    {
                        patient.PatientConditions.Add(
                            new PatientCondition
                            {
                                Patient = patient,
                                ConditionId = conditionId
                            });
                    }

                    _patientRepository.Add(patient);

                    await _unitOfWork.SaveChangesAsync(token);

                    var result =
                        await _patientRepository.GetDetailsAsync(
                            patient.PatientId,
                            token);

                    return result ??
                        throw new InvalidOperationException(
                            "Created patient could not be retrieved.");
                },
                cancellationToken);
    }

    // ==================================================
    // UPDATE PATIENT
    // ==================================================

    public async Task<PatientDto?> UpdateAsync(
        int patientId,
        UpdatePatientDto dto,
        CancellationToken cancellationToken = default)
    {
        await _updateValidator.ValidateAndThrowAsync(
            dto,
            cancellationToken);

        return await _unitOfWork
            .ExecuteInTransactionAsync<PatientDto?>(
                async token =>
                {
                    var patient = await _patientRepository
                        .GetWithMedicalConditionsAsync(
                            patientId,
                            token);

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
                        token);

                    if (dto.HasConditionIds)
                    {
                        await ApplyMedicalConditionsAsync(
                            patient,
                            dto.ConditionIds!,
                            token);
                    }

                    dto.UpdateEntity(patient);

                    await _unitOfWork.SaveChangesAsync(token);

                    return await _patientRepository.GetDetailsAsync(
                        patientId,
                        token);
                },
                cancellationToken);
    }

    // ==================================================
    // GET PATIENT DETAILS
    // ==================================================

    public async Task<PatientDto?> GetByIdAsync(
        int patientId,
        CancellationToken cancellationToken = default)
    {
        return await _patientRepository.GetDetailsAsync(
            patientId,
            cancellationToken);
    }

    // ==================================================
    // SEARCH PATIENTS
    // ==================================================

    public async Task<PagedResult<PatientSummaryDto>> SearchAsync(
        PatientSearchParameters parameters,
        CancellationToken cancellationToken = default)
    {
        await _searchValidator.ValidateAndThrowAsync(
            parameters,
            cancellationToken);

        return await _patientRepository.SearchAsync(
            parameters,
            cancellationToken);
    }

    // ==================================================
    // UPDATE CONDITIONS ONLY
    // ==================================================

    public async Task UpdateConditionsAsync(
        int patientId,
        UpdatePatientConditionsDto dto,
        CancellationToken cancellationToken = default)
    {
        await _conditionsValidator.ValidateAndThrowAsync(
            dto,
            cancellationToken);

        await _unitOfWork.ExecuteInTransactionAsync(
            async token =>
            {
                var patient = await _patientRepository
                    .GetWithMedicalConditionsAsync(
                        patientId,
                        token);

                if (patient is null)
                {
                    throw new NotFoundException(
                        "The requested patient was not found.");
                }

                await ApplyMedicalConditionsAsync(
                    patient,
                    dto.ConditionIds!,
                    token);

                await _unitOfWork.SaveChangesAsync(token);
            },
            cancellationToken);
    }

    // ==================================================
    // SHARED MEDICAL CONDITIONS LOGIC
    // ==================================================

    private async Task ApplyMedicalConditionsAsync(
        Patient patient,
        int[] conditionIds,
        CancellationToken cancellationToken)
    {
        await EnsureConditionsExistAsync(
            conditionIds,
            cancellationToken);

        var requestedIds = conditionIds.ToHashSet();

        var currentIds = patient.PatientConditions
            .Select(pc => pc.ConditionId)
            .ToHashSet();

        var repository =
            _unitOfWork.GetRepository<PatientCondition>();

        // Remove conditions that are no longer selected

        var conditionsToRemove =
            patient.PatientConditions
                .Where(pc =>
                    !requestedIds.Contains(pc.ConditionId))
                .ToList();

        foreach (var condition in conditionsToRemove)
        {
            repository.Remove(condition);
        }

        // Add newly selected conditions

        var idsToAdd = requestedIds.Except(currentIds);

        foreach (var conditionId in idsToAdd)
        {
            repository.Add(
                new PatientCondition
                {
                    PatientId = patient.PatientId,
                    ConditionId = conditionId
                });
        }
    }

    // ==================================================
    // VALIDATE CONDITION IDS
    // ==================================================

    private async Task EnsureConditionsExistAsync(
        int[] conditionIds,
        CancellationToken cancellationToken)
    {
        if (conditionIds.Length == 0)
        {
            return;
        }

        var requestedIds = conditionIds.ToHashSet();

        var repository =
            _unitOfWork.GetRepository<MedicalCondition>();

        var existingConditions =
            await repository.FindAsync(
                condition => requestedIds.Contains(
                    condition.ConditionId),
                cancellationToken);

        var existingIds = existingConditions
            .Select(condition => condition.ConditionId)
            .ToHashSet();

        var invalidIds = requestedIds
            .Except(existingIds)
            .OrderBy(id => id)
            .ToArray();

        if (invalidIds.Length > 0)
        {
            throw new ValidationException(
                new[]
                {
                    new ValidationFailure(
                        "ConditionIds",
                        "الحالات الطبية التالية غير موجودة: " +
                        string.Join(", ", invalidIds))
                });
        }
    }

    // ==================================================
    // NATIONAL ID VALIDATION
    // ==================================================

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
}