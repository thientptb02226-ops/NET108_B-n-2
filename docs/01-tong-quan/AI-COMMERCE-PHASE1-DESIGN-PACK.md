# Giai đoạn 1 phân tích và thiết kế AI native Commerce

**Ngày kiểm kê:** 2026-11-15. **Phạm vi:** Commerce trong `src/Net108Khai.Api` và `Chatbot-Frontend`; Lab 3/4 là bài thực hành riêng. Đây là bộ đầu ra W01–W02 để chủ dự án và Antigravity duyệt, không phải giấy xác nhận hệ thống đã sẵn sàng bán thật. [Đặc tả sản phẩm](../03-san-pham/AI-NATIVE-COMMERCE.md), [thiết kế CSDL](../02-ky-thuat/COMMERCE-DATABASE-DESIGN.md), [hợp đồng API hiện có](../02-ky-thuat/BACKEND-API-V1.md) và [bảng tick](AI-COMMERCE-TASK-BOARD.md) là các nguồn liên quan.

## 1. Quyết định đã nhận và quyết định còn mở

**Yêu cầu thay đổi 17/11/2026:** mở thêm trang danh mục quần áo và đồ dùng học tập/bàn làm việc bên cạnh sách, văn phòng phẩm; giữ thư viện đọc 3D. `maison-vell` là mẫu chọn quần áo. Trình xem 3D tại trang chi tiết phải gắn với tư liệu của đúng SKU. Chưa có mô hình 3D sản phẩm thật trong repo, nên hiệu ứng chiều sâu từ một ảnh chỉ được gọi là minh họa. Cần danh sách sản phẩm thật và quyền dùng tư liệu trước khi nghiệm thu W01/W02 cho phạm vi mới.

