using DCMS.Application.Interfaces.Repositories;
using DCMS.Domain.Entities;
using DCMS.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using DCMS.Application.Common.Models;
using DCMS.Application.DTOs.Patients;
using DCMS.Domain.Enums;

namespace DCMS.Infrastructure.Repositories;

internal sealed class PatientRepository
    : Repository<Patient>, IPatientRepository
{
    public PatientRepository(
        ApplicationDbContext context)
        : base(context)
    {
    }

    // Get tracked patient with medical conditions

    public async Task<Patient?> GetWithMedicalConditionsAsync(
        int patientId,
        CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .Include(p => p.PatientConditions)
            .ThenInclude(pc => pc.MedicalCondition)
            .FirstOrDefaultAsync(
                p => p.PatientId == patientId,
                cancellationToken);
    }

    // Get patient details

    public async Task<PatientDto?> GetDetailsAsync(
        int patientId,
        CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .AsNoTracking()
            .Where(p => p.PatientId == patientId)
            .Select(p => new PatientDto
            {
                PatientId = p.PatientId,
                FullName = p.FullName,
                NationalId = p.NationalId,
                Phone = p.Phone,
                DateOfBirth = p.DateOfBirth,

                Gender = p.Gender == Gender.Male
                    ? "M"
                    : "F",

                Address = p.Address,

                Conditions = p.PatientConditions
                    .OrderBy(pc => pc.ConditionId)
                    .Select(pc => pc.ConditionId)
                    .ToList(),

                LastVisitDate = p.Appointments
                    .Where(a => a.Visit != null)
                    .OrderByDescending(a => a.Visit!.VisitDate)
                    .Select(a => (DateOnly?)
                        DateOnly.FromDateTime(a.Visit!.VisitDate))
                    .FirstOrDefault()
            })
            .FirstOrDefaultAsync(cancellationToken);
    }

    // Search patients with pagination

    public async Task<PagedResult<PatientSummaryDto>> SearchAsync(
        PatientSearchParameters parameters,
        CancellationToken cancellationToken = default)
    {
        IQueryable<Patient> query =
            _dbSet.AsNoTracking();

        // Search

        if (!string.IsNullOrWhiteSpace(parameters.Search))
        {
            var search = parameters.Search.Trim();

            query = query.Where(p =>
                p.FullName.Contains(search) ||
                p.Phone.Contains(search) ||
                (p.NationalId != null &&
                 p.NationalId.Contains(search)));
        }

        // Gender filter

        if (!string.IsNullOrWhiteSpace(parameters.Gender))
        {
            var gender = parameters.Gender switch
            {
                "M" => Gender.Male,

                "F" => Gender.Female,

                _ => throw new ArgumentException(
                    "Invalid gender value.")
            };

            query = query.Where(
                p => p.Gender == gender);
        }

        // Count matching records

        var totalCount = await query.CountAsync(
            cancellationToken);

        var skip = (parameters.PageNumber - 1)
            * parameters.PageSize;

        // Sorting, pagination and projection

        var patients = await query
            .OrderBy(p => p.FullName)
            .ThenBy(p => p.PatientId)
            .Skip(skip)
            .Take(parameters.PageSize)
            .Select(p => new PatientSummaryDto
            {
                PatientId = p.PatientId,
                FullName = p.FullName,
                Phone = p.Phone,
                DateOfBirth = p.DateOfBirth,
                NationalId = p.NationalId,
                Address = p.Address,

                Gender = p.Gender == Gender.Male
                    ? "M"
                    : "F",

                Conditions = p.PatientConditions
                    .OrderBy(pc => pc.ConditionId)
                    .Select(pc => pc.ConditionId)
                    .ToList(),

                LastVisitDate = p.Appointments
                    .Where(a => a.Visit != null)
                    .OrderByDescending(a => a.Visit!.VisitDate)
                    .Select(a => (DateOnly?)
                        DateOnly.FromDateTime(a.Visit!.VisitDate))
                    .FirstOrDefault()
            })
            .ToListAsync(cancellationToken);

        return new PagedResult<PatientSummaryDto>(
            patients,
            parameters.PageNumber,
            parameters.PageSize,
            totalCount);
    }
}
