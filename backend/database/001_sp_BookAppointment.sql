SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

CREATE OR ALTER PROCEDURE dbo.sp_BookAppointment
    @PatientId int,
    @DoctorId int,
    @AppointmentDate date,
    @StartTime time(0),
    @EndTime time(0),
    @ActorUserId int,
    @ResultAppointmentId int OUTPUT,
    @Notes nvarchar(max) = NULL,
    @AppointmentId int = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET @ResultAppointmentId = NULL;

    -- This procedure owns the entire booking transaction.
    IF @@TRANCOUNT <> 0
    BEGIN
        SET XACT_ABORT OFF;
        RAISERROR('sp_BookAppointment requires a connection without an active transaction.', 16, 1);
        RETURN;
    END;

    SET IMPLICIT_TRANSACTIONS OFF;
    SET XACT_ABORT ON;
    SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;

    IF @PatientId IS NULL OR @PatientId < 1 OR @DoctorId IS NULL OR @DoctorId < 1
        OR @AppointmentId < 1 OR @AppointmentDate IS NULL OR @StartTime IS NULL
        OR @EndTime IS NULL OR @StartTime >= @EndTime OR DATALENGTH(@Notes) > 1000
        THROW 51001, 'Invalid appointment data.', 1;

    DECLARE @DayOfWeek tinyint = ((DATEDIFF(day, DATEFROMPARTS(1900, 1, 7), @AppointmentDate) % 7) + 7) % 7;
    DECLARE @BookedId int = @AppointmentId;

    BEGIN TRY
        BEGIN TRANSACTION;

        IF NOT EXISTS (
            SELECT 1 FROM dbo.Users
            WHERE UserId = @ActorUserId AND IsActive = 1 AND [Role] IN (N'Admin', N'Receptionist')
        )
            THROW 51002, 'The actor cannot book appointments.', 1;

        -- Competing moves must queue before either locks its original row.
        DECLARE @DoctorDayLock nvarchar(255) =
            CONCAT(N'DCMS.Appointments.DoctorDay:', @DoctorId, N':', CONVERT(char(8), @AppointmentDate, 112));
        DECLARE @LockResult int;
        EXEC @LockResult = sys.sp_getapplock
            @Resource = @DoctorDayLock, @LockMode = 'Exclusive', @LockOwner = 'Transaction';
        IF @LockResult < 0
            THROW 51014, 'The doctor calendar lock could not be acquired.', 1;

        IF @AppointmentId IS NOT NULL
        BEGIN
            DECLARE @CurrentStatus nvarchar(20);
            SELECT @CurrentStatus = [Status]
            FROM dbo.Appointments WITH (UPDLOCK, HOLDLOCK)
            WHERE AppointmentId = @AppointmentId;

            IF @CurrentStatus IS NULL
                THROW 51003, 'Appointment not found.', 1;
            IF @CurrentStatus <> N'Scheduled'
                THROW 51004, 'Only scheduled appointments can be edited.', 1;
        END;

        DECLARE @ClinicNow datetimeoffset(7) = SYSUTCDATETIME() AT TIME ZONE 'UTC' AT TIME ZONE 'Arab Standard Time';
        IF @AppointmentDate < CONVERT(date, @ClinicNow)
            THROW 51013, 'The appointment date is in the past.', 1;
        IF @AppointmentDate = CONVERT(date, @ClinicNow) AND @StartTime < CONVERT(time(7), @ClinicNow)
            THROW 51013, 'The appointment start time has already passed.', 2;

        IF NOT EXISTS (SELECT 1 FROM dbo.Patients WHERE PatientId = @PatientId)
            THROW 51005, 'Patient not found.', 1;

        DECLARE @DoctorActive bit;
        DECLARE @DoctorRole nvarchar(20);
        SELECT @DoctorActive = u.IsActive, @DoctorRole = u.[Role]
        FROM dbo.Doctors AS d
        INNER JOIN dbo.Users AS u ON u.UserId = d.UserId
        WHERE d.DoctorId = @DoctorId;

        IF @DoctorRole IS NULL
            THROW 51006, 'Doctor not found.', 1;
        IF @DoctorActive = 0 OR @DoctorRole <> N'Doctor'
            THROW 51007, 'The doctor is unavailable.', 1;

        DECLARE @FitsSchedule bit = 0;
        DECLARE @FitsSlots bit = 0;
        SELECT
            @FitsSchedule = COALESCE(MAX(1), 0),
            @FitsSlots = COALESCE(MAX(CASE
                WHEN DATEDIFF(second, StartTime, @StartTime) % (SlotMinutes * 60) = 0
                    AND DATEDIFF(second, StartTime, @EndTime) % (SlotMinutes * 60) = 0
                    AND DATEPART(second, @StartTime) = 0 AND DATEPART(second, @EndTime) = 0
                THEN 1 ELSE 0 END), 0)
        FROM dbo.DoctorSchedules
        WHERE DoctorId = @DoctorId AND [DayOfWeek] = @DayOfWeek
            AND StartTime <= @StartTime AND EndTime >= @EndTime;

        IF @FitsSchedule = 0
            THROW 51008, 'The requested period is outside working hours.', 1;
        IF @FitsSlots = 0
            THROW 51009, 'The requested period does not match the schedule slots.', 1;

        IF EXISTS (
            SELECT 1 FROM dbo.DoctorLeaves
            WHERE DoctorId = @DoctorId AND StartDate <= @AppointmentDate AND EndDate >= @AppointmentDate
        )
            THROW 51010, 'The doctor is on leave.', 1;

        -- Acquire the doctor/date range before the patient range for every booking.
        IF EXISTS (
            SELECT 1 FROM dbo.Appointments WITH (UPDLOCK, HOLDLOCK, FORCESEEK, INDEX(IX_Appointments_DocDate))
            WHERE DoctorId = @DoctorId AND AppointmentDate = @AppointmentDate
                AND [Status] NOT IN (N'Cancelled', N'NoShow')
                AND StartTime < @EndTime AND EndTime > @StartTime
                AND (@AppointmentId IS NULL OR AppointmentId <> @AppointmentId)
        )
            THROW 51011, 'The doctor has an overlapping appointment.', 1;

        IF EXISTS (
            SELECT 1 FROM dbo.Appointments WITH (UPDLOCK, HOLDLOCK, FORCESEEK, INDEX(IX_Appointments_PatientId))
            WHERE PatientId = @PatientId AND AppointmentDate = @AppointmentDate
                AND [Status] NOT IN (N'Cancelled', N'NoShow')
                AND StartTime < @EndTime AND EndTime > @StartTime
                AND (@AppointmentId IS NULL OR AppointmentId <> @AppointmentId)
        )
            THROW 51012, 'The patient has an overlapping appointment.', 1;

        -- Waiting for a booking lock can carry the request past its start time.
        SET @ClinicNow = SYSUTCDATETIME() AT TIME ZONE 'UTC' AT TIME ZONE 'Arab Standard Time';
        IF @AppointmentDate < CONVERT(date, @ClinicNow)
            THROW 51013, 'The appointment date is in the past.', 1;
        IF @AppointmentDate = CONVERT(date, @ClinicNow) AND @StartTime < CONVERT(time(7), @ClinicNow)
            THROW 51013, 'The appointment start time has already passed.', 2;

        IF @AppointmentId IS NULL
        BEGIN
            INSERT dbo.Appointments
                (PatientId, DoctorId, AppointmentDate, StartTime, EndTime, [Status], IsWalkIn, Notes, CreatedByUserId)
            VALUES
                (@PatientId, @DoctorId, @AppointmentDate, @StartTime, @EndTime, N'Scheduled', 0, @Notes, @ActorUserId);
            SET @BookedId = CONVERT(int, SCOPE_IDENTITY());
        END
        ELSE
        BEGIN
            UPDATE dbo.Appointments
            SET PatientId = @PatientId, DoctorId = @DoctorId, AppointmentDate = @AppointmentDate,
                StartTime = @StartTime, EndTime = @EndTime, Notes = @Notes
            WHERE AppointmentId = @AppointmentId;
        END;

        COMMIT TRANSACTION;
        SET @ResultAppointmentId = @BookedId;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO
