# Kết nối SQL Server và các tiện ích Commerce

**Phạm vi:** ứng dụng Commerce `.NET 10` trong `src/Net108Khai.Api`, không phải DBUtil/FileUtil của Lab 3/4. Ngày kiểm 2026-11-15 trên Windows LocalDB. Đây là nền kỹ thuật W02; không xác nhận toàn bộ schema mục tiêu hoặc hạ tầng Docker.

## Nguồn cấu hình và ranh giới secret

`Program.cs` đọc `ConnectionStrings:Commerce` rồi đăng ký `CommerceDbContext` với `UseSqlServer`. Development lấy connection string từ `appsettings.Development.json`; Compose tiêm `ConnectionStrings__Commerce` từ biến môi trường. EF design-time dùng `CommerceDbContextFactory` để tạo migration. Production phải cấp secret bên ngoài repo, chứng chỉ SQL Server tin cậy, tài khoản DB ít quyền và đường lưu Data Protection key bền vững. Không dùng mật khẩu SA mẫu hoặc `TrustServerCertificate=True` của môi trường dev cho production.

Ứng dụng **không tự chạy migration lúc nhận HTTP**. Lệnh `--migrate` áp dụng migration rồi seed sản phẩm mẫu chỉ khi Development và `Demo:SeedProducts=true`; Compose chạy service `migrate` trước API. Lệnh `--verify-db` mới chỉ đọc CSDL, không tạo/xóa/cập nhật bảng hoặc dữ liệu.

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
| `CommerceDbContextFactory` | Tạo context design-time cho `dotnet ef`; connection mặc định chỉ phục vụ dev. |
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
