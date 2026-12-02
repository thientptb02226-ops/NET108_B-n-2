# Tích hợp tham khảo quản trị kho và nhân sự vào Commerce

Nguồn tham khảo tại máy phát triển: `QuanLyKho2221` (ASP.NET Core MVC quản lý kho) và `Hrm.Web` (ASP.NET Core MVC nhân sự). Net108Khai dùng giao diện React và API .NET 10; các màn được xây theo nghiệp vụ, không sao chép controller, database hoặc dữ liệu mẫu từ hai ứng dụng.

## Phạm vi đã nối với dữ liệu thật

| Nguồn | Phần áp dụng trong Net108Khai | API và dữ liệu |
| --- | --- | --- |
| QuanLyKho2221 | Tổng quan tồn, tìm SKU, tồn theo kho, lịch sử, điều chỉnh và chuyển kho | `GET /api/v1/admin/overview`, `/api/v1/admin/inventory`, `/api/v1/admin/wms/*`, `POST /api/v1/admin/variants/{id}/stock-adjustments`; bảng `ProductVariants`, `WarehouseStocks`, `WarehouseMovements` |
| Commerce | Danh sách đơn, chi tiết, địa chỉ giao, tiến trình và chuyển mốc xử lý | `GET /api/v1/admin/orders`, `GET /api/v1/admin/orders/{id}`, `POST /api/v1/admin/orders/{id}/status`; bảng `Orders`, `OrderItems`, `OrderStatusEvents` |
| Hrm.Web | Danh sách tài khoản, vai trò nhân viên, khóa/mở khóa, nhật ký thay đổi quyền | `GET /api/v1/admin/staff`, `GET /api/v1/admin/staff/audit`, `POST /api/v1/admin/staff/{id}/roles`, `POST /api/v1/admin/staff/{id}/lock`; ASP.NET Identity và `AdminAuditEvents` |

Các API tài khoản và tổng quan chỉ cho `Admin`. API WMS cho `Admin` và `InventoryManager`; nhân viên kho chỉ xem và ghi trên kho được Admin cấp, chuyển kho cần quyền trên cả hai kho. API tồn SKU toàn sàn chỉ cho Admin để tránh lộ tồn kho khác. Admin không thể tự thay đổi vai trò hoặc tự khóa tài khoản. Chỉ email đã xác thực mới được cấp vai trò nhân viên. Nhật ký ghi người thực hiện, tài khoản đích, hành động và thời điểm. Migration Code First `20261127145549_AdminStaffAudit` tạo bảng nhật ký.

## Giới hạn của mô hình hiện tại

Migration Code First `20261130062115_WarehouseBalances` tạo `Sellers`, `Warehouses`, `WarehouseStocks`, `WarehouseMovements`, `OrderStockAllocations` và liên kết `Products.SellerId`. Tồn SKU cũ được đưa toàn bộ vào kho mặc định của từng người bán. API tạo sản phẩm gắn người bán và kho mặc định; điều chỉnh tồn cập nhật tồn tổng và tồn kho trong một transaction; chuyển kho cùng người bán giữ nguyên tồn tổng. Checkout ghi phân bổ theo kho và khi hủy/đơn hết hạn hoàn về đúng kho. `WarehouseName` trên sản phẩm vẫn là nhãn hiển thị cũ, không dùng làm khóa quan hệ.

Migration `20261130064047_WarehouseSuppliers` thêm hồ sơ nhà cung cấp theo người bán; Admin tạo, cập nhật trạng thái qua `/api/v1/admin/wms/suppliers`. Migration `20261130064536_WarehouseUserGrants` thêm bảng cấp quyền tài khoản → kho; Admin dùng `/api/v1/admin/wms/grants`. Thu hồi vai trò InventoryManager xóa mọi quyền kho của tài khoản đó. Các lần cấp/thu hồi quyền được ghi vào `AdminAuditEvents`.

Chưa có vị trí kệ/ô, lô hàng, quan hệ nhà cung cấp với phiếu nhập, phiếu nhập/xuất/chuyển kho số hiệu riêng hoặc tính giá vốn. Màn nhập/xuất hiện ghi biến động trực tiếp, không có phiếu nghiệp vụ; màn kiểm kê là điều chỉnh tồn có lý do. Báo cáo tăng/giảm tồn không phải vòng quay tài chính. Theo quyết định 30/11/2026, chỉ hàng có hạn dùng cần quản lý theo lô; xuất và đặt hàng trừ lô hết hạn gần nhất trước. Quy tắc này chưa được bật trên API cho đến khi có schema lô và kiểm thử checkout/hủy. Giao diện các mục chưa có API hiển thị trạng thái chưa mở thao tác ghi, không tạo dữ liệu chỉ lưu trong trình duyệt.

Nhật ký mới ghi thao tác cấp/thu hồi vai trò và khóa/mở khóa tài khoản. Các màn sách, người bán và hỗ trợ hiện vẫn có dữ liệu giao diện mẫu; cần API và mô hình nghiệp vụ riêng trước khi coi là chức năng vận hành. Theo quyết định của chủ dự án, không đưa chấm công, nghỉ phép và tính lương từ Hrm.Web vào Commerce.

## Chạy migration

Trước khi nâng cấp database đang dùng, sao lưu database theo quy trình vận hành. Sau đó chạy API với môi trường và connection string SQL Server của máy:

```powershell
$env:ASPNETCORE_ENVIRONMENT = 'Development'
dotnet run --project src/Net108Khai.Api -- --migrate
```

Migration Admin đã được kiểm tra trên LocalDB mới `net108khai_admin_integration_20261127`, rồi áp dụng lên `net108khai` ngày 27/11/2026. Bản sao lưu trước migration Admin: `.artifacts/net108khai-before-admin-20261127-unique.bak`.

Ngày 30/11/2026, migration WMS đã chạy trên DB rỗng, bản sao có dữ liệu `net108khai_wms_copy_20261130`, rồi trên `net108khai`. Bản sao lưu trước khi nâng cấp: `.artifacts/net108khai-before-wms-20261130.bak` (Git bỏ qua). Kết quả trên bản sao và DB chính: 11 seller, 11 kho mặc định, 50 SKU, 949 đơn vị ở cả tồn tổng và tồn kho, 0 SKU lệch. `scripts/warehouse-integration-smoke.ps1` qua các thao tác Admin, tạo kho, chuyển kho, điều chỉnh và lịch sử; `scripts/address-integration-smoke.ps1` qua hồi quy địa chỉ và checkout. Chưa kiểm thử cạnh tranh nhiều request hoặc nghiệm thu nghiệp vụ lô/phiếu.

Hai migration nhà cung cấp và quyền kho đã chạy trên DB bản sao và DB chính, với backup `.artifacts/net108khai-before-suppliers-20261130.bak` và `.artifacts/net108khai-before-warehouse-grants-20261130.bak`. Smoke WMS dùng tài khoản InventoryManager riêng kiểm tra 401/403/404, cấp quyền hai kho, chuyển kho, ghi tồn và thu hồi quyền. Chưa kiểm thử tải/cạnh tranh nhiều nhân viên cùng lúc.
