# Hợp đồng backend v1 cho Antigravity

**Trạng thái:** các route dưới đây là contract **baseline một seller/kho tổng** đã có code và build; SQL Server LocalDB đã kiểm kết nối ngày 15/11 bằng `--verify-db` và `/health/ready`. Ngày 16/11, Compose API/SQL Server/Mailpit đã chạy và các bài `scripts/smoke.ps1`, `scripts/ai-smoke.ps1` đạt trên môi trường phát triển. OpenAPI động ở `/openapi/v1.json` khi chạy Development. Base URL Compose: `http://localhost:8080`. Contract mục tiêu nhiều seller/kho còn thiết kế tại [bộ Giai đoạn 1](../01-tong-quan/AI-COMMERCE-PHASE1-DESIGN-PACK.md); không giả sử route baseline đã hỗ trợ marketplace.

JSON sai định dạng trả Problem Details HTTP `400` mà không kèm stack trace hoặc header request; lỗi gửi SMTP trả `503`. Response `5xx` không công bố exception nội bộ trong cả Development và Production.

## Xác thực

`POST /api/v1/auth/register` nhận `{ "email": "...", "password": "..." }` và gửi mã xác thực email qua SMTP. `POST /api/v1/auth/confirm-email-code` nhận `{ "email": "...", "code": "..." }`. Cả Development và Production đều yêu cầu xác nhận email trước khi đăng nhập. `POST /api/v1/auth/login` nhận email/password, trả `accessToken`, `expiresIn`, `refreshToken`; `/refresh` gia hạn. Các route riêng nhận header `Authorization: Bearer <accessToken>`. Quên mật khẩu, Google/Facebook, role và các trạng thái lỗi được mô tả ở [hợp đồng xác thực](BACKEND-AUTH.md).

## Catalog

`GET /api/v1/products?q=&category=books&page=1&pageSize=20` trả:

```json
{
  "items": [{
    "id": "product-guid", "name": "Sổ tay học tập", "description": "...", "currency": "VND", "category": "stationery",
    "variants": [{ "id": "variant-guid", "sku": "SKU-001", "name": "Mặc định", "priceVnd": 199000, "stock": 20 }]
  }],
  "page": 1, "pageSize": 20, "total": 1
}
```

`GET /api/v1/products/{id}` trả một product cùng cấu trúc. Chỉ sản phẩm đã xuất bản và biến thể active xuất hiện. Giá/tồn có thể đổi giữa lúc xem và đặt hàng.

`model3dUrl` là trường tùy chọn của product, ví dụ `/assets/models/sku-001.glb`. `null` nghĩa là chưa có mô hình 3D theo sản phẩm. Frontend chỉ mở trình xem GLB khi trường này có giá trị; mô hình minh họa của danh mục không được đưa vào giỏ hàng.

`category` là tùy chọn; giá trị hợp lệ: `books`, `fashion`, `stationery`, `tools` (đồ dùng học tập/bàn làm việc), `gifts`. API lọc bằng cột `Products.Category` trong SQL Server trước khi phân trang; giá trị lạ trả `400 invalid_category`. Sản phẩm chưa phân loại vẫn hiện khi không truyền `category`.

## Giỏ và đơn

Tất cả route sau yêu cầu bearer token. `POST /api/v1/carts` trả `{ "id": "cart-guid" }`. `PUT /api/v1/carts/{id}/items/{variantId}` nhận `{ "quantity": 1 }`; `0` xóa dòng, `1..99` cập nhật. `GET /api/v1/carts/{id}` trả `lines`, `currency`, `totalVnd` và `provisional: true`. Tổng giỏ chỉ là tạm tính.

`POST /api/v1/carts/{id}/checkout` yêu cầu `Idempotency-Key` dài 1–100 ký tự. Request không có body. Lần đầu trả `201` với `{ id, status: "pending_payment", totalVnd, expiresAt, currency: "VND", replayed: false }`; retry cùng key/cùng cart trả `200`, cùng order ID và `replayed: true`. Key đã dùng cho cart khác trả `409`. API tính lại giá và tồn trong transaction trước khi tạo đơn. Đơn chờ thanh toán hết hạn sau 30 phút và hoàn tồn; hiện chưa có API thanh toán nên đây **không** phải đơn đã trả tiền.

