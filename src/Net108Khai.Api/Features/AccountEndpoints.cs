using System.Security.Claims;
using System.Security.Cryptography;
using System.Net.Mail;
using System.Text;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;
using Net108Khai.Api.Infrastructure;

namespace Net108Khai.Api.Features;

public static class AccountEndpoints
{
    public static void MapAccountEndpoints(this WebApplication app)
    {
        var auth = app.MapGroup("/api/v1/auth");
        auth.MapGet("/providers", GetProviders);
        auth.MapPost("/confirm-email-code", ConfirmEmailCode).RequireRateLimiting("auth");
        auth.MapGet("/external/{provider}/start", StartExternal).RequireRateLimiting("auth");
        auth.MapGet("/external/{provider}/callback", ExternalCallback).RequireRateLimiting("auth");
        auth.MapPost("/external/exchange", ExchangeExternalCode).RequireRateLimiting("auth");
        auth.MapGet("/me", Me).RequireAuthorization().RequireRateLimiting("account");
        auth.MapPost("/logout", Logout).RequireAuthorization().RequireRateLimiting("account");

        app.MapPost("/api/v1/admin/ops/test-email", SendDiagnosticTestEmail)
            .RequireAuthorization(policy => policy.RequireRole("Admin"))
            .RequireRateLimiting("auth");
    }

    private static async Task<IResult> GetProviders(
        IAuthenticationSchemeProvider schemes,
        SmtpIdentityEmailSender emailSender)
    {
        var google = await schemes.GetSchemeAsync("Google") is not null;
        var facebook = await schemes.GetSchemeAsync("Facebook") is not null;
        return Results.Ok(new
        {
            google,
            facebook,
            emailProvider = emailSender.ActiveProvider,
            emailConfigured = emailSender.IsConfigured()
        });
    }

    private static async Task<IResult> SendDiagnosticTestEmail(
        DiagnosticEmailRequest request,
        SmtpIdentityEmailSender emailSender,
        CancellationToken ct)
    {
        var to = request.ToEmail?.Trim();
        if (string.IsNullOrWhiteSpace(to) || to.Length > 254 || !to.Contains('@'))
            return Results.Problem(statusCode: 400, title: "invalid_email", detail: "Địa chỉ email nhận thử không hợp lệ.");

        try
        {
            await emailSender.SendDiagnosticTestAsync(to, ct);
            return Results.Ok(new
            {
                sent = true,
                provider = emailSender.ActiveProvider,
                toEmail = to
            });
        }
        catch (SmtpException)
        {
            return Results.Problem(
                statusCode: 503,
                title: "email_unavailable",
                detail: $"Không gửi được email kiểm tra qua provider '{emailSender.ActiveProvider}'. Hãy kiểm tra cấu hình SMTP hoặc Resend API Key.");
        }
    }

    private static Task<IResult> ConfirmEmailCode(ConfirmEmailCodeRequest request,
        EmailCodeService codes, CancellationToken ct) =>
        codes.RedeemAsync(request.Email, request.Code, EmailCodeService.ConfirmPurpose, null, ct);

    private static async Task<IResult> StartExternal(string provider, IAuthenticationSchemeProvider schemes, IConfiguration config)
    {
        var scheme = NormalizeProvider(provider);
        var callbackUrl = config["Frontend:AuthCallbackUrl"];
        if (scheme is null || await schemes.GetSchemeAsync(scheme) is null)
        {
            if (!string.IsNullOrWhiteSpace(callbackUrl))
                return RedirectError(callbackUrl, "provider_not_configured", provider.ToLowerInvariant());
            return Results.NotFound(new { error = "provider_not_configured" });
        }
        if (string.IsNullOrWhiteSpace(callbackUrl))
            return Results.Problem("Frontend:AuthCallbackUrl is required.", statusCode: 503);
        var properties = new AuthenticationProperties
        {
            RedirectUri = $"/api/v1/auth/external/{scheme.ToLowerInvariant()}/callback"
        };
        properties.Items["provider"] = scheme;
        return Results.Challenge(properties, [scheme]);
    }

