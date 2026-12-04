using System;
using System.Collections.Generic;
using System.Text;
using DCMS.Application.Common.Models;
using DCMS.Application.DTOs.Users;
using DCMS.Application.Exceptions;
using DCMS.Application.Interfaces.Repositories;
using DCMS.Application.Interfaces.Services;
using DCMS.Domain.Entities;
using DCMS.Domain.Enums;
using FluentValidation;

namespace DCMS.Application.Services;

internal sealed class UserService : IUserService
{
    private readonly IUserRepository _userRepository;

    private readonly IRefreshTokenRepository _refreshTokenRepository;

    private readonly IUnitOfWork _unitOfWork;

    private readonly IPasswordHashingService _passwordHashingService;

    private readonly IValidator<CreateUserDto> _createValidator;

    private readonly IValidator<UpdateUserDto> _updateValidator;

    private readonly IValidator<UserQueryDto> _queryValidator;

    public UserService(
        IUserRepository userRepository,
        IRefreshTokenRepository refreshTokenRepository,
        IUnitOfWork unitOfWork,
        IPasswordHashingService passwordHashingService,
        IValidator<CreateUserDto> createValidator,
        IValidator<UpdateUserDto> updateValidator,
        IValidator<UserQueryDto> queryValidator)
    {
        _userRepository = userRepository;
        _refreshTokenRepository = refreshTokenRepository;
        _unitOfWork = unitOfWork;
        _passwordHashingService = passwordHashingService;
        _createValidator = createValidator;
        _updateValidator = updateValidator;
        _queryValidator = queryValidator;
    }

    // Search users
    public async Task<PagedResult<UserDto>> SearchAsync(
        UserQueryDto query,
        CancellationToken cancellationToken = default)
    {
        await _queryValidator.ValidateAndThrowAsync(
            query,
            cancellationToken);

        UserRole? role = query.Role is null
            ? null
            : Enum.Parse<UserRole>(query.Role, true);

        var result = await _userRepository.SearchAsync(
            query.Search,
            role,
            query.IsActive,
            query.PageNumber,
            query.PageSize,
            cancellationToken);

        var items = result.Items
            .Select(ToDto)
            .ToList();

        return new PagedResult<UserDto>(
            items,
            query.PageNumber,
            query.PageSize,
            result.TotalCount);
    }

    // Get user by ID
    public async Task<UserDto> GetByIdAsync(
        int userId,
        CancellationToken cancellationToken = default)
    {
        var user = await GetRequiredUserAsync(
            userId,
            cancellationToken);

        return ToDto(user);
    }

    // Create user
    public async Task<UserDto> CreateAsync(
     int currentUserId,
     CreateUserDto dto,
     CancellationToken cancellationToken = default)
    {
        await _createValidator.ValidateAndThrowAsync(
            dto,
            cancellationToken);

        return await _unitOfWork
            .ExecuteInTransactionAsync<UserDto>(
                async token =>
                {
                    await EnsureActiveAdminAsync(
                        currentUserId,
                        token);

                    var email = dto.Email.Trim();

                    await EnsureEmailIsUniqueAsync(
                        email,
                        null,
                        token);

                    var role = Enum.Parse<UserRole>(
                        dto.Role,
                        ignoreCase: true);

                    var user = new User
                    {
                        FullNameAr = dto.FullNameAr.Trim(),
                        FullNameEn = dto.FullNameEn.Trim(),
                        Email = email,
                        Role = role,
                        IsActive = true,
                        FailedLoginCount = 0,
                        LockoutEndAt = null
                    };

                    user.PasswordHash =
                        _passwordHashingService.HashPassword(
                            user,
                            dto.Password);

                    if (role == UserRole.Doctor)
                    {
                        user.Doctor =
                            await CreateDoctorProfileAsync(
                                user,
                                dto,
                                token);
                    }

                    _userRepository.Add(user);

                    await _unitOfWork.SaveChangesAsync(token);

                    return ToDto(user);
                },
                cancellationToken);
    }
    private async Task<Doctor> CreateDoctorProfileAsync(
    User user,
    CreateUserDto dto,
    CancellationToken cancellationToken)
    {
        var specialtyId = dto.SpecialtyId!.Value;

        var specialtyRepository =
            _unitOfWork.GetRepository<Specialty>();

        var specialtyExists =
            await specialtyRepository.AnyAsync(
                specialty =>
                    specialty.SpecialtyId == specialtyId,
                cancellationToken);

        if (!specialtyExists)
        {
            throw new NotFoundException(
                "The requested specialty was not found.");
        }

        var licenseNumber = dto.LicenseNumber!.Trim();

        var doctorRepository =
            _unitOfWork.GetRepository<Doctor>();

        var licenseExists =
            await doctorRepository.AnyAsync(
                doctor =>
                    doctor.LicenseNumber == licenseNumber,
                cancellationToken);

        if (licenseExists)
        {
            throw new ConflictException(
                "A doctor with this license number already exists.");
        }

        return new Doctor
        {
            User = user,

            SpecialtyId = specialtyId,

            LicenseNumber = licenseNumber,

            Phone = dto.Phone!.Trim(),

            ConsultationFee = dto.ConsultationFee!.Value
        };
    }

