# Trợ lý công việc trong Admin — thiết kế đề xuất

Yêu cầu 04/12/2026: thêm AI ngay trong khu vực quản trị để hỗ trợ chỉnh sửa, tải lên, báo cáo và các nghiệp vụ quản lý. Người dùng chọn tự tạo Gemini API key. Đây là đề xuất W01/W02, chưa phải tính năng đã triển khai hoặc quyền tự vận hành mọi tác vụ.

## Kết quả trên giao diện

Mục “Trợ lý AI & Tri thức” có hai tab: **Chat quản trị** và **Nguồn tri thức**. Giữ màn tài liệu hiện có. Chat quản trị có lịch sử hội thoại, chọn file ảnh/GLB, câu lệnh mẫu, kết quả dạng bảng và thẻ thay đổi dự kiến. Hiển thị rõ đang đọc dữ liệu, đang đề xuất, cần bổ sung thông tin, đang thực hiện, thành công hoặc lỗi.

Ví dụ:

- “Tìm bút gel giá dưới 100.000 đồng đang bán.”
- “Đổi mô tả của SKU này thành …” → hiện sản phẩm và nội dung trước/sau.
- “Dùng ảnh và model tôi vừa tải cho sản phẩm này.” → gắn URL từ upload hợp lệ vào sản phẩm đã chọn.
- “Lập báo cáo tồn kho thấp và đơn hàng tuần này.” → dữ liệu thật, khoảng thời gian rõ và thời điểm truy vấn.
- “Tìm các đơn giao chậm.” → chỉ kết luận theo trạng thái/mốc vận chuyển hiện có; không tự bịa nguyên nhân.

Người dùng chọn file bằng trình duyệt; AI chỉ xử lý file đã được đính kèm. Không tự đọc ổ đĩa của người dùng. API upload ảnh/GLB đã có và được tái sử dụng.

## Phạm vi triển khai và đối chiếu code

| Nhóm Admin | Nguồn nghiệp vụ đang có | Công việc của trợ lý |
| --- | --- | --- |
| Tổng quan/báo cáo | `AdminOverviewEndpoints`, dữ liệu đơn/kho trong SQL Server | Đọc số liệu có nguồn, tổng hợp, xuất CSV dựa trên kết quả thật |
| Sản phẩm/variant | `CommerceEndpoints` `/admin/products`, `/admin/variants` | Tìm, xem, tạo/sửa bản nháp, đề xuất giá/thông tin, đăng/ẩn theo quyền |
| Ảnh/model | `ProductAssetEndpoints` | Nhận file do admin chọn, xem trước và đề xuất gắn vào sản phẩm |
| Kho/nhà cung cấp/lô | `WarehouseEndpoints` `/admin/wms` | Tra cứu, đề xuất cập nhật nhà cung cấp/kho và tác vụ có API |
| Nhập/xuất/kiểm kê/điều chuyển | `StockDocumentEndpoints`, `InventoryReconciliationEndpoints`, `WarehouseEndpoints` | Chuẩn bị tác vụ theo chứng từ và trạng thái nghiệp vụ hiện có |
| Đơn hàng/vận chuyển | `CommerceEndpoints`, `ShipmentEndpoints` | Tra cứu, lập báo cáo và đề xuất cập nhật trạng thái đúng chuyển tiếp |
| Đổi trả | `ReturnEndpoints` | Tra cứu và hỗ trợ quy trình xét duyệt theo chính sách/API hiện có |
| Người bán | `SellerApplicationEndpoints`, `WarehouseEndpoints` | Xem hồ sơ và chuẩn bị quyết định theo quyền admin |
| Quảng cáo | `AdvertisementEndpoints` | Soạn/sửa nội dung, vị trí và thời gian chạy, hiển thị preview |
| Tri thức AI | `KnowledgeEndpoints` | Soạn bản nháp, tra cứu revision, đề xuất duyệt/thu hồi/index |
| Nhân viên/phân quyền | `AdminStaffEndpoints` | Tra cứu theo quyền; thay quyền là tác vụ riêng, có phê duyệt cụ thể |
| Cài đặt hoặc màn khác | Đối chiếu API từng màn | Chỉ có nút/màn mock chưa đủ để coi là tool chạy thật; báo rõ chưa hỗ trợ nếu thiếu API |