| Nội dung | Trạng thái/ngày | Tác động thiết kế |
| --- | --- | --- |
| Đồ dùng học tập, sách giấy; đọc mẫu miễn phí; nhạc MP3 chọn tại máy người dùng | Đã chốt 2026-11-10 | Catalog vật lý, bản đọc mẫu có quyền; không bán ebook/phát nhạc server ở bản đầu. |
| Nhiều người bán **và** nhiều kho | Đã chốt 2026-11-15 | Seller scoped catalog/role, warehouse scoped tồn; một checkout có thể sinh nhiều đơn seller. |
| Mỗi kho thuộc đúng một người bán | Đã chốt 2026-11-19 | FK `Warehouse.SellerId` bắt buộc trong schema mục tiêu; một seller có thể sở hữu nhiều kho. Không chia sẻ tồn giữa các seller. |
| Người bán tự đăng ký, Admin duyệt | Đã chốt 2026-11-19 | Hồ sơ đăng ký chỉ người nộp/Admin xem; chưa duyệt không có quyền đăng hàng hoặc xử lý đơn. Quyết định duyệt/từ chối lưu người thực hiện và thời điểm. |
| Cổng thanh toán thật tích hợp sau bản demo | Đã chốt 2026-11-19 | Bản demo cho chọn chuyển khoản, tiền mặt khi nhận hoặc thẻ nhưng không chuyển tiền thật, không có giao dịch `paid` thật. Provider và đối soát thuộc release sau. |
| Giá niêm yết đã gồm thuế; có COD | Đã chốt 2026-11-19 | Giá sản phẩm hiển thị là giá gồm thuế; COD là phương thức thanh toán bản đầu. Thuế suất, chứng từ/hóa đơn và quy tắc chia tiền theo seller vẫn TBD. COD không đồng nghĩa đơn đã thanh toán. |
| Giao toàn quốc; phí giao theo đơn vị vận chuyển | Đã chốt nguyên tắc 2026-11-19 | Quote cần phí từ hãng vận chuyển; hãng/API cụ thể, địa chỉ/kho lấy hàng, phí khi nhiều seller/kho và xử lý khi hãng lỗi vẫn TBD. |
| Phí giao tính riêng từng kiện | Đã chốt 2026-11-19 | Quote liệt kê từng kiện, nơi gửi, phí và tổng trước khi xác nhận; backend phân kiện theo seller/kho và kết quả của adapter vận chuyển. Không gộp thành một phí không giải thích được. |
| Chưa chọn hãng giao hàng | Đã xác nhận 2026-11-19 | Chưa có phí/ETA hãng thật; không hiển thị phí/ETA tự tạo như dữ liệu của hãng. Adapter lấy phí thật thiết kế cho release sau. |
| Giao hàng ở mức trình bày | Yêu cầu mới 2026-11-19 | Tài khoản lưu nhiều địa chỉ; checkout chọn địa chỉ đã lưu hoặc nhập/sửa địa chỉ giao cho đơn hiện tại; đơn giữ snapshot địa chỉ. Hiển thị các mốc xử lý có sự kiện backend; khi chưa có GPS/tọa độ thật thì không vẽ vị trí đang giao hay khoảng cách tới khách. |
| Thanh toán qua chuyển khoản ngân hàng, tiền mặt khi nhận, hoặc thẻ | Đã chốt chế độ không thu tiền 2026-11-19 | Lưu lựa chọn phương thức; sau đặt hàng hiện “Đã đặt hàng; thanh toán chưa xác nhận”. Không yêu cầu số thẻ/OTP ngân hàng hoặc gắn trạng thái `paid` thật; provider/đối soát cho release thật còn TBD. |
| Google Maps key | Chưa có 2026-11-19 | Làm backend địa chỉ/sự kiện đơn trước; bản đồ và tính tuyến đường là tích hợp sau khi có key, billing/quota và cấu hình giới hạn key. Không hiện khoảng cách bưu tá thật nếu không có vị trí thực. |
| Môi trường trình bày và địa chỉ khách | Đã chốt 2026-11-19 | Chạy bản demo trên máy nhóm; địa chỉ khách được lưu bền trong SQL Server Code First qua các lần khởi động, không tự xóa sau buổi trình bày. Chỉ chủ tài khoản xem/sửa/xóa địa chỉ của mình; bản sao địa chỉ trong đơn giữ nguyên để đối chiếu lịch sử. |
| Khách gửi yêu cầu đổi trả trong 7 ngày sau khi đơn xác nhận giao thành công, nhân viên xét duyệt | Đã chốt 2026-11-19 | Lưu thời điểm giao thành công do backend xác nhận; chỉ nhận yêu cầu đến hết 7 ngày sau thời điểm đó. Điều kiện chấp thuận, phí vận chuyển hoàn, hoàn tiền, hủy đơn và TTL giữ hàng vẫn TBD. |
| Nội dung sách đọc mẫu và quyền công bố | Chưa có 2026-11-19 | Dựng hệ thống quản lý bản nháp, chương, nguồn/quyền và duyệt; chưa xuất bản bản đọc mẫu công khai. |
| Danh sách seller/kho thực và SKU | `TBD` chủ dự án | Không seed seller/kho/giá thật bằng dữ liệu bịa. |
| Provider AI, consent, retention, ngân sách, SLO/RPO/RTO | `TBD` chủ dự án | Chưa duyệt vận hành AI và release gate. |

**Phạm vi được phép thiết kế trước:** marketplace nhiều seller/kho, hàng vật lý và đọc mẫu đã duyệt, đăng nhập, giỏ, quote, đơn tách seller, AI chỉ đề xuất dựa trên dữ liệu được cấp quyền. Giá sản phẩm niêm yết đã gồm thuế; có COD, giao toàn quốc và yêu cầu đổi trả 7 ngày cần xét duyệt. Các bảng/API vẫn phải giữ các phần thuế suất, phí giao theo hãng, hóa đơn và hoàn tiền ở trạng thái chờ quyết định; không tự áp dụng công thức hay chính sách mặc định cho phần `TBD`.

### Phạm vi đề xuất để duyệt W01 cho bản demo hiện tại

- **Phạm vi dự kiến trên máy nhóm:** tài khoản/xác thực; sổ địa chỉ lưu bền trong SQL Server; chọn hoặc sửa địa chỉ tại checkout và lưu snapshot trên đơn; người bán cá nhân/doanh nghiệp tự nộp hồ sơ để Admin duyệt; seller/kho tách quyền; giỏ và đơn có nhiều seller; chọn chuyển khoản/COD/thẻ nhưng chưa thu tiền; các mốc xử lý đơn chỉ hiện khi backend có sự kiện; sách đọc mẫu chỉ có màn quản trị nháp khi chưa có nội dung/quyền.
- **Giới hạn hiển thị:** không đặt nhãn “DEMO” trên giao diện theo yêu cầu mới nhất; sau đặt hàng hiện “Đã đặt hàng; thanh toán chưa xác nhận”. Không thu tiền, không yêu cầu thông tin thẻ/OTP ngân hàng, không trừ tồn kho hàng thật. Khi thiếu Google Maps key hoặc tọa độ thật, hiển thị địa chỉ và các mốc xử lý đã ghi nhận, không hiện vị trí/khoảng cách bưu tá giả.
- **Tiêu chí nhận:** địa chỉ còn sau khi khởi động lại API/SQL Server; người A không xem/sửa địa chỉ, hồ sơ seller hoặc đơn của người B; địa chỉ đã đổi sau đặt hàng không sửa snapshot đơn; Admin duyệt hồ sơ đúng một lần; mỗi kho chỉ thuộc một seller; retry đặt đơn cùng idempotency key không tạo đơn trùng; trạng thái thanh toán và giao hàng không được khẳng định là đã xảy ra khi thiếu sự kiện thật. Migration Code First trên SQL Server sạch, build và test các nhánh lỗi/403/404/409 đạt.
- **Ngoài bản demo:** thu tiền và hoàn tiền thật, báo phí hãng thật, vị trí tài xế thật, Google Maps khi chưa có key, hóa đơn/thuế suất chi tiết, xuất bản nội dung sách chưa có quyền, AI provider/tri thức thật. Các phần này giữ W01/W02 mở cho release thương mại thật.

Phạm vi trên là **đề xuất để chủ dự án duyệt**, chưa tự tick `W01`. Các API/schema trong tài liệu W02 là thiết kế, không phải bằng chứng triển khai.

## 2. Actors, use case và điều kiện chấp nhận

| Actor | Use case | Điều kiện thiết kế |
| --- | --- | --- |
| Khách vãng lai | Xem/tìm/lọc catalog, đọc mẫu xuất bản | Không thấy hàng nháp/ẩn, chương chưa duyệt; giá/tồn phải từ API hoặc hiển thị chưa có dữ liệu. |
| Người mua | Đăng ký, xác minh email, đăng nhập/OAuth, quên mật khẩu, giỏ, quote, đặt/xem/hủy đơn | Chỉ truy cập dữ liệu của mình; trước đặt hàng nhìn đủ giá/thuế/phí theo chính sách đã chốt. |
| Seller CatalogManager | Quản lý sản phẩm, SKU, ảnh và bản đọc mẫu | Chỉ seller được cấp quyền; xuất bản nội dung đọc mẫu sau chứng minh quyền và duyệt. |
| Seller InventoryManager | Quản lý tồn theo kho và lịch sử điều chỉnh | Kho thuộc seller; không âm, không điều chỉnh lén qua AI. |
| Seller SupportAgent | Nhận handoff và hỗ trợ đơn | Chỉ đơn/hội thoại được cấp quyền; PII tối thiểu. |
| Platform Admin | Quản lý seller, membership và cấu hình | Không mặc định đọc transcript/PII; tác vụ nhạy cảm cần audit. |
| AI assistant | Tìm hàng, giải thích, chuẩn bị preview/handoff | Tool thừa hưởng quyền user; không tự đặt đơn hoặc sinh giá/tồn/chính sách. |

**Luồng chính:** tìm SKU → xem giá/tồn có thời điểm → thêm giỏ → nhận quote theo seller → xác nhận tổng → checkout với idempotency key → nhận `CheckoutBatchId` và từng `OrderId` → payment/fulfillment theo quyết định sau. **Luồng sách:** catalog → sách giấy → `/read/{slug}` chỉ khi có preview đã duyệt → đọc chương cho phép → quay lại mua sách giấy. **Luồng lỗi:** thiếu quyền, hết tồn, đổi giá, quote hết hạn, provider lỗi, nội dung bản quyền bị thu hồi đều có trạng thái và thông điệp riêng, không báo thành công giả.

## 3. DFD và ranh giới tin cậy

