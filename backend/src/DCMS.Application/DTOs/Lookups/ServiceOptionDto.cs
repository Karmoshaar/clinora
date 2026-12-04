namespace DCMS.Application.DTOs.Lookups;

public sealed class ServiceOptionDto
{
    public int Id { get; init; }

    public string Name { get; init; } = string.Empty;

    public decimal Price { get; init; }
}