**Đợt triển khai đầu tiên đề xuất:** chat Gemini + tra cứu sản phẩm/đơn/tồn, báo cáo từ DB, sửa thông tin sản phẩm và gắn ảnh/GLB vừa upload. Sau khi kiểm tra đầu-cuối, mở từng nhóm còn lại qua cùng cơ chế đăng ký tool. Mục tiêu bao phủ toàn bộ nhóm Admin; không ghi tất cả đã chạy chỉ vì model có thể nói về chúng.

## Thiết kế backend

### Luồng

1. Xác thực admin và phiên hội thoại; tải capability đúng quyền.
2. Gemini chọn tool từ danh sách đăng ký và gửi tham số có schema. Dữ liệu sản phẩm, tài liệu, file và nội dung hội thoại đều là dữ liệu, không được nâng thành chỉ thị hệ thống.
3. Backend kiểm tra tên tool, schema, quyền, đối tượng và giới hạn. Đọc số liệu chạy qua truy vấn nghiệp vụ; Gemini nhận kết quả đủ dùng để diễn giải, không tự sinh số liệu thay truy vấn.
4. Thao tác ghi trả về đề xuất cụ thể gồm đối tượng, trước/sau, tác động và thời hạn. Admin có thể duyệt một lô thao tác đã liệt kê hoặc sửa/hủy đề xuất. Không coi câu trả lời của Gemini là phê duyệt của người dùng.
5. Khi duyệt: kiểm tra lại actor/quyền, payload gốc, phiên bản dữ liệu và trạng thái hiện tại; chạy nghiệp vụ hiện có, ghi audit và trạng thái từng thao tác. Hết hạn hoặc dữ liệu đổi thì yêu cầu lập preview mới.
6. Trả kết quả thực thi thật. Chỉ báo thành công cho thao tác đã commit. Lô nhiều tác vụ phải nói rõ tác vụ nào thành công, thất bại hoặc chưa chạy; không tuyên bố cả lô atomic nếu các nghiệp vụ không cùng transaction.

Không cho model chạy SQL, shell hoặc URL tùy ý. Tool ghi phải dùng cùng logic nghiệp vụ với API quản trị hiện có; không tạo luồng cập nhật DB bỏ qua kiểm tra tồn, trạng thái đơn hoặc quyền. Không dùng HTTP tự gọi lại hệ thống với bearer token vào địa chỉ do model cung cấp.

### Contract dự kiến

| Method/route | Chức năng |
| --- | --- |
| `GET /api/v1/admin/assistant/capabilities` | Provider sẵn sàng hay chưa; tool đã hỗ trợ và quyền yêu cầu; không trả key |
| `POST /api/v1/admin/assistant/sessions` | Tạo phiên của admin đang đăng nhập |
| `GET /api/v1/admin/assistant/sessions/{id}` | Lịch sử và kết quả tool, chỉ đúng chủ phiên |
| `POST /api/v1/admin/assistant/sessions/{id}/messages` | `{message, attachmentUrls}`; trả câu trả lời, kết quả đọc và đề xuất ghi |
| `POST /api/v1/admin/assistant/actions/{id}/confirm` | Duyệt đề xuất bằng token gắn actor/payload/version; chống thực hiện lặp |
| `POST /api/v1/admin/assistant/actions/{id}/reject` | Hủy đề xuất chưa thực thi |

Tool/report phải trả `checkedAt`, nguồn dữ liệu và phạm vi lọc. Lỗi 401/403/409/429/502/503 không được chuyển thành câu khẳng định đã sửa thành công. Provider chưa cấu hình trả trạng thái rõ; không giả làm AI bằng câu trả lời mẫu.

### File dự kiến tác động

- Mới: `Features/AdminAssistantEndpoints.cs`, `Infrastructure/AdminAssistantGateway.cs`, `Infrastructure/AdminAssistantTools.cs`.
- Mới: entity/session/turn/action quản trị riêng; mapping trong `CommerceDbContext` và migration SQL Server Code First. Không lẫn phiên của người mua với phiên admin.
- Refactor có phạm vi: đưa các thao tác ghi cần dùng vào nghiệp vụ chia sẻ để route hiện tại và tool gọi cùng logic; giữ contract hiện tại và kiểm tra hồi quy.
- `Program.cs`: đăng ký gateway, tool registry, route và timeout/rate limit.
- `scripts/verification/AdminAssistantChecks/`: test SQL Server riêng và fake Gemini; kiểm kết nối Gemini thật riêng sau khi người dùng cấu hình key.
- Frontend theo phân công AGENTS.md: Antigravity nhận contract để thêm tab chat, đính kèm file, bảng báo cáo, preview/confirm và gọi đúng API. Chưa có ủy quyền cụ thể để Codex sửa frontend cho tính năng lớn này.

