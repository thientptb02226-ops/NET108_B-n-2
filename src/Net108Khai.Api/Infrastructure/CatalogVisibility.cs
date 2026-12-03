using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;

namespace Net108Khai.Api.Infrastructure;

public static class CatalogVisibility
{
    public static IQueryable<Product> PublicProducts(CommerceDbContext db) =>
        db.Products.AsNoTracking().Where(p => p.DeletedAt == null && p.IsPublished && p.SellerId != null &&
            db.Sellers.Any(s => s.Id == p.SellerId && s.IsActive));
}
