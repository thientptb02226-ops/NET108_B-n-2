# Thiết kế CSDL Commerce cho nhiều người bán và nhiều kho

**Bổ sung baseline 20/11/2026:** migration `20261120124036_OrderPaymentMethod` thêm `Orders.PaymentMethod` (`bank_transfer`, `cash_on_delivery`, `card`; nullable cho đơn cũ). Giá trị này chỉ ghi lựa chọn của khách; không chứng minh đã thu tiền. `paymentStatus` vẫn là `unconfirmed` và chưa có payment attempt/provider cho ba lựa chọn này.

Migration `20261120124359_OptionalOrderExpiry` cho phép `Orders.ExpiresAt` null: đơn có phương thức thanh toán được chọn không tự hết hạn theo bộ đếm cũ; đơn checkout không body vẫn có thời hạn 30 phút. Chính sách hết hạn sau khi tích hợp provider phải được chốt riêng.

**Baseline đã triển khai 19/11/2026:** migration `20261119150513_CustomerAddresses` tạo `commerce.CustomerAddresses` với `AddressLine`, `City`, `Ward` tùy chọn, ngoài các cột `Id`, `UserId`, `RecipientName`, `Phone`, `District`, `IsDefault`, `CreatedAt`. Bảng có FK tới Identity user, index `(UserId, CreatedAt)` và unique filtered index cho địa chỉ mặc định. Migration `20261119151503_OrderDeliveryAddress` bổ sung snapshot người nhận/địa chỉ trên `Orders` và khóa lựa chọn địa chỉ cho idempotency. Migration `20261119152600_OrderStatusTimeline` bổ sung `DeliveredAt` cùng bảng sự kiện mốc đơn (`OrderId`, trạng thái trước/sau, actor, thời điểm). Các tên `Line1`/`Province` trong bảng thiết kế W02 cũ được thay bằng `AddressLine`/`City`. Không suy ra vị trí giao hàng từ địa chỉ đã lưu.

**Trạng thái:** thiết kế mục tiêu W02, cập nhật quyết định 2026-11-19. Chủ dự án đã xác nhận bản đầu có **nhiều người bán và nhiều kho**, mỗi kho thuộc đúng một seller; seller tự đăng ký và Admin duyệt; giá niêm yết đã gồm thuế, giao toàn quốc có COD, phí giao từng kiện do hãng tính cho release thật; yêu cầu đổi trả trong 7 ngày từ lúc đơn xác nhận giao thành công cần nhân viên duyệt. Bản đang làm là **demo không thu tiền thật**: chọn chuyển khoản/COD/thẻ mô phỏng, giao hàng và vị trí mô phỏng; chưa có Google Maps key. Hãng giao, chi tiết thuế/hóa đơn, điều kiện duyệt hoàn, hoàn tiền, nhà cung cấp AI và mục tiêu vận hành thật chưa chốt. Chưa có nội dung sách mẫu hoặc quyền công bố; schema đang chạy chỉ là baseline từ migration `20261111100131_SqlServerInitial` và các migration sau đó.

## Nguyên tắc và ranh giới

- SQL Server là nguồn sự thật giao dịch; EF Core Code First quản lý migration có version. Không dùng bảng `drinks/bills` của bài Lab 3 làm schema Commerce.
- `Seller` là chủ sở hữu sản phẩm, offer và đơn. `Warehouse` thuộc đúng một seller. Người dùng Identity có thể tham gia nhiều seller qua `SellerMembership`; quyền cấp theo seller, không chỉ role toàn cục.
- Một `Order` thuộc đúng một seller. Một giỏ có thể chứa hàng của nhiều seller; checkout tạo `CheckoutBatch` và tách thành các đơn theo seller trong cùng lần xác nhận. Quy tắc thu tiền và phí giao cho batch vẫn `TBD`.
- Mọi dòng đơn lưu snapshot SKU, tên, giá, thuế/phí và seller tại thời điểm chốt; thay đổi catalog sau đó không sửa lịch sử. VND lưu `bigint` số đồng, UTC lưu `datetimeoffset`.
- Trạng thái nháp/xuất bản và phạm vi quyền công bố bảo vệ nội dung đọc mẫu. MP3 người dùng chọn từ máy không có bảng lưu hoặc upload.
- Bảng nhiều seller phải có FK/unique/index giữ ranh giới seller; mọi truy vấn riêng cần lọc `SellerId` sau khi kiểm membership. Không dùng `SellerId` từ client làm quyền.

## ERD lõi mục tiêu

```mermaid
erDiagram
    CommerceUser ||--o{ SellerMembership : joins
    Seller ||--o{ SellerMembership : grants
    Seller ||--o{ Warehouse : owns
    Seller ||--o{ Product : sells
    Category ||--o{ Product : classifies
    Product ||--o{ ProductVariant : offers
    Product ||--o| BookPreview : may_have
    BookPreview ||--o{ BookPreviewChapter : contains
    ProductVariant ||--o{ PriceOffer : priced_by
    ProductVariant ||--o{ StockBalance : stocked_in
    Warehouse ||--o{ StockBalance : holds
    StockBalance ||--o{ StockMovement : explains
    CommerceUser ||--o{ Cart : owns
    Cart ||--o{ CartItem : contains
    ProductVariant ||--o{ CartItem : selected
    Cart ||--o{ CheckoutBatch : checked_out
    CheckoutBatch ||--o{ Order : splits
    Seller ||--o{ Order : fulfills
    Order ||--o{ OrderLine : snapshots
    Order ||--o{ StockReservation : holds
    Order ||--o{ PaymentAttempt : pays
    Order ||--o{ Shipment : ships
    Order ||--o{ ReturnRequest : returns
```

## Từ điển bảng và khóa

### Identity, seller và catalog

| Bảng mục tiêu | Khóa/cột bắt buộc | Ràng buộc và chủ dữ liệu |
| --- | --- | --- |
| `AspNetUsers`, `AspNetRoles`, bảng Identity liên quan | Identity string ID, email chuẩn hóa, security stamp | Identity hiện có; email chuẩn hóa unique; PII chỉ truy cập theo quyền. |
| `CustomerAddresses` | `Id`, `UserId`, `RecipientName`, `Phone`, `Line1`, `Ward`, `District`, `Province`, `IsDefault`, `CreatedAt` | Lưu bền trong SQL Server, không tự xóa sau buổi demo; chỉ chủ sở hữu đọc/sửa/xóa; giới hạn độ dài và kiểm dữ liệu nhập; unique filtered `(UserId)` khi `IsDefault=1` để mỗi người tối đa một địa chỉ mặc định. Tọa độ/Place ID chỉ là metadata tùy chọn khi có tích hợp bản đồ và consent phù hợp. |
| `SellerApplications` | `Id`, `ApplicantUserId`, `DisplayName`, `LegalName`, `Status`, `SubmittedAt`, `ReviewedBy?`, `ReviewedAt?`, `ReviewReason?`, `SellerId?` | Người nộp chỉ xem hồ sơ của mình; Admin duyệt/từ chối và ghi audit. Chỉ hồ sơ được duyệt mới tạo `Seller` và membership chủ sở hữu, lưu `SellerId` để chống duyệt lặp; chống nộp trùng hồ sơ đang chờ. |
| `Sellers` | `Id`, `DisplayName`, `LegalName`, `Status`, `CreatedAt` | `Status` nháp/hoạt động/khóa; thông tin pháp lý bắt buộc trước khi bán thật, chi tiết thuế `TBD`. |
| `SellerMemberships` | `(SellerId, UserId)`, `Role`, `Status` | FK seller/user; role seller scoped như CatalogManager, InventoryManager, SupportAgent; unique cặp. |
| `Warehouses` | `Id`, `SellerId`, `Code`, `Name`, `Status`, `AddressRef` | Unique `(SellerId, Code)`; không cho hàng seller A vào kho seller B. |
| `Categories` | `Id`, `ParentId?`, `Slug`, `Name`, `Status`, `SortOrder` | Taxonomy chung; unique slug; cây cha không được tạo chu trình. |
| `Products` | `Id`, `SellerId`, `CategoryId`, `Type`, `Name`, `Description`, `Status`, `CreatedAt` | FK seller/category; type `stationery`/`paper_book`/phụ kiện theo danh mục đã duyệt; chỉ `published` hiện công khai. |
| `ProductVariants` | `Id`, `SellerId`, `ProductId`, `Sku`, `Name`, `Status`, `RowVersion` | Composite FK `(SellerId, ProductId)`; unique `(SellerId, Sku)`; SKU không được chuyển seller. |
| `ProductMedia` | `Id`, `ProductId`, `ObjectKey`, `AltText`, `Ordinal`, `Status` | Metadata tệp; object storage giữ bytes; không lưu URL tùy ý như nguồn tin cậy. |
| `BookPreviews` | `Id`, `ProductId`, `Slug`, `Title`, `Author`, `RightsSource`, `RightsStatus`, `Status`, `ApprovedBy?`, `PublishedAt?` | Unique `ProductId` và `Slug`; chỉ liên kết `paper_book`; không xuất bản khi thiếu bằng chứng quyền và duyệt. |
| `BookPreviewChapters` | `Id`, `PreviewId`, `Ordinal`, `Title`, `BodyObjectKey`, `Status` | Unique `(PreviewId, Ordinal)`; API chỉ đọc chương thuộc preview đã xuất bản và chương được duyệt. |

### Giá, tồn, giỏ và đơn

| Bảng mục tiêu | Khóa/cột bắt buộc | Ràng buộc và chủ dữ liệu |
| --- | --- | --- |
| `PriceOffers` | `Id`, `SellerId`, `VariantId`, `Channel`, `PriceVnd`, `Currency`, `ValidFrom`, `ValidTo?`, `Version`, `Status` | Giá không âm; `ValidTo > ValidFrom`; không có hai offer được chọn đồng thời cùng kênh/biến thể. Quy tắc ưu tiên giá `TBD`. |
| `StockBalances` | `(WarehouseId, VariantId)`, `OnHand`, `Reserved`, `RowVersion` | `OnHand >= 0`, `0 <= Reserved <= OnHand`; composite FK bảo đảm kho và variant cùng seller. |
| `StockMovements` | `Id`, `WarehouseId`, `VariantId`, `Delta`, `Reason`, `ActorUserId?`, `OrderId?`, `OccurredAt` | Ledger append only; `Delta <> 0`; mỗi điều chỉnh có actor/lý do, không sửa/xóa lịch sử. |
| `StockReservations` | `Id`, `OrderId`, `WarehouseId`, `VariantId`, `Quantity`, `State`, `ExpiresAt`, `CreatedAt` | Unique `(OrderId, WarehouseId, VariantId)`; `Quantity > 0`; `active → consumed/released/expired`. |
| `Carts`, `CartItems` | Cart `Id`, `UserId/SessionId`, `UpdatedAt`; item `(CartId, VariantId)`, `Quantity` | Cart là ý định, không giữ hàng; quantity 1–99; khách vãng lai/session cần quyết định bảo mật trước khi bật. |
| `CheckoutBatches` | `Id`, `UserId`, `CartId`, `IdempotencyKey`, `RequestHash`, `State`, `CreatedAt` | Unique `(UserId, IdempotencyKey)`; key cũ + payload khác trả conflict; kết quả có thể nhiều `OrderId`. |
| `Quotes`, `QuoteLines`, `QuoteParcels` | Quote `Id`, `CheckoutBatchId?`, `UserId`, `ExpiresAt`, `Version`; line seller/variant/qty/giá; parcel seller/kho/đơn vị giao/`ShippingVnd`/hạn phí | Quote tính server; liệt kê phí từng kiện và tổng trước xác nhận; chưa trả quote cuối khi thiếu phí hãng hoặc chính sách phù hợp. Bảo lưu breakdown để khách xác nhận. |
| `Orders` | `Id`, `CheckoutBatchId`, `SellerId`, `UserId`, `Status`, `PaymentMethod`, `SubtotalVnd`, `TaxVnd`, `ShippingVnd`, `DiscountVnd`, `TotalVnd`, `CreatedAt`, `DeliveredAt?`, `IsDemo`, `RowVersion` | Tổng tính từ snapshot, không âm; một order một seller; `DeliveredAt` chỉ đặt khi toàn bộ kiện của đơn được xác nhận đã giao, làm mốc 7 ngày đổi trả; địa chỉ giao lưu snapshot có bảo vệ PII, không chỉ FK tới địa chỉ có thể sửa/xóa. `IsDemo` tách đơn mô phỏng khỏi đơn thật; `PaymentMethod` chỉ là lựa chọn, không chứng minh đã thu tiền. |
| `OrderLines` | `(OrderId, LineNo)`, `VariantId`, `SkuSnapshot`, `NameSnapshot`, `Quantity`, `UnitPriceVnd`, `TaxVnd`, `DiscountVnd` | `Quantity > 0`; snapshot bất biến sau khi đặt. |
| `OrderTransitions` | `Id`, `OrderId`, `FromState`, `ToState`, `ActorUserId?`, `Reason`, `OccurredAt` | Append only; transition hợp lệ theo state machine, kể cả hủy/hết hạn. |

