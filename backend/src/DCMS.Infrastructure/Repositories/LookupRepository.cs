using DCMS.Application.DTOs.Lookups;
using DCMS.Application.Interfaces.Repositories;
using DCMS.Domain.Enums;
using DCMS.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace DCMS.Infrastructure.Repositories;

internal sealed class LookupRepository : ILookupRepository
{
    private readonly ApplicationDbContext _context;

    public LookupRepository(
        ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<SpecialtyOptionDto>> GetSpecialtiesAsync(
        CancellationToken cancellationToken = default)
    {
        return await _context.Specialties
            .AsNoTracking()
            .OrderBy(specialty => specialty.NameAr)
            .ThenBy(specialty => specialty.SpecialtyId)
            .Select(specialty => new SpecialtyOptionDto
            {
                Id = specialty.SpecialtyId,
                NameAr = specialty.NameAr,
                NameEn = specialty.NameEn
            })
            .ToListAsync(cancellationToken);
    }

    // Medical conditions
    public async Task<IReadOnlyList<MedicalConditionDto>>
        GetMedicalConditionsAsync(
            CancellationToken cancellationToken = default)
    {
        var conditions = await _context.MedicalConditions
            .AsNoTracking()
            .OrderBy(condition => condition.NameAr)
            .ThenBy(condition => condition.ConditionId)
            .Select(condition => new
            {
                condition.ConditionId,
                condition.ConditionType,
                condition.NameAr,
                condition.NameEn
            })
            .ToListAsync(cancellationToken);

        return conditions
            .Select(condition => new MedicalConditionDto
            {
                Id = condition.ConditionId,
                Type = condition.ConditionType.ToString(),
                NameAr = condition.NameAr,
                NameEn = condition.NameEn
            })
            .ToList();
    }

    // Active doctors
    public async Task<IReadOnlyList<DoctorOptionDto>>
        GetDoctorOptionsAsync(
            CancellationToken cancellationToken = default)
    {
        return await _context.Doctors
            .AsNoTracking()
            .Where(doctor =>
                doctor.User.IsActive &&
                doctor.User.Role == UserRole.Doctor)
            .OrderBy(doctor => doctor.User.FullNameAr)
            .ThenBy(doctor => doctor.DoctorId)
            .Select(doctor => new DoctorOptionDto
            {
                Id = doctor.DoctorId,
                FullName = doctor.User.FullNameAr
            })
            .ToListAsync(cancellationToken);
    }

    // Active services
    public async Task<IReadOnlyList<ServiceOptionDto>>
        GetServicesAsync(
            CancellationToken cancellationToken = default)
    {
        return await _context.Services
            .AsNoTracking()
            .Where(service => service.IsActive)
            .OrderBy(service => service.NameAr)
            .ThenBy(service => service.ServiceId)
            .Select(service => new ServiceOptionDto
            {
                Id = service.ServiceId,
                Name = service.NameAr,
                Price = service.DefaultPrice
            })
            .ToListAsync(cancellationToken);
    }
}
