SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;

-- The TVP is installed first. Keep validation and procedure deployment in one
-- batch so a client cannot continue to the procedure after an incompatible type.
IF TYPE_ID(N'dbo.VisitTreatmentInput') IS NULL
    EXEC(N'CREATE TYPE dbo.VisitTreatmentInput AS TABLE
    (
        ServiceId int NULL,
        ToothNumber int NULL,
        Quantity int NULL,
        UnitPrice nvarchar(max) NULL
    );');

DECLARE @TypeObjectId int;
SELECT @TypeObjectId = type_table_object_id
FROM sys.table_types
WHERE user_type_id = TYPE_ID(N'dbo.VisitTreatmentInput');

IF @TypeObjectId IS NULL
    OR (SELECT COUNT(*) FROM sys.columns WHERE object_id = @TypeObjectId) <> 4
    OR EXISTS (
        SELECT ExpectedOrdinal, ExpectedName COLLATE Latin1_General_100_BIN2,
            TYPE_ID(ExpectedType), ExpectedLength, CONVERT(bit, 1), CONVERT(bit, 0), CONVERT(bit, 0)
        FROM (VALUES (1, N'ServiceId', N'int', 4), (2, N'ToothNumber', N'int', 4),
            (3, N'Quantity', N'int', 4), (4, N'UnitPrice', N'nvarchar', -1))
            AS expected(ExpectedOrdinal, ExpectedName, ExpectedType, ExpectedLength)
        EXCEPT
        SELECT column_id, name COLLATE Latin1_General_100_BIN2, user_type_id, max_length,
            is_nullable, is_identity, is_computed
        FROM sys.columns WHERE object_id = @TypeObjectId
    )
    OR EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = @TypeObjectId AND index_id > 0)
    OR EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id = @TypeObjectId)
    OR EXISTS (SELECT 1 FROM sys.default_constraints WHERE parent_object_id = @TypeObjectId)
    THROW 50000, 'dbo.VisitTreatmentInput is incompatible. Deployment was stopped without changing the type or procedure.', 1;