### Thanh toán, giao, hoàn và tích hợp

| Bảng mục tiêu | Khóa/cột bắt buộc | Ràng buộc và chủ dữ liệu |
| --- | --- | --- |
| `PaymentAttempts` | `Id`, `OrderId`, `Provider`, `ProviderReference?`, `AmountVnd`, `State`, `CreatedAt` | Provider chưa chọn; unique `(Provider, ProviderReference)` khi có; không lưu dữ liệu thẻ. |
| `DemoCheckoutEvents` | `Id`, `OrderId`, `SelectedMethod`, `DemoState`, `OccurredAt` | Chỉ ghi lựa chọn/diễn tiến mô phỏng; không lưu số thẻ, tài khoản ngân hàng, mã OTP hoặc đánh dấu `paid` thật; không tạo `PaymentAttempt` thật. |
| `PaymentWebhookInbox` | `Id`, `Provider`, `EventId`, `PayloadHash`, `ReceivedAt`, `ProcessedAt?`, `Result` | Unique `(Provider, EventId)`; chỉ xử lý sau xác minh chữ ký/timestamp; raw payload bảo vệ/retention `TBD`. |
| `Refunds` | `Id`, `PaymentAttemptId`, `OrderId`, `AmountVnd`, `State`, `ProviderReference?` | Tổng refund thành công không vượt capture thực; idempotency key riêng. |
| `Shipments`, `ShipmentLines` | Shipment `Id`, `OrderId`, `WarehouseId`, `Carrier?`, `TrackingCode?`, `State`; line `(ShipmentId, OrderLineNo)`, `Quantity` | Kho cùng seller với order; tổng lượng giao mỗi dòng không vượt lượng đặt. |
| `ShipmentEvents` | `Id`, `ShipmentId`, `State`, `OccurredAt`, `Source`, `LocationLabel?`, `Latitude?`, `Longitude?` | Timeline append only; `Source=demo` phải hiện rõ là mô phỏng, không coi tuyến đường Google Maps là GPS của người giao. Sự kiện thật chỉ đến từ tích hợp hãng hoặc nhân viên được cấp quyền. |
| `ReturnRequests`, `ReturnLines` | Return `Id`, `OrderId`, `State`, `Reason`, `RequestedAt`; line `(ReturnId, OrderLineNo)`, `Quantity` | Chỉ nhận khi `DeliveredAt` có giá trị và `RequestedAt <= DeliveredAt + 7 ngày`; tổng lượng hoàn mỗi dòng không vượt đã giao; nhân viên duyệt/từ chối có audit, hoàn tiền theo chính sách `TBD`. |
| `OutboxMessages`, `InboxReceipts` | `EventId`, `Type`, `Version`, `AggregateId`, `OccurredAt`, `Payload`, `ProcessedAt?` | Outbox ghi cùng transaction; consumer dedup `EventId`, retry/dead-letter có giới hạn. |
| `AuditEvents` | `Id`, `ActorUserId?`, `SellerId?`, `Action`, `ObjectType`, `ObjectId`, `Result`, `OccurredAt`, `TraceId` | Append only; tránh lưu PII/secret trong payload; retention `TBD`. |

### AI, nguồn tri thức và hội thoại

