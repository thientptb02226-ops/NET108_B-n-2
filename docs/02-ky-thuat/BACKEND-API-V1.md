# Hợp đồng backend v1 cho Antigravity

**Trạng thái:** các route dưới đây là contract **baseline một seller/kho tổng** đã có code và build; SQL Server LocalDB đã kiểm kết nối ngày 15/11 bằng `--verify-db` và `/health/ready`. Ngày 16/11, Compose API/SQL Server/Mailpit đã chạy và các bài `scripts/smoke.ps1`, `scripts/ai-smoke.ps1` đạt trên môi trường phát triển. OpenAPI động ở `/openapi/v1.json` khi chạy Development. Base URL Compose: `http://localhost:8080`. Contract mục tiêu nhiều seller/kho còn thiết kế tại [bộ Giai đoạn 1](../01-tong-quan/AI-COMMERCE-PHASE1-DESIGN-PACK.md); không giả sử route baseline đã hỗ trợ marketplace.

JSON sai định dạng trả Problem Details HTTP `400` mà không kèm stack trace hoặc header request; lỗi gửi SMTP trả `503`. Response `5xx` không công bố exception nội bộ trong cả Development và Production.

## Xác thực

`POST /api/v1/auth/register` nhận `{ "email": "...", "password": "..." }` và gửi mã xác thực email qua SMTP. `POST /api/v1/auth/confirm-email-code` nhận `{ "email": "...", "code": "..." }`. Cả Development và Production đều yêu cầu xác nhận email trước khi đăng nhập. `POST /api/v1/auth/login` nhận email/password, trả `accessToken`, `expiresIn`, `refreshToken`; `/refresh` gia hạn. Các route riêng nhận header `Authorization: Bearer <accessToken>`. Quên mật khẩu, Google/Facebook, role và các trạng thái lỗi được mô tả ở [hợp đồng xác thực](BACKEND-AUTH.md).

## Người bán tự đăng ký và Admin duyệt

`POST /api/v1/seller-applications/` cần bearer token, nhận `{ "sellerType": "individual" | "business", "shopName": "...", "contactPhone": "0901234567" }`. Tên gian hàng dài 3–150 ký tự; số điện thoại sau chuẩn hóa có 9–15 chữ số. Thành công trả `201` và hồ sơ `pending`; dữ liệu sai trả `400`, đang có hồ sơ chờ duyệt trả `409`. Hồ sơ bản đầu chỉ yêu cầu thông tin cơ bản, chưa thu giấy tờ pháp lý.

`GET /api/v1/seller-applications/me` chỉ trả hồ sơ của tài khoản hiện tại. `GET /api/v1/seller-memberships/me` trả danh sách `{ sellerId, sellerName, role: "SellerOwner", warehouses: [{ id, name }] }` sau khi được duyệt; người chưa được duyệt nhận mảng rỗng. Membership theo từng gian hàng, không cấp role Admin toàn hệ thống.

Admin dùng `GET /api/v1/admin/seller-applications/?status=pending&page=1` (50 hồ sơ/trang) và `POST /api/v1/admin/seller-applications/{id}/decision` với `{ "status": "approved" | "rejected", "note": "..." }`. Từ chối bắt buộc có lý do. Duyệt tạo seller, kho mặc định và quyền chủ gian hàng trong một transaction SQL Server; quyết định lặp trả `409`. Thiếu token trả `401`; không phải Admin trả `403`. Migration `20261201110503_SellerApplications` tạo hồ sơ và membership; smoke SQL Server kiểm tra luồng từ chối, nộp lại, duyệt, quyền và cô lập tài khoản.

**Bàn giao frontend:** cổng người bán hiện đọc `/seller-memberships/me`; bổ sung kiểu role `SellerOwner` và màn gửi hồ sơ/hiển thị trạng thái theo contract này trước khi nghiệm thu UI.

## Cạnh tranh tồn kho và thời hạn báo giá

Checkout khóa từng variant theo thứ tự ID trước khi thay đổi số dư kho; hoàn tồn do hủy/hết hạn cũng khóa variant trước số dư kho để giữ cùng thứ tự khóa. Báo giá chưa giữ hàng, nên nhiều khách có thể nhận báo giá cho cùng đơn vị cuối; khi đặt đơn chỉ request còn đủ tồn được tạo đơn, request còn lại nhận `409 quote_stale`. API kiểm lại hạn báo giá sau khi lấy các khóa SQL, trước khi tạo batch, nên báo giá hết hạn trong lúc chờ khóa nhận `409 quote_expired`. Reservation riêng có trạng thái và TTL vẫn thuộc C07.2 chưa hoàn thành.

## Lịch sử nguồn tri thức

