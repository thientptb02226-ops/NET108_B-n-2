namespace Lab3.Data;

public sealed class PasswordResetDal(DBUtil db)
{
    public void Issue(int userId, byte[] codeHash) => db.ExecuteNonQuery("""
        SET XACT_ABORT ON;
        BEGIN TRANSACTION;
        UPDATE password_reset_codes SET consumed_at = SYSUTCDATETIME()
            WHERE user_id = @1 AND consumed_at IS NULL;
        INSERT INTO password_reset_codes(user_id, code_hash, expires_at)
            VALUES (@1, @2, DATEADD(minute, 10, SYSUTCDATETIME()));
        COMMIT TRANSACTION;
        """, [userId, codeHash]);

    public bool Consume(int userId, byte[] codeHash, string passwordHash) => Convert.ToInt32(db.ExecuteScalar("""
        SET XACT_ABORT ON;
        BEGIN TRY
            BEGIN TRANSACTION;
            DECLARE @id bigint = (SELECT TOP (1) id FROM password_reset_codes WITH (UPDLOCK, HOLDLOCK)
                WHERE user_id = @1 AND consumed_at IS NULL ORDER BY id DESC);
            IF @id IS NULL
            BEGIN COMMIT TRANSACTION; SELECT 0; END
            ELSE IF EXISTS (SELECT 1 FROM password_reset_codes WHERE id = @id
                AND expires_at > SYSUTCDATETIME() AND attempts < 5 AND code_hash = @2)
            BEGIN
                UPDATE users SET password = @3 WHERE id = @1 AND active = 1;
                DECLARE @updated int = @@ROWCOUNT;
                UPDATE password_reset_codes SET consumed_at = SYSUTCDATETIME() WHERE id = @id;
                COMMIT TRANSACTION;
                SELECT @updated;
            END
            ELSE
            BEGIN
                UPDATE password_reset_codes SET attempts = attempts + 1 WHERE id = @id;
                COMMIT TRANSACTION;
                SELECT 0;
            END
        END TRY
        BEGIN CATCH
            IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
            THROW;
        END CATCH
        """, [userId, codeHash, passwordHash])) == 1;
}