```mermaid
flowchart LR
  U[Người mua] -->|tìm, giỏ, xác nhận| UI[Commerce UI]
  S[Nhân viên seller] -->|quản trị theo seller| BO[Back office UI]
  UI --> API[.NET API/BFF]
  BO --> API
  API --> ID[Identity và membership]
  API --> CORE[Catalog Pricing Inventory Checkout Orders]
  CORE --> DB[(SQL Server Code First)]
  API --> AI[AI orchestrator/tool gateway]
  AI -->|read có ACL| CORE
  AI --> KS[Knowledge đã duyệt]
  CORE --> OUT[Outbox]
  OUT --> EXT[Payment shipping notification adapters]
  API -->|Problem Details / trạng thái| UI
```

`UI`, model output, file người dùng và webhook là đầu vào không tin cậy. API xác thực danh tính, seller membership, ownership, schema và idempotency trước mọi ghi. SQL Server quyết định giá/tồn/trạng thái. Provider và search index không được sửa dữ liệu nguồn trực tiếp. Payment webhook phải xác minh chữ ký và dedup trước transition; provider vẫn `TBD`.

## 4. State machine và bất biến

```mermaid
stateDiagram-v2
  [*] --> pending_payment
  pending_payment --> paid: capture hợp lệ
  pending_payment --> cancelled: hủy được phép
  pending_payment --> expired: quá hạn
  paid --> fulfilling: bắt đầu xử lý
  fulfilling --> shipped: giao hãng vận chuyển
  shipped --> delivered: xác nhận giao
  delivered --> completed: hoàn tất
  paid --> cancel_requested: yêu cầu hủy theo chính sách TBD
```

Payment: `created → requires_action → authorized → captured`; có nhánh `failed/cancelled/partially_refunded/refunded`. Reservation: `active → consumed/released/expired`. Return là hồ sơ riêng (`requested → approved/rejected → received → refunded/closed`), không ghi đè lịch sử Order. Mọi chuyển trạng thái ghi actor, lý do, UTC và event ID. Số đã hoàn không vượt số đã thu; tổng giao/hoàn không vượt số lượng dòng đơn; tồn khả dụng không âm. Trạng thái COD, split fee và giao một phần cần quyết định C01 trước khi chốt transition cuối.

## 5. Contract API và dữ liệu màn hình

**Contract đang chạy:** `/api/v1/auth/*`, products, carts, checkout một đơn mẫu, orders, admin product/stock, assistant recommend. Xem [BACKEND-API-V1.md](../02-ky-thuat/BACKEND-API-V1.md) và `/openapi/v1.json` khi API Development chạy. [Contract mục tiêu](../02-ky-thuat/COMMERCE-TARGET-API-V1.md) là bản thiết kế để rà với Antigravity, chưa có endpoint. Các endpoint baseline **chưa có seller scope/kho**. Không cho frontend dùng fixture như dữ liệu giao dịch thật.

| Màn hình/luồng mục tiêu | Dữ liệu/route W02 cần chốt | Hiện trạng |
| --- | --- | --- |
| Catalog/chi tiết | Product, seller, variant, offer effective, tồn khả dụng, media; filter/page | Có GET products cơ bản, thiếu seller/category/media/offer theo kho. |
| Đọc mẫu | `GET /book-previews`, `GET /book-previews/{slug}`, chương đã duyệt | Chưa có API; frontend dùng fixture. |
| Đăng ký/login/OAuth/khôi phục | Identity route hiện có, auth callback/error, me/roles | Backend có code; frontend chưa có màn hình đầy đủ. |
| Giỏ/quote/checkout | Cart lines, quote version/TTL, breakdown theo seller, batch và danh sách order IDs | Có giỏ và checkout mẫu một order, chưa có quote/multi seller. |
| Đơn/thanh toán/giao/hoàn | Timeline theo order seller, Payment/Shipment/Return IDs, action được phép | Có order mẫu pending/cancel; phần còn lại chưa có. |
| AI/handoff | Câu trả lời có nguồn, checkedAt, preview/confirmation và lỗi provider | Có recommend SKU cơ bản; knowledge/tool/handoff chưa có. |
| Back office | Seller membership, kho, catalog/preview, audit, quyền | API product/stock cơ bản, chưa có seller/kho/preview/knowledge. |

