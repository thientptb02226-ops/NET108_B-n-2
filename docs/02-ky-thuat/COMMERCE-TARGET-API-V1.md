# Hợp đồng API mục tiêu nhiều seller và nhiều kho

**Cập nhật baseline 19/11/2026:** `/api/v1/me/addresses` đã chạy với `recipientName`, `phone`, `addressLine`, `ward` (tùy chọn), `district`, `city`, `isDefault`; xem [hợp đồng backend hiện hành](BACKEND-API-V1.md). Các tên `line1`/`province` trong đề xuất W02 cũ không dùng để tích hợp frontend. Checkout baseline đã nhận `addressId` hoặc `deliveryAddress` và lưu snapshot trên đơn; quote/batch nhiều seller/kho chưa triển khai. Giao diện không hiện nhãn “DEMO”; sau đặt hàng chỉ báo “Đã đặt hàng; thanh toán chưa xác nhận”. Không hiện vị trí hoặc khoảng cách người giao khi chưa có dữ liệu thật.

**Trạng thái:** bản thiết kế W02 cập nhật 2026-11-19, **chưa phải endpoint đang chạy**. Đã chốt giá niêm yết gồm thuế, có COD, giao toàn quốc với phí từng kiện từ hãng cho release thật, yêu cầu đổi trả 7 ngày từ lúc đơn xác nhận giao thành công do nhân viên duyệt; mỗi kho thuộc một seller, seller tự đăng ký và Admin duyệt. Bản hiện tại chỉ demo giao và thanh toán, không thu tiền thật; chưa có Google Maps key. Hãng giao, thuế suất/hóa đơn, điều kiện duyệt hoàn và hoàn tiền thật còn `TBD`. Chưa có nội dung sách mẫu/quyền công bố, nên API công khai không được trả sách mẫu giả. [Hợp đồng baseline đang có code](BACKEND-API-V1.md) là nguồn cho frontend tích hợp hiện tại. Antigravity rà mọi trường hiển thị trước khi chủ dự án duyệt W02.

## Quy ước chung

- Base path `/api/v1`, JSON UTF-8, thời gian UTC ISO 8601. ID dùng UUID trừ Identity user ID. Tiền VND dùng số nguyên `long` với tên `*Vnd`; không dùng số thực hoặc quy đổi ngoại tệ trên client.
- Mọi dữ liệu riêng dùng bearer token; route seller admin yêu cầu membership theo `sellerId` và role phù hợp. API suy ra user ID từ token, kiểm seller của object ở DB. Không coi `sellerId` trong body là quyền.
- Danh sách trả `items`, `nextCursor?` hoặc page/total theo nhu cầu đã chốt; không trộn hai cơ chế trong cùng một route. `ETag`/`version` cho bản ghi chỉnh sửa cạnh tranh.
- Lỗi theo Problem Details: `status`, `title` là mã ổn định, `detail` an toàn, `traceId`. `401` chưa xác thực; `403` thiếu quyền; `404` không có/không thuộc phạm vi; `409` xung đột tồn/phiên bản/trạng thái; `422` thiếu quy tắc giá/giao/thuế; `429` giới hạn; `502/503` provider hoặc dịch vụ chưa sẵn.
- POST ghi nhận `Idempotency-Key` + hash payload và user; replay cùng payload trả cùng kết quả, payload khác trả `409`. Webhook dùng provider event ID và chữ ký riêng.

## Public catalog và đọc mẫu

| Route mục tiêu | Quyền | Contract cốt lõi / lỗi |
| --- | --- | --- |
| `GET /products?q=&category=&sellerId=&cursor=` | Công khai | Mỗi item: `id`, `seller{id,name}`, `category`, `name`, media có alt text, variant `id/sku`, offer effective, `availableToSell`, `checkedAt`, `bookPreview{slug,available}`; chỉ bản published. |
| `GET /products/{id}` | Công khai | Chi tiết và variant của seller; `404` nếu nháp/thu hồi. Giá/tồn có thời điểm và không được client giữ làm quote. |
| `GET /book-previews` | Công khai | Chỉ preview published có quyền; `slug`, title, author, cover, liên kết sách giấy. |
| `GET /book-previews/{slug}` | Công khai | Metadata và mục lục chương được duyệt; không trả object key gốc. `404` nếu quyền thu hồi hoặc không phát hành. |
| `GET /book-previews/{slug}/chapters/{ordinal}` | Công khai | Chỉ phần nội dung được duyệt, số thứ tự/trang hợp lệ; chống enumeration bản nháp. |