| Bảng mục tiêu | Khóa/cột bắt buộc | Ràng buộc và chủ dữ liệu |
| --- | --- | --- |
| `KnowledgeSources`, `KnowledgeVersions` | Source `Id`, `SellerId?`, `OwnerUserId`, `Locale`, `Acl`, `Status`; version `Id`, `EffectiveFrom/To`, `ObjectKey`, `ApprovedBy?` | Chỉ version đã duyệt/đúng hiệu lực được index; thu hồi phải invalid cache/index. |
| `KnowledgeChunks` | `Id`, `VersionId`, `Ordinal`, `TextHash`, `IndexReference`, `Acl` | Unique `(VersionId, Ordinal)`; vector/search index là bản sao, không nguồn sự thật. |
| `Conversations`, `ConversationTurns` | Conversation `Id`, `UserId/SessionId`, `SellerId?`, `ConsentVersion?`, `CreatedAt`, `ExpiresAt`; turn `Id`, `Role`, `ContentRef`, `CreatedAt` | Chủ hội thoại và CS được cấp quyền mới đọc; transcript retention/xóa `TBD`. |
| `AgentActionPreviews`, `ToolCalls` | Preview `Id`, `UserId`, `Tool`, `PayloadHash`, `ExpiresAt`, `ConfirmedAt?`; call `Id`, `PreviewId?`, `Result`, `TraceId` | Xác nhận gắn hash payload + TTL; tool kiểm quyền và idempotency; model không có quyền DB trực tiếp. |

## Chỉ mục, kiểu và bất biến chung

1. Khóa ngoài dùng `Restrict` cho Product/Variant/Order/Payment/Shipment và lịch sử; xóa mềm hoặc thu hồi khi có dữ liệu giao dịch. Chỉ bảng con thuần cấu hình có thể cascade.
2. Chỉ mục tối thiểu: `(SellerId, Status, CreatedAt)` cho Product/Order; `(SellerId, Sku)` unique; `(WarehouseId, VariantId)` unique; `(UserId, IdempotencyKey)` unique; `(Provider, EventId)` unique; `(PreviewId, Ordinal)` unique; `(SellerId, Code)` unique; `(UserId, CreatedAt)` cho hội thoại.
3. `rowversion` trên StockBalance, Order và các bản ghi chỉnh sửa cạnh tranh. Transaction SQL Server khóa đúng balance/reservation; Redis không thay thế bất biến DB. Check constraint cho số lượng/tiền/dải thời gian; ứng dụng vẫn phải xác thực đầu vào.
4. Tenant isolation: mọi lệnh quản trị lấy danh sách seller từ membership server side; FK kép giữ `SellerId` nhất quán. Test trực tiếp seller A không đọc/sửa SKU, kho, đơn, tri thức của seller B.
5. PII (email, địa chỉ, transcript) có quyền và retention riêng; không lưu mã xác thực, access token, API key hoặc raw prompt chứa PII trong log. Mật khẩu do ASP.NET Identity quản lý.

## Đối chiếu Code First hiện tại và thứ tự migration

| Hiện có trong migration SQL Server | Còn thiếu so với mục tiêu |
| --- | --- |
| Identity 7 bảng + ExternalLoginTickets | SellerMembership, consent, seller scope cho role và audit. |
| Products, ProductVariants | Seller, Category, media, bản đọc mẫu/quyền, seller-scoped SKU, offer. |
| InventoryMovements, Stock trên Variant | Warehouse, balance theo kho, reservation, ledger theo kho. |
| Carts, CartItems, Orders, OrderItems | CheckoutBatch, quote, split order theo seller, state transitions, địa chỉ snapshot. |
| Chưa có | Payment, fulfillment, return/refund, outbox/inbox, knowledge, conversation/tool audit. |

**Lộ trình expand → backfill → switch → contract:** (1) chốt C01/W01 và API/UI W02; (2) thêm bảng seller/kho và khóa nullable, tạo dữ liệu backfill có nguồn thật do chủ dự án duyệt; (3) đối soát product/SKU/stock/order và backup; (4) chuyển API theo seller/kho, kiểm quyền chéo và đồng thời; (5) mới buộc `NOT NULL`, unique/composite FK, bỏ cột tồn/giá cũ khi không còn caller. Không tự gán seller/kho giả cho dữ liệu thật. Migration thanh toán làm cuối theo quyết định dự án, nhưng contract/điểm tích hợp cần được duyệt trong W02.

**Kiểm chứng hiện tại:** 2026-11-15, LocalDB SQL Server 17.0.4025.3, `dotnet run --project src/Net108Khai.Api -- --verify-db` trả `PASS: SQL Server connection, 1 applied migration(s), Identity/Catalog/Cart/Order tables readable`. Đây là bằng chứng kết nối **schema baseline**, không phải migration của toàn bộ bảng mục tiêu. Docker Engine không hoạt động trong lượt kiểm này; W02/W04 không được tick.
