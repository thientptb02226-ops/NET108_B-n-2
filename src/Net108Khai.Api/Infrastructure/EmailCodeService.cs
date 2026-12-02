using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;

namespace Net108Khai.Api.Infrastructure;

public sealed class EmailCodeService(IServiceScopeFactory scopes, IDataProtectionProvider protection)
{
    public const string ConfirmPurpose = "confirm_email";
    public const string ResetPurpose = "reset_password";

    public async Task<string> IssueAsync(string userId, string purpose, string identityToken)
    {
        var code = RandomNumberGenerator.GetInt32(1_000_000).ToString("D6", CultureInfo.InvariantCulture);
        var secret = RandomNumberGenerator.GetBytes(32);
        var challenge = new EmailCodeChallenge
        {
            UserId = userId, Purpose = purpose, ExpiresAt = DateTimeOffset.UtcNow.AddMinutes(15),
            CodeHash = Convert.ToHexString(HMACSHA256.HashData(secret, Encoding.ASCII.GetBytes(code))),
            ProtectedSecret = "", ProtectedToken = ""
        };
        var protector = Protector(challenge);
        challenge.ProtectedSecret = protector.Protect(Convert.ToBase64String(secret));
        challenge.ProtectedToken = protector.Protect(identityToken);
        CryptographicOperations.ZeroMemory(secret);
        // MapIdentityApi resolves its email sender at startup, so each send owns a DB scope.
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<CommerceDbContext>();
        await using var tx = await db.Database.BeginTransactionAsync();
        await db.Users.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[AspNetUsers] WITH (UPDLOCK,HOLDLOCK,ROWLOCK) WHERE [Id]={userId}").ToListAsync();
        var now = DateTimeOffset.UtcNow;
        await db.EmailCodeChallenges.Where(x => x.UserId == userId && x.Purpose == purpose && x.ConsumedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.ConsumedAt, now));
        db.EmailCodeChallenges.Add(challenge);
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return code;
    }

    public async Task<IResult> RedeemAsync(string? email, string? code, string purpose, string? newPassword, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(email) || email.Length > 254 || code is not { Length: 6 } ||
            code.Any(x => x is < '0' or > '9')) return InvalidCode();
        await using var scope = scopes.CreateAsyncScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<CommerceUser>>();
        var db = scope.ServiceProvider.GetRequiredService<CommerceDbContext>();
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var user = await users.FindByEmailAsync(email);
        if (user is null) return InvalidCode();
        await db.Users.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[AspNetUsers] WITH (UPDLOCK,HOLDLOCK,ROWLOCK) WHERE [Id]={user.Id}").ToListAsync(ct);
        await db.Entry(user).ReloadAsync(ct);
        var challenge = await db.EmailCodeChallenges.SingleOrDefaultAsync(x =>
            x.UserId == user.Id && x.Purpose == purpose && x.ConsumedAt == null, ct);
        if (challenge is null || challenge.Attempts >= 5 || challenge.ExpiresAt <= DateTimeOffset.UtcNow ||
            (purpose == ResetPurpose && !user.EmailConfirmed)) return InvalidCode();
        string token;
        try
        {
            var protector = Protector(challenge);
            var secret = Convert.FromBase64String(protector.Unprotect(challenge.ProtectedSecret));
            var expected = HMACSHA256.HashData(secret, Encoding.ASCII.GetBytes(code));
            CryptographicOperations.ZeroMemory(secret);
            if (!CryptographicOperations.FixedTimeEquals(expected, Convert.FromHexString(challenge.CodeHash)))
            {
                challenge.Attempts++;
                await db.SaveChangesAsync(ct);
                await tx.CommitAsync(ct);
                return InvalidCode();
            }
            token = protector.Unprotect(challenge.ProtectedToken);
        }
        catch (Exception ex) when (ex is CryptographicException or FormatException)
        { return InvalidCode(); }

        var result = purpose == ConfirmPurpose
            ? await users.ConfirmEmailAsync(user, token)
            : await users.ResetPasswordAsync(user, token, newPassword ?? "");
        if (!result.Succeeded)
            return Results.ValidationProblem(result.Errors.GroupBy(x => x.Code)
                .ToDictionary(x => x.Key, x => x.Select(e => e.Description).ToArray()));
        challenge.ConsumedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return purpose == ConfirmPurpose ? Results.Ok(new { status = "email_confirmed" }) : Results.Ok();
    }

    private IDataProtector Protector(EmailCodeChallenge challenge) => protection.CreateProtector(
        "Net108Khai.EmailCode.v1", challenge.UserId, challenge.Purpose, challenge.Id.ToString("D"));
    private static IResult InvalidCode() => Results.ValidationProblem(new Dictionary<string, string[]>
        { ["code"] = ["Mã xác thực không hợp lệ, đã hết hạn hoặc đã sử dụng."] });
}
