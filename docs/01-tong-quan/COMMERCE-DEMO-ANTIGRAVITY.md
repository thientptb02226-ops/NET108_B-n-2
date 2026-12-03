# Lệnh cho Antigravity chuẩn bị demo Commerce

Thực hiện frontend tại `C:\Net108Khai\Chatbot-Frontend` để demo ngày 04/12/2026. Chủ dự án đã chốt ưu tiên CRUD, tìm kiếm, mua hàng và quảng cáo; AI dùng phần đang chạy được. Codex phụ trách backend, migration và kiểm thử API. Chỉ sửa frontend, giữ nguyên thay đổi của người khác và không tự đổi hợp đồng API.

Backend đã PASS `scripts/demo-commerce-smoke.ps1` trên SQL Server tạm, gồm CRUD, đặt đơn, quảng cáo và hai booking cùng lịch chỉ một thành công. Database chính `net108khai` đã backup CHECKSUM/VERIFYONLY và áp migration `20261203142314_DemoCatalogAdvertisements`. Tiến trình API cũ ở 5274 vẫn đang chạy bản Debug trước thay đổi: cần khởi động lại backend để nạp API mới, rồi kiểm `GET /api/v1/advertisements` trả 200. Thao tác dừng/khởi động tiến trình API chính bằng công cụ Codex bị chính sách tự động từ chối; không coi migration xong là server đã nạp code mới. Vite hiện proxy mặc định tới 5274.

## Lệnh có thể gửi trực tiếp

Đọc AGENTS.md, Waterfall, bảng công việc và BACKEND-API-V1.md. Khảo sát UI/API client hiện tại rồi hoàn thiện các luồng sau, theo thứ tự. Không dựng lại toàn bộ giao diện.

1. **Danh mục Admin:** tìm theo tên/SKU, phân trang, lọc nháp/đã xuất bản; thêm sản phẩm cùng biến thể, sửa tên/mô tả/danh mục/ảnh, sửa tên/giá/trạng thái biến thể. Giữ thao tác xuất bản và ẩn riêng. Thêm nút Xóa có xác nhận: backend xóa mềm và giữ lịch sử đơn; sau xóa tải lại danh sách, nếu trang cuối rỗng thì lùi trang. Không gọi unpublish rồi thông báo đã xóa.
2. **Mua hàng:** tìm kiếm thật từ API; giỏ thêm/sửa/xóa dòng bằng API (quantity=0 để xóa); giữ cart ID theo tài khoản, tải lại sau refresh và bỏ cart ID khi đổi tài khoản. Lấy quote thật, chọn địa chỉ/phương thức, đặt đơn có Idempotency-Key ổn định khi retry. Chỉ báo thành công khi có order ID; phân biệt chưa xác nhận thanh toán. Kiểm danh sách/chi tiết đơn, hủy đơn và đổi trạng thái phía Admin.
3. **Quảng cáo:** thêm hai vùng quảng cáo trái/phải bên ngoài nội dung cửa hàng trên desktop đủ rộng. Không che sản phẩm, nút hoặc tạo cuộn ngang. Viewport nhỏ thu gọn thành khu vực quảng cáo trong luồng hoặc ẩn hai rail. Gắn nhãn Quảng cáo; liên kết ngoài dùng rel="sponsored noopener noreferrer". Chỉ hiển thị dữ liệu từ API, không tự tạo khách thuê/doanh thu/số lượt xem.
4. **Quản lý quảng cáo:** thêm mục Quảng cáo vào Admin. Danh sách/tìm kiếm theo tiêu đề hoặc bên thuê; form tạo/sửa hợp đồng gồm title, advertiserName, contactInfo, placement left/right, imageUrl, targetUrl, startsAt, endsAt, feeVnd, enabled. Hiển thị lịch thuê, phí VNĐ và trạng thái theo giờ; bật/tắt qua PUT, xóa có xác nhận qua DELETE. Giữ version mới nhất khi sửa; lỗi 409 yêu cầu tải lại hoặc đổi lịch. Không có thanh toán phí quảng cáo thật trong demo.
5. **AI:** giữ tính năng có response thật. Không thông báo có so sánh xuyên sàn, tự mua theo lịch, dự báo, định giá động, quản trị bằng hội thoại hoặc tự chạy quảng cáo nếu chưa có backend. Khi provider chưa cấu hình phải hiển thị giới hạn rõ ràng.

