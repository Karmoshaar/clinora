using System;
using System.Collections.Generic;
using System.Text;
using DCMS.Application.Interfaces.Repositories;
using DCMS.Domain.Entities;
using DCMS.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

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
}