Admin/SupportAgent dùng `GET /api/v1/admin/knowledge/{id}/revisions?page=1` để xem lịch sử (20 bản ghi/trang) và `GET /api/v1/admin/knowledge/{id}/revisions/{revisionId}` để lấy snapshot đầy đủ. Mỗi bản ghi có `version`, `action`, `actorUserId`, `recordedAt`; chi tiết có `snapshot` là object chứa nội dung, nguồn, quyền xem, hiệu lực và trạng thái duyệt tại thời điểm ghi. Không có API sửa/xóa lịch sử. Không token trả 401, sai vai trò 403, revision không thuộc document trả 404.

Mỗi lần lưu nháp, duyệt và thu hồi ghi snapshot cùng transaction với tài liệu hiện hành; sửa xung đột version không tạo lịch sử. Migration `20261202012029_KnowledgeRevisions` tạo bảng Code First và lưu bản hiện trạng `baseline` cho tài liệu cũ, giữ nguyên số version, actor để null vì không biết người thao tác lịch sử. API tìm kiếm công khai vẫn chỉ đọc tài liệu hiện hành đã duyệt và còn hiệu lực; không truy xuất các revision cũ.

## Phiếu nhập và xuất kho

Nhân viên `InventoryManager` thao tác trong kho đã được Admin cấp; Admin truy cập mọi kho. Base route là `/api/v1/admin/wms/stock-documents`.

| Route | Quy tắc |
| --- | --- |
| `PUT /{id}` | Tạo phiếu nháp với GUID do client giữ để retry; lần đầu 201, gửi lại cùng nội dung 200, thay nội dung cùng ID 409. Người tạo khác không dùng lại ID đó. |
| `GET /?warehouseId=&type=&status=&page=1` | Danh sách theo kho được cấp, 50 phiếu/trang. Type receipt/issue; status draft/posted/cancelled. |
| `GET /{id}` | Phiếu và dòng SKU; ngoài quyền kho trả 404. |
| `POST /{id}/post` | Chỉ Admin duyệt: draft → posted; cập nhật tồn tổng, tồn kho, ledger và audit trong một transaction. Duyệt lại posted trả 200 mà không ghi tồn lần nữa. |
| `POST /{id}/cancel` | Admin hoặc người tạo có quyền kho hủy phiếu draft; trả 204, gọi lặp vẫn 204; phiếu posted trả 409. |

Payload tạo: `{ "warehouseId": "...", "type": "receipt", "reason": "Nhận hàng", "supplierId": null, "lines": [{ "variantId": "...", "quantity": 3 }] }`. Tối đa 100 SKU không trùng, số lượng mỗi dòng 1–100000; SKU phải active và thuộc seller của kho. Supplier nếu có phải active, cùng seller và chỉ dùng cho receipt. Type issue để xuất kho; xuất vượt tồn tổng hoặc tồn kho trả 409 và toàn bộ phiếu vẫn draft. Phiếu đã tạo không sửa dòng/nội dung; hủy nháp rồi tạo ID mới khi cần chỉnh.

Migration `20261202013237_StockDocuments` thêm header/dòng phiếu và FK `StockDocumentId` trên hai sổ biến động; API xem ledger trả ID này để truy ngược phiếu. Rollback bị chặn khi có phiếu để bảo toàn lịch sử. Đây là phiếu số lượng; quản lý lô/hạn dùng và FEFO chưa hoàn tất trong C07.1.

## Đối soát tồn kho

`GET /api/v1/admin/inventory/reconciliation?sellerId=<guid>&mismatchesOnly=true&page=1` chỉ dành cho Admin. Mỗi trang tối đa 50 biến thể, sắp theo seller/SKU/ID; trả `items`, `total`, `page`, `pageSize`, `checkedAt`. Mỗi item có `variantId`, `sellerId`, `sku`, `stock` (tồn tổng), `warehouseQuantity` (tổng số dư kho), `ledgerQuantity` (tổng biến động toàn sàn), `matches` và `warehouses[]` với số dư/sổ biến động từng kho. `matches` chỉ đúng khi cả tổng lẫn từng kho đều khớp. Dòng sổ kho vẫn được xét khi số dư tương ứng bị thiếu.

Không truyền `mismatchesOnly` để xem cả SKU khớp; truyền `true` chỉ trả SKU lệch. Thiếu token trả 401, role khác Admin trả 403, page hoặc seller ID sai trả 400. API chỉ đọc, không tự ghi bù hoặc điều chỉnh tồn. Các truy vấn trong transaction Serializable để dữ liệu tổng và chi tiết nhất quán; báo cáo lớn có thể chặn thao tác kho trong lúc đọc, nên dùng khi cần đối soát và lọc theo seller. Deadlock hoặc timeout SQL trả `503 inventory_busy` để người quản trị thử lại, không trả kết quả đối soát dở dang.

## Gateway chọn sản phẩm bằng AI