    // Update user
    public async Task<UserDto> UpdateAsync(
    int userId,
    int currentUserId,
    UpdateUserDto dto,
    CancellationToken cancellationToken = default)
    {
        await _updateValidator.ValidateAndThrowAsync(
            dto,
            cancellationToken);

        return await _unitOfWork
            .ExecuteInTransactionAsync<UserDto>(
                async token =>
                {
                    await EnsureActiveAdminAsync(
                        currentUserId,
                        token);

                    var user = await GetRequiredUserAsync(
                        userId,
                        token);

                    var newRole = Enum.Parse<UserRole>(
                        dto.Role,
                        ignoreCase: true);

                    var roleChanged = user.Role != newRole;

                    // Prevent self-demotion
                    if (userId == currentUserId && roleChanged)
                    {
                        throw new ConflictException(
                            "You cannot change your own role.");
                    }

                    // Protect the last active administrator
                    if (user.Role == UserRole.Admin &&
                        user.IsActive &&
                        newRole != UserRole.Admin)
                    {
                        await EnsureAnotherActiveAdminExistsAsync(
                            token);
                    }

                    // Protect doctor profile relationship
                    if (roleChanged)
                    {
                        var hasDoctorProfile =
                            await _unitOfWork
                                .GetRepository<Doctor>()
                                .AnyAsync(
                                    doctor => doctor.UserId == userId,
                                    token);

                        if (hasDoctorProfile &&
                            newRole != UserRole.Doctor)
                        {
                            throw new ConflictException(
                                "Cannot change the role of a user linked to a doctor profile.");
                        }
                        if (newRole == UserRole.Doctor &&
                                        !hasDoctorProfile)
                        {
                            throw new ConflictException(
                                "Cannot assign the Doctor role without a doctor profile.");
                        }
                    }

                    var email = dto.Email.Trim();

                    await EnsureEmailIsUniqueAsync(
                        email,
                        userId,
                        token);

                    user.FullNameAr = dto.FullNameAr.Trim();
                    user.FullNameEn = dto.FullNameEn.Trim();
                    user.Email = email;
                    user.Role = newRole;

                    // Revoke refresh tokens when role changes
                    if (roleChanged)
                    {
                        await RevokeRefreshTokensAsync(
                            userId,
                            token);
                    }

                    await _unitOfWork.SaveChangesAsync(token);

                    return ToDto(user);
                },
                cancellationToken);
    }
    // Activate or deactivate user
    public async Task UpdateStatusAsync(
    int userId,
    int currentUserId,
    UpdateUserStatusDto dto,
    CancellationToken cancellationToken = default)
    {
        await _unitOfWork.ExecuteInTransactionAsync(
            async token =>
            {
                await EnsureActiveAdminAsync(
                    currentUserId,
                    token);

                var user = await GetRequiredUserAsync(
                    userId,
                    token);

                // Prevent self-deactivation
                if (!dto.IsActive &&
                    userId == currentUserId)
                {
                    throw new ConflictException(
                        "You cannot deactivate your own account.");
                }

                // Idempotent operation
                if (user.IsActive == dto.IsActive)
                {
                    return;
                }

                // Protect the last active administrator
                if (!dto.IsActive &&
                    user.Role == UserRole.Admin &&
                    user.IsActive)
                {
                    await EnsureAnotherActiveAdminExistsAsync(
                        token);
                }

                user.IsActive = dto.IsActive;

                // Revoke refresh tokens on deactivation
                if (!dto.IsActive)
                {
                    await RevokeRefreshTokensAsync(
                        userId,
                        token);
                }

                await _unitOfWork.SaveChangesAsync(token);
            },
            cancellationToken);
    }

    // Get required user
    private async Task<User> GetRequiredUserAsync(
        int userId,
        CancellationToken cancellationToken)
    {
        var user = await _userRepository.GetByIdAsync(
            userId,
            cancellationToken);

        if (user is null)
        {
            throw new NotFoundException(
                $"User with ID {userId} was not found.");
        }

        return user;
    }

    // Ensure unique email
    private async Task EnsureEmailIsUniqueAsync(
        string email,
        int? excludedUserId,
        CancellationToken cancellationToken)
    {
        var exists =
            await _userRepository.EmailExistsAsync(
                email,
                excludedUserId,
                cancellationToken);

        if (exists)
        {
            throw new ConflictException(
                "A user with this email already exists.");
        }
    }

    // Protect the last active administrator
    private async Task EnsureAnotherActiveAdminExistsAsync(
        CancellationToken cancellationToken)
    {
        var count =
            await _userRepository.CountActiveAdminsAsync(
                cancellationToken);

        if (count <= 1)
        {
            throw new ConflictException(
                "The system must have at least one active administrator.");
        }
    }

    // Revoke active refresh tokens
    private async Task RevokeRefreshTokensAsync(
        int userId,
        CancellationToken cancellationToken)
    {
        var tokens =
            await _refreshTokenRepository
                .GetActiveByUserIdAsync(
                    userId,
                    cancellationToken);

        var now = DateTime.UtcNow;

        foreach (var token in tokens)
        {
            token.RevokedAt = now;
        }
    }

    // Entity to DTO mapping
    private static UserDto ToDto(User user)
    {
        return new UserDto
        {
            UserId = user.UserId,
            FullNameAr = user.FullNameAr,
            FullNameEn = user.FullNameEn,
            Email = user.Email,
            Role = user.Role.ToString(),
            IsActive = user.IsActive,

            IsLockedOut =
                user.LockoutEndAt.HasValue &&
                user.LockoutEndAt.Value > DateTime.UtcNow,

            LockoutEndAt = user.LockoutEndAt
        };
    }
    private async Task EnsureActiveAdminAsync(
    int currentUserId,
    CancellationToken cancellationToken)
    {
        var isActiveAdmin =
            await _userRepository.AnyAsync(
                user =>
                    user.UserId == currentUserId &&
                    user.IsActive &&
                    user.Role == UserRole.Admin &&
                    (
                        user.LockoutEndAt == null ||
                        user.LockoutEndAt <= DateTime.UtcNow
                    ),
                cancellationToken);

        if (!isActiveAdmin)
        {
            throw new AuthenticationException(
                "The administrator account is no longer authorized.");
        }
    }
}