`GET /api/v1/orders` trả tối đa 50 đơn của người dùng. `GET /api/v1/orders/{id}` trả chi tiết và dòng hàng đã chốt giá. `POST /api/v1/orders/{id}/cancel` chỉ nhận đơn `pending_payment`, trả `204` và hoàn tồn. Cart/order của người khác trả `404` để không lộ sự tồn tại.

Frontend cần hiển thị rõ `pending_payment`, `cancelled`, `expired`. Chỉ báo đặt hàng thành công sau khi nhận order ID. Không hiển thị đã thanh toán vì backend chưa có thanh toán.

## Quản trị catalog

Route quản trị sản phẩm cần `Admin` hoặc `CatalogManager`; route điều chỉnh tồn kho cần `Admin` hoặc `InventoryManager`. Role được cấp bằng CLI riêng, không qua API đăng ký công khai:

| Route | Request | Kết quả |
| --- | --- | --- |
| `POST /api/v1/admin/products/` | `{ "name": "...", "description": "...", "category": "stationery", "model3dUrl": "/assets/models/sku-001.glb", "variants": [{ "sku": "SKU-001", "name": "Mặc định", "priceVnd": 199000, "stock": 20 }] }` | `201`, sản phẩm ở trạng thái nháp |
| `PUT /api/v1/admin/products/{id}` | `{ "name": "...", "description": "...", "category": "stationery", "model3dUrl": "" }` | `204`; chuỗi rỗng xóa liên kết, bỏ trường giữ nguyên |
| `POST /api/v1/admin/products/{id}/publish` | không body | `204`; cần biến thể active có giá dương |
| `POST /api/v1/admin/products/{id}/unpublish` | không body | `204` |
| `POST /api/v1/admin/variants/{id}/stock-adjustments` | `{ "delta": 5, "reason": "kiểm kho" }` | `200`, tồn mới; ghi lịch sử biến động |

Chưa có upload ảnh, sửa giá/biến thể, khuyến mại hoặc quản lý nhiều kho. UI quản trị đánh dấu phần chưa có API thay vì giả lập lưu thành công.

`model3dUrl` chỉ chấp nhận đường dẫn nội bộ `/assets/models/<tên>.glb` với tên gồm chữ ASCII, số, `_` hoặc `-`; URL ngoài, đường dẫn traversal và tên bắt đầu `demo-` bị từ chối `400`. File GLB phải được đưa vào `Chatbot-Frontend/public/assets/models/` trước khi gắn với sản phẩm; hiện chưa có API upload file. Một URL ở cấp sản phẩm áp dụng cho mọi biến thể, vì vậy chỉ gắn khi các biến thể dùng chung hình dáng 3D; nếu khác hình, để trống đến khi có mô hình theo biến thể.

## AI đề xuất sản phẩm

`POST /api/v1/assistant/recommend` nhận `{ "message": "Tìm áo dưới 200 nghìn" }`, cần bearer token. Trả `{ answer, currency: "VND", products: [...], checkedAt }`. Model chỉ chọn SKU; server xác nhận SKU và lấy giá/tồn hiện hành từ DB. Nếu thiếu provider trả `503`; provider lỗi/JSON không hợp lệ trả `502`; catalog trên 200 biến thể trả `503`. Endpoint không đặt đơn, không trả lời chính sách và không dùng làm nguồn sự thật cho giá/tồn ngoài response đã kiểm tra.

## Quy ước lỗi và bàn giao

Lỗi nghiệp vụ dùng Problem Details với HTTP status và `title` là mã như `invalid_quantity`, `insufficient_stock`, `empty_cart`, `checkout_conflict`. `400` = input sai; `401` = chưa đăng nhập; `403` = thiếu role; `404` = không tồn tại hoặc không thuộc người dùng; `409` = trạng thái/tồn xung đột; `429` = rate limit; `502/503` = provider hoặc hệ thống chưa sẵn. Frontend xử lý theo status và mã, không dựa vào câu chữ `detail`.

Khi Antigravity cần trường/route mới: gửi màn hình, dữ liệu cần, trạng thái lỗi và ví dụ; Codex cập nhật endpoint và OpenAPI trước khi frontend tích hợp. Các hợp đồng về shipping, thuế và thanh toán sẽ bổ sung sau khi chủ dự án chốt.