`POST /api/v1/assistant/recommend` giữ contract `{ "message": "..." }` (1–1000 ký tự), cần đăng nhập. `AiSelectionGateway` gọi endpoint tương thích Chat Completions do quản trị cấu hình bằng `Ai__Endpoint`, `Ai__Model`, `Ai__ApiKey`; `Ai__TimeoutSeconds` mặc định 30, hợp lệ 1–60. Production yêu cầu HTTPS; URL có user-info/fragment hoặc scheme khác HTTP/HTTPS bị từ chối. HttpClient không theo redirect và không tự retry, để một request không phát sinh nhiều lần gọi tính phí ngoài ý muốn.

Gateway giới hạn request đã serialize 256 KB, response 64 KB kể cả khi provider không gửi Content-Length; gửi `max_tokens: 256` và chỉ nhận tối đa 5 GUID variant. Đây là giới hạn giao thức yêu cầu, chưa phải ngân sách tiền hoặc đo token thực của provider. Lỗi an toàn: 503 `ai_unavailable`/`ai_invalid_endpoint`/`ai_invalid_configuration`/`ai_input_limit`; 502 `ai_provider_error`/`ai_response_limit`/`ai_invalid_response`; 504 `ai_timeout`. Không đưa body lỗi của provider, key hoặc exception vào response.

AI chỉ chọn ID trong catalog đã gửi; ID bịa bị loại. Sau khi provider trả kết quả, API truy vấn lại SQL Server để lấy giá/tồn hiện tại và loại SKU bị ẩn/ngừng hoạt động trong lúc chờ; `checkedAt` đặt sau truy vấn đó. Giá/tồn không được lấy từ văn bản AI. Chưa chọn provider thật, nên các kiểm thử hiện dùng stub tại máy; không coi đây là nghiệm thu tích hợp provider hoặc RAG hoàn chỉnh.

## Nhật ký gọi AI

Mỗi lần gateway chạy có `invocationId` và `promptVersion` trong phản hồi thành công; Problem Details của gateway cũng có các trường này khi đã tạo được bản ghi. Bảng Code First `AiInvocations` (migration `20261202020634_AiInvocations`) chỉ lưu trace ID, phiên bản prompt, model cấu hình, thời điểm/thời gian xử lý, mã trạng thái/lỗi và token usage. Không lưu message, catalog gửi provider, nội dung phản hồi, API key hoặc thông tin tài khoản.

`usageStatus` là `reported` khi provider trả đủ prompt/completion/total token hợp lệ và tổng khớp; `not_reported` khi không có usage; `invalid` khi usage không hợp lệ. Hai trạng thái sau giữ số token null. Chưa có bảng giá provider nên không tính hoặc gán chi phí bằng 0. Prompt hiện tại là `product-selection-v2`; thay prompt hoặc schema output phải cập nhật version.

Admin dùng `GET /api/v1/admin/ai/invocations/?page=1&statusCode=504&incompleteOnly=true` (các bộ lọc tùy chọn, 50 dòng/trang) và `GET /{id}` để tra cứu. Không token trả 401, tài khoản khác Admin trả 403, page/status sai trả 400. Nếu không lưu được bản ghi khởi đầu, gateway trả `503 ai_audit_unavailable` và không gửi request provider. Nếu đã gọi provider nhưng lưu kết quả thất bại, bản ghi giữ `completedAt/statusCode` null; Admin xem hàng đợi incomplete để kiểm tra, không suy đoán request đó chưa tính phí. Hủy request được ghi trạng thái nội bộ 499 nếu lưu kết quả được.

## Catalog

**Thuộc tính biến thể:** Khi Admin/CatalogManager tạo sản phẩm, mỗi `variants[]` có thể gửi `attributes` dạng object, ví dụ `{ "size": "M", "color": "navy" }` hoặc `{ "format": "paperback", "language": "vi" }`. Tối đa 20 thuộc tính/biến thể; key chữ thường `a-z`, chữ số hoặc `_` (1–40 ký tự), value 1–120 ký tự không chứa ký tự điều khiển. Sai trả `400 invalid_product`. API danh sách/chi tiết công khai và quản trị trả `attributes` trên từng variant; sản phẩm cũ trả `{}`. Code First `ProductVariantAttributes` có khóa `(VariantId, Key)`, FK cascade tới variant và migration `20261201112056_ProductVariantAttributes`. SKU vẫn duy nhất theo `(SellerId, Sku)`.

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

`GET /api/v1/products` nhận thêm `sellerId=<guid>` để lọc theo người bán. Response từng sản phẩm có `sellerId`; cùng một SKU có thể xuất hiện ở hai người bán khác nhau, nên client dùng `variantId` khi thêm giỏ.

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

