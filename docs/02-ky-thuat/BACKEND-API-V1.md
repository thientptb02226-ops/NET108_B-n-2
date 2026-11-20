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

## Sổ địa chỉ khách hàng (đã triển khai 19/11/2026)

Các route `/api/v1/me/addresses` cần bearer token và chỉ truy cập địa chỉ của tài khoản hiện tại:

| Route | Kết quả |
| --- | --- |
| `GET /api/v1/me/addresses` | `200 { "items": [...] }`, địa chỉ mặc định đứng đầu |
| `GET /api/v1/me/addresses/{id}` | `200` một địa chỉ; ID không thuộc chủ tài khoản trả `404` |
| `POST /api/v1/me/addresses` | `201`, header `Location`, địa chỉ đầu tiên tự làm mặc định |
| `PUT /api/v1/me/addresses/{id}` | `200` địa chỉ đã cập nhật; ID không thuộc chủ tài khoản trả `404` |
| `DELETE /api/v1/me/addresses/{id}` | `204`; ID không thuộc chủ tài khoản trả `404` |

Body tạo/sửa: `{ "recipientName": "Nguyễn An", "phone": "0912345678", "addressLine": "12 Nguyễn Huệ", "ward": "Bến Nghé", "district": "Quận 1", "city": "TP. Hồ Chí Minh", "isDefault": true }`. `ward` có thể bỏ trống; các trường còn lại bắt buộc. Số điện thoại sau chuẩn hóa gồm 9–15 chữ số, tùy chọn dấu `+` đầu. Response thêm `id`, `createdAt`; không trả `userId`. Có tối đa một địa chỉ mặc định mỗi người dùng, được bảo vệ bằng unique filtered index và transaction. Xóa địa chỉ mặc định có thể khiến sổ địa chỉ không có mặc định cho đến khi chọn lại. Input sai trả `400 invalid_address`, tranh chấp đồng thời trả `409 address_conflict`, thiếu token `401`; rate limit `60` request/phút theo tài khoản hoặc IP. Địa chỉ được lưu bằng migration `20261119150513_CustomerAddresses` trên SQL Server; bài kiểm thử `scripts/address-integration-smoke.ps1` đã kiểm CRUD, cô lập hai tài khoản và dữ liệu sau khi khởi động lại API.

Checkout đã nhận địa chỉ và lưu snapshot trên đơn. Antigravity chưa nối form địa chỉ ở checkout với route đặt hàng hiện tại.

## Giỏ và đơn

**Cập nhật checkout 19/11/2026:** `POST /api/v1/carts/{id}/checkout` nhận đúng một trong `{ "addressId": "address-guid" }` (địa chỉ đã lưu của chủ giỏ) hoặc `{ "deliveryAddress": { "recipientName": "...", "phone": "...", "addressLine": "...", "ward": null, "district": "...", "city": "..." } }` (nhập ngay khi đặt). ID tài khoản khác trả `404`; input sai hoặc gửi cả hai trả `400 invalid_address`. API lưu snapshot địa chỉ trên đơn; `GET /api/v1/orders/{id}` trả `deliveryAddress`. Sửa/xóa sổ địa chỉ không làm đổi đơn cũ. Gửi lại cùng `Idempotency-Key` với lựa chọn địa chỉ khác trả `409 idempotency_conflict`. Request cũ không body vẫn được nhận trong giai đoạn chuyển tiếp nhưng tạo đơn không có địa chỉ giao; frontend cần dùng request mới trước khi trình bày luồng giao hàng. Chưa có thanh toán thật: `pending_payment` nghĩa là “Đã đặt hàng; thanh toán chưa xác nhận”.

**Cập nhật phương thức 20/11/2026:** body checkout có thể thêm `paymentMethod`: `bank_transfer`, `cash_on_delivery` hoặc `card`, ví dụ `{ "addressId": "address-guid", "paymentMethod": "cash_on_delivery" }`. Giá trị khác trả `400 invalid_payment_method`. API chỉ lưu lựa chọn; không nhận số thẻ, tài khoản ngân hàng, OTP hoặc tạo giao dịch thu tiền. Response checkout, danh sách/chi tiết đơn của chủ và trang quản trị trả `paymentMethod`; response checkout/chi tiết trả `paymentStatus: "unconfirmed"`. Gửi lại cùng `Idempotency-Key` với phương thức khác trả `409 idempotency_conflict`. Request cũ không gửi trường này vẫn được hỗ trợ với `paymentMethod: null`. Migration: `20261120124036_OrderPaymentMethod`.

Đơn có phương thức đã chọn không tự hết hạn theo bộ đếm thanh toán 30 phút vì chưa có tích hợp xác nhận thu tiền; `expiresAt: null`. Request cũ không chọn phương thức vẫn giữ thời hạn 30 phút để tương thích. Migration `20261120124359_OptionalOrderExpiry` cho phép `Orders.ExpiresAt` null; worker chỉ hết hạn đơn có thời hạn đã qua.

