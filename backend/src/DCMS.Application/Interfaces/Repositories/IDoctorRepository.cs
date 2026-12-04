using System;
using System.Collections.Generic;
using System.Text;

using DCMS.Domain.Entities;

namespace DCMS.Application.Interfaces.Repositories;

public interface IDoctorRepository : IRepository<Doctor>
{
    Task<int?> FindIdByUserAsync(int userId, CancellationToken cancellationToken);

    Task<IReadOnlyList<Doctor>> GetBySpecialtyAsync(
        int specialtyId,
        CancellationToken cancellationToken = default);
}
