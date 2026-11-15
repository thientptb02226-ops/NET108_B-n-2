# Hồ Sơ Thiết Kế Giao Diện & Prototype Giai Đoạn 1 (Cổng Waterfall W02)
## Dự Án AI-Native Commerce — Net108Khai

> **Tài liệu bàn giao UI/UX Giai đoạn 1 (Phase 1 Frontend Design & Prototype Deliverable)**  
> **Chủ sở hữu:** Antigravity (Frontend Agent)  
> **Đơn vị phối hợp đối chiếu:** Codex (Backend & AI Service Agent)  
> **Cổng nghiệm thu:** Waterfall Gate `W02` (Thiết kế hệ thống & Prototype) — *Chờ Codex đối chiếu và Chủ dự án phê duyệt*  
> **Mã nguồn thực thi:** `Chatbot-Frontend/`  
> **Ngày lập:** 15/11/2026  

---

## 1. Thông Tin Chung & Bối Cảnh Nghiệm Thu Cổng W02

Căn cứ theo [AI-COMMERCE-WATERFALL.md](../01-tong-quan/AI-COMMERCE-WATERFALL.md) và [AI-COMMERCE-PHASE1-DESIGN-PACK.md](../01-tong-quan/AI-COMMERCE-PHASE1-DESIGN-PACK.md), Giai đoạn 1 (`W02`) có nhiệm vụ hoàn thiện toàn bộ bản đồ màn hình, cấu trúc điều hướng thông tin, giao diện tương tác và prototype mã nguồn React phục vụ bán thử nghiệm các mặt hàng đã được chốt: **Sách giấy & Dụng cụ học tập / Văn phòng phẩm**, kèm tính năng **Đọc thử trực tuyến 3D KhoaVerse** và **Phát nhạc MP3 cục bộ từ thiết bị người dùng**.

### Ranh giới quan trọng của Cổng W02:
1. **Không tuyên bố hệ thống đã sẵn sàng bán thật:** Các chính sách cốt lõi bao gồm: Biểu thuế VAT (giá gồm hay chưa gồm thuế), phí vận chuyển và phân vùng giao hàng, chính sách đổi trả hàng hóa, thanh toán COD và Provider AI chính thức hiện vẫn ở trạng thái **`TBD`** (Chờ chủ dự án quyết định tại Gate `C01`).
2. **Khóa chức năng chốt đơn thật khi chưa có chính sách:** Nút đặt hàng trên giao diện kiểm thử hiển thị cảnh báo minh bạch và vô hiệu hóa đặt hàng thật khi backend chưa có chính sách thuế/vận chuyển được phê duyệt.
3. **Cô lập dữ liệu minh họa / thử nghiệm công nghệ:**
   - Mẫu thời trang 3D Lookbook (`Maison Vell Look 15`) và tỷ giá USD cố định `25.400` đã được đưa ra khỏi danh mục hàng hóa chính thức và gắn nhãn **`[Minh họa 3D — Không bán]`**.
   - Thư viện đọc thử chỉ phục vụ các tác phẩm có bản quyền công cộng (Public Domain) hoặc được cấp phép chính thức (`hoang-tu-be`, `de-men-phieu-luu-ky`).

---

## 2. Kiểm Kê Màn Hình & Thành Phần Giao Diện (Inventory & Gap Analysis)

### 2.1. Bảng Kiểm Kê Màn Hình Đã Triển Khai Trong Prototype

| Tên Màn Hình / Modal | Đường Dẫn / Trigger | File Mã Nguồn React | Trạng Thái API Backend |
|---|---|---|---|
| **Trang chủ & Trung tâm mua sắm (Mall)** | `/` | `src/App.tsx`, `MallHeroShowcase.tsx`, `ReelCarouselHero.tsx` | `[Đã có API v1]` `/products` |
| **Tìm kiếm & Phân loại danh mục** | `/` (Tab/Query) | `src/App.tsx`, `ProductCard.tsx` | `[Đã có API v1]` `/products?q=` |
| **Chi tiết sản phẩm & Chọn phân loại** | Bấm thẻ sản phẩm | `ProductDetailModal.tsx` | `[Đã có API v1]` `/products/{id}` |
| **Giỏ hàng Đa Người Bán (Grouped Cart)** | Icon giỏ hàng | `CartDrawer.tsx` | `[Target Contract]` Gom nhóm theo `sellerId` & `warehouseId` |
| **Báo giá & Tách đơn theo nhóm Seller** | Nút "Nhận báo giá" | `MultiSellerQuoteModal.tsx` | `[Target Contract]` `POST /checkout-quotes`, `POST /checkout-batches` |
| **Xác thực tài khoản (Auth Modal)** | Nút Đăng nhập/Đăng ký | `AuthModal.tsx` | `[Target Contract]` `/auth/login`, `/auth/register`, `/auth/confirmEmailCode` |
| **Quản lý tài khoản & Phân quyền thử nghiệm** | Avatar người dùng | `AccountModal.tsx` | `[Target Contract]` `/auth/me`, `/auth/logout`, Giả lập vai trò |
| **Cổng Quản Trị Người Bán (Back Office)** | Nút "Cổng Seller" | `SellerBackOfficeModal.tsx` | `[Target Contract]` `/seller-memberships/me`, `/catalog`, `/inventory` |
| **Trợ lý mua sắm AI (RAG Grounded)** | Tab `Trợ lý AI` | `AssistantChat.tsx` | `[Đã có API v1]` `/assistant/recommend` + `[Target]` Action Tokens |
| **Lịch sử đơn hàng & Yêu cầu đổi trả** | Tab `Đơn hàng` | `OrderHistoryView.tsx` | `[Đã có API v1]` `/orders` + `[Target]` Đổi trả `TBD` |
| **Không gian đọc sách 3D KhoaVerse** | `/read`, `/read/:slug` | `KhoaverseLibraryView.tsx`, `KhoaverseReaderModal.tsx` | `[Target Contract]` `/reading/books`, `/reading/books/{slug}` |
| **Trình phát nhạc học tập MP3 Local** | Trong Reader | `KhoaverseAudioPlayer.tsx` | `[Local File API]` HTML5 Web Audio API từ tệp máy người dùng |

### 2.2. Xử Lý Các Thành Phần Minh Họa (Quarantine & Isolation)
- **Maison Vell Look 15:** Được chuyển từ danh mục bán sang sản phẩm mẫu minh họa công nghệ 3D Runway (`isIllustrationOnly: true`, giá hiển thị `0 ₫`, nút mua bị khóa và hiển thị nhãn cảnh báo).
- **Tỷ giá chuyển đổi 25.400 VND:** Loại bỏ logic tính giá giả định trong luồng mua hàng thật; toàn bộ sản phẩm chính thức niêm yết bằng Việt Nam Đồng (`VND`).

---

## 3. Bản Đồ Thông Tin & Tuyến Đường (Information Architecture & Route Map)

```mermaid
flowchart TD
    A["Trang chủ Mall (/)"] --> B["Tìm kiếm & Lọc danh mục"]
    A --> C["Xem chi tiết sản phẩm (Modal)"]
    A --> D["Không gian đọc sách (/read)"]
    A --> E["Trợ lý Mua Sắm AI (Tab)"]
    A --> F["Lịch sử đơn hàng (Tab)"]
    
    C --> G["Thêm vào Giỏ hàng"]
    B --> G
    
    G --> H["Giỏ hàng Đa Người Bán (Cart Drawer)"]
    H --> I["Báo giá đơn hàng (Quote Modal)"]
    
    I -->|Chính sách Thuế & Ship = TBD| J["Khóa nút chốt đơn thật / Bật Batch Test"]
    I -->|Khởi tạo Batch Order| K["Tách thành N đơn hàng theo Seller"]
    K --> F
    
    D --> L["Đọc thử sách 3D (/read/:slug)"]
    L -->|Nghe nhạc thư giãn| M["Chọn tệp MP3 từ thiết bị"]
    L -->|Mua sách giấy| C
    
    A --> N["Đăng nhập / Đăng ký (AuthModal)"]
    N -->|Nhập OTP 6 số| O["Xác thực Email thành công"]
    O --> P["Hồ sơ tài khoản (AccountModal)"]
    
    P -->|Có quyền Staff/Seller| Q["Cổng Quản trị Seller (Back Office)"]
    Q --> Q1["Quản lý Danh mục (CatalogManager)"]
    Q --> Q2["Quản lý Tồn kho (InventoryManager)"]
    Q --> Q3["Đọc thử & Bản quyền"]
    Q --> Q4["Cơ sở tri thức AI RAG"]
    Q --> Q5["Hàng đợi CSKH Handoff (SupportAgent)"]
```

---

## 4. Kiến Trúc Đa Người Bán & Đa Kho Hàng (Multi-Seller Architecture)

### 4.1. Định Danh & Hiển Thị Đa Người Bán
Mỗi mặt hàng trên sàn liên kết trực tiếp với:
- `sellerId` & `sellerName`: Tên và mã định danh nhà bán hàng (ví dụ: `seller-tri-thuc` — Nhà Sách Tri Thức, `seller-anh-duong` — Văn Phòng Phẩm Ánh Dương).
- `warehouseId` & `warehouseName`: Kho xuất hàng vật lý chịu trách nhiệm đóng gói (ví dụ: `WH-HCM-01` — Kho Tổng TP.HCM, `WH-HN-01` — Kho Cầu Giấy Hà Nội).

### 4.2. Giỏ Hàng & Báo Giá Tách Đơn (Multi-Seller Quote & Batch Order)
- **Gom nhóm trong giỏ:** Khi người dùng chọn mua sản phẩm từ nhiều người bán khác nhau, giỏ hàng tự động phân nhóm theo người bán và kho hàng.
- **Báo giá độc lập (Seller Quote Groups):**
  - Mỗi nhóm người bán có trường phụ: `subtotalVnd`, `shippingFeeVnd: null` (`shippingPolicyStatus: 'TBD'`), `taxVnd: null` (`taxPolicyStatus: 'TBD'`).
  - Đếm ngược hiệu lực báo giá: **15 phút** (`expiresAt`).
- **Phân tách đơn hàng (Batch Checkout):**
  - Khi thực hiện đặt hàng theo hợp đồng target, hệ thống gửi `quoteId` và `Idempotency-Key`.
  - Phản hồi trả về `batchId` và danh sách các đơn hàng con riêng biệt (`Order[]`), mỗi đơn ứng với 1 người bán và 1 kho xuất hàng.

### 4.3. Phân Quyền Nhân Viên Quản Trị (Seller Back Office)
Phân hệ Back Office áp dụng mô hình phân quyền dựa trên vai trò (RBAC) nghiêm ngặt:
- **`CatalogManager`:** Quản lý danh mục sản phẩm, chuyển trạng thái Đang bán / Minh họa / Ẩn, tạo sản phẩm mới.
- **`InventoryManager`:** Giám sát tồn kho vật lý khả dụng theo kho (TP.HCM / Hà Nội), ghi nhận biên bản điều chỉnh tồn kho kèm lý do.
- **`SupportAgent`:** Quản trị cơ sở tri thức RAG được kiểm duyệt, tiếp nhận các phiên chat chuyển tiếp từ chatbot AI (Handoff tickets).
- **`Admin`:** Toàn quyền truy cập mọi phân hệ.
- **`Buyer`:** Bị từ chối truy cập bằng màn hình **`403 Forbidden`** chuẩn mực.

---

## 5. Góc Đọc Sách 3D KhoaVerse & Bản Quyền Tác Phẩm

### 5.1. Luồng Trải Nghiệm Thư Viện & Sách Điện Tử
Tích hợp trực tiếp trải nghiệm đọc từ KhoaVerse:
1. **Thư viện tác phẩm (`/read`):** Danh sách sách đọc thử có bìa 3D, phân loại thể loại và số chương mở.
2. **Trình đọc sách (`/read/:slug`):**
   - Hỗ trợ dàn trang mượt mà, chuyển chương nhanh qua mục lục (TOC).
   - Tùy biến kiểu chữ, cỡ chữ (14px - 24px) và 4 theme màu nền bảo vệ mắt: **Sáng (Light), Giấy cũ (Sepia), Ban đêm (Dark), Rừng thông (Forest)**.
   - Nút "Mua sách giấy tại Mall" đưa người dùng về ngay trang chi tiết sản phẩm của nhà bán tương ứng.
3. **Trình phát nhạc nền học tập (Local MP3 Player):**
   - Không vi phạm bản quyền nhạc số: Cho phép người dùng bấm **"Chọn tệp nhạc từ máy"** để tải danh sách bài hát MP3 cá nhân đang lưu trữ trên thiết bị.
   - Trình phát tích hợp điều khiển Play/Pause, âm lượng và vòng lặp.

### 5.2. Tuân Thủ Bản Quyền Nội Dung
- Chỉ phát hành trích đoạn đọc thử của các tác phẩm thuộc sở hữu công cộng hoặc đã có thỏa thuận phân phối.
- Mọi dữ liệu sách chưa có bản quyền được kiểm duyệt gắn cờ `licenseVerified: false` và hiển thị cảnh báo tác quyền.

---

## 6. Ma Trận Trạng Thái Giao Diện & Xử Lý Lỗi (State Machine Matrix)

| Trạng Thái / Mã Lỗi | Thành Phần Áp Dụng | Cách Thể Hiện & Trải Nghiệm Người Dùng (UX) |
|---|---|---|
| **Loading** | Product Feed, Cart, Quote, Back Office | Skeleton shimmer tinh tế hoặc spinner emerald, không nhảy giật layout. |
| **Empty** | Giỏ hàng, Đơn hàng, Tìm kiếm, Tickets | Hình minh họa stroke-1 nhẹ nhàng + Thông điệp hướng dẫn + Nút CTA hành động. |
| **Error (Chung)** | Toàn hệ thống | Thông điệp tiếng Việt cụ thể, nêu rõ nguyên nhân gốc rễ và hướng khắc phục. |
| **401 Unauthorized** | Back Office, Checkout, Orders | Modal Đăng nhập/Đăng ký tự động hiển thị, bảo lưu tác vụ đang làm. |
| **403 Forbidden** | Cổng Quản trị Seller | Thẻ từ chối truy cập 403, giải thích rõ tài khoản Buyer không có quyền quản trị. |
| **404 Not Found** | Chi tiết sản phẩm, Sách đọc thử | Thông báo không tìm thấy tài nguyên kèm nút quay lại trang chủ. |
| **409 Conflict** | Đặt hàng, Điều chỉnh tồn | Xử lý chống trùng lặp Idempotency Key, hiển thị cảnh báo đơn hàng đang được xử lý. |
| **422 Validation** | Form Đăng ký, Đổi mật khẩu | Đo độ mạnh mật khẩu (>=12 ký tự, hoa, thường, số, ký tự đặc biệt), lỗi inline. |
| **429 Rate Limit** | Gửi OTP, Gọi trợ lý AI | Đồng hồ đếm ngược chờ 60 giây trước khi cho phép bấm nút gửi lại mã. |
| **502 / 503 AI Error** | Trợ lý ảo AI Assistant | Thông báo dịch vụ AI tạm ngắt kết nối + Nút "Gặp nhân viên CSKH" chuyển tiếp. |
| **Quote Expired** | Báo giá đơn hàng | Đồng hồ 15 phút về 00:00 -> Thông báo báo giá hết hạn và tự động làm mới. |
| **Policy TBD Gate** | Màn hình thanh toán | Vô hiệu hóa nút thanh toán thật, thông báo rõ chính sách thuế & ship đang chờ duyệt. |

---

## 7. Hệ Thống Thiết Kế, Động Lực Học & Accessibility (Astryx & a11y)

### 7.1. Bảng Màu & Design Tokens Chuẩn (Soft Mint Studio Palette)
- **Primary Green:** `#0A5C36` / `#08482D` (Màu xanh rừng sâu, tượng trưng cho uy tín và học thức).
- **Secondary Accent:** `#EA580C` / `#E84E25` (Màu cam ấm áp cho nhãn giá, giảm giá và khuyến mãi).
- **Surface Background:** `#F8FAF4` / `#FFFFFF` (Màu giấy trắng ngà, chống mỏi mắt).
- **Text Hierarchy:** Tiêu đề đậm `#141414`, văn bản phụ `#6D6A63`, đường viền `black/8`.

### 7.2. Kiểm Tra Responsive Đa Thiết Bị (Viewports Audit)
Đã kiểm tra và tối ưu hiển thị tại 5 mốc phân giải tiêu chuẩn:
- **1440px (Desktop Lớn):** Bố cục lưới 4 cột, thanh tiện ích trên cùng hiển thị đầy đủ, dải video 3D uốn cong rộng mở.
- **1024px (Tablet Ngang):** Bố cục lưới 3 cột, menu điều hướng co giãn hợp lý.
- **768px (Tablet Dọc):** Bố cục lưới 2 cột, thanh tìm kiếm tối ưu diện tích.
- **390px (Mobile Tiêu chuẩn):** Bố cục 2 cột gọn gàng, thanh công cụ cố định, nút bấm đạt chuẩn tối thiểu 44px (`min-h-[44px]`).
- **320px (Mobile Nhỏ):** Chống tràn ngang tuyệt đối (`overflow-x-hidden`), tự động thu gọn padding và cỡ chữ.

### 7.3. Tiêu Chuẩn Tiếp Cận (Accessibility Compliance)
- Mọi trường nhập liệu có nhãn (`label`) rõ ràng và thuộc tính `aria-describedby` khi có lỗi.
- Hỗ trợ phím `Tab` điều hướng theo thứ tự logic; phím `Escape` đóng nhanh toàn bộ các modal/drawer.
- Quản lý tiêu điểm (Focus Ring): Viền sáng rõ ràng `ring-2 ring-emerald-500 ring-offset-2`.
- Hỗ trợ `prefers-reduced-motion`: Giảm tải các hiệu ứng lướt dải 3D đối với người dùng nhạy cảm với chuyển động.

---

## 8. Bàn Giao Hợp Đồng API Cho Codex & Danh Mục Quyết Định Chờ Duyệt

### 8.1. Yêu Cầu Hợp Đồng API Giai Đoạn 2 Bàn Giao Cho Codex

Dưới đây là danh sách các hợp đồng API còn thiếu giữa prototype frontend và backend hiện tại, được định dạng chuẩn để Codex đối chiếu triển khai:

#### Yêu Cầu 1: API Xác thực Người dùng & Email OTP
- **Màn hình sử dụng:** `AuthModal.tsx`
- **Các trường cần thiết:**
  - `POST /api/auth/register`: `email`, `password` (>= 12 ký tự) -> Trả về `{ message: "Code sent", expiresIn: 900 }`
  - `POST /api/auth/confirm-code`: `email`, `code` (6 chữ số) -> Trả về `{ accessToken, refreshToken, expiresIn }`
  - `POST /api/auth/resend-code`: `email` -> Trả về `{ message: "Resent" }`
  - `GET /api/auth/me`: Headers `Bearer {token}` -> Trả về `{ id, email, emailConfirmed, roles: [] }`
- **Mã lỗi xử lý:** `400 Bad Request` (Email trùng), `422 Unprocessable` (Mật khẩu yếu), `429 Too Many Requests` (Gửi mã quá nhanh).

#### Yêu Cầu 2: API Báo Giá & Tách Đơn Hàng Đa Người Bán
- **Màn hình sử dụng:** `MultiSellerQuoteModal.tsx`
- **Các trường cần thiết:**
  - `POST /api/checkout-quotes`:
    - Request: `{ cartId: string, shippingAddress: string }`
    - Response: `{ quoteId: string, version: number, expiresAt: string, canCheckout: boolean, unavailableReasons: string[], sellerGroups: [{ sellerId, sellerName, warehouseId, warehouseName, lines: [], subtotalVnd, shippingFeeVnd, shippingPolicyStatus, taxVnd, taxPolicyStatus }] }`
  - `POST /api/checkout-batches`:
    - Headers: `Idempotency-Key: {uuid}`
    - Request: `{ quoteId: string, version: number }`
    - Response: `{ batchId: string, orders: [{ id, sellerId, sellerName, totalVnd, status: "pending_payment" }], replayed: boolean }`
- **Mã lỗi xử lý:** `409 Conflict` (Quote đã hết hạn hoặc giá thay đổi), `422 Unprocessable` (Chính sách ship chưa duyệt).

#### Yêu Cầu 3: API Quản Trị Seller & Kho Hàng (Back Office)
- **Màn hình sử dụng:** `SellerBackOfficeModal.tsx`
- **Các trường cần thiết:**
  - `GET /api/seller-memberships/me`: Headers `Bearer {token}` -> Danh sách người bán nhân viên có quyền truy cập.
  - `POST /api/inventory/adjustments`: `{ sku: string, delta: number, reason: string }` -> Ghi log biến động kho.
  - `POST /api/handoffs`: `{ conversationId: string, subject: string, summary: string }` -> Tạo ticket CSKH.
- **Quyền yêu cầu:** `CatalogManager`, `InventoryManager`, `SupportAgent`, `Admin`. Trả về `403 Forbidden` đối với `Buyer`.

