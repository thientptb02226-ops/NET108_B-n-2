using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;

namespace Net108Khai.Api.Features;

public static class AdminStaffEndpoints
{
    private static readonly string[] AssignableRoles = ["CatalogManager", "InventoryManager", "SupportAgent"];

    public static void MapAdminStaffEndpoints(this WebApplication app)
    {
        var staff = app.MapGroup("/api/v1/admin/staff")
            .RequireAuthorization(policy => policy.RequireRole("Admin"));
        staff.MapGet("/", List);
        staff.MapGet("/roles", () => Results.Ok(new { items = AssignableRoles }));
        staff.MapGet("/audit", ListAudit);
        staff.MapPost("/{id}/roles", SetRole);
        staff.MapPost("/{id}/lock", SetLock);
    }

    private static async Task<IResult> ListAudit(int? page, CommerceDbContext db, CancellationToken ct)
    {
        if (page is < 1 or > 10000) return Results.BadRequest(new { error = "invalid_page" });
        var p = page ?? 1;
        var query = db.AdminAuditEvents.AsNoTracking();
        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(x => x.CreatedAt).ThenByDescending(x => x.Id)
            .Skip((p - 1) * 20).Take(20)
            .Select(x => new { x.Id, x.ActorUserId, x.TargetUserId, x.Action, x.Detail, x.CreatedAt })
            .ToListAsync(ct);
        return Results.Ok(new { items, total, page = p });
    }

    private static async Task<IResult> List(string? q, int? page, int? pageSize,
        CommerceDbContext db, CancellationToken ct)
    {
        if (q?.Length > 100 || page is < 1 or > 10000 || pageSize is < 1 or > 50)
            return Results.BadRequest(new { error = "invalid_query" });
        var p = page ?? 1;
        var size = pageSize ?? 20;
        var query = db.Users.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim();
            query = query.Where(x => x.Email != null && EF.Functions.Like(x.Email, $"%{term}%"));
        }
        var total = await query.CountAsync(ct);
        var users = await query.OrderBy(x => x.Email).ThenBy(x => x.Id)
            .Skip((p - 1) * size).Take(size)
            .Select(x => new { x.Id, x.Email, x.EmailConfirmed, x.LockoutEnd, x.AccessFailedCount })
            .ToListAsync(ct);
        var ids = users.Select(x => x.Id).ToArray();
        var assignments = await (from link in db.UserRoles.AsNoTracking()
            join role in db.Roles.AsNoTracking() on link.RoleId equals role.Id
            where ids.Contains(link.UserId)
            select new { link.UserId, role.Name }).ToListAsync(ct);
        var rolesByUser = assignments.GroupBy(x => x.UserId).ToDictionary(
            x => x.Key, x => x.Select(y => y.Name!).OrderBy(y => y).ToArray());
        return Results.Ok(new
        {
            items = users.Select(x => new
            {
                x.Id, x.Email, x.EmailConfirmed, x.AccessFailedCount,
                isLocked = x.LockoutEnd > DateTimeOffset.UtcNow,
                roles = rolesByUser.GetValueOrDefault(x.Id) ?? []
            }),
            page = p, pageSize = size, total
        });
    }

    private static async Task<IResult> SetRole(string id, RoleChangeRequest request,
        ClaimsPrincipal actor, UserManager<CommerceUser> users, CommerceDbContext db, CancellationToken ct)
    {
        if (!AssignableRoles.Contains(request.Role, StringComparer.Ordinal))
            return Results.BadRequest(new { error = "invalid_role" });
        if (id == actor.FindFirstValue(ClaimTypes.NameIdentifier))
            return Results.Conflict(new { error = "cannot_change_own_roles" });
        var user = await users.FindByIdAsync(id);
        if (user is null) return Results.NotFound();
        if (!user.EmailConfirmed) return Results.Conflict(new { error = "email_not_confirmed" });
        var hasRole = await users.IsInRoleAsync(user, request.Role);
        if (hasRole == request.Enabled) return Results.NoContent();
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var result = request.Enabled
            ? await users.AddToRoleAsync(user, request.Role)
            : await users.RemoveFromRoleAsync(user, request.Role);
        if (!result.Succeeded) return Results.Problem("Could not update staff role.");
        var stamp = await users.UpdateSecurityStampAsync(user);
        if (!stamp.Succeeded) return Results.Problem("Could not update account security stamp.");
        if (request.Role == "InventoryManager" && !request.Enabled)
            await db.WarehouseUserGrants.Where(x => x.UserId == id).ExecuteDeleteAsync(ct);
        db.AdminAuditEvents.Add(new AdminAuditEvent
        {
            ActorUserId = actor.FindFirstValue(ClaimTypes.NameIdentifier)!, TargetUserId = id,
            Action = request.Enabled ? "role_granted" : "role_revoked", Detail = request.Role
        });
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return Results.NoContent();
    }

    private static async Task<IResult> SetLock(string id, LockRequest request,
        ClaimsPrincipal actor, UserManager<CommerceUser> users, CommerceDbContext db, CancellationToken ct)
    {
        if (id == actor.FindFirstValue(ClaimTypes.NameIdentifier))
            return Results.Conflict(new { error = "cannot_lock_self" });
        var user = await users.FindByIdAsync(id);
        if (user is null) return Results.NotFound();
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var enabled = await users.SetLockoutEnabledAsync(user, true);
        if (!enabled.Succeeded) return Results.Problem("Could not update account lockout.");
        var result = await users.SetLockoutEndDateAsync(user,
            request.Locked ? DateTimeOffset.UtcNow.AddYears(100) : null);
        if (!result.Succeeded) return Results.Problem("Could not update account lockout.");
        var stamp = await users.UpdateSecurityStampAsync(user);
        if (!stamp.Succeeded) return Results.Problem("Could not update account security stamp.");
        db.AdminAuditEvents.Add(new AdminAuditEvent
        {
            ActorUserId = actor.FindFirstValue(ClaimTypes.NameIdentifier)!, TargetUserId = id,
            Action = request.Locked ? "account_locked" : "account_unlocked", Detail = "Account lockout changed"
        });
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return Results.NoContent();
    }

    public sealed record RoleChangeRequest(string Role, bool Enabled);
    public sealed record LockRequest(bool Locked);
}