Tất cả route sau yêu cầu bearer token. `POST /api/v1/carts` trả `{ "id": "cart-guid" }`. `PUT /api/v1/carts/{id}/items/{variantId}` nhận `{ "quantity": 1 }`; `0` xóa dòng, `1..99` cập nhật. `GET /api/v1/carts/{id}` trả `lines`, `currency`, `totalVnd` và `provisional: true`. Tổng giỏ chỉ là tạm tính.

`POST /api/v1/carts/{id}/checkout` yêu cầu `Idempotency-Key` dài 1–100 ký tự. Request cũ không có body vẫn được hỗ trợ trong giai đoạn chuyển tiếp. Lần đầu trả `201` với `{ id, status: "pending_payment", totalVnd, expiresAt, currency: "VND", replayed: false }`; retry cùng key/cùng cart trả `200`, cùng order ID và `replayed: true`. Key đã dùng cho cart khác trả `409`. API tính lại giá và tồn trong transaction trước khi tạo đơn. Đơn cũ không chọn phương thức hết hạn sau 30 phút và hoàn tồn; đơn có phương thức mới không tự hết hạn khi chưa có xác nhận thanh toán. `pending_payment` **không** phải đã trả tiền.

`GET /api/v1/orders` trả tối đa 50 đơn của người dùng. `GET /api/v1/orders/{id}` trả chi tiết và dòng hàng đã chốt giá. `POST /api/v1/orders/{id}/cancel` chỉ nhận đơn `pending_payment`, trả `204` và hoàn tồn. Cart/order của người khác trả `404` để không lộ sự tồn tại.

Frontend chỉ báo đặt hàng thành công sau khi nhận order ID. `pending_payment` hiển thị “Đã đặt hàng; thanh toán chưa xác nhận”. Các trạng thái tiếp theo là `preparing` (đang chuẩn bị), `shipping` (đang giao), `delivered` (đã giao); `cancelled` và `expired` là nhánh kết thúc khác. `GET /api/v1/orders/{id}` trả `paymentStatus: "unconfirmed"`, `deliveredAt` nếu đã giao và `timeline` gồm mốc đặt hàng cùng các lần chuyển trạng thái đã lưu. Không vẽ vị trí hoặc khoảng cách người giao vì API chưa có nguồn tọa độ. Chỉ chủ đơn xem chi tiết; người khác nhận `404`.

`POST /api/v1/admin/orders/{id}/status` cần role `Admin`, nhận `{ "toStatus": "preparing" | "shipping" | "delivered" }`. Chỉ cho đi theo thứ tự `pending_payment → preparing → shipping → delivered`; chuyển sai thứ tự hoặc lặp trả `409 invalid_order_state`. Đơn hết hạn không thể bắt đầu chuẩn bị; đơn không có địa chỉ giao không thể chuyển sang đang giao. Mỗi lần chuyển mốc lưu `ActorUserId` và thời điểm trong `commerce.OrderStatusEvents` cùng transaction với trạng thái đơn. `deliveredAt` chỉ được đặt tại mốc đã giao. Chưa cấp quyền này cho nhân viên của từng người bán hoặc shipper vì backend chưa có quan hệ nhân viên với seller và gán người giao cho đơn; không dùng role toàn cục để họ cập nhật đơn của seller khác.

## Quản trị catalog

Route quản trị sản phẩm cần `Admin` hoặc `CatalogManager`; route điều chỉnh tồn kho cần `Admin` hoặc `InventoryManager`. Role được cấp bằng CLI riêng, không qua API đăng ký công khai:

| Route | Request | Kết quả |
| --- | --- | --- |
| `POST /api/v1/admin/products/` | `{ "name": "...", "description": "...", "category": "stationery", "model3dUrl": "/assets/models/sku-001.glb", "variants": [{ "sku": "SKU-001", "name": "Mặc định", "priceVnd": 199000, "stock": 20 }] }` | `201`, sản phẩm ở trạng thái nháp; `Location` trỏ tới API chi tiết quản trị |
| `PUT /api/v1/admin/products/{id}` | `{ "name": "...", "description": "...", "category": "stationery", "model3dUrl": "" }` | `204`; chuỗi rỗng xóa liên kết, bỏ trường giữ nguyên |
| `POST /api/v1/admin/products/{id}/publish` | không body | `204`; cần biến thể active có giá dương |
| `POST /api/v1/admin/products/{id}/unpublish` | không body | `204` |
| `POST /api/v1/admin/variants/{id}/stock-adjustments` | `{ "delta": 5, "reason": "kiểm kho" }` | `200`, tồn mới; ghi lịch sử biến động |

### Đọc dữ liệu quản trị (bổ sung 19/11/2026)