**Báo giá bản đầu 30/11/2026:** `POST /api/v1/checkout-quotes/` nhận `{ "cartId": "cart-guid", "addressId": "address-guid" }` hoặc `{ "cartId": "cart-guid", "deliveryAddress": { "recipientName": "...", "phone": "...", "addressLine": "...", "ward": null, "district": "...", "city": "...", "isDefault": false } }`. Trả `201` với `quoteId`, `version: 1`, `expiresAt` (10 phút), `currency: "VND"`, `taxIncluded: true`, `subtotalVnd`, `shippingVnd`, `totalVnd`, `canCheckout: true`, `lines[]` và `parcels[]` theo seller/kho. Theo quyết định phí giao hiện hành, mỗi kiện có `shippingVnd: 0`. Giỏ rỗng trả `400`; sản phẩm ẩn, thiếu tồn hoặc tồn theo kho không khớp trả `409`; địa chỉ của người khác trả `404`. `GET /api/v1/checkout-quotes/{id}` chỉ cho chủ báo giá, trả `409 quote_expired` khi quá hạn hoặc `409 quote_stale` khi giỏ/giá/tồn đổi.

**Đặt đơn từ báo giá:** `POST /api/v1/checkout-batches/` yêu cầu header `Idempotency-Key` (1–100 ký tự) và body `{ "quoteId": "quote-guid", "version": 1, "paymentMethod": "cash_on_delivery" }`. `paymentMethod` nhận `cash_on_delivery`, `bank_transfer`, `card`; hai phương thức sau chưa thu tiền thật, mọi đơn trả `paymentStatus: "unconfirmed"`. API kiểm lại giỏ, giá, tồn và kho trong transaction; trừ tồn và tạo một order cho mỗi seller. Response `201` có `batchId`, `totalVnd`, `orders[]` gồm `id`, `sellerId`, `status`, `totalVnd`. Gọi lại cùng khóa và payload trả `200` với `replayed: true`; cùng khóa khác payload hoặc quote đã dùng với khóa khác trả `409`. `GET /api/v1/checkout-batches/{id}` chỉ cho chủ đơn. Checkout cũ `POST /api/v1/carts/{id}/checkout` chỉ nhận giỏ một seller; giỏ nhiều seller trả `409 multi_seller_checkout_requires_quote`. Chưa có reservation TTL hoặc phí giao từ hãng vận chuyển.

**Sách đọc mẫu:** `PUT /api/v1/admin/reading-samples/{productId}` (Admin/CatalogManager) nhận `{ "slug": "ten-sach", "title": "...", "author": "...", "source": "...", "rightsBasis": "...", "chapters": [{ "number": 1, "title": "...", "content": "..." }] }`. Chỉ áp dụng cho product loại `books`; chương đánh số liên tiếp từ 1, tối đa 30 chương, mỗi nội dung tối đa 20.000 ký tự. Tạo/sửa luôn đưa bản đọc về `draft` và xóa dấu duyệt cũ. `GET /api/v1/admin/reading-samples/` và `/{productId}` cho nhân viên có quyền xem cả nháp và nguồn/quyền. Chỉ Admin được `POST /{productId}/publish` hoặc `/withdraw`; khi duyệt ghi người và thời điểm. Công khai: `GET /api/v1/reading-samples/?q=&page=&pageSize=`, `GET /api/v1/reading-samples/{slug}` (metadata, mục lục) và `GET /api/v1/reading-samples/{slug}/chapters/{number}` (nội dung text). `GET /api/v1/products` và `/{id}` chỉ trả `readingSampleSlug` khi bản đọc đã xuất bản. Sách giấy chưa xuất bản hoặc bản đọc nháp/thu hồi trả `404`, kể cả URL chương. Chưa nhập nội dung thật hoặc giả định có quyền công bố cho bất kỳ sách nào.

**Theo dõi kiện giao:** Mỗi order có một shipment cho mỗi kho đã cấp hàng, với `lines[]` và số lượng không vượt phân bổ tồn. `GET /api/v1/orders/{orderId}/shipments` chỉ cho chủ đơn; Admin dùng `GET /api/v1/admin/orders/{orderId}/shipments`. `POST /api/v1/admin/shipments/{id}/status` nhận `{ "toStatus": "preparing" | "shipping" | "delivered" }`; chỉ Admin được cập nhật, phải đi đúng thứ tự. API đồng bộ trạng thái tổng của đơn và `deliveredAt` khi mọi kiện đã giao. Endpoint đổi trạng thái toàn đơn hiện có chỉ đi tiếp khi các kiện đồng trạng thái, nếu không trả `409 shipment_state_conflict`. Hủy đơn khi còn chờ sẽ hủy các kiện và hoàn tồn; hết hạn tự động cũng đánh dấu kiện hết hạn. Đây là các mốc do người quản trị cập nhật, không có vị trí tài xế hoặc tuyến Google Maps giả.

**Yêu cầu đổi trả:** `POST /api/v1/orders/{orderId}/returns/` cho chủ đơn nhận `{ "reason": "...", "lines": [{ "variantId": "...", "quantity": 1 }] }`; chỉ nhận sau khi order `delivered`, trong 7 ngày tính từ `deliveredAt`, và không vượt số lượng đã mua trừ các yêu cầu đang chờ/đã duyệt. `GET` cùng route liệt kê yêu cầu của chủ đơn. Admin/SupportAgent dùng `GET /api/v1/admin/returns/?status=&page=`, `GET /{id}`, `POST /{id}/decision` với `{ "status": "approved" | "rejected", "note": "..." }`. Yêu cầu bị từ chối nhả số lượng để khách gửi lại trong thời hạn; quyết định chỉ thực hiện một lần. `approved` là duyệt xử lý yêu cầu, **chưa xác nhận đã nhận hàng hoặc hoàn tiền**; chưa có cổng thanh toán/đối soát để thực hiện refund.

