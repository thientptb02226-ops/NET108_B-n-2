# Vận hành SQL Server cho Commerce

Áp dụng cho `src/Net108Khai.Api` (EF Core Code First), không áp dụng cho CSDL bài Lab 3/Assignment. Không chạy migration trên dữ liệu đang dùng trước khi có backup và đã thử trên bản sao. Giữ mật khẩu SQL Server trong biến môi trường hoặc secret của máy, không ghi vào Git.

## Chạy trên máy nhóm

```powershell
dotnet build src/Net108Khai.Api -c Release
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:ConnectionStrings__Commerce = 'Server=(localdb)\MSSQLLocalDB;Database=net108khai;Trusted_Connection=True;TrustServerCertificate=True'
dotnet run --project src/Net108Khai.Api -c Release --no-build -- --migrate
dotnet run --project src/Net108Khai.Api -c Release --no-build --launch-profile http
```

API chạy tại `http://localhost:5274`; `GET /health/ready` phải trả `ready`. Dữ liệu sản phẩm mẫu chỉ được seed ở môi trường Development khi chạy migrator và bật cấu hình seed. Kiểm thử nghiệp vụ trên database tạm bằng `./scripts/warehouse-integration-smoke.ps1`; script tự xóa database tạm do nó tạo, không xóa `net108khai`.

## Script T-SQL có phiên bản

Chạy `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/export-commerce-sql.ps1` sau khi tạo migration. Script build Release, kiểm model không còn thay đổi chưa có migration, rồi sinh `scripts/sql/commerce-through-<migration cuối>.sql` dạng idempotent. File hiện tại là `commerce-through-20261202060212_WarehouseTransfers.sql`. Khi thêm migration mới phải sinh lại artifact; không sửa thủ công file SQL để khác source migration.

Kiểm Docker riêng bằng `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/docker-commerce-smoke.ps1`. Script tạo project/volume/image tag ngẫu nhiên, dùng overlay `scripts/compose-verification.yaml` và cổng 15433/18088/18025/11025; từ chối nếu cổng bận. Nó kiểm migration cuối theo source, ready/OpenAPI, OTP/reset qua Mailpit và phiên sau restart, rồi dọn đúng tài nguyên kiểm thử. Ngày 2026-12-02 bài này exit 0 với WarehouseTransfers; không áp migration vào DB chính.

Kiểm bằng `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/sql-migration-smoke.ps1`. Bài thử tạo SQL Server DB trống, chạy T-SQL, seed 50 SKU và tài khoản, chạy lại và so dữ liệu, rollback phần bảng mới rỗng trên fixture riêng, backup/restore sang tên DB và MDF/LDF khác, sau đó forward upgrade bằng T-SQL và đối soát. Tài liệu tri thức version cũ phải được giữ trong baseline revision đúng một lần. Script chỉ xóa hai DB có tiền tố kiểm thử và suffix ngẫu nhiên do chính nó tạo.

Khi áp script vào môi trường đang dùng, người vận hành chọn đúng SQL Server và database đích, có backup kiểm chứng và dùng `sqlcmd -b -x -i <file.sql>`; kết nối/quyền/chứng chỉ lấy từ môi trường của người vận hành. Cờ `-b` dừng khi SQL lỗi, `-x` tắt thay thế biến sqlcmd. Bản sqlcmd Go trên máy kiểm thử đọc UTF-8 mặc định và không hỗ trợ `-f`; không thêm cờ này vào lệnh của bản Go. Script dựa vào `__EFMigrationsHistory`; không chuyển dữ liệu từ PostgreSQL và không được dùng để ghi đè schema khác tùy ý.

Các backfill thêm SellerId dùng EXEC với SQL literal đã escape để SQL Server bind cột sau ALTER TABLE trong batch idempotent. Bài thử DB trống đã tái hiện lỗi Invalid column name trước khi sửa và qua sau khi sinh lại script.

## Sao lưu, kiểm tra và phục hồi

Ví dụ LocalDB; thay tên và đường dẫn bằng bản backup thực tế trước khi chạy. Thư mục `.artifacts/` là nơi lưu backup cục bộ, không commit.

