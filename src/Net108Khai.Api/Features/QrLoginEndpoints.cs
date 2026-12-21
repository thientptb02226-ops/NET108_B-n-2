using System.Collections.Concurrent;
using System.Security.Claims;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Identity;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;

namespace Net108Khai.Api.Features;

public static class QrLoginEndpoints
{
    private sealed class QrLoginSession
    {
        public string SessionId { get; init; } = "";
        public DateTimeOffset CreatedAtUtc { get; init; }
        public DateTimeOffset ExpiresAtUtc { get; init; }
        public string Status { get; set; } = "pending"; // pending | scanned | approved | rejected | consumed
        public string? ApprovedUserId { get; set; }
        public string? ApprovedEmail { get; set; }
        public object SyncRoot { get; } = new();
    }

    private const int MaxActiveSessions = 500;
    private static readonly ConcurrentDictionary<string, QrLoginSession> Sessions = new();
    private static readonly TimeSpan SessionLifetime = TimeSpan.FromMinutes(2);

    private static void PruneExpired()
    {
        var now = DateTimeOffset.UtcNow;
        foreach (var kv in Sessions)
        {
            if (kv.Value.ExpiresAtUtc <= now || kv.Value.Status == "consumed")
            {
                Sessions.TryRemove(kv.Key, out _);
            }
        }
    }

    private static string CreateRandomSessionId()
    {
        var bytes = RandomNumberGenerator.GetBytes(24);
        return Convert.ToBase64String(bytes)
            .Replace('+', '-')
            .Replace('/', '_')
            .TrimEnd('=');
    }

    public static WebApplication MapQrLoginEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/v1/auth/qr");

        // 1. PC creates a short-lived QR login session (2 minutes)
        group.MapPost("/create", () =>
        {
            PruneExpired();
            if (Sessions.Count >= MaxActiveSessions)
            {
                return Results.StatusCode(StatusCodes.Status429TooManyRequests);
            }
            var now = DateTimeOffset.UtcNow;
            var sessionId = CreateRandomSessionId();
            var session = new QrLoginSession
            {
                SessionId = sessionId,
                CreatedAtUtc = now,
                ExpiresAtUtc = now.Add(SessionLifetime),
                Status = "pending"
            };
            Sessions[sessionId] = session;

            return Results.Ok(new
            {
                sessionId,
                status = session.Status,
                expiresAtUtc = session.ExpiresAtUtc,
                expiresInSeconds = (int)SessionLifetime.TotalSeconds
            });
        }).AllowAnonymous().RequireRateLimiting("auth");

        // 2. Phone notifies server that QR was scanned (optional UX feedback on PC)
        group.MapPost("/{sessionId}/scan", (string sessionId) =>
        {
            if (!Sessions.TryGetValue(sessionId, out var session) || session.ExpiresAtUtc <= DateTimeOffset.UtcNow)
            {
                return Results.NotFound(new { status = "expired", message = "Mã QR đã hết hạn hoặc không tồn tại." });
            }

            lock (session.SyncRoot)
            {
                if (session.Status == "pending")
                {
                    session.Status = "scanned";
                }
            }

            return Results.Ok(new { status = session.Status, expiresAtUtc = session.ExpiresAtUtc });
        }).AllowAnonymous().RequireRateLimiting("auth");

        // 3. Authenticated phone approves the QR login session
        group.MapPost("/{sessionId}/approve", async (
            string sessionId,
            ClaimsPrincipal principal,
            UserManager<CommerceUser> userManager) =>
        {
            if (!Sessions.TryGetValue(sessionId, out var session) || session.ExpiresAtUtc <= DateTimeOffset.UtcNow)
            {
                return Results.NotFound(new { status = "expired", message = "Mã QR đã hết hạn. Vui lòng tạo mã mới trên máy tính." });
            }

            var user = await userManager.GetUserAsync(principal);
            if (user is null)
            {
                return Results.Unauthorized();
            }
            if (await userManager.IsLockedOutAsync(user) || !await userManager.IsEmailConfirmedAsync(user))
            {
                return Results.Forbid();
            }

            lock (session.SyncRoot)
            {
                if (session.Status is "consumed" or "rejected")
                {
                    return Results.Conflict(new { status = session.Status, message = "Phiên đăng nhập QR này không còn hợp lệ." });
                }

                session.ApprovedUserId = user.Id;
                session.ApprovedEmail = user.Email;
                session.Status = "approved";
            }

            return Results.Ok(new { ok = true, status = "approved", email = user.Email });
        }).RequireAuthorization().RequireRateLimiting("auth");

        // 4. Authenticated phone rejects the QR login session
        group.MapPost("/{sessionId}/reject", async (
            string sessionId,
            ClaimsPrincipal principal,
            UserManager<CommerceUser> userManager) =>
        {
            if (!Sessions.TryGetValue(sessionId, out var session) || session.ExpiresAtUtc <= DateTimeOffset.UtcNow)
            {
                return Results.NotFound(new { status = "expired" });
            }

            var user = await userManager.GetUserAsync(principal);
            if (user is null)
            {
                return Results.Unauthorized();
            }

            lock (session.SyncRoot)
            {
                if (session.Status is "pending" or "scanned" || session.ApprovedUserId == user.Id)
                {
                    session.Status = "rejected";
                }
            }

            return Results.Ok(new { ok = true, status = "rejected" });
        }).RequireAuthorization().RequireRateLimiting("auth");

        // 5. PC polls status; once approved, issues official Identity Bearer token once
        group.MapGet("/{sessionId}/status", async (
            string sessionId,
            UserManager<CommerceUser> userManager,
            SignInManager<CommerceUser> signInManager) =>
        {
            if (!Sessions.TryGetValue(sessionId, out var session) || session.ExpiresAtUtc <= DateTimeOffset.UtcNow)
            {
                Sessions.TryRemove(sessionId, out _);
                return Results.Ok(new { status = "expired" });
            }

            string? approvedUserId = null;
            string currentStatus;
            lock (session.SyncRoot)
            {
                currentStatus = session.Status;
                if (currentStatus == "approved" && !string.IsNullOrWhiteSpace(session.ApprovedUserId))
                {
                    approvedUserId = session.ApprovedUserId;
                    session.Status = "consumed";
                }
            }

            if (approvedUserId is not null)
            {
                Sessions.TryRemove(sessionId, out _);
                var user = await userManager.FindByIdAsync(approvedUserId);
                if (user is null || await userManager.IsLockedOutAsync(user) || !await userManager.IsEmailConfirmedAsync(user))
                {
                    return Results.Ok(new { status = "expired" });
                }

                var claimsPrincipal = await signInManager.CreateUserPrincipalAsync(user);
                return Results.SignIn(claimsPrincipal, authenticationScheme: IdentityConstants.BearerScheme);
            }

            return Results.Ok(new
            {
                status = currentStatus,
                expiresAtUtc = session.ExpiresAtUtc
            });
        }).AllowAnonymous().RequireRateLimiting("account");

        return app;
    }
}