**Outbox và thông báo trong web:** Bảng `commerce.CommerceOutboxEvents` nhận `order_placed`, `order_status_changed`, `shipment_status_changed`, `order_cancelled`, `order_expired`, `return_requested`, `return_decided` cùng transaction tạo/đổi đơn/yêu cầu. Payload chỉ chứa ID, trạng thái và số tiền cần thiết; không chứa tên, địa chỉ hoặc số điện thoại. Worker đọc sự kiện theo khóa SQL Server, tạo `CommerceNotifications` với `EventId` là khóa chống lặp rồi mới đánh dấu `DispatchedAt`. Sự kiện không tìm được đơn hoặc không hỗ trợ được thử lại tối đa 5 lần, sau đó vào dead-letter. Lỗi DB tạm thời tiếp tục được thử ở vòng sau, không được đánh dấu đã gửi. Chưa có consumer email/SMS/webhook.

`GET /api/v1/notifications/?limit=30&before=<ISO-8601>` yêu cầu bearer token, trả `{ items: [{ eventId, orderId, type, occurredAt, readAt }], unreadCount }` của đúng tài khoản; `limit` 1–100. `POST /api/v1/notifications/{eventId}/read` trả `204` kể cả gọi lặp, người khác nhận `404`. Admin xem sự kiện lỗi qua `GET /api/v1/admin/outbox/dead-letters?limit=30` (không trả payload), và gọi `POST /api/v1/admin/outbox/{eventId}/replay` để đưa một dead-letter chưa dispatch trở lại hàng đợi (`202`); trạng thái không phù hợp trả `409`. Replay được ghi audit.

**Kho tri thức:** `PUT /api/v1/admin/knowledge/{id}` (Admin/SupportAgent) nhận `{ "version": 0, "title": "...", "content": "...", "sourceUrl": "https://...", "audience": "public" | "authenticated" | "staff", "effectiveFrom": "ISO-8601", "effectiveUntil": null }`. ID mới yêu cầu version 0; sửa yêu cầu version hiện hành, tăng version và đưa về draft để Admin duyệt lại. `GET /api/v1/admin/knowledge/` và `/{id}` xem tài liệu nội bộ; chỉ Admin `POST /{id}/approve` hoặc `/withdraw`. `GET /api/v1/knowledge/search?q=...&locale=vi-VN` chỉ trả tài liệu approved còn hiệu lực, theo audience của người gọi, tối đa 20 kết quả cùng URL nguồn và version. Hiện tìm từ khóa SQL Server, chưa có embedding/vector index hoặc mô hình AI. Nội dung thật và quyền công bố nguồn cần được nhóm nhập và duyệt.

`POST /api/v1/carts/{id}/checkout` yêu cầu `Idempotency-Key` dài 1–100 ký tự. Request cũ không có body vẫn được hỗ trợ trong giai đoạn chuyển tiếp. Lần đầu trả `201` với `{ id, status: "pending_payment", totalVnd, expiresAt, currency: "VND", replayed: false }`; retry cùng key/cùng cart trả `200`, cùng order ID và `replayed: true`. Key đã dùng cho cart khác trả `409`. API tính lại giá và tồn trong transaction trước khi tạo đơn. Đơn cũ không chọn phương thức hết hạn sau 30 phút và hoàn tồn; đơn có phương thức mới không tự hết hạn khi chưa có xác nhận thanh toán. `pending_payment` **không** phải đã trả tiền.

`GET /api/v1/orders` trả tối đa 50 đơn của người dùng. `GET /api/v1/orders/{id}` trả chi tiết và dòng hàng đã chốt giá. `POST /api/v1/orders/{id}/cancel` chỉ nhận đơn `pending_payment`, trả `204` và hoàn tồn. Cart/order của người khác trả `404` để không lộ sự tồn tại.

Frontend chỉ báo đặt hàng thành công sau khi nhận order ID. `pending_payment` hiển thị “Đã đặt hàng; thanh toán chưa xác nhận”. Các trạng thái tiếp theo là `preparing` (đang chuẩn bị), `shipping` (đang giao), `delivered` (đã giao); `cancelled` và `expired` là nhánh kết thúc khác. `GET /api/v1/orders/{id}` trả `paymentStatus: "unconfirmed"`, `deliveredAt` nếu đã giao và `timeline` gồm mốc đặt hàng cùng các lần chuyển trạng thái đã lưu. Không vẽ vị trí hoặc khoảng cách người giao vì API chưa có nguồn tọa độ. Chỉ chủ đơn xem chi tiết; người khác nhận `404`.