Các route sau chỉ đọc SQL Server, không lấy dữ liệu mẫu từ frontend. `GET /api/v1/admin/products?page=1&pageSize=20&q=&category=books&published=false` cần role `Admin` hoặc `CatalogManager`; trả `{ items, page, pageSize, total }`. Mỗi sản phẩm có `id`, `name`, `description`, `category`, `imageUrl`, `model3dUrl`, `sellerName`, `warehouseName`, `isDemo`, `isPublished`, `createdAt`, `currency: "VND"` và toàn bộ `variants` kể cả biến thể inactive (`id`, `sku`, `name`, `priceVnd`, `stock`, `isActive`). `GET /api/v1/admin/products/{id}` trả cùng cấu trúc, kể cả sản phẩm nháp/ẩn. `q` tìm tên hoặc SKU; `published` lọc trạng thái xuất bản.

`GET /api/v1/admin/orders?page=1&pageSize=20&status=pending_payment` cần role `Admin`; trả `{ items, page, pageSize, total, currency: "VND" }`. Mỗi đơn có `id`, `status`, `totalVnd`, `createdAt`, `expiresAt`, `itemCount`. `GET /api/v1/admin/orders/{id}` trả các trường đơn cùng `deliveryAddress`, `timeline` và `lines` (`variantId`, `sku`, `productName`, `variantName`, `unitPriceVnd`, `quantity`). Địa chỉ giao chỉ trả ở route chi tiết cho Admin để xử lý đơn; danh sách không trả PII.

`GET /api/v1/admin/inventory?page=1&pageSize=20&q=SKU` cần role `Admin` hoặc `InventoryManager`; trả `{ items, page, pageSize, total }`. Mỗi dòng có `id` (variant ID), `sku`, `variantName`, `stock`, `isActive`, `productId`, `productName`, `category`, `warehouseName`, `sellerName`, `isPublished`. `GET /api/v1/admin/inventory/{id}/movements?page=1&pageSize=20` trả biến động tồn đã lưu (`id`, `variantId`, `delta`, `reason`, `orderId`, `createdAt`); variant không có trả `404`. Đây là tồn tổng theo biến thể; `warehouseName` chỉ là metadata sản phẩm baseline, chưa phải số tồn theo kho.

`page` hợp lệ từ 1 đến 10000, `pageSize` từ 1 đến 50 (mặc định 1/20). Query sai trả Problem Details `400` với `title` là `invalid_query`, `invalid_category`, `invalid_status` hoặc `invalid_pagination`; thiếu token trả `401`, thiếu role trả `403`, ID không có trả `404`. Bộ lọc `status` nhận `pending_payment`, `preparing`, `shipping`, `delivered`, `cancelled`, `expired`. Các route này là baseline một seller/kho; chưa thể lọc theo seller/kho cho marketplace. Frontend phải bỏ bảng đơn/sản phẩm hardcode và xử lý trạng thái tải/rỗng/lỗi trước khi gọi là đã tích hợp.

Chưa có upload ảnh, sửa giá/biến thể, khuyến mại hoặc quản lý nhiều kho. UI quản trị đánh dấu phần chưa có API thay vì giả lập lưu thành công.

`model3dUrl` chỉ chấp nhận đường dẫn nội bộ `/assets/models/<tên>.glb` với tên gồm chữ ASCII, số, `_` hoặc `-`; URL ngoài, đường dẫn traversal và tên bắt đầu `demo-` bị từ chối `400`. File GLB phải được đưa vào `Chatbot-Frontend/public/assets/models/` trước khi gắn với sản phẩm; hiện chưa có API upload file. Một URL ở cấp sản phẩm áp dụng cho mọi biến thể, vì vậy chỉ gắn khi các biến thể dùng chung hình dáng 3D; nếu khác hình, để trống đến khi có mô hình theo biến thể.

## AI đề xuất sản phẩm

`POST /api/v1/assistant/recommend` nhận `{ "message": "Tìm áo dưới 200 nghìn" }`, cần bearer token. Trả `{ answer, currency: "VND", products: [...], checkedAt }`. Model chỉ chọn SKU; server xác nhận SKU và lấy giá/tồn hiện hành từ DB. Nếu thiếu provider trả `503`; provider lỗi/JSON không hợp lệ trả `502`; catalog trên 200 biến thể trả `503`. Endpoint không đặt đơn, không trả lời chính sách và không dùng làm nguồn sự thật cho giá/tồn ngoài response đã kiểm tra.

## Quy ước lỗi và bàn giao

Lỗi nghiệp vụ dùng Problem Details với HTTP status và `title` là mã như `invalid_quantity`, `insufficient_stock`, `empty_cart`, `checkout_conflict`. `400` = input sai; `401` = chưa đăng nhập; `403` = thiếu role; `404` = không tồn tại hoặc không thuộc người dùng; `409` = trạng thái/tồn xung đột; `429` = rate limit; `502/503` = provider hoặc hệ thống chưa sẵn. Frontend xử lý theo status và mã, không dựa vào câu chữ `detail`.

Khi Antigravity cần trường/route mới: gửi màn hình, dữ liệu cần, trạng thái lỗi và ví dụ; Codex cập nhật endpoint và OpenAPI trước khi frontend tích hợp. Các hợp đồng về shipping, thuế và thanh toán sẽ bổ sung sau khi chủ dự án chốt.