Thiết kế route đọc mẫu không truyền tệp MP3 lên server; nhạc người dùng chọn do browser xử lý. Nội dung preview cần nguồn, quyền công bố và người duyệt trong back office.

## Tài khoản, giỏ, quote và checkout

| Route mục tiêu | Quyền | Contract cốt lõi / lỗi |
| --- | --- | --- |
| `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/forgotPassword`, `/auth/resetPassword`, `/auth/confirm-email-code`, `/auth/external/*`, `/auth/me` | Theo [BACKEND-AUTH](BACKEND-AUTH.md) | Luồng baseline; frontend cần email code, OAuth callback đổi mã một lần, tránh token URL. Seller membership của nhân viên là bổ sung target. |
| `GET /me/addresses`, `POST /me/addresses`, `PUT /me/addresses/{id}`, `DELETE /me/addresses/{id}` | Chủ tài khoản | Lưu người nhận, số điện thoại và địa chỉ; chỉ chủ sở hữu truy cập. Có địa chỉ mặc định; đổi/xóa địa chỉ không đổi snapshot của đơn cũ. |
| `POST /carts`, `GET /carts/{id}` | Người mua/chủ giỏ | Cart lines có seller, variant, qty và giá chỉ là ước tính; không coi tổng giỏ là số tiền phải trả. |
| `PUT /carts/{id}/items/{variantId}` | Chủ giỏ | `quantity` hợp lệ; `404` nếu cart khác chủ, `409` SKU ẩn/hết hàng. |
| `POST /checkout-quotes` | Chủ giỏ | Input `cartId`, `addressId` của chủ hoặc địa chỉ nhập trực tiếp, lựa chọn giao; output `quoteId`, `expiresAt`, `version`, `sellerGroups[]`, `parcels[]` (seller/kho, phí từng kiện, hạn phí), `totalVnd`, `canCheckout`, `unavailableReasons[]`. Checkout lưu snapshot địa chỉ đã chọn/sửa; phí demo và phí hãng thật phải tách chế độ rõ ràng. |
| `POST /checkout-batches` | Chủ quote + xác nhận | Input `quoteId`, `version`; header `Idempotency-Key`; output `batchId`, `orders[]` gồm `id/sellerId/status/totalVnd`, `replayed`. Replay khác payload `409`; quote hết hạn/giá đổi `409` kèm dữ liệu làm mới, không tự đặt lại. |
| `POST /demo/checkout-batches` | Chủ giỏ | Input địa chỉ giao hoặc `addressId`, `paymentMethod=bank_transfer|cash_on_delivery|card`; chỉ tạo đơn `isDemo=true`, không thu tiền, không giữ/trừ tồn thật, không yêu cầu số thẻ/OTP; header `Idempotency-Key`; response ghi rõ `demo=true`, `paymentStatus=simulated` và order IDs. Không dùng route này cho đơn thật. |
| `GET /checkout-batches/{id}`, `GET /orders`, `GET /orders/{id}` | Chủ tài nguyên | Batch liên kết đơn seller; order có snapshot địa chỉ, dòng/tiền và timeline. Object khác chủ `404`. |
| `GET /orders/{id}/shipments` | Chủ đơn | Kiện và sự kiện giao có `source=demo|carrier|staff`; vị trí/khoảng cách chỉ trả khi có tọa độ nguồn phù hợp. Demo ghi nhãn rõ, không báo là vị trí người giao thật. |

Bản đồ Google Maps và Routes là tích hợp frontend/Maps Platform sau khi có API key và cấu hình thanh toán/quota. Backend chỉ lưu địa chỉ và sự kiện giao có nguồn; tính tuyến đường giữa hai tọa độ không tự tạo vị trí hiện tại của người giao. Khi chưa có key, UI vẫn hiển thị địa chỉ và timeline demo dạng văn bản.
| `POST /orders/{id}/cancel` | Chủ đơn, khi policy cho phép | Trả transition và lý do; `409/422` khi không thể hủy. Policy thời hạn còn `TBD`. |

**Hợp đồng địa chỉ để Antigravity đối chiếu (đề xuất W02):** `POST /me/addresses` và `PUT /me/addresses/{id}` nhận `recipientName`, `phone`, `line1`, `ward`, `district`, `province`, `isDefault`; các trường văn bản được trim/giới hạn độ dài, số điện thoại được kiểm định dạng và không đưa vào log. `GET /me/addresses` trả `items` chỉ của chủ tài khoản. Đặt `isDefault=true` phải bỏ mặc định cũ trong cùng transaction; một người tối đa một địa chỉ mặc định. `PUT/DELETE` ID của người khác trả `404`. Đăng ký tài khoản vẫn xác thực email trước; địa chỉ có thể được thêm ở bước hồ sơ sau khi đăng ký, không bắt buộc đưa PII vào request auth.

