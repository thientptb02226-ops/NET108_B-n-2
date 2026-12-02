# Giao diện quản trị Admin — trạng thái 30/11/2026

Route `/admin` trong `Chatbot-Frontend/` xác minh vai trò `Admin` bằng `GET /api/v1/auth/me`. Đăng nhập bằng API thật; không có tài khoản hoặc quyền Admin giả trong frontend.

| Màn | Dữ liệu và thao tác hiện tại | Giới hạn |
| --- | --- | --- |
| Tổng quan | API `/api/v1/admin/overview` trả sản phẩm, SKU, danh mục, tồn thấp/hết, biểu đồ tăng/giảm tồn và biến động gần đây | Biểu đồ là biến động SKU, chưa phải vòng quay theo giá vốn |
| Sản phẩm | API quản trị liệt kê cả bản nháp, tạo/sửa/xuất bản/ẩn | Chưa có biến thể theo từng kho |
| Kho & Tồn | Tổng quan kho dùng API thật cho KPI, 6 tháng biến động, kho và SKU cảnh báo. API WMS trả seller, kho, tồn theo kho, lịch sử; Admin tạo seller/kho, ghi tăng/giảm, kiểm kê dạng điều chỉnh và chuyển kho | Chưa có lô và phiếu nhập/xuất; màn `stock` cũ vẫn dùng nhãn `WarehouseName` lịch sử |
| Nhà cung cấp | Admin tạo, xem và tạm dừng/kích hoạt nhà cung cấp theo người bán qua API SQL Server | Chưa gắn với phiếu nhập |
| Phân quyền kho | Admin cấp và thu hồi kho cho tài khoản InventoryManager; API chặn truy cập ngoài phạm vi | Chưa có quyền chi tiết theo từng loại phiếu |
| Đơn hàng | API danh sách, chi tiết, địa chỉ, tiến trình; Admin chuyển mốc chuẩn bị/giao/đã giao | Chưa có kiện giao theo seller/kho hoặc vị trí shipper |
| Tài khoản & Vai trò | API danh sách, tìm email, cấp/thu hồi vai trò, khóa/mở khóa và nhật ký | Chưa có hồ sơ nhân viên riêng; nhật ký mới chỉ ghi thay đổi vai trò và khóa |
| Danh mục, báo cáo tồn, thẻ kho | Đọc dữ liệu SQL Server qua API; báo cáo tồn và biến động từ SKU | Danh mục chưa có CRUD; chưa có giá vốn/vòng quay thực |
| Lô, nhập Excel, backup, kiểm thử tự động | Có mục điều hướng và trạng thái chưa triển khai rõ ràng | Chưa có API/bảng nghiệp vụ; không hiển thị dữ liệu giả hoặc báo đã sao lưu khi chưa thực hiện |
| Sách, người bán, CSKH, tri thức AI, báo cáo/cấu hình | Có giao diện nền | Một số màn vẫn dùng dữ liệu mẫu hoặc chưa có API ghi; chưa dùng làm quản trị thật |

Chi tiết hợp đồng, migration và nguồn tham khảo: [ADMIN-REFERENCE-INTEGRATION.md](../02-ky-thuat/ADMIN-REFERENCE-INTEGRATION.md). Quyết định chủ dự án: bỏ chấm công, nghỉ phép, tính lương của mẫu HRM.