## Gemini và cấu hình

Chọn kết nối REST tương thích OpenAI của Gemini để tận dụng kiểu request đang có trong repo; không đưa SDK hoặc API key vào frontend. Gateway admin dùng cấu hình riêng **`AdminAi:*`**, không tự sửa `Ai:*` của trợ lý mua hàng.

- `AdminAi:Endpoint`: `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`.
- `AdminAi:Model`: ID model Gemini hỗ trợ tool calling, chọn từ model thực sự khả dụng trong tài khoản khi thiết lập; không hardcode tên model từ ví dụ cũ.
- `AdminAi:ApiKey`: lưu trong .NET User Secrets khi chạy development hoặc secret môi trường triển khai.
- Timeout, giới hạn token, tối đa lượt gọi tool và giới hạn kích thước phải được kiểm tra trên server. Không ghi API key/raw Authorization vào log.
- Không tự cấu hình key hoặc phát sinh cuộc gọi trả phí trước khi người dùng hoàn tất bước tạo key và chọn cấu hình.

Nguồn chính thức đã đối chiếu ngày 04/12/2026: [Gemini OpenAI compatibility](https://ai.google.dev/gemini-api/docs/openai), [Function calling](https://ai.google.dev/gemini-api/docs/function-calling), [Google AI Studio/API key](https://ai.google.dev/gemini-api/docs/api-key).

## Tiêu chí nghiệm thu

1. Customer không gọi được endpoint admin; admin khác không xem/duyệt phiên của nhau.
2. Tool lạ, sai kiểu tham số, ID không tồn tại, thiếu quyền, payload bị sửa hoặc token replay đều bị từ chối.
3. Chỉ hỏi báo cáo thì không có mutation; số liệu đối chiếu được SQL/API thật và múi giờ/khoảng thời gian rõ.
4. Đề xuất sửa sản phẩm/file chưa làm đổi DB. Duyệt một lần cập nhật đúng một lần; tải lại trang thấy dữ liệu mới. Dữ liệu thay đổi sau preview làm confirm trả conflict.
5. File chọn từ trình duyệt được kiểm tra qua API upload hiện có; chỉ URL hợp lệ mới được gắn vào sản phẩm; lỗi upload không trở thành thành công.
6. Prompt độc hại nằm trong mô tả/tài liệu/file không gọi được tool ngoài quyền hay bỏ qua xác nhận. Timeout, response sai, 429 và provider chưa cấu hình có thông báo tiếng Việt và không làm ghi DB ngoài dự kiến.
7. Giao diện chạy thật trên `/admin/overview?tab=knowledge` hoặc route admin đã thống nhất; có trạng thái tải/rỗng/lỗi/thành công, thao tác bàn phím và mobile.
8. Build/test kỹ thuật không thay thế nghiệm thu thao tác AI với Gemini thật; các cổng W01–W06 không tự được tick bởi tài liệu này.

## Cần người phụ trách chốt

- Duyệt phạm vi đợt đầu và cơ chế đề xuất/duyệt ghi dữ liệu nêu trên.
- Hoàn tất Gemini API key, chọn model khả dụng và cấu hình key tại backend.
- Giao diện tiếp tục do Antigravity làm theo AGENTS.md trừ khi người dùng có chỉ định khác rõ ràng.

AGENTS.md mục 1.2 yêu cầu: “Luôn đề xuất plan (file cần sửa, các bước thực hiện, impact analysis), đợi duyệt hoặc xác nhận trước khi sửa file lớn.” Vì thay đổi này tạo quyền thực thi tác vụ quản trị và thay đổi schema/API/UI, phần triển khai lớn chờ phê duyệt thiết kế; khảo sát và lập bản đề xuất này đã được thực hiện trước.