**Quy ước target:** thời gian ISO 8601 UTC; tiền `{amountVnd, currency:"VND"}` hoặc trường `*Vnd` nhất quán; lỗi Problem Details có `status`, `title` là mã ổn định, `detail`, `traceId`; list có `items` và pagination; mỗi POST ghi có `Idempotency-Key` + hash payload. `401` chưa xác thực, `403` thiếu membership/role, `404` object ngoài phạm vi/ẩn, `409` tồn/phiên bản/trạng thái xung đột, `422` quy tắc giao dịch, `429` rate limit, `502/503` tích hợp lỗi/chưa sẵn. Không ổn định hóa payload quote/payment khi chính sách `TBD`.

## 6. Ma trận bảo mật và kiểm thử thiết kế

| Vùng | Test thiết kế tối thiểu trước W04 |
| --- | --- |
| Seller isolation | User seller A không đọc/sửa SKU, kho, đơn, preview, hội thoại seller B qua ID trực tiếp. |
| Customer ownership | Giỏ/đơn/hội thoại của user khác trả 404 hoặc 403 theo contract; không lộ PII trong lỗi/log. |
| Tồn và checkout | Hai request cùng SKU/kho không tạo tồn âm; retry cùng key/payload trả cùng batch/đơn; khác payload 409. |
| Thanh toán | Webhook sai chữ ký, trùng, đến sai thứ tự không thu/hoàn hai lần; provider chưa chọn nên chưa chạy. |
| Đọc mẫu | Bản nháp/thu hồi/chương không duyệt trả 404; không lộ object key gốc. |
| AI | Prompt injection không đổi quyền tool; giá/tồn không lấy từ RAG; write action cần preview+confirmation. |
| Migration | DB trống và bản sao dữ liệu cũ; backup, đối soát số dòng/tổng tiền, forward/rollback. |
| UI | Loading/empty/error/success, mobile/keyboard/screen reader, fixture gắn nhãn, nội dung có quyền. |

## 7. Kết quả kiểm kê ngày 15/11/2026 và cổng còn mở

- **CSDL/kết nối:** LocalDB SQL Server 17.0.4025.3 có 15 bảng Commerce, migration `SqlServerInitial`. `--verify-db` đọc được Identity/Catalog/Cart/Order. Đây là baseline; [thiết kế target](../02-ky-thuat/COMMERCE-DATABASE-DESIGN.md) chưa có migration.
- **Backend:** `.NET 10` build 0 lỗi/0 cảnh báo; auth, catalog, cart/order, assistant cơ bản tồn tại. Giá/thuế/giao/multi seller/multi kho/payment/knowledge và AI tool chưa được triển khai.
- **Frontend:** React/Vite có cửa hàng, đọc mẫu fixture, giỏ/checkout modal, chat và đơn; chưa đủ auth, admin, order/payment/return thật. Một số đường demo tự tạo giá/VND và sản phẩm từ fixture; phải chặn hoặc ghi nhãn trước khi coi là thiết kế cho bán thật. [Prompt bàn giao Antigravity](../06-design/ANTIGRAVITY-PHASE1-UI-PROMPT.md) nêu đầy đủ.
- **Môi trường:** Docker Engine hiện không chạy; LocalDB kết nối thành công không chứng minh Compose hoặc production. OAuth/SMTP production/AI provider thật chưa kiểm trong lượt này.
- **W01:** chưa tick vì quy tắc tiền/giao/hoàn, quyền nội dung, seller/kho cụ thể, AI/retention và SLO chưa được chủ dự án chốt.
- **W02:** chưa tick vì W01 còn mở, UI chưa có bản thiết kế/kiểm responsive/duyệt của Antigravity và target API/schema chưa thể ổn định toàn bộ. Sau khi chốt W01, Codex và Antigravity đối chiếu route/payload/UI rồi chủ dự án duyệt W02.

Các ô trạng thái chính thức chỉ cập nhật trong [bảng công việc AI](AI-COMMERCE-TASK-BOARD.md); tài liệu này ghi **bằng chứng và khoảng trống**, không tự đánh dấu hoàn thành cổng.
