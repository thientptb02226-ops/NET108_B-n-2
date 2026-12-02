using System.Security.Claims;
using System.Text.RegularExpressions;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;

namespace Net108Khai.Api.Features;

public static class SellerApplicationEndpoints
{
    private static readonly Regex PhonePattern = new(@"\A\+?[0-9]{9,15}\z", RegexOptions.Compiled);

    public static void MapSellerApplicationEndpoints(this WebApplication app)
    {
        var applications = app.MapGroup("/api/v1/seller-applications")
            .RequireAuthorization().RequireRateLimiting("account");
        applications.MapPost("/", Apply);
        applications.MapGet("/me", Mine);
        app.MapGet("/api/v1/seller-memberships/me", Memberships)
            .RequireAuthorization().RequireRateLimiting("account");

        var admin = app.MapGroup("/api/v1/admin/seller-applications")
            .RequireAuthorization(policy => policy.RequireRole("Admin"));
        admin.MapGet("/", List);
        admin.MapPost("/{id:guid}/decision", Decide);
    }

    private static async Task<IResult> Apply(SellerApplicationRequest request, ClaimsPrincipal principal,
        CommerceDbContext db, CancellationToken ct)
    {
        var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Results.Unauthorized();
        var name = request.ShopName?.Trim();
        var phone = request.ContactPhone is null ? null : AddressEndpoints.NormalizePhone(request.ContactPhone);
        if (request.SellerType is not ("individual" or "business") ||
            string.IsNullOrWhiteSpace(name) || name.Length is < 3 or > 150 || name.Any(char.IsControl) ||
            phone is null || !PhonePattern.IsMatch(phone))
            return Results.Problem(statusCode: 400, title: "invalid_seller_application",
                detail: "Choose individual/business, a shop name of 3–150 characters and a valid phone number.");
        if (await db.SellerApplications.AnyAsync(x => x.UserId == userId && x.Status == "pending", ct))
            return Results.Conflict(new { error = "application_pending" });
        var application = new SellerApplication
        {
            UserId = userId, SellerType = request.SellerType,
            ShopName = name, ContactPhone = phone
        };
        db.SellerApplications.Add(application);
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException ex) when (ex.InnerException is SqlException { Number: 2601 or 2627 })
        { return Results.Conflict(new { error = "application_pending" }); }
        return Results.Created($"/api/v1/seller-applications/me", View(application));
    }

    private static async Task<IResult> Mine(ClaimsPrincipal principal, CommerceDbContext db, CancellationToken ct)
    {
        var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Results.Unauthorized();
        var items = await db.SellerApplications.AsNoTracking().Where(x => x.UserId == userId)
            .OrderByDescending(x => x.CreatedAt).Take(50).ToListAsync(ct);
        return Results.Ok(new { items = items.Select(View) });
    }

    private static async Task<IResult> Memberships(ClaimsPrincipal principal, CommerceDbContext db, CancellationToken ct)
    {
        var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Results.Unauthorized();
        var memberships = await (from member in db.SellerMemberships.AsNoTracking()
            join seller in db.Sellers.AsNoTracking() on member.SellerId equals seller.Id
            where member.UserId == userId && seller.IsActive
            orderby seller.Name
            select new { member.SellerId, SellerName = seller.Name, member.Role }).ToListAsync(ct);
        var sellerIds = memberships.Select(x => x.SellerId).ToArray();
        var warehouses = await db.Warehouses.AsNoTracking()
            .Where(x => sellerIds.Contains(x.SellerId) && x.IsActive)
            .OrderBy(x => x.Name).Select(x => new { x.SellerId, x.Id, x.Name }).ToListAsync(ct);
        return Results.Ok(memberships.Select(x => new
        {
            x.SellerId, x.SellerName, x.Role,
            warehouses = warehouses.Where(w => w.SellerId == x.SellerId)
                .Select(w => new { w.Id, w.Name })
        }));
    }

    private static async Task<IResult> List(string? status, int? page, CommerceDbContext db, CancellationToken ct)
    {
        if (status is not null and not ("pending" or "approved" or "rejected") || page is < 1 or > 10000)
            return Results.Problem(statusCode: 400, title: "invalid_query");
        var query = db.SellerApplications.AsNoTracking().AsQueryable();
        if (status is not null) query = query.Where(x => x.Status == status);
        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(x => x.CreatedAt).ThenByDescending(x => x.Id)
            .Skip(((page ?? 1) - 1) * 50).Take(50).ToListAsync(ct);
        return Results.Ok(new { items = items.Select(View), total, page = page ?? 1 });
    }

    private static async Task<IResult> Decide(Guid id, SellerDecisionRequest request,
        ClaimsPrincipal principal, CommerceDbContext db, CancellationToken ct)
    {
        var note = request.Note?.Trim();
        if (request.Status is not ("approved" or "rejected") || note?.Length > 500 ||
            (request.Status == "rejected" && string.IsNullOrWhiteSpace(note)))
            return Results.Problem(statusCode: 400, title: "invalid_decision");
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var application = (await db.SellerApplications.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[SellerApplications] WITH (UPDLOCK, HOLDLOCK) WHERE [Id] = {id}")
            .ToListAsync(ct)).SingleOrDefault();
        if (application is null) return Results.NotFound();
        if (application.Status != "pending") return Results.Conflict(new { error = "application_already_reviewed" });
        var now = DateTimeOffset.UtcNow;
        application.Status = request.Status;
        application.ReviewedAt = now;
        application.ReviewedByUserId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        application.DecisionNote = note;
        db.AdminAuditEvents.Add(new AdminAuditEvent
        {
            ActorUserId = application.ReviewedByUserId!, TargetUserId = application.UserId,
            Action = request.Status == "approved" ? "seller_approved" : "seller_rejected",
            Detail = application.Id.ToString()
        });
        Guid? warehouseId = null;
        if (request.Status == "approved")
        {
            var seller = new Seller { Name = application.ShopName };
            var warehouse = new Warehouse
            {
                SellerId = seller.Id, Code = "DEF-" + seller.Id.ToString("N").ToUpperInvariant(),
                Name = "Kho mặc định", IsDefault = true
            };
            application.SellerId = seller.Id;
            warehouseId = warehouse.Id;
            db.Sellers.Add(seller);
            db.Warehouses.Add(warehouse);
            db.SellerMemberships.Add(new SellerMembership
            {
                SellerId = seller.Id, UserId = application.UserId, Role = "SellerOwner"
            });
        }
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return Results.Ok(new { application.Id, application.Status, application.SellerId,
            defaultWarehouseId = warehouseId, application.ReviewedAt });
    }

    private static object View(SellerApplication item) => new
    {
        item.Id, item.SellerType, item.ShopName, item.ContactPhone, item.Status,
        item.SellerId, item.CreatedAt, item.ReviewedAt, item.DecisionNote
    };

    public sealed record SellerApplicationRequest(string? SellerType, string? ShopName, string? ContactPhone);
    public sealed record SellerDecisionRequest(string Status, string? Note);
}
