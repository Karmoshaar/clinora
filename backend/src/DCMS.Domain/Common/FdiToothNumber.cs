namespace DCMS.Domain.Common;

public static class FdiToothNumber
{
    public static bool IsValid(int toothNumber)
    {
        var quadrant = toothNumber / 10;
        var position = toothNumber % 10;

        return (quadrant is >= 1 and <= 4 && position is >= 1 and <= 8)
            || (quadrant is >= 5 and <= 8 && position is >= 1 and <= 5);
    }
}
