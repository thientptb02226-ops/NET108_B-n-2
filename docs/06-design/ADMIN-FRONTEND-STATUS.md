# Giao diện quản trị Admin — trạng thái 2026-11-16

Route `/admin` thuộc `Chatbot-Frontend/`. Trang yêu cầu `GET /api/v1/auth/me` trả vai trò `Admin`; role lưu trong browser không phải bằng chứng quyền. Không có lối tắt tự gán Admin.

| Phân hệ | Giao diện hiện có | API đang dùng / còn thiếu |
| --- | --- | --- |
| Tổng quan | Số sản phẩm công khai, biến thể và SKU tồn thấp của trang đang tải; lối tắt đến các phân hệ | `GET /products`; chưa có thống kê đơn/người bán/toàn kho |
| Sản phẩm | Tìm và phân trang sản phẩm công khai, tạo nháp một biến thể, sửa tên/mô tả, xuất bản bản nháp vừa tạo, ẩn sản phẩm | `GET /products`, `POST/PUT /admin/products`, publish/unpublish; thiếu `GET /admin/products` để xem và sửa mọi bản nháp sau khi tải lại |
| Tồn kho | Xem tồn của biến thể công khai, nhập biến động và lý do | `POST /admin/variants/{id}/stock-adjustments`; thiếu danh sách toàn bộ SKU, lịch sử movement và tồn theo kho |
| Đơn, tài khoản, người bán, kho, sách đọc mẫu, tri thức AI, CSKH, cấu hình | Điều hướng, cấu trúc danh sách, trường cần xem và trạng thái chờ; các nút ghi bị vô hiệu hóa | Chưa có API quản trị tương ứng. Không lấy dữ liệu khách bằng endpoint người mua hoặc dùng fixture để giả làm dữ liệu thật |

Quy tắc giá/thuế, COD, giao và đổi trả còn `TBD`; phần seller/warehouse và book preview chỉ có trong thiết kế W02. Frontend không được tự tạo quy tắc hoặc trạng thái thành công. Khi Codex bổ sung endpoint, đối chiếu quyền, phân trang, lỗi và contract trước khi bật từng nút.
