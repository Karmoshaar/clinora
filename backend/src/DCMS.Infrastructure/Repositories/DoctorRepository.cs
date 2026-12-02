using System;
using System.Collections.Generic;
using System.Text;

using DCMS.Application.Interfaces.Repositories;
using DCMS.Domain.Entities;
using DCMS.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace DCMS.Infrastructure.Repositories;

internal sealed class DoctorRepository
    : Repository<Doctor>, IDoctorRepository
{
    public DoctorRepository(
        ApplicationDbContext context)
        : base(context)
    {
    }

    public async Task<IReadOnlyList<Doctor>> GetBySpecialtyAsync(
        int specialtyId,
        CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .Where(d => d.SpecialtyId == specialtyId)
            .ToListAsync(cancellationToken);
    }
}
