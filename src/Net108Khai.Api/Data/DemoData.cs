using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Domain;

namespace Net108Khai.Api.Data;

public static class DemoData
{
    public static async Task SeedAsync(CommerceDbContext db)
    {
        var samples = new[]
        {
            new DemoProduct("Sách kỹ năng học tập", "Sách giấy minh họa cho danh mục sách. Nội dung và giá bán chỉ dùng để thử giao diện.", "books", "/assets/products/demo-book-study.jpg", "Nhà sách Minh Khai (mẫu)", "Kho Hà Nội (mẫu)", "DEMO-BOOK-01", 89000, 12),
            new DemoProduct("Tuyển tập truyện ngắn", "Sách giấy minh họa cho trang sản phẩm và tìm kiếm. Chưa gắn bản đọc mẫu có bản quyền.", "books", "/assets/products/demo-book-stories.jpg", "Nhà sách An Bình (mẫu)", "Kho TP. Hồ Chí Minh (mẫu)", "DEMO-BOOK-02", 112000, 9),
            new DemoProduct("Sổ kế hoạch Daily Planner", "Sổ kế hoạch mở trang, sản phẩm mẫu cho cửa hàng đồ dùng học tập.", "stationery", "/assets/products/demo-planner.jpg", "Văn phòng phẩm An Phát (mẫu)", "Kho Hà Nội (mẫu)", "DEMO-STAT-01", 79000, 24),
            new DemoProduct("Bộ bút gel nhiều màu", "Bộ bút nhiều màu dùng để ghi chú và học tập, dữ liệu minh họa.", "stationery", "/assets/products/demo-pens.jpg", "Văn phòng phẩm An Phát (mẫu)", "Kho Hà Nội (mẫu)", "DEMO-STAT-02", 59000, 30),
            new DemoProduct("Bộ bút đánh dấu nhiều màu", "Bộ bút đánh dấu nhiều màu dùng để thử danh mục và bộ lọc.", "stationery", "/assets/products/demo-markers.jpg", "Văn phòng phẩm Minh Long (mẫu)", "Kho Đà Nẵng (mẫu)", "DEMO-STAT-03", 159000, 18),
            new DemoProduct("Khay đựng tài liệu để bàn", "Khay đựng tài liệu nhỏ cho góc học tập, dữ liệu minh họa.", "stationery", "/assets/products/demo-organizer.jpg", "Văn phòng phẩm Minh Long (mẫu)", "Kho Đà Nẵng (mẫu)", "DEMO-STAT-04", 139000, 7),
            new DemoProduct("Sổ tay ghi chép", "Sổ tay dùng cho lớp học và công việc, dữ liệu minh họa.", "stationery", "/assets/products/demo-notebook.jpg", "Văn phòng phẩm An Phát (mẫu)", "Kho TP. Hồ Chí Minh (mẫu)", "DEMO-STAT-05", 45000, 35),
            new DemoProduct("Bìa hồ sơ học tập", "Bìa đựng tài liệu và bài tập, dữ liệu minh họa.", "stationery", "/assets/products/demo-files.jpg", "Văn phòng phẩm Minh Long (mẫu)", "Kho Đà Nẵng (mẫu)", "DEMO-STAT-06", 32000, 40),
            Sample("Cẩm nang ghi chú hiệu quả", "Sách giấy về cách ghi chú và sắp xếp kiến thức; dữ liệu mẫu.", "books", "DEMO-BOOK-03", 98000, 14),
            Sample("Những câu chuyện tuổi học trò", "Tập truyện ngắn dành cho người đọc trẻ; dữ liệu mẫu.", "books", "DEMO-BOOK-04", 76000, 11),
            Sample("Sổ tay khám phá khoa học", "Sách kiến thức phổ thông với các chủ đề khoa học gần gũi; dữ liệu mẫu.", "books", "DEMO-BOOK-05", 125000, 8),
            Sample("Hành trình của một ý tưởng", "Sách giấy về tư duy sáng tạo và học tập; dữ liệu mẫu.", "books", "DEMO-BOOK-06", 109000, 20),
            Sample("Tuyển tập tản văn mùa hè", "Tập tản văn đọc giải trí; dữ liệu mẫu.", "books", "DEMO-BOOK-07", 88000, 6),
            Sample("Bài học từ thiên nhiên", "Sách thiếu nhi khám phá cây cối và môi trường; dữ liệu mẫu.", "books", "DEMO-BOOK-08", 69000, 17),
            Sample("Thực hành quản lý thời gian", "Sách giấy về lập kế hoạch học và làm việc; dữ liệu mẫu.", "books", "DEMO-BOOK-09", 119000, 13),
            Sample("Bức tranh về thành phố", "Tập truyện minh họa bối cảnh đô thị; dữ liệu mẫu.", "books", "DEMO-BOOK-10", 134000, 5),
            Sample("Áo thun cotton cổ tròn", "Áo mặc thường ngày; màu sắc và kích cỡ chỉ là dữ liệu mẫu.", "fashion", "DEMO-FASH-01", 149000, 23),
            Sample("Áo sơ mi tay ngắn", "Áo sơ mi kiểu dáng cơ bản; thông số bán hàng là dữ liệu mẫu.", "fashion", "DEMO-FASH-02", 229000, 16),
            Sample("Áo khoác nhẹ có khóa", "Áo khoác dùng khi đi học hoặc đi làm; dữ liệu mẫu.", "fashion", "DEMO-FASH-03", 329000, 12),
            Sample("Áo hoodie trơn", "Áo hoodie kiểu dáng đơn giản; dữ liệu mẫu.", "fashion", "DEMO-FASH-04", 289000, 9),
            Sample("Quần jeans dáng suông", "Quần jeans mặc thường ngày; dữ liệu mẫu.", "fashion", "DEMO-FASH-05", 319000, 14),
            Sample("Quần kaki đi học", "Quần kaki kiểu dáng gọn; dữ liệu mẫu.", "fashion", "DEMO-FASH-06", 269000, 18),
            Sample("Chân váy chữ A", "Chân váy dáng chữ A; dữ liệu mẫu.", "fashion", "DEMO-FASH-07", 199000, 7),
            Sample("Váy liền thân đơn sắc", "Váy mặc thường ngày; dữ liệu mẫu.", "fashion", "DEMO-FASH-08", 359000, 10),
            Sample("Mũ lưỡi trai vải", "Mũ che nắng kiểu cơ bản; dữ liệu mẫu.", "fashion", "DEMO-FASH-09", 89000, 25),
            Sample("Túi tote vải canvas", "Túi vải mang sách và đồ dùng cá nhân; dữ liệu mẫu.", "fashion", "DEMO-FASH-10", 129000, 21),
            Sample("Bút chì gỗ HB", "Bút chì dùng cho ghi chép và phác thảo; dữ liệu mẫu.", "stationery", "DEMO-STAT-07", 12000, 50),
            Sample("Thước kẻ trong suốt 30 cm", "Thước kẻ dùng trong lớp học và văn phòng; dữ liệu mẫu.", "stationery", "DEMO-STAT-08", 18000, 42),
            Sample("Giấy ghi chú nhiều màu", "Tập giấy ghi chú dạng dán; dữ liệu mẫu.", "stationery", "DEMO-STAT-09", 35000, 36),
            Sample("Băng keo giấy trang trí", "Băng keo giấy dùng đánh dấu và trang trí sổ; dữ liệu mẫu.", "stationery", "DEMO-STAT-10", 29000, 27),
            Sample("Đèn bàn học chống chói", "Đèn chiếu sáng góc học tập; thông số kỹ thuật là dữ liệu mẫu.", "tools", "DEMO-TOOL-01", 249000, 8),
            Sample("Giá đỡ sách để bàn", "Giá đỡ sách khi học và đọc; dữ liệu mẫu.", "tools", "DEMO-TOOL-02", 99000, 15),
            Sample("Hộp đựng bút để bàn", "Hộp sắp xếp bút viết trên bàn; dữ liệu mẫu.", "tools", "DEMO-TOOL-03", 65000, 22),
            Sample("Kệ tài liệu hai tầng", "Kệ để giấy và tài liệu trên bàn làm việc; dữ liệu mẫu.", "tools", "DEMO-TOOL-04", 179000, 11),
            Sample("Bảng kế hoạch để bàn", "Bảng theo dõi công việc hằng tuần; dữ liệu mẫu.", "tools", "DEMO-TOOL-05", 119000, 17),
            Sample("Đồng hồ báo thức để bàn", "Đồng hồ dùng trong góc học tập; dữ liệu mẫu.", "tools", "DEMO-TOOL-06", 159000, 6),
            Sample("Bình nước mang đi học", "Bình nước cá nhân; dung tích và chất liệu là dữ liệu mẫu.", "tools", "DEMO-TOOL-07", 89000, 24),
            Sample("Túi đựng phụ kiện học tập", "Túi sắp xếp dây và phụ kiện nhỏ; dữ liệu mẫu.", "tools", "DEMO-TOOL-08", 79000, 19),
            Sample("Miếng lót bàn làm việc", "Tấm lót bảo vệ mặt bàn; dữ liệu mẫu.", "tools", "DEMO-TOOL-09", 139000, 13),
            Sample("Giá đỡ điện thoại để bàn", "Giá đỡ điện thoại khi học trực tuyến; dữ liệu mẫu.", "tools", "DEMO-TOOL-10", 69000, 28),
            Sample("Hộp quà sổ tay và bút", "Bộ quà tặng gồm sổ và bút; dữ liệu mẫu.", "gifts", "DEMO-GIFT-01", 149000, 12),
            Sample("Bộ quà đọc sách", "Bộ quà theo chủ đề đọc sách; dữ liệu mẫu.", "gifts", "DEMO-GIFT-02", 189000, 9),
            Sample("Thiệp chúc mừng giấy mỹ thuật", "Thiệp dùng kèm quà tặng; dữ liệu mẫu.", "gifts", "DEMO-GIFT-03", 25000, 35),
            Sample("Bộ bookmark chủ đề thiên nhiên", "Bộ đánh dấu trang sách; dữ liệu mẫu.", "gifts", "DEMO-GIFT-04", 39000, 41),
            Sample("Hộp quà góc học tập", "Bộ đồ dùng nhỏ cho bàn học; dữ liệu mẫu.", "gifts", "DEMO-GIFT-05", 229000, 7),
            Sample("Bộ bút viết tặng bạn", "Bộ bút và hộp đựng làm quà; dữ liệu mẫu.", "gifts", "DEMO-GIFT-06", 99000, 26),
            Sample("Túi quà sách giấy", "Túi đựng sách để tặng; dữ liệu mẫu.", "gifts", "DEMO-GIFT-07", 49000, 32),
            Sample("Lịch để bàn minh họa", "Lịch giấy để bàn; dữ liệu mẫu.", "gifts", "DEMO-GIFT-08", 79000, 15),
            Sample("Bộ giấy ghi chú quà tặng", "Bộ giấy ghi chú đóng hộp; dữ liệu mẫu.", "gifts", "DEMO-GIFT-09", 59000, 20),
            Sample("Hộp quà khởi đầu năm học", "Bộ đồ dùng học tập làm quà; dữ liệu mẫu.", "gifts", "DEMO-GIFT-10", 199000, 10)
        };

        var existingVariants = await db.Variants.Include(v => v.Product)
            .Where(v => v.Sku.StartsWith("DEMO-"))
            .ToListAsync();
        var existingBySellerSku = existingVariants
            .ToDictionary(v => (v.SellerId, v.Sku.ToUpperInvariant()));
        var sellers = (await db.Sellers.ToListAsync()).ToDictionary(x => x.Name, StringComparer.OrdinalIgnoreCase);
        var warehouses = (await db.Warehouses.Where(x => x.IsDefault).ToListAsync())
            .ToDictionary(x => x.SellerId);
        foreach (var sample in samples)
        {
            if (!sellers.TryGetValue(sample.SellerName, out var seller))
            {
                seller = new Seller { Name = sample.SellerName };
                db.Sellers.Add(seller);
                sellers.Add(seller.Name, seller);
            }
            if (existingBySellerSku.TryGetValue((seller.Id, sample.Sku.ToUpperInvariant()), out var existing))
            {
                if (existing.Product.IsDemo)
                {
                    existing.Product.Name = sample.Name;
                    existing.Product.Description = sample.Description;
                    existing.Product.ImageUrl = sample.ImageUrl;
                }
                continue;
            }
            if (!warehouses.TryGetValue(seller.Id, out var warehouse))
            {
                warehouse = new Warehouse { SellerId = seller.Id, Code = "DEF-" + seller.Id.ToString("N").ToUpperInvariant(),
                    Name = "Kho mặc định", IsDefault = true };
                db.Warehouses.Add(warehouse);
                warehouses.Add(seller.Id, warehouse);
            }
            var variant = new ProductVariant
            {
                SellerId = seller.Id, Sku = sample.Sku, Name = "Tiêu chuẩn", PriceVnd = sample.PriceVnd, Stock = sample.Stock
            };
            db.Products.Add(new Product
            {
                Name = sample.Name, Description = sample.Description,
                Category = sample.Category, ImageUrl = sample.ImageUrl,
                SellerId = seller.Id, SellerName = sample.SellerName, WarehouseName = warehouse.Name,
                IsDemo = true, IsPublished = true, Variants = [variant]
            });
            db.WarehouseStocks.Add(new WarehouseStock { WarehouseId = warehouse.Id, VariantId = variant.Id, Quantity = sample.Stock });
            db.InventoryMovements.Add(new InventoryMovement
            {
                VariantId = variant.Id, Delta = sample.Stock, Reason = "demo_initial_stock"
            });
            db.WarehouseMovements.Add(new WarehouseMovement { WarehouseId = warehouse.Id,
                VariantId = variant.Id, Delta = sample.Stock, Reason = "demo_initial_stock" });
        }

        // Hide the two legacy samples only when their original names still match.
        var legacy = await db.Products.Include(p => p.Variants)
            .Where(p => p.Variants.Any(v => v.Sku == "DEMO-001" || v.Sku == "DEMO-002"))
            .ToListAsync();
        foreach (var product in legacy)
            if (product.Name is "Áo thun Net108Khai" or "Bình nước Net108Khai")
                product.IsPublished = false;

        await db.SaveChangesAsync();
    }