    private static async Task<IResult> ExternalCallback(
        string provider, HttpContext context, UserManager<CommerceUser> users,
        IEmailSender<CommerceUser> sender, CommerceDbContext db, IConfiguration config)
    {
        var scheme = NormalizeProvider(provider);
        var callbackUrl = config["Frontend:AuthCallbackUrl"];
        if (scheme is null || string.IsNullOrWhiteSpace(callbackUrl)) return Results.BadRequest();
        var external = await context.AuthenticateAsync("ExternalCookie");
        await context.SignOutAsync("ExternalCookie");
        var providerKey = scheme.ToLowerInvariant();
        if (!external.Succeeded || external.Principal is null ||
            !external.Properties!.Items.TryGetValue("provider", out var actualProvider) || actualProvider != scheme)
            return RedirectError(callbackUrl, "external_auth_failed", providerKey);
        var providerId = external.Principal.FindFirstValue(ClaimTypes.NameIdentifier);
        var email = external.Principal.FindFirstValue(ClaimTypes.Email);
        if (string.IsNullOrWhiteSpace(providerId) || string.IsNullOrWhiteSpace(email))
            return RedirectError(callbackUrl, "provider_email_required", providerKey);

        var user = await users.FindByLoginAsync(scheme, providerId);
        if (user is null)
        {
            var existingByEmail = await users.FindByEmailAsync(email);
            if (existingByEmail is not null)
            {
                return RedirectError(callbackUrl, "account_exists_use_password", providerKey);
            }
            else
            {
                user = new CommerceUser { UserName = email, Email = email, EmailConfirmed = false };
                await using var tx = await db.Database.BeginTransactionAsync();
                try
                {
                    var created = await users.CreateAsync(user);
                    if (!created.Succeeded) return RedirectError(callbackUrl, "account_creation_failed", providerKey);
                    var linked = await users.AddLoginAsync(user, new UserLoginInfo(scheme, providerId, scheme));
                    if (!linked.Succeeded) return RedirectError(callbackUrl, "account_link_failed", providerKey);
                    await tx.CommitAsync();
                }
                catch (DbUpdateException)
                {
                    return RedirectError(callbackUrl, "account_exists_use_password", providerKey);
                }
            }
        }
        if (!string.Equals(user.Email, email, StringComparison.OrdinalIgnoreCase))
            return RedirectError(callbackUrl, "provider_email_mismatch", providerKey);
        if (await users.IsLockedOutAsync(user)) return RedirectError(callbackUrl, "account_locked", providerKey);
        if (!await users.IsEmailConfirmedAsync(user) && GoogleEmailTrust.CanConfirm(scheme, external.Principal, user.Email))
        {
            var confirmation = await users.GenerateEmailConfirmationTokenAsync(user);
            if (!(await users.ConfirmEmailAsync(user, confirmation)).Succeeded)
                return RedirectError(callbackUrl, "account_confirmation_failed", providerKey);
        }
        if (!await users.IsEmailConfirmedAsync(user))
        {
            var token = await users.GenerateEmailConfirmationTokenAsync(user);
            var encoded = WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(token));
            var configuredBase = config["Backend:PublicBaseUrl"]?.Trim().TrimEnd('/');
            string publicBaseUrl;
            if (!string.IsNullOrWhiteSpace(configuredBase) &&
                Uri.TryCreate(configuredBase, UriKind.Absolute, out var baseUri) &&
                baseUri.Scheme is "http" or "https")
            {
                publicBaseUrl = baseUri.GetLeftPart(UriPartial.Authority);
            }
            else if (Uri.TryCreate(callbackUrl, UriKind.Absolute, out var cbUri) &&
                     cbUri.Scheme is "http" or "https")
            {
                publicBaseUrl = cbUri.GetLeftPart(UriPartial.Authority);
            }
            else
            {
                publicBaseUrl = "http://localhost:5274";
            }
            var link = $"{publicBaseUrl}/api/v1/auth/confirmEmail?userId={Uri.EscapeDataString(user.Id)}&code={Uri.EscapeDataString(encoded)}";
            try { await sender.SendConfirmationLinkAsync(user, email, link); }
            catch (SmtpException) { return RedirectError(callbackUrl, "email_delivery_failed", providerKey); }
            var verifyUrl = AppendQuery(AppendQuery(AppendQuery(callbackUrl, "status", "verify_email"), "provider", providerKey), "email", email);
            return Results.Redirect(verifyUrl);
        }

