using System;
using System.Collections.Generic;
using System.Text;
using DCMS.Domain.Entities;

namespace DCMS.Application.Interfaces.Repositories;

public interface IPatientRepository : IRepository<Patient>
{
    Task<Patient?> GetWithMedicalConditionsAsync(
        int patientId,
        CancellationToken cancellationToken = default);
}