    private sealed record DemoProduct(string Name, string Description, string Category, string ImageUrl,
        string SellerName, string WarehouseName, string Sku, long PriceVnd, int Stock);

    private static DemoProduct Sample(string name, string description, string category, string sku, long priceVnd, int stock)
    {
        var number = int.Parse(sku[^2..]);
        var seller = category switch
        {
            "books" => number % 2 == 0 ? "Nhà sách An Bình (mẫu)" : "Nhà sách Minh Khai (mẫu)",
            "fashion" => number % 2 == 0 ? "Thời trang An Nhiên (mẫu)" : "Thời trang Phố Xanh (mẫu)",
            "stationery" => number % 2 == 0 ? "Văn phòng phẩm Minh Long (mẫu)" : "Văn phòng phẩm An Phát (mẫu)",
            "tools" => number % 2 == 0 ? "Đồ dùng Mộc Bàn (mẫu)" : "Góc học tập Xanh (mẫu)",
            _ => number % 2 == 0 ? "Quà tặng Nắng Mai (mẫu)" : "Quà tặng Mây Nhỏ (mẫu)"
        };
        var warehouse = (number % 3) switch
        {
            0 => "Kho Hà Nội (mẫu)",
            1 => "Kho TP. Hồ Chí Minh (mẫu)",
            _ => "Kho Đà Nẵng (mẫu)"
        };
        return new DemoProduct(name, description, category,
            $"/assets/products/{sku.ToLowerInvariant()}.svg", seller, warehouse, sku, priceVnd, stock);
    }
}