Mọi màn có loading/empty/error/success; form có label, inline validation, focus bàn phím và thông báo tiếng Việt. Kiểm 1440, 1024, 768, 390, 320px. Giữ các skill frontend theo AGENTS.md và thiết kế hiện có. Không sửa backend/schema, không commit chung thay đổi của Codex.

## Hợp đồng bổ sung Codex triển khai

Các route bổ sung dưới đây là hợp đồng triển khai cho demo; chỉ coi đã hoạt động khi có bằng chứng trong bảng công việc. Có thể làm UI/API client trước, nhưng không giả response thành công nếu server chưa có route.

- `DELETE /api/v1/admin/products/{id}`: Admin/CatalogManager, xóa mềm, `204`; sản phẩm biến mất khỏi danh mục và không thể xuất bản lại. ID không có trả `404`. Đơn/lịch sử cũ còn nguyên.
- Create/update product thêm `imageUrl` tùy chọn. URL ảnh HTTPS hoặc đường dẫn asset nội bộ. Sửa `imageUrl: ""` để bỏ ảnh; bỏ field để giữ ảnh hiện có.
- `PUT /api/v1/admin/variants/{id}`: Admin/CatalogManager, body `{name, priceVnd, isActive}`; `204`, dữ liệu sai `400`, không có/đã xóa `404`. Tồn kho vẫn sửa qua nghiệp vụ kho, không ghi đè bằng form sửa giá.
- `GET /api/v1/advertisements`: công khai, `{items:[{id,title,placement,imageUrl,targetUrl,startsAt,endsAt}]}`; chỉ quảng cáo enabled, chưa xóa và đang trong khoảng `[startsAt, endsAt)`. Không trả liên hệ hoặc phí thuê.
- `GET /api/v1/admin/advertisements/?q=&page=1&pageSize=20`: Admin, `{items,total,page,pageSize}`; mỗi item gồm id, các field form và version.
- `GET /api/v1/admin/advertisements/{id}`: Admin, item đầy đủ.
- `POST /api/v1/admin/advertisements/`: Admin, field form (không cần version); `201` trả item với version=1.
- `PUT /api/v1/admin/advertisements/{id}`: Admin, field form và version hiện hành; `200` trả item/version mới. `409 advertisement_conflict` khi version cũ hoặc lịch enabled trùng vị trí. Có thể tạo bản tắt cùng lịch nhưng không bật khi bị trùng.
- `DELETE /api/v1/admin/advertisements/{id}`: Admin, `204`, xóa mềm. Route Admin không token `401`, sai role `403`; dữ liệu không hợp lệ `400`, không tìm thấy `404`.

Ngày giờ gửi ISO-8601 có múi giờ; UI nhập/hiển thị theo Asia/Ho_Chi_Minh. Mỗi bên chỉ có một quảng cáo enabled trong một thời điểm. imageUrl là URL ảnh, chưa có dịch vụ upload ảnh; targetUrl là HTTPS hoặc đường dẫn nội bộ. feeVnd là số nguyên không âm, chỉ ghi nhận phí hợp đồng.

## Bằng chứng bàn giao

Chạy build/type-check/test, sau đó E2E trình duyệt trên API thật: tạo → sửa → tìm → xuất bản → ẩn → xóa sản phẩm; mua hàng nhận order ID; tạo quảng cáo trái/phải → thấy ở cửa hàng → sửa/tắt/hết hạn/xóa → không còn hiển thị. Kiểm tài khoản thường bị chặn Admin và không thấy liên hệ/phí thuê trong public response. Ghi lệnh/kết quả và ảnh bằng chứng đúng thư mục, cập nhật từng ô task theo bằng chứng, báo riêng phần chưa chạy. Build/unit test không thay E2E.