```powershell
$pipeName = (sqllocaldb info MSSQLLocalDB | Select-String 'Instance pipe name:' | ForEach-Object { $_.ToString().Split(':',2)[1].Trim() })
New-Item -ItemType Directory -Force .artifacts | Out-Null
$backupPath = Join-Path (Resolve-Path .artifacts).Path 'net108khai-before-change.bak'
sqlcmd -S $pipeName -d master -E -b -Q "BACKUP DATABASE [net108khai] TO DISK=N'$backupPath' WITH COPY_ONLY, INIT, CHECKSUM"
sqlcmd -S $pipeName -d master -E -b -Q "RESTORE VERIFYONLY FROM DISK=N'$backupPath' WITH CHECKSUM"
```

`VERIFYONLY` chưa chứng minh ứng dụng đọc được dữ liệu. Khi thử phục hồi, dùng một tên database **khác** và đường dẫn MDF/LDF khác; kiểm tổng SKU, tồn và đơn với bản gốc. Đợt kiểm ngày 30/11/2026 đã phục hồi backup của `net108khai` vào `net108khai_restore_check_20261130`, đọc được 50 SKU và tổng tồn 949. Các migration `CheckoutBatches`, `ReadingSamples`, `OrderShipments`, `CommerceOutbox`, `ReturnCases`, `KnowledgeDocuments` cũng đã được rollback/forward trên bản sao trước khi áp vào database chính. Rollback các bảng kiện, outbox, đổi trả hoặc tri thức từ chối khi đã có dữ liệu để tránh mất dữ liệu.

## Nhật ký gọi AI

Migration `20261202020634_AiInvocations` tạo bảng metadata cuộc gọi; rollback bị chặn khi đã có dữ liệu. Dùng API Admin `/api/v1/admin/ai/invocations` để lọc theo statusCode hoặc incompleteOnly. Bản ghi chưa completedAt có nghĩa kết quả ghi nhận chưa hoàn tất; không tự gửi lại request và không mặc định provider chưa tính phí. Kiểm trace ID, log mã invocation, kết nối DB và báo cáo provider trước khi đối soát.

Không lưu prompt, nội dung người dùng, catalog, phản hồi model hoặc API key trong bảng/log này. UsageStatus reported chỉ phản ánh token do provider báo; not_reported/invalid giữ null và chi phí chưa có dữ liệu. Khi thay system prompt/schema lựa chọn sản phẩm, cập nhật AiSelectionGateway.PromptVersion để phân biệt các lần triển khai. `scripts/ai-invocation-smoke.ps1` kiểm phiên bản/usage, timeout, quyền Admin, lỗi DB đầu/cuối và sentinel key/message trên SQL Server tạm với provider stub.

## Mã xác thực email và mật khẩu

Migration `20261202014548_EmailCodeChallenges` cần áp trước khi chạy bản backend gửi mã 6 số. Giữ key Data Protection/certificate hiện hành khi nâng cấp; challenge lưu secret và token đã được bảo vệ theo key đó, cùng HMAC mã. Không đọc/xuất challenge vào log hay hỗ trợ viên, không sửa Attempts/ConsumedAt để mở lại mã. Khi mất key hoặc mã không còn dùng được, người dùng gửi mã mới qua luồng có rate limit.

Chạy `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/auth-email-code-smoke.ps1` sau build Release để kiểm SMTP TCP capture tại máy + SQL Server tạm; không gửi mail ra Internet. Script tạo và xóa database có tiền tố `net108khai_codetest_`, kiểm mã sai/hết hạn, dùng đồng thời, reset mật khẩu, thu hồi token và giữ khóa đăng nhập. Cần kiểm Mailpit và dịch vụ SMTP thực riêng trước nghiệm thu C04.4. Rollback migration bị chặn khi bảng challenge có dữ liệu; phục hồi bản backup đã kiểm chứng nếu cần quay lại schema cũ.

## Phiếu nhập/xuất

Migration `20261202013237_StockDocuments` tạo phiếu và dòng, thêm StockDocumentId tùy chọn lên hai ledger; dữ liệu biến động cũ giữ nguyên. Nhân viên được cấp kho tạo nháp qua PUT với GUID ổn định để retry. Admin duyệt qua `/post`; xem ledger theo StockDocumentId và audit `stock_receipt_posted`/`stock_issue_posted`. Hủy phiếu chưa duyệt không đổi tồn; phiếu đã duyệt không hủy trực tiếp.