`POST /api/v1/admin/orders/{id}/status` cần role `Admin`, nhận `{ "toStatus": "preparing" | "shipping" | "delivered" }`. Chỉ cho đi theo thứ tự `pending_payment → preparing → shipping → delivered`; chuyển sai thứ tự hoặc lặp trả `409 invalid_order_state`. Đơn hết hạn không thể bắt đầu chuẩn bị; đơn không có địa chỉ giao không thể chuyển sang đang giao. Mỗi lần chuyển mốc lưu `ActorUserId` và thời điểm trong `commerce.OrderStatusEvents` cùng transaction với trạng thái đơn. `deliveredAt` chỉ được đặt tại mốc đã giao. Chưa cấp quyền này cho nhân viên của từng người bán hoặc shipper vì backend chưa có quan hệ nhân viên với seller và gán người giao cho đơn; không dùng role toàn cục để họ cập nhật đơn của seller khác.

## Quản trị catalog

Route quản trị sản phẩm cần `Admin` hoặc `CatalogManager`; route điều chỉnh tồn kho cần `Admin` hoặc `InventoryManager`. Role được cấp bằng CLI riêng, không qua API đăng ký công khai:

| Route | Request | Kết quả |
| --- | --- | --- |
| `POST /api/v1/admin/products/` | `{ "name": "...", "description": "...", "category": "stationery", "sellerId": "seller-guid", "model3dUrl": "/assets/models/sku-001.glb", "variants": [{ "sku": "SKU-001", "name": "Mặc định", "priceVnd": 199000, "stock": 20 }] }` | `201`, sản phẩm ở trạng thái nháp; `Location` trỏ tới API chi tiết quản trị |
| `PUT /api/v1/admin/products/{id}` | `{ "name": "...", "description": "...", "category": "stationery", "model3dUrl": "" }` | `204`; chuỗi rỗng xóa liên kết, bỏ trường giữ nguyên |
| `POST /api/v1/admin/products/{id}/publish` | không body | `204`; cần biến thể active có giá dương |
| `POST /api/v1/admin/products/{id}/unpublish` | không body | `204` |
| `POST /api/v1/admin/variants/{id}/stock-adjustments` | `{ "delta": 5, "reason": "kiểm kho" }` | `200`, tồn mới; ghi lịch sử biến động |

### Đọc dữ liệu quản trị (bổ sung 19/11/2026)

Các route sau chỉ đọc SQL Server, không lấy dữ liệu mẫu từ frontend. `GET /api/v1/admin/products?page=1&pageSize=20&q=&category=books&sellerId=<guid>&published=false` cần role `Admin` hoặc `CatalogManager`; trả `{ items, page, pageSize, total }`. Mỗi sản phẩm có `id`, `name`, `description`, `category`, `imageUrl`, `model3dUrl`, `sellerId`, `sellerName`, `warehouseName`, `isDemo`, `isPublished`, `createdAt`, `currency: "VND"` và toàn bộ `variants` kể cả biến thể inactive (`id`, `sku`, `name`, `priceVnd`, `stock`, `isActive`). `GET /api/v1/admin/products/{id}` trả cùng cấu trúc, kể cả sản phẩm nháp/ẩn. `q` tìm tên hoặc SKU; `published` lọc trạng thái xuất bản.

`GET /api/v1/admin/orders?page=1&pageSize=20&status=pending_payment` cần role `Admin`; trả `{ items, page, pageSize, total, currency: "VND" }`. Mỗi đơn có `id`, `status`, `totalVnd`, `createdAt`, `expiresAt`, `itemCount`. `GET /api/v1/admin/orders/{id}` trả các trường đơn cùng `deliveryAddress`, `timeline` và `lines` (`variantId`, `sku`, `productName`, `variantName`, `unitPriceVnd`, `quantity`). Địa chỉ giao chỉ trả ở route chi tiết cho Admin để xử lý đơn; danh sách không trả PII.

`GET /api/v1/admin/inventory?page=1&pageSize=20&q=SKU` cần role `Admin` hoặc `InventoryManager`; trả `{ items, page, pageSize, total }`. Mỗi dòng có `id` (variant ID), `sku`, `variantName`, `stock`, `isActive`, `productId`, `productName`, `category`, `warehouseName`, `sellerName`, `isPublished`. `GET /api/v1/admin/inventory/{id}/movements?page=1&pageSize=20` trả biến động tồn đã lưu (`id`, `variantId`, `delta`, `reason`, `orderId`, `createdAt`); variant không có trả `404`. Đây là tồn tổng theo biến thể; `warehouseName` chỉ là metadata sản phẩm baseline, chưa phải số tồn theo kho.

