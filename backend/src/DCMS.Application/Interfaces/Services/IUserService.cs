using DCMS.Application.Common.Models;
using DCMS.Application.DTOs.Users;

namespace DCMS.Application.Interfaces.Services;

public interface IUserService
{
    Task<PagedResult<UserDto>> SearchAsync(
        UserQueryDto query,
        CancellationToken cancellationToken = default);

    Task<UserDto> GetByIdAsync(
        int userId,
        CancellationToken cancellationToken = default);

    Task<UserDto> CreateAsync(
        int currentUserId,
        CreateUserDto dto,
        CancellationToken cancellationToken = default);

    Task<UserDto> UpdateAsync(
        int userId,
        int currentUserId,
        UpdateUserDto dto,
        CancellationToken cancellationToken = default);

    Task UpdateStatusAsync(
        int userId,
        int currentUserId,
        UpdateUserStatusDto dto,
        CancellationToken cancellationToken = default);
}