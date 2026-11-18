# Kết nối SQL Server và các tiện ích Commerce

**Phạm vi:** ứng dụng Commerce `.NET 10` trong `src/Net108Khai.Api`, không phải DBUtil/FileUtil của Lab 3/4. Ngày kiểm 2026-11-15 trên Windows LocalDB. Đây là nền kỹ thuật W02; không xác nhận toàn bộ schema mục tiêu hoặc hạ tầng Docker.

## Nguồn cấu hình và ranh giới secret

`Program.cs` đọc `ConnectionStrings:Commerce` rồi đăng ký `CommerceDbContext` với `UseSqlServer`. Development lấy connection string từ `appsettings.Development.json`; Compose tiêm `ConnectionStrings__Commerce` từ biến môi trường. EF design-time dùng `CommerceDbContextFactory` để tạo migration. Production phải cấp secret bên ngoài repo, chứng chỉ SQL Server tin cậy, tài khoản DB ít quyền và đường lưu Data Protection key bền vững. Không dùng mật khẩu SA mẫu hoặc `TrustServerCertificate=True` của môi trường dev cho production.

Ứng dụng **không tự chạy migration lúc nhận HTTP**. Lệnh `--migrate` áp dụng migration rồi seed sản phẩm mẫu chỉ khi Development và `Demo:SeedProducts=true`; Compose chạy service `migrate` trước API. Lệnh `--verify-db` mới chỉ đọc CSDL, không tạo/xóa/cập nhật bảng hoặc dữ liệu.

## Dữ liệu mẫu cho trang cửa hàng

Migration `CatalogDemoMetadata` bổ sung loại hàng, đường dẫn ảnh, tên người bán/kho để API trả đủ dữ liệu hiển thị. Seed Development tạo 8 sản phẩm mẫu (2 sách giấy, 6 đồ dùng học tập), SKU `DEMO-BOOK-*` và `DEMO-STAT-*`; chạy lại không nhân đôi SKU hay bút toán tồn đầu. Ảnh HD lưu trong `Chatbot-Frontend/public/assets/products`. API trả `isDemo: true` để giao diện ghi rõ “Dữ liệu mẫu”. Tên người bán/kho hiện chỉ là thông tin hiển thị; chưa có bảng và quy trình nhiều người bán/nhiều kho hoàn chỉnh. Giá và tồn mẫu không phải giá niêm yết hay cam kết bán hàng thật. Ảnh minh họa loại sản phẩm, chưa phải ảnh của SKU thật.

Nguồn ảnh mẫu tải ngày 2026-11-17 theo [Unsplash License](https://unsplash.com/license). Giấy phép cho phép sử dụng trên website thương mại; ghi nguồn để nhóm thay ảnh sản phẩm thật khi có hàng và quyền sử dụng:

| Ảnh trong dự án | Trang nguồn |
| --- | --- |
| `demo-book-study.jpg` | [Martin de Arriba](https://unsplash.com/photos/stack-of-books-on-white-table-EuCpEo1BKZQ) |
| `demo-book-stories.jpg` | [Ryan Graybill](https://unsplash.com/photos/opened-book-on-table-MPkstF4BmCQ) |
| `demo-planner.jpg` | [Walls.io](https://unsplash.com/photos/a-planner-with-a-pen-on-top-of-it-SVSv55PttQk) |
| `demo-pens.jpg` | [Urja Bhatt](https://unsplash.com/photos/a-bunch-of-different-colored-pens-and-markers-P2KEsAsvszo) |
| `demo-markers.jpg` | [Mel Poole](https://unsplash.com/photos/multi-colored-pen-lot-on-white-background-6Hn-OWmhZUw) |
| `demo-organizer.jpg` | [Sou Jest](https://unsplash.com/photos/white-office-organizer-with-files-on-desk-V-OCHNjTLAU) |
| `demo-notebook.jpg` | [Fiona Murray-deGraaff](https://unsplash.com/photos/a-notepad-pen-and-paper-clips-on-a-white-surface-wFJYe_LC1vM) |
| `demo-files.jpg` | [Future Canvas](https://unsplash.com/photos/translucent-file-folder-with-stacked-papers-83edEXnYaH8) |

Với SQL Server LocalDB trên Windows, chạy lệnh sau trong thư mục gốc dự án rồi mở `http://localhost:3000` (frontend chuyển `/api` tới API tại cổng 5274):

```powershell
$env:Demo__SeedProducts = 'true'
dotnet run --project src/Net108Khai.Api -- --migrate
dotnet run --project src/Net108Khai.Api
```

Trong Docker, service `migrate` của `compose.yaml` đã bật cờ seed tương ứng. Không bật cờ này trên production; không đưa database Development có sản phẩm mẫu vào production.

**Kiểm tra 2026-11-17:** LocalDB có 2 migration; `--verify-db` PASS. Chạy seed hai lần, `GET /api/v1/products?pageSize=50` vẫn trả đúng 8 sản phẩm mẫu; tìm `q=bút` trả 3 kết quả; cả 8 đường dẫn ảnh đều có file. Frontend gọi API qua proxy cổng 3000 nhận đủ 8 sản phẩm. Docker Engine trên máy hiện không chạy nên chưa kiểm thử đường Compose.

```powershell
sqllocaldb start MSSQLLocalDB
dotnet build Net108Khai.slnx
dotnet run --project src/Net108Khai.Api -- --verify-db
```

Nếu dùng SQL Server khác, đặt `ConnectionStrings__Commerce` trong môi trường trước khi chạy. `--verify-db` kiểm provider SQL Server, mở kết nối, có migration đã áp dụng, không có migration chờ và đọc thử bảng Identity, Products, ProductVariants, Carts, Orders. Lỗi sẽ làm process thất bại; thông báo PASS không chứa connection string hay mật khẩu.

**Bằng chứng thực:** LocalDB 17.0.4025.3, database `net108khai`, migration `20261111100131_SqlServerInitial` trong `dbo.__EFMigrationsHistory`, 15 bảng schema `commerce`. `dotnet build Net108Khai.slnx` 0 lỗi/0 cảnh báo. `--verify-db` trả `PASS: SQL Server connection, 1 applied migration(s), Identity/Catalog/Cart/Order tables readable.` API Development chạy cục bộ và `GET http://127.0.0.1:8091/health/ready` trả `{ "status": "ready" }`.

## Kiểm kê lớp tiện ích và trách nhiệm

| Thành phần hiện có | Trách nhiệm đã kiểm/giới hạn |
| --- | --- |
| `CommerceDbContext` + migration | Ánh xạ Code First baseline, check/unique/index cho sản phẩm, tồn tổng, giỏ và đơn. Chưa phải schema nhiều seller/kho. |
| `CommerceDbContextFactory` | Tạo context design-time cho `dotnet ef`; yêu cầu `ConnectionStrings__Commerce` từ môi trường, không dùng mật khẩu mặc định. |
| `DatabaseDiagnostics` | Kiểm read-only provider, kết nối, migration và bảng đại diện qua `--verify-db`; chạy LocalDB thành công. |
| `/health/ready` | Truy vấn bảng Products để phát hiện DB chưa sẵn; đã trả `ready` qua HTTP localhost. |
| `AdminBootstrap` | Bootstrap Admin và cấp role từ cấu hình CLI; role seller scoped chưa có. |
| `SmtpIdentityEmailSender` | Gửi mã email qua SMTP cấu hình; Mailpit/SMTP thật chưa kiểm lại trong lượt này. |
| `OrderExpiryWorker` | Hết hạn đơn chờ và hoàn tồn baseline; cần thay theo reservation/kho khi migration target. |
| ASP.NET Data Protection/Identity | Hash mật khẩu, token, khóa bền vững và cấu hình OAuth; provider thật chưa kiểm. |

**Cần xây sau W02:** dịch vụ quote/tính tiền theo chính sách đã duyệt; seller membership resolver; warehouse stock allocator/ledger; migration/backfill checker; object storage cho ảnh/chương; outbox/inbox; payment/shipping adapters; knowledge/tool gateway. Chúng là domain/infrastructure services có test riêng, không tạo lớp `Utils` chung cho logic tiền/quyền/tồn. FileUtil của Lab 4 là bài thực hành riêng, không được coi là upload Commerce production.

## Cổng kiểm trước khi phát triển tiếp

1. Chốt C01/W01: seller và kho thật, giá/thuế, giao/hoàn, quyền đọc mẫu, AI/retention/SLO.
2. Duyệt [schema mục tiêu](COMMERCE-DATABASE-DESIGN.md) và contract với Antigravity. Migration theo expand/backfill/contract; test DB trống và bản sao có dữ liệu.
3. Khi Docker Engine sẵn, chạy `docker compose config --quiet`, `docker compose up --build -d`, `/health/ready` và `./scripts/smoke.ps1`. Lượt hiện tại Docker Engine không chạy, vì vậy không ghi kết quả Compose là PASS.