`page` hợp lệ từ 1 đến 10000, `pageSize` từ 1 đến 50 (mặc định 1/20). Query sai trả Problem Details `400` với `title` là `invalid_query`, `invalid_category`, `invalid_status` hoặc `invalid_pagination`; thiếu token trả `401`, thiếu role trả `403`, ID không có trả `404`. Bộ lọc `status` nhận `pending_payment`, `preparing`, `shipping`, `delivered`, `cancelled`, `expired`. Các route này là baseline một seller/kho; chưa thể lọc theo seller/kho cho marketplace. Frontend phải bỏ bảng đơn/sản phẩm hardcode và xử lý trạng thái tải/rỗng/lỗi trước khi gọi là đã tích hợp.

Chưa có upload ảnh, sửa giá/biến thể, khuyến mại hoặc quản lý nhiều kho. UI quản trị đánh dấu phần chưa có API thay vì giả lập lưu thành công.

`model3dUrl` chỉ chấp nhận đường dẫn nội bộ `/assets/models/<tên>.glb` với tên gồm chữ ASCII, số, `_` hoặc `-`; URL ngoài, đường dẫn traversal và tên bắt đầu `demo-` bị từ chối `400`. File GLB phải được đưa vào `Chatbot-Frontend/public/assets/models/` trước khi gắn với sản phẩm; hiện chưa có API upload file. Một URL ở cấp sản phẩm áp dụng cho mọi biến thể, vì vậy chỉ gắn khi các biến thể dùng chung hình dáng 3D; nếu khác hình, để trống đến khi có mô hình theo biến thể.

Từ migration `20261130123954_SellerScopedSku`, SKU là duy nhất **trong từng người bán**: tạo hai sản phẩm cùng `sku` cho hai `sellerId` khác nhau được phép; trùng trong cùng người bán trả `409 duplicate_sku`. `sellerId` bỏ trống dùng người bán Net108Khai mặc định. Migration backfill `ProductVariants.SellerId` từ sản phẩm cha và dừng nếu còn sản phẩm chưa gán seller. Đã thử tiến/lùi trên bản sao CSDL có 50 biến thể; rollback về unique SKU toàn sàn sẽ bị chặn nếu đã có cùng SKU ở nhiều seller. Bản sao lưu trước khi nâng cấp CSDL chính nằm tại `.artifacts/net108khai-before-seller-sku-20261130.bak` (không đưa vào Git).

## Chuyển kho có mã giao dịch

`PUT /api/v1/admin/wms/transfers/{id}` nhận GUID do client tạo một lần cho thao tác, cùng body `{ "variantId": "...", "fromWarehouseId": "...", "toWarehouseId": "...", "quantity": 3, "reason": "Điều phối kho" }`. Khi retry phải giữ nguyên ID và payload. Cần Admin hoặc InventoryManager được cấp cả hai kho; hai kho active phải cùng seller của SKU. Trả `200` gồm `id`, các trường request, `globalStock` tại thời điểm chuyển, `actorUserId`, `createdAt`. Tồn tổng SKU giữ nguyên, tồn kho nguồn giảm và kho đích tăng trong cùng transaction với phiếu, hai dòng ledger và audit.

Cùng ID/cùng người gửi/cùng payload trả lại snapshot đã lưu, kể cả tồn hiện tại đã đổi. Đổi payload trả `409 transfer_payload_conflict`; ID đã dùng bởi tài khoản khác trả `404`. Kiểm quyền kho lại khi retry, thiếu quyền trả `403`; không có token `401`, input sai `400`, thiếu tồn `409 insufficient_warehouse_stock`. `GET /api/v1/admin/wms/transfers/{id}` đọc phiếu nếu có quyền cả hai kho; còn lại `404`. Ledger kho bổ sung `warehouseTransferId` để truy ngược phiếu. Migration không backfill các chuyển kho lịch sử thiếu mã tham chiếu và chặn rollback nếu đã có phiếu mới.

`POST /api/v1/admin/wms/transfers` vẫn phục vụ frontend cũ, lưu phiếu với ID do server sinh và trả thêm ID. Route này chưa chống client gửi lặp; Antigravity cần chuyển sang PUT và giữ ID qua retry trước khi nghiệm thu giao diện chuyển kho. Không tự retry POST cũ.

## AI đề xuất sản phẩm

`POST /api/v1/assistant/recommend` nhận `{ "message": "Tìm áo dưới 200 nghìn" }`, cần bearer token. Trả `{ answer, currency: "VND", products: [...], checkedAt }`. Model chỉ chọn tối đa năm `variantId` GUID từ catalog được cấp; server đối chiếu ID và lấy seller/giá/tồn hiện hành từ DB. Không dùng SKU làm khóa vì SKU chỉ duy nhất trong phạm vi seller. Nếu thiếu provider trả `503`; provider lỗi/JSON không hợp lệ trả `502`; catalog trên 200 biến thể trả `503`. Endpoint không đặt đơn, không trả lời chính sách và không dùng làm nguồn sự thật cho giá/tồn ngoài response đã kiểm tra.

## Quy ước lỗi và bàn giao