### 8.2. Danh Mục Các Quyết Định Nghiệp Vụ Chờ Duyệt (TBD Decision Register)

| Mã Quyết Định | Nội Dung Nghiệp Vụ | Trạng Thái Hiện Tại | Tác Động Lên Giao Diện Prototype |
|---|---|---|---|
| **`TBD-01`** | **Thuế VAT:** Giá niêm yết đã bao gồm thuế hay chưa gồm thuế? Biểu thuế suất theo nhóm mặt hàng sách và văn phòng phẩm. | **Chờ chủ dự án duyệt** | Hiển thị nhãn `Chính sách thuế TBD`, khóa thanh toán thật. |
| **`TBD-02`** | **Phí Vận Chuyển:** Mức phí cố định, tính theo km, hay miễn phí theo giá trị đơn hàng từng seller? | **Chờ chủ dự án duyệt** | Hiển thị `Chính sách ship TBD` trên từng nhóm kho xuất hàng. |
| **`TBD-03`** | **Thanh Toán COD:** Có cho phép thanh toán khi nhận hàng không và hạn mức tối đa là bao nhiêu? | **Chờ chủ dự án duyệt** | Gắn nhãn `COD_TBD` tại bước chọn phương thức thanh toán. |
| **`TBD-04`** | **Chính Sách Đổi Trả:** Thời hạn đổi trả (7 ngày hay 14 ngày), điều kiện áp dụng với sách đã bóc màng co. | **Chờ chủ dự án duyệt** | Hiển thị thông báo `Chính sách đổi trả TBD` khi gửi yêu cầu. |
| **`TBD-05`** | **Cổng Thanh Toán:** Tích hợp trực tiếp VNPAY, MoMo hay chuyển khoản VietQR? | **Chờ chủ dự án duyệt** | Thiết kế sẵn luồng chuyển hướng và webhook nhận phản hồi. |
| **`TBD-06`** | **Provider AI & Retention:** Chọn Google Gemini API, OpenAI hay DeepSeek; chính sách lưu trữ lịch sử chat. | **Chờ chủ dự án duyệt** | Thiết kế fallback thông minh và nút Handoff CSKH khi AI offline. |

---

## 9. Bằng Chứng Nghiệm Thu & Visual Proofs

Các ảnh chụp màn hình kiểm thử giao diện thực tế tại môi trường cục bộ (`http://localhost:3001/`):
- **Trang chủ & Trung tâm mua sắm (Desktop 1440x900):** [net108_phase1_mall_desktop.png](file:///c:/Net108Khai/docs/06-design/assets/net108_phase1_mall_desktop.png)
- **Trang chủ trên thiết bị di động (Mobile 390x844):** [net108_phase1_mall_mobile.png](file:///c:/Net108Khai/docs/06-design/assets/net108_phase1_mall_mobile.png)
- **Không gian đọc sách 3D KhoaVerse (Desktop 1440x900):** [net108_phase1_reading_desktop.png](file:///c:/Net108Khai/docs/06-design/assets/net108_phase1_reading_desktop.png)
- **Không gian đọc sách trên thiết bị di động (Mobile 390x844):** [net108_phase1_reading_mobile.png](file:///c:/Net108Khai/docs/06-design/assets/net108_phase1_reading_mobile.png)

Kết quả kiểm tra build và type-check:
```bash
npm --prefix Chatbot-Frontend run build
# > net108khai-frontend@1.0.0 build
# > tsc && vite build
# ✓ 2519 modules transformed.
# dist/assets/index-CHtZ7Ahv.js   590.98 kB
# ✓ built in 5.23s — 0 errors.
```

---

## 10. Đề Xuất Bước Kế Tiếp

1. **Bàn giao cho AI Codex:** Chuyển giao Mục 8.1 cho Codex để đối chiếu với schema EF Core Code First và bộ controller ASP.NET Core trong `src/Net108Khai.Api`.
2. **Đối chiếu cổng W02:** Codex và Antigravity phối hợp rà soát danh sách trường dữ liệu trước khi trình Chủ dự án duyệt Cổng `W02`.
3. **Giữ nguyên trạng thái `W02 = ☐`:** Theo đúng nguyên tắc Waterfall, Antigravity **không tự ý đánh dấu hoàn thành cổng `W02`** trên Bảng công việc cho đến khi có sự thống nhất giữa hai bên và phê duyệt của Chủ dự án.
