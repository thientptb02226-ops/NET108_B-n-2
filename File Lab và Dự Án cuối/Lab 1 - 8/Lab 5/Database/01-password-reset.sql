USE Net108KhaiLab3;
GO
IF OBJECT_ID(N'dbo.password_reset_codes', N'U') IS NULL
CREATE TABLE dbo.password_reset_codes (
    id bigint IDENTITY(1,1) PRIMARY KEY,
    user_id int NOT NULL REFERENCES dbo.users(id),
    code_hash varbinary(32) NOT NULL,
    expires_at datetime2 NOT NULL,
    attempts int NOT NULL CONSTRAINT DF_reset_attempts DEFAULT 0,
    consumed_at datetime2 NULL
);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_reset_user' AND object_id = OBJECT_ID(N'dbo.password_reset_codes'))
    CREATE INDEX IX_reset_user ON dbo.password_reset_codes(user_id, id DESC);
GO