Lỗi nghiệp vụ dùng Problem Details với HTTP status và `title` là mã như `invalid_quantity`, `insufficient_stock`, `empty_cart`, `checkout_conflict`. `400` = input sai; `401` = chưa đăng nhập; `403` = thiếu role; `404` = không tồn tại hoặc không thuộc người dùng; `409` = trạng thái/tồn xung đột; `429` = rate limit; `502/503` = provider hoặc hệ thống chưa sẵn. Frontend xử lý theo status và mã, không dựa vào câu chữ `detail`.

Khi Antigravity cần trường/route mới: gửi màn hình, dữ liệu cần, trạng thái lỗi và ví dụ; Codex cập nhật endpoint và OpenAPI trước khi frontend tích hợp. Các hợp đồng về shipping, thuế và thanh toán sẽ bổ sung sau khi chủ dự án chốt.

## Chỉ mục từ khóa tri thức (lexical-v1)

`GET /api/v1/knowledge/retrieve?q=...&locale=vi-VN` nhận 2–100 ký tự, 1–10 từ có thể tìm kiếm; chuẩn hóa Unicode NFC và hoa/thường, khớp tất cả từ trong một chunk (gồm từ của tiêu đề). Chỉ trả snapshot hiện hành đã duyệt, còn hiệu lực và đúng audience: public cho mọi người, authenticated cho người đã đăng nhập, staff cho Admin/SupportAgent. Locale khác `vi-VN` hoặc query không hợp lệ trả `400 invalid_query`. Đây là tìm kiếm từ khóa, chưa có embedding/vector hoặc câu trả lời model.

Response có `items` (tối đa 20), `retrievalMode: lexical_all_terms`, `pipelineVersion: lexical-v1`, `contentTrust: untrusted_source_text`, `offsetUnit: utf16`, `truncated`, `checkedAt`. Mỗi item có `chunkId`, `documentId`, `revisionId`, `version`, `ordinal`, `startOffset`, `length` của chunk gốc, `textHash` SHA-256 của chunk UTF-8 đầy đủ, `excerpt` tối đa 500 code unit (không cắt surrogate pair), `excerptTruncated`, `title`, `sourceUrl`, `audience`, `locale`, `effectiveFrom`, `effectiveUntil`. Không tìm thấy trả mảng rỗng; các nguồn mâu thuẫn vẫn trả riêng để bên gọi đối chiếu, API không tự chọn chính sách đúng.

`POST /api/v1/admin/knowledge/{id}/index` chỉ Admin: không token `401`, sai role `403`, không có nguồn `404`, chưa approved `409 invalid_knowledge_state`, không có revision duyệt khớp `409 index_revision_missing`. Reindex lặp thay chỉ mục, không thêm revision nguồn; trả `{ id, version, revisionId, pipelineVersion }` và ghi audit. Hai route mới dùng rate limit account (`429` khi vượt mức).

Duyệt tạo chunk/index trong cùng transaction; sửa nháp hoặc thu hồi xóa index trong cùng transaction. Nếu một nguồn đã duyệt mà người gọi có quyền xem chưa có chỉ mục hiện hành, retrieval trả `503 knowledge_index_incomplete`; Admin cần reindex. Nguồn ngoài quyền không làm lộ tình trạng thiếu chỉ mục. Nội dung trả về luôn là dữ liệu không đáng tin cậy, không phải lệnh gọi tool.

Kiểm chứng: `dotnet build Net108Khai.slnx -c Release`, `dotnet run --project scripts/verification/KnowledgeIndexChecks -c Release`, rồi `./scripts/knowledge-index-smoke.ps1` trên Windows có SQL Server LocalDB/sqlcmd. Script dùng DB/cổng riêng, tự dọn DB kiểm thử và phục hồi biến môi trường; không cần provider AI. Giữ `knowledge-index-cases.ps1` ở UTF-8 có BOM cho Windows PowerShell 5.1 và gửi JSON với `charset=utf-8` để bảo toàn tiếng Việt/emoji. Chưa áp migration vào DB chính và chưa nghiệm thu W02/W04/UAT.

## CRUD và quảng cáo cho demo ngày 04/12/2026

Hợp đồng field/route, quyền, lịch và version tại [bàn giao CRUD/quảng cáo](../01-tong-quan/COMMERCE-DEMO-ANTIGRAVITY.md). Các route mới đã qua SQL Server smoke bằng `scripts/demo-commerce-smoke.ps1`: DELETE product xóa mềm; PUT variant sửa tên/giá/trạng thái, không ghi đè tồn; public GET advertisements lọc lịch và không trả dữ liệu bên thuê; Admin CRUD advertisements kiểm version và chặn lịch trùng cùng placement bằng transaction/khóa range SQL. Audit và mutation commit cùng nhau. Migration `20261203142314_DemoCatalogAdvertisements` giữ lịch sử khi xóa và chặn Down khi có quảng cáo hoặc sản phẩm đã xóa. Chưa có upload ảnh, thu phí thuê thật hoặc tracking impression/click.