        var code = WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(32));
        db.ExternalLoginTickets.Add(new ExternalLoginTicket
        {
            CodeHash = Hash(code), UserId = user.Id, ExpiresAt = DateTimeOffset.UtcNow.AddMinutes(2)
        });
        await db.SaveChangesAsync();
        return Results.Redirect(AppendQuery(AppendQuery(callbackUrl, "code", code), "provider", providerKey));
    }

    private static async Task<IResult> ExchangeExternalCode(
        ExchangeExternalCodeRequest request, HttpContext context, CommerceDbContext db,
        UserManager<CommerceUser> users, SignInManager<CommerceUser> signIn)
    {
        if (string.IsNullOrWhiteSpace(request.Code) || request.Code.Length > 200)
            return Results.BadRequest(new { error = "invalid_code" });
        await using var tx = await db.Database.BeginTransactionAsync();
        var hash = Hash(request.Code);
        var ticket = await db.ExternalLoginTickets.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[ExternalLoginTickets] WITH (UPDLOCK, HOLDLOCK, ROWLOCK) WHERE [CodeHash] = {hash}").SingleOrDefaultAsync();
        if (ticket is null || ticket.RedeemedAt is not null || ticket.ExpiresAt <= DateTimeOffset.UtcNow)
            return Results.BadRequest(new { error = "invalid_or_expired_code" });
        var user = await users.FindByIdAsync(ticket.UserId);
        if (user is null || !await users.IsEmailConfirmedAsync(user) || await users.IsLockedOutAsync(user))
            return Results.Forbid();
        ticket.RedeemedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        await context.SignInAsync(IdentityConstants.BearerScheme, await signIn.CreateUserPrincipalAsync(user));
        return Results.Empty;
    }

    private static async Task<IResult> Me(ClaimsPrincipal principal, UserManager<CommerceUser> users)
    {
        var user = await users.GetUserAsync(principal);
        if (user is null) return Results.Unauthorized();
        return Results.Ok(new { user.Id, user.Email, user.EmailConfirmed, roles = await users.GetRolesAsync(user) });
    }

    private static async Task<IResult> Logout(ClaimsPrincipal principal, UserManager<CommerceUser> users)
    {
        var user = await users.GetUserAsync(principal);
        if (user is null) return Results.Unauthorized();
        var result = await users.UpdateSecurityStampAsync(user);
        return result.Succeeded ? Results.NoContent() : Results.Problem("logout_failed", statusCode: 500);
    }

    private static string? NormalizeProvider(string provider) => provider.ToLowerInvariant() switch
    {
        "google" => "Google", "facebook" => "Facebook", _ => null
    };
    private static string Hash(string code) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(code)));
    private static IResult RedirectError(string url, string error, string? provider = null)
    {
        var next = AppendQuery(url, "error", error);
        if (!string.IsNullOrWhiteSpace(provider))
            next = AppendQuery(next, "provider", provider);
        return Results.Redirect(next);
    }
    private static string AppendQuery(string url, string key, string value) =>
        QueryHelpers.AddQueryString(url, key, value);

    public sealed record ConfirmEmailCodeRequest(string Email, string Code);
    public sealed record ExchangeExternalCodeRequest(string Code);
    public sealed record DiagnosticEmailRequest(string ToEmail);
}