EXEC sys.sp_executesql N'CREATE OR ALTER PROCEDURE dbo.sp_CreateVisitWithInvoice
    @AppointmentId int,
    @ActorUserId int,
    @Diagnosis nvarchar(max),
    @DoctorNotes nvarchar(max) = NULL,
    @Items dbo.VisitTreatmentInput READONLY,
    @VisitId int OUTPUT,
    @InvoiceId int OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @VisitId = NULL;
    SET @InvoiceId = NULL;

    IF @@TRANCOUNT <> 0
    BEGIN
        SET XACT_ABORT OFF;
        RAISERROR(''sp_CreateVisitWithInvoice requires a connection without an active transaction.'', 16, 1);
        RETURN;
    END;

    SET IMPLICIT_TRANSACTIONS OFF;
    SET XACT_ABORT ON;
    SET TRANSACTION ISOLATION LEVEL READ COMMITTED;

    DECLARE @Whitespace nvarchar(25) =
        NCHAR(9) + NCHAR(10) + NCHAR(11) + NCHAR(12) + NCHAR(13) + NCHAR(32) + NCHAR(133) + NCHAR(160) +
        NCHAR(5760) + NCHAR(8192) + NCHAR(8193) + NCHAR(8194) + NCHAR(8195) + NCHAR(8196) + NCHAR(8197) +
        NCHAR(8198) + NCHAR(8199) + NCHAR(8200) + NCHAR(8201) + NCHAR(8202) + NCHAR(8232) + NCHAR(8233) +
        NCHAR(8239) + NCHAR(8287) + NCHAR(12288);

    IF @AppointmentId IS NULL OR @AppointmentId <= 0 OR @Diagnosis IS NULL
        OR DATALENGTH(@Diagnosis) > 1000 OR DATALENGTH(@DoctorNotes) > 2000
        THROW 51101, ''Invalid visit data.'', 1;

    SET @Diagnosis = TRIM(@Whitespace FROM @Diagnosis);
    IF DATALENGTH(@Diagnosis) = 0 OR EXISTS (
        SELECT 1 FROM @Items WHERE ServiceId IS NULL OR ServiceId <= 0
    )
        THROW 51101, ''Invalid visit data.'', 1;

    IF NOT EXISTS (SELECT 1 FROM @Items)
        THROW 51106, ''A visit must include at least one treatment.'', 1;

    IF EXISTS (
        SELECT 1 FROM @Items WHERE ToothNumber IS NOT NULL
        AND NOT ((ToothNumber / 10 BETWEEN 1 AND 4 AND ToothNumber % 10 BETWEEN 1 AND 8)
            OR (ToothNumber / 10 BETWEEN 5 AND 8 AND ToothNumber % 10 BETWEEN 1 AND 5))
    )
        THROW 51109, ''Invalid FDI tooth number.'', 1;

    IF EXISTS (SELECT 1 FROM @Items WHERE Quantity IS NULL OR Quantity NOT BETWEEN 1 AND 32767)
        THROW 51110, ''Treatment quantity must be between 1 and 32767.'', 1;

    -- Validate the shape before converting. SQL can otherwise round an excessive scale.
    IF EXISTS (
        SELECT 1 FROM @Items WHERE UnitPrice IS NULL OR DATALENGTH(UnitPrice) NOT BETWEEN 2 AND 22
            OR DATALENGTH(UnitPrice) <> 2 * LEN(UnitPrice)
            OR UnitPrice COLLATE Latin1_General_100_BIN2 LIKE N''%[^0-9.]%''
            OR UnitPrice LIKE N''.%'' OR UnitPrice LIKE N''%.'' OR UnitPrice LIKE N''%.%.%''
            OR (CHARINDEX(N''.'', UnitPrice) > 0 AND LEN(UnitPrice) - CHARINDEX(N''.'', UnitPrice) > 2)
    )
        THROW 51111, ''Invalid treatment unit price.'', 1;

    IF EXISTS (SELECT 1 FROM @Items WHERE TRY_CONVERT(decimal(10, 2), UnitPrice) IS NULL)
        THROW 51111, ''Invalid treatment unit price.'', 1;

    BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @DoctorId int, @ConsultationFee decimal(10, 2);
        SELECT @DoctorId = d.DoctorId, @ConsultationFee = d.ConsultationFee
        FROM dbo.Users AS u WITH (HOLDLOCK)
        INNER JOIN dbo.Doctors AS d WITH (HOLDLOCK) ON d.UserId = u.UserId
        WHERE u.UserId = @ActorUserId AND u.IsActive = 1 AND u.[Role] = N''Doctor'';

        IF @DoctorId IS NULL
            THROW 51102, ''Only an active doctor with a profile can create a visit.'', 1;

        DECLARE @AppointmentDoctorId int, @AppointmentStatus nvarchar(20);
        SELECT @AppointmentDoctorId = DoctorId, @AppointmentStatus = [Status]
        FROM dbo.Appointments WITH (UPDLOCK, HOLDLOCK)
        WHERE AppointmentId = @AppointmentId;

        IF @AppointmentDoctorId IS NULL
            THROW 51103, ''Appointment not found.'', 1;
        IF @AppointmentDoctorId <> @DoctorId
            THROW 51102, ''The appointment belongs to another doctor.'', 1;
        IF EXISTS (SELECT 1 FROM dbo.Visits WHERE AppointmentId = @AppointmentId)
            THROW 51105, ''The appointment already has a visit.'', 1;
        IF @AppointmentStatus NOT IN (N''CheckedIn'', N''InProgress'')
            THROW 51104, ''The appointment status does not allow creating a visit.'', 1;

        DECLARE @MissingService bit, @InactiveService bit;
        SELECT
            @MissingService = MAX(CASE WHEN s.ServiceId IS NULL THEN 1 ELSE 0 END),
            @InactiveService = MAX(CASE WHEN s.IsActive = 0 THEN 1 ELSE 0 END)
        FROM (SELECT DISTINCT ServiceId FROM @Items) AS requested
        LEFT JOIN dbo.Services AS s WITH (HOLDLOCK) ON s.ServiceId = requested.ServiceId;

        IF @MissingService = 1
            THROW 51107, ''A treatment service was not found.'', 1;
        IF @InactiveService = 1
            THROW 51108, ''A treatment service is inactive.'', 1;

        DECLARE @MaxTotal decimal(10, 2) = 99999999.99;
        DECLARE @TreatmentsTotal decimal(38, 2);
        SELECT @TreatmentsTotal = SUM(CONVERT(decimal(38, 2), Quantity * CONVERT(decimal(10, 2), UnitPrice)))
        FROM @Items;

        IF @TreatmentsTotal > @MaxTotal
            THROW 51112, ''The invoice total exceeds the supported amount.'', 1;

        -- The treatment subtotal is now bounded, so the addition keeps both decimal places.
        DECLARE @TotalAmount decimal(11, 2) = CONVERT(decimal(10, 2), @TreatmentsTotal) + @ConsultationFee;
        IF @TotalAmount > @MaxTotal
            THROW 51112, ''The invoice total exceeds the supported amount.'', 1;

        DECLARE @SavedVisitId int, @SavedInvoiceId int;
        DECLARE @CreatedAt datetime2(7) = SYSUTCDATETIME();

        INSERT dbo.Visits (AppointmentId, Diagnosis, DoctorNotes, VisitDate)
        VALUES (@AppointmentId, @Diagnosis, @DoctorNotes, @CreatedAt);
        SET @SavedVisitId = CONVERT(int, SCOPE_IDENTITY());

        INSERT dbo.VisitTreatments (VisitId, ServiceId, ToothNumber, Quantity, UnitPrice)
        SELECT @SavedVisitId, ServiceId, CONVERT(tinyint, ToothNumber), CONVERT(smallint, Quantity),
            CONVERT(decimal(10, 2), UnitPrice)
        FROM @Items;

        INSERT dbo.Invoices (VisitId, ConsultationFee, TotalAmount, Discount, PaidAmount, [Status], CreatedAt)
        VALUES (@SavedVisitId, @ConsultationFee, @TotalAmount, 0, 0,
            CASE WHEN @TotalAmount = 0 THEN N''Paid'' ELSE N''Unpaid'' END, @CreatedAt);
        SET @SavedInvoiceId = CONVERT(int, SCOPE_IDENTITY());

        UPDATE dbo.Appointments
        SET [Status] = N''Completed''
        WHERE AppointmentId = @AppointmentId AND [Status] = @AppointmentStatus;

        IF @@ROWCOUNT <> 1
            THROW 51113, ''The appointment changed during visit creation.'', 1;

        COMMIT TRANSACTION;
        SET @VisitId = @SavedVisitId;
        SET @InvoiceId = @SavedInvoiceId;
    END TRY
    BEGIN CATCH
        DECLARE @ErrorNumber int = ERROR_NUMBER(), @ErrorMessage nvarchar(4000) = ERROR_MESSAGE();

        IF XACT_STATE() <> 0
            ROLLBACK TRANSACTION;

        IF @ErrorNumber IN (1205, 1222)
            THROW 51113, ''A concurrent transaction prevented creating the visit.'', 1;
        IF @ErrorNumber IN (2601, 2627)
            AND (@ErrorMessage LIKE N''%''''UX_Visits_AppointmentId''''%''
                OR @ErrorMessage LIKE N''%''''IX_Invoices_VisitId''''%'')
            THROW 51105, ''The appointment already has a visit or invoice.'', 1;

        THROW;
    END CATCH;
END;';
GO
