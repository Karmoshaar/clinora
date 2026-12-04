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

    // Create patient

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

    // Update patient

    public async Task<PatientDto?> UpdateAsync(
        int patientId,
        UpdatePatientDto dto,
        CancellationToken cancellationToken = default)
    {
        await _updateValidator.ValidateAndThrowAsync(
            dto,
            cancellationToken);

        var patient = await _patientRepository.GetByIdAsync(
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

        return await _patientRepository.GetDetailsAsync(
            patientId,
            cancellationToken);
    }

    // Get patient details

    public async Task<PatientDto?> GetByIdAsync(
        int patientId,
        CancellationToken cancellationToken = default)
    {
        return await _patientRepository.GetDetailsAsync(
            patientId,
            cancellationToken);
    }

    // Search patients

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

    // Update patient medical conditions

    public async Task UpdateConditionsAsync(
        int patientId,
        UpdatePatientConditionsDto dto,
        CancellationToken cancellationToken = default)
    {
        await _conditionsValidator.ValidateAndThrowAsync(
            dto,
            cancellationToken);

        var requestedIds =
            dto.ConditionIds!.ToHashSet();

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

                // Validate requested condition IDs

                if (requestedIds.Count > 0)
                {
                    var medicalConditionRepository =
                        _unitOfWork
                            .GetRepository<MedicalCondition>();

                    var existingConditions =
                        await medicalConditionRepository.FindAsync(
                            condition => requestedIds.Contains(
                                condition.ConditionId),
                            token);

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

                var patientConditionRepository =
                    _unitOfWork.GetRepository<PatientCondition>();

                // Get currently assigned conditions

                var currentIds = patient.PatientConditions
                    .Select(pc => pc.ConditionId)
                    .ToHashSet();

                // Remove unselected conditions

                var conditionsToRemove =
                    patient.PatientConditions
                        .Where(pc => !requestedIds.Contains(
                            pc.ConditionId))
                        .ToList();

                foreach (var condition in conditionsToRemove)
                {
                    patientConditionRepository.Remove(
                        condition);
                }

                // Add newly selected conditions

                var idsToAdd = requestedIds
                    .Except(currentIds);

                foreach (var conditionId in idsToAdd)
                {
                    patientConditionRepository.Add(
                        new PatientCondition
                        {
                            PatientId = patientId,
                            ConditionId = conditionId
                        });
                }

                // Save all changes atomically

                await _unitOfWork.SaveChangesAsync(token);
            },
            cancellationToken);
    }

    // Ensure unique national ID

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