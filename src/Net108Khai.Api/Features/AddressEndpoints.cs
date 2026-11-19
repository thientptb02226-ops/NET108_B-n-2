using System.Data;
using System.Security.Claims;
using System.Text.RegularExpressions;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;

namespace Net108Khai.Api.Features;

public static class AddressEndpoints
{
    private static readonly Regex PhonePattern = new(@"^\+?[0-9]{9,15}$", RegexOptions.Compiled);

    public static void MapAddressEndpoints(this WebApplication app)
    {
        var addresses = app.MapGroup("/api/v1/me/addresses").RequireAuthorization().RequireRateLimiting("account");
        addresses.MapGet("/", List);
        addresses.MapGet("/{id:guid}", Get);
        addresses.MapPost("/", Create);
        addresses.MapPut("/{id:guid}", Update);
        addresses.MapDelete("/{id:guid}", Delete);
    }

    private static async Task<IResult> List(ClaimsPrincipal user, CommerceDbContext db, CancellationToken ct)
    {
        var userId = user.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Results.Unauthorized();
        var items = await db.CustomerAddresses.AsNoTracking().Where(x => x.UserId == userId)
            .OrderByDescending(x => x.IsDefault).ThenByDescending(x => x.CreatedAt).ThenBy(x => x.Id)
            .ToListAsync(ct);
        return Results.Ok(new { items = items.Select(ToView) });
    }

    private static async Task<IResult> Get(Guid id, ClaimsPrincipal user, CommerceDbContext db, CancellationToken ct)
    {
        var userId = user.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Results.Unauthorized();
        var address = await db.CustomerAddresses.AsNoTracking()
            .SingleOrDefaultAsync(x => x.Id == id && x.UserId == userId, ct);
        return address is null ? Results.NotFound() : Results.Ok(ToView(address));
    }

    private static async Task<IResult> Create(AddressRequest request, ClaimsPrincipal user, CommerceDbContext db, CancellationToken ct)
    {
        var userId = user.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Results.Unauthorized();
        var error = Validate(request);
        if (error is not null) return Invalid(error);
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        var isDefault = request.IsDefault || !await db.CustomerAddresses.AnyAsync(x => x.UserId == userId, ct);
        if (isDefault)
            await db.CustomerAddresses.Where(x => x.UserId == userId && x.IsDefault)
                .ExecuteUpdateAsync(s => s.SetProperty(x => x.IsDefault, false), ct);
        var address = new CustomerAddress
        {
            UserId = userId,
            RecipientName = request.RecipientName!.Trim(),
            Phone = NormalizePhone(request.Phone!),
            AddressLine = request.AddressLine!.Trim(),
            Ward = string.IsNullOrWhiteSpace(request.Ward) ? null : request.Ward.Trim(),
            District = request.District!.Trim(),
            City = request.City!.Trim(),
            IsDefault = isDefault
        };
        db.CustomerAddresses.Add(address);
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException ex) when (ex.InnerException is SqlException { Number: 2601 or 2627 })
        { return Results.Problem(statusCode: 409, title: "address_conflict", detail: "Address changed concurrently. Please retry."); }
        await tx.CommitAsync(ct);
        return Results.Created($"/api/v1/me/addresses/{address.Id}", ToView(address));
    }

    private static async Task<IResult> Update(Guid id, AddressRequest request, ClaimsPrincipal user, CommerceDbContext db, CancellationToken ct)
    {
        var userId = user.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Results.Unauthorized();
        var error = Validate(request);
        if (error is not null) return Invalid(error);
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        var address = await db.CustomerAddresses.SingleOrDefaultAsync(x => x.Id == id && x.UserId == userId, ct);
        if (address is null) return Results.NotFound();
        if (request.IsDefault)
            await db.CustomerAddresses.Where(x => x.UserId == userId && x.Id != id && x.IsDefault)
                .ExecuteUpdateAsync(s => s.SetProperty(x => x.IsDefault, false), ct);
        address.RecipientName = request.RecipientName!.Trim();
        address.Phone = NormalizePhone(request.Phone!);
        address.AddressLine = request.AddressLine!.Trim();
        address.Ward = string.IsNullOrWhiteSpace(request.Ward) ? null : request.Ward.Trim();
        address.District = request.District!.Trim();
        address.City = request.City!.Trim();
        address.IsDefault = request.IsDefault;
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException ex) when (ex.InnerException is SqlException { Number: 2601 or 2627 })
        { return Results.Problem(statusCode: 409, title: "address_conflict", detail: "Address changed concurrently. Please retry."); }
        await tx.CommitAsync(ct);
        return Results.Ok(ToView(address));
    }

    private static async Task<IResult> Delete(Guid id, ClaimsPrincipal user, CommerceDbContext db, CancellationToken ct)
    {
        var userId = user.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Results.Unauthorized();
        var deleted = await db.CustomerAddresses.Where(x => x.Id == id && x.UserId == userId).ExecuteDeleteAsync(ct);
        return deleted == 0 ? Results.NotFound() : Results.NoContent();
    }

    internal static string? Validate(AddressRequest request)
    {
        if (!ValidText(request.RecipientName, 100) || !ValidText(request.AddressLine, 250) ||
            !ValidText(request.District, 100) || !ValidText(request.City, 100) ||
            (request.Ward is not null && request.Ward.Trim().Length > 0 && !ValidText(request.Ward, 100)))
            return "Recipient and address fields are required and must be within their length limits.";
        return request.Phone is null || !PhonePattern.IsMatch(NormalizePhone(request.Phone))
            ? "Phone must contain 9 to 15 digits, optionally prefixed with +." : null;
    }

    private static bool ValidText(string? value, int maxLength) =>
        !string.IsNullOrWhiteSpace(value) && value.Trim().Length <= maxLength && !value.Any(char.IsControl);
    internal static string NormalizePhone(string phone) => Regex.Replace(phone.Trim(), @"[\s.\-]", "");
    private static IResult Invalid(string detail) => Results.Problem(statusCode: 400, title: "invalid_address", detail: detail);
    private static object ToView(CustomerAddress address) => new
    {
        address.Id, address.RecipientName, address.Phone, address.AddressLine,
        address.Ward, address.District, address.City, address.IsDefault, address.CreatedAt
    };
}

public sealed record AddressRequest(string? RecipientName, string? Phone, string? AddressLine,
    string? Ward, string? District, string? City, bool IsDefault);