Checkout nhận đúng **một** trong `addressId` (đã lưu, thuộc user) hoặc `deliveryAddress` (nhập/sửa ngay lúc đặt). `deliveryAddress` không tự lưu vào sổ địa chỉ nếu người mua không chọn lưu; cả hai đường đều tạo snapshot người nhận/địa chỉ riêng trên đơn. ID ngoài quyền trả `404`, thiếu/không hợp lệ trả `400`; đổi/xóa địa chỉ lưu sau đó không sửa đơn cũ. Bản demo phải ghi rõ `demo=true` trong response checkout và order.

**Bất biến UI/API:** trước POST checkout, UI hiển thị tổng và phân nhóm seller từ quote server; response thành công chỉ khi có batch/order ID. Cổng thanh toán được tích hợp cuối, nhưng `pending_payment` không phải “đã trả tiền”. Kho nào cấp hàng do backend quyết định; UI chỉ hiển thị khả dụng và giao dự kiến khi đã có quy tắc.

## Seller back office, giao/hoàn và AI

Người bán có thể tự nộp hồ sơ. `POST /seller-applications` yêu cầu tài khoản đã xác thực, nhận thông tin gian hàng/pháp lý; `GET /seller-applications/me` chỉ trả hồ sơ của người nộp. `GET /admin/seller-applications`, `POST /admin/seller-applications/{id}/approve` và `POST /admin/seller-applications/{id}/reject` chỉ dành cho Admin. Trạng thái `pending → approved/rejected`; khi duyệt, backend tạo seller và membership chủ sở hữu trong một transaction, ghi người duyệt/thời điểm và chống duyệt lặp. Người chờ duyệt chưa có quyền đăng sản phẩm. Chi tiết trường hồ sơ, chứng từ và kiểm tra pháp lý cần được chốt trước W02.

| Route mục tiêu | Quyền | Contract cốt lõi / lỗi |
| --- | --- | --- |
| `GET /seller-memberships/me` | Đã xác thực | Seller ID, tên, role và warehouse scope; không trả membership người khác. |
| `/sellers/{sellerId}/products`, `/variants`, `/book-previews` | Seller CatalogManager | CRUD nháp, media, quyền/duyệt preview và xuất bản; kiểm seller owner và `version`. |
| `/sellers/{sellerId}/warehouses`, `/stock-balances`, `/stock-adjustments` | Seller InventoryManager | Kho thuộc seller, movement có actor/lý do; stock không âm. |
| `/sellers/{sellerId}/orders`, `/shipments`, `/returns` | Role được cấp | Giao/hoàn từng order và dòng; trạng thái/điều kiện còn chờ chính sách giao và đổi trả. |
| `POST /orders/{id}/return-requests` | Chủ đơn | Chỉ nhận khi đơn đã xác nhận giao và chưa quá 7 ngày tính từ `deliveredAt`; trả hồ sơ `requested`, không tự phê duyệt/hoàn tiền. |
| `POST /payments/webhooks/{provider}` | Provider đã xác thực | Chữ ký/timestamp/event ID, inbox dedup; provider `TBD`, không công bố route cho client. |
| `/conversations`, `/conversations/{id}/turns`, `/agent-actions/{id}/confirm` | User/chủ hội thoại hoặc CS được cấp | Nguồn, checkedAt, preview/confirmation token gắn payload/TTL, audit; model không tự có quyền ghi. |
| `/sellers/{sellerId}/knowledge-sources`, `/handoffs` | Seller role được cấp | Chỉ version tri thức đã duyệt được phục vụ khách; ticket chỉ lộ PII cần thiết. |

## Bàn giao và cổng duyệt

Antigravity trả về cho từng màn hình: trường còn thiếu, trạng thái loading/empty/error/success, quyền và ví dụ response cần bổ sung. Codex sẽ chốt schema OpenAPI machine-readable sau khi chủ dự án quyết định C01 và UI đối chiếu. Bản này **không thay thế** `/openapi/v1.json` của backend hiện chạy; không tick `C02.2`, `C02.3` hoặc `W02` chỉ vì file thiết kế tồn tại.