Smoke SQL Server kiểm lỗi giữa lúc ghi ledger phải rollback cả phiếu/tồn, retry sau sửa lỗi không tạo biến động trùng. Phiếu xuất thiếu tồn ở bất kỳ dòng nào phải giữ trạng thái draft và không ghi biến động. Rollback migration bị chặn nếu đã có phiếu; backup và thử nâng cấp trên bản sao trước khi cập nhật DB đang dùng. Hiện quản lý lô/hạn dùng/FEFO chưa tích hợp vào phiếu.

## Đối soát tồn kho

Admin gọi `GET /api/v1/admin/inventory/reconciliation?mismatchesOnly=true&sellerId=<guid>&page=1` để tìm SKU lệch giữa tồn tổng, số dư kho và sổ biến động. Có thể bỏ sellerId để kiểm toàn sàn; đọc hết các trang theo total. Báo cáo lấy cả kho có sổ biến động nhưng mất dòng số dư. API không tự sửa dữ liệu.

Nếu phát hiện lệch, lưu báo cáo và đối chiếu phiếu/đơn/lịch sử điều chỉnh trước khi quyết định cách sửa. Không dùng SQL cộng trừ trực tiếp trên DB đang dùng để làm mất dấu nguyên nhân. Với lượng dữ liệu lớn, ưu tiên chạy theo seller ngoài thời điểm thao tác kho dày; transaction đọc nhất quán có thể chờ khóa. `503 inventory_busy` yêu cầu thử lại báo cáo sau.

## Lịch sử nguồn tri thức

Migration `20261202012029_KnowledgeRevisions` lưu một snapshot `baseline` cho mỗi tài liệu có sẵn, giữ nguyên version và đặt actor null. Những lần lưu nháp, duyệt, thu hồi sau đó được ghi cùng transaction với tài liệu. Không có dữ liệu để khôi phục lịch sử trước migration, nên không coi baseline là phiên bản gốc của tài liệu.

Rollback migration này bị chặn nếu bảng lịch sử có dữ liệu. Trước khi áp vào DB đang dùng, backup và thử nâng cấp trên bản sao; nếu cần quay về phiên bản ứng dụng trước thì giữ bảng lịch sử, hoặc phục hồi bản backup đã kiểm chứng. Không xóa lịch sử để lách điều kiện rollback. Smoke tự động thử nâng cấp từ schema cũ có một tài liệu và kiểm giữ dữ liệu khi rollback bị chặn.

## Theo dõi outbox và thông báo

Sau migration `CommerceNotifications`, API chạy worker quét outbox mỗi 5 giây. Mỗi event được ghi tối đa một thông báo trong web theo `EventId`; `DispatchedAt` ở đây chỉ xác nhận **đã tạo thông báo trong web**, chưa xác nhận email/SMS. Admin đọc `GET /api/v1/admin/outbox/dead-letters` để xem ID, loại và mã lỗi an toàn (không trả payload). Sau khi xử lý nguyên nhân, Admin gọi `POST /api/v1/admin/outbox/{eventId}/replay`; thao tác có audit. Không xóa thẳng dòng outbox hoặc đặt `DispatchedAt` thủ công trên database đang dùng.

Kiểm tra trên SQL Server: `SELECT COUNT(*) FROM [commerce].[CommerceOutboxEvents] WHERE DispatchedAt IS NULL AND DeadLetteredAt IS NULL` là số còn chờ; `WHERE DeadLetteredAt IS NOT NULL` là số cần xử lý. Nếu backlog tăng liên tục, kiểm tra log `CommerceOutboxWorker`, kết nối SQL Server và quyền của tài khoản dịch vụ. Migration mới đã qua database sạch trong `warehouse-integration-smoke.ps1`; chưa thử rollback/forward trên bản sao DB chính hoặc Docker, nên chưa chốt cổng W04/W06.

## Docker Compose

`compose.yaml` dùng SQL Server 2022, volume `sqlserver_data` và job `migrate` trước `api`. Đặt `MSSQL_SA_PASSWORD` mạnh trong `.env` riêng của máy rồi chạy `docker compose up --build`. Không dùng `docker compose down -v` khi cần giữ dữ liệu. Chưa có kiểm thử restore trên volume Docker hoặc lịch backup tự động; phải làm trước khi triển khai công khai.
