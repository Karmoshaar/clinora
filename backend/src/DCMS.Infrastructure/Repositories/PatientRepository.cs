using System;
using System.Collections.Generic;
using System.Text;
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
    public async Task<PagedResult<PatientSummaryDto>> SearchAsync(
    PatientSearchParameters parameters,
    CancellationToken cancellationToken = default)
    {
        // 1. Create the base query
        IQueryable<Patient> query = _dbSet.AsNoTracking();

        // 2. Apply search
        if (!string.IsNullOrWhiteSpace(parameters.Search))
        {
            var search = parameters.Search.Trim();

            query = query.Where(p =>
                p.FullName.Contains(search) ||
                p.Phone.Contains(search) ||
                (p.NationalId != null &&
                 p.NationalId.Contains(search)));
        }

        // 3. Apply gender filter
        if (!string.IsNullOrWhiteSpace(parameters.Gender))
        {
            var gender = parameters.Gender switch
            {
                "M" => Gender.Male,
                "F" => Gender.Female,

                _ => throw new ArgumentException(
                    "Invalid gender value.")
            };

            query = query.Where(p => p.Gender == gender);
        }

        // 4. Count matching records
        var totalCount = await query.CountAsync(
            cancellationToken);

        // 5. Calculate pagination offset
        var skip = (parameters.PageNumber - 1)
            * parameters.PageSize;

        // 6. Apply sorting, pagination and projection
        var patients = await query
            .OrderBy(p => p.FullName)
            .ThenBy(p => p.PatientId)
            .Skip(skip)
            .Take(parameters.PageSize)
            .Select(p => new PatientSummaryDto
            {
                PatientId = p.PatientId,
                FullName = p.FullName,
                Phone = p.Phone
            })
            .ToListAsync(cancellationToken);

        // 7. Return paginated result
        return new PagedResult<PatientSummaryDto>(
            patients,
            parameters.PageNumber,
            parameters.PageSize,
            totalCount);
    }
}