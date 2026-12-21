# Danh Mục Tài Liệu Dự Án (Documentation Index) — Net108Khai

> **Quy chuẩn lưu trữ:** Mọi tài liệu kỹ thuật, đặc tả, thiết kế và hướng dẫn của dự án đều được quản lý tập trung tại thư mục `docs/` theo đúng cấu trúc 8 nhóm chuẩn Vibe Coding. Thư mục gốc chỉ lưu trữ đúng 2 file cấu hình AI (`AGENTS.md` & `CLAUDE.md`).

---

## 1. Cấu Trúc Tổng Thể

```
docs/
├── README.md               # [Bạn đang ở đây] Mục lục điều hướng tài liệu toàn dự án
├── 01-tong-quan/           # Mục tiêu, lộ trình, quy chuẩn phát triển và bàn giao
├── 02-ky-thuat/            # Kiến trúc hệ thống, API contracts, DB schema, bảo mật
├── 03-san-pham/            # Đặc tả yêu cầu, PRD, use cases, tính năng nghiệp vụ
├── 04-van-hanh/            # Hướng dẫn deploy, Docker runbook, CI/CD, quan sát
├── 05-mau/                 # Biểu mẫu, checklist nghiệm thu, ma trận kiểm thử
├── 06-design/              # Design System, Apple Motion, Wireframe, sơ đồ StarUML
├── 99-ghi-chu/             # Ghi chú nhanh, meeting notes, ý tưởng chưa phân loại
└── labs/                   # Báo cáo thực hành môn học NET108 (Lab 1 - Lab 8)
```

---

## 2. Mục Lục Chi Tiết Theo Phân Nhóm

### 📁 `01-tong-quan/` — Tổng Quan & Định Hướng
- [COMMERCE-DEMO-ANTIGRAVITY.md](01-tong-quan/COMMERCE-DEMO-ANTIGRAVITY.md): Lệnh bàn giao frontend và hợp đồng CRUD/quảng cáo cho demo ngày 04/12/2026.
- [AI-COMMERCE-WATERFALL.md](01-tong-quan/AI-COMMERCE-WATERFALL.md): Quy trình 6 cổng Waterfall (`W01`–`W06`) nghiệm thu hệ thống AI-Native Commerce.
- [AI-COMMERCE-PHASE1-DESIGN-PACK.md](01-tong-quan/AI-COMMERCE-PHASE1-DESIGN-PACK.md): Kiểm kê, use case, DFD, trạng thái, contract và các quyết định còn mở ở giai đoạn phân tích thiết kế.
- [AI-COMMERCE-TASK-BOARD.md](01-tong-quan/AI-COMMERCE-TASK-BOARD.md): Bảng tick việc nhỏ (Atomic Task Board) nguồn trạng thái duy nhất của dự án.
- [AI-COMMERCE-AGENT-HANDOFF.md](01-tong-quan/AI-COMMERCE-AGENT-HANDOFF.md): Bản phân chia trách nhiệm và bàn giao giữa AI Codex & Antigravity.
- [AI-COMMERCE-PHAN-CONG-5-THANH-VIEN.md](01-tong-quan/AI-COMMERCE-PHAN-CONG-5-THANH-VIEN.md): Phân công chức năng backend, AI và vận hành cho 5 thành viên, không gồm frontend.
- [TV3-HUONG-DAN-LAM-VIEC-VOI-AI-VA-GIT.md](01-tong-quan/TV3-HUONG-DAN-LAM-VIEC-VOI-AI-VA-GIT.md): Các bước W01–W04, prompt cho AI và kiểm soát commit/push riêng cho TV3.
- [SDLC-VS-ADLC.md](01-tong-quan/SDLC-VS-ADLC.md): So sánh vòng đời SDLC truyền thống và ADLC của AI Agent; mô hình phối hợp "Con người định hình, Agent thực thi".
- [VIBE_CODING_SOP.md](01-tong-quan/VIBE_CODING_SOP.md): Quy trình chuẩn 10 bước Vibe Coding (Human Architect, AI Accelerator).
- [GLOSSARY.md](01-tong-quan/GLOSSARY.md): Thuật ngữ chuẩn trong toàn bộ domain Commerce & Kanban.

### 📁 `02-ky-thuat/` — Kiến Trúc & Kỹ Thuật
- [SYSTEM_ARCHITECTURE.md](02-ky-thuat/SYSTEM_ARCHITECTURE.md): Kiến trúc tổng thể 7 lớp của hệ thống AI-Native Commerce.
- [BACKEND-API-V1.md](02-ky-thuat/BACKEND-API-V1.md): Đặc tả hợp đồng API v1 (OpenAPI) giữa Frontend và Backend.
- [ORDER-PRODUCT-SNAPSHOTS.md](02-ky-thuat/ORDER-PRODUCT-SNAPSHOTS.md): Nội dung sản phẩm đã mua bất biến, chống bản sao trùng giữa nhiều đơn và backfill lịch sử trung thực.
- [PRODUCT-AI-SNAPSHOTS-ANTIGRAVITY.md](06-design/PRODUCT-AI-SNAPSHOTS-ANTIGRAVITY.md): Lệnh nối gợi ý nội dung AI trong form sản phẩm và hiển thị bản chụp sản phẩm đã mua.
- [SUPPORT-HANDOFF-API.md](02-ky-thuat/SUPPORT-HANDOFF-API.md): Chọn tin/consent, preview/xác nhận và hàng đợi CSKH có quyền nhận phiếu, thu hồi/xóa và retention.
- [BACKEND-AUTH.md](02-ky-thuat/BACKEND-AUTH.md): Kiến trúc xác thực JWT, RBAC, OAuth và Cookie an toàn.
- [SECURITY-AUDIT-REPORT.md](02-ky-thuat/SECURITY-AUDIT-REPORT.md): Báo cáo kiểm toán bảo mật source-first (Cloudflare Security Audit Skill) cho Backend API & Frontend.
- [CAMERA-3D-INTERACTION.md](02-ky-thuat/CAMERA-3D-INTERACTION.md): Điều khiển mô hình 3D bằng tay và thử áo 3D trên camera; phạm vi, giới hạn và cách kiểm tra.
- [SQLSERVER-TRANSITION-LAB3.md](02-ky-thuat/SQLSERVER-TRANSITION-LAB3.md): Quyết định chuyển provider Commerce, migration Code First, dữ liệu cũ và ranh giới yêu cầu Lab 3.
- [COMMERCE-DATABASE-DESIGN.md](02-ky-thuat/COMMERCE-DATABASE-DESIGN.md): ERD và từ điển bảng Code First mục tiêu cho nhiều seller/kho, đọc mẫu và AI.
- [COMMERCE-DB-CONNECTION-AND-UTILITIES.md](02-ky-thuat/COMMERCE-DB-CONNECTION-AND-UTILITIES.md): Cách kiểm kết nối SQL Server, migration và kiểm kê tiện ích backend.
- [COMMERCE-TARGET-API-V1.md](02-ky-thuat/COMMERCE-TARGET-API-V1.md): Bản thiết kế API nhiều seller/kho để đối chiếu UI; phân biệt với endpoint baseline đang chạy.
- [mcp-reference-architecture.md](02-ky-thuat/mcp-reference-architecture.md): Kiến trúc Model Context Protocol (MCP) Server.

### 📁 `03-san-pham/` — Sản Phẩm & Nghiệp Vụ
- [AI-NATIVE-COMMERCE.md](03-san-pham/AI-NATIVE-COMMERCE.md): Đặc tả yêu cầu phần mềm (SRS) sàn thương mại điện tử AI-Native.
- [ASSIGNMENT-MVC-SPEC.md](03-san-pham/ASSIGNMENT-MVC-SPEC.md): Phạm vi, quyền, dữ liệu, màn hình và tiêu chí kiểm chứng ứng dụng MVC chấm Assignment.

### 📁 `04-van-hanh/` — Vận Hành & Hạ Tầng
- [VPS-DEPLOYMENT-GUIDE.md](04-van-hanh/VPS-DEPLOYMENT-GUIDE.md): Hướng dẫn đưa toàn bộ hệ thống lên VPS Production (HTTPS, Email OTP SMTP/Resend, Google/Facebook OAuth, VietQR HMAC/SePay webhook).
- [KHOAVERSE-PUBLIC-IMPORT.md](04-van-hanh/KHOAVERSE-PUBLIC-IMPORT.md): Nhập sách/ảnh/nội dung công khai, audio nền và giới hạn nguồn cần đăng nhập.
- [COMMERCE-SQLSERVER-RUNBOOK.md](04-van-hanh/COMMERCE-SQLSERVER-RUNBOOK.md): Chạy Commerce API, migration và quy trình sao lưu/phục hồi SQL Server.
- [FASHION-BOOKS-IMPORT.md](04-van-hanh/FASHION-BOOKS-IMPORT.md): Dữ liệu quần áo/sách đã nhập LocalDB, nội dung đọc/ảnh/model, công cụ nhập lặp an toàn và bàn giao frontend đọc API.
- *(Tài liệu Docker Compose, CI/CD pipeline, Runbook phục hồi thảm họa và giám sát hệ thống)*.

### 📁 `05-mau/` — Biểu Mẫu & Checklist Tái Sử Dụng
- [AI-COMMERCE-EXECUTION-CHECKLIST.md](05-mau/AI-COMMERCE-EXECUTION-CHECKLIST.md): Tiêu chí nghiệm thu cấp chức năng (`C00`–`C18`, `F01`–`F08`).
- [WEB-E2E-HEALTH-AUDIT.md](05-mau/WEB-E2E-HEALTH-AUDIT.md): Báo cáo kiểm định lỗi, mức độ sẵn sàng CRUD/Tìm kiếm/Thanh toán/AI và danh sách lỗi cần sửa (QA & E2E).

### 📁 `06-design/` — Thiết Kế UI/UX & Động Lực Học
- [KHOAVERSE-LIBRARY-ANTIGRAVITY.md](06-design/KHOAVERSE-LIBRARY-ANTIGRAVITY.md): Lệnh nối thư viện DB, kệ 3D và trình phát nhạc nền công khai.
- [PHASE1-W02-FRONTEND-DESIGN.md](06-design/PHASE1-W02-FRONTEND-DESIGN.md): Hồ sơ thiết kế giao diện, bản đồ route, prototype đa người bán, a11y và yêu cầu API bàn giao cho Codex (Cổng W02).
- [AI-COMMERCE-FULL-UI-MOCKUPS.md](06-design/AI-COMMERCE-FULL-UI-MOCKUPS.md): Sáu ảnh mockup cho 30 màn Commerce, tài khoản, đọc sách và quản trị.
- [AI-COMMERCE-UI-IMPLEMENTATION-STATUS.md](06-design/AI-COMMERCE-UI-IMPLEMENTATION-STATUS.md): Nguồn tham khảo MotionSites/KhoaVerse, phần UI đã sửa và phần chưa đủ điều kiện nghiệm thu.
- [sdlc-vs-adlc.html](06-design/sdlc-vs-adlc.html): Trang tương tác trực quan sơ đồ SDLC, ADLC và mô hình phối hợp Người - AI Agent.
- [FRONTEND_DESIGN_SYSTEM.md](06-design/FRONTEND_DESIGN_SYSTEM.md): Hệ thống Design Tokens, Atomic Components & Feedback States.
- [ANTIGRAVITY-PHASE1-UI-PROMPT.md](06-design/ANTIGRAVITY-PHASE1-UI-PROMPT.md): Prompt hoàn thiện bản đồ màn hình, prototype và kiểm UI Giai đoạn 1.
- [APPLE_DESIGN_SYSTEM.md](06-design/APPLE_DESIGN_SYSTEM.md): Tiêu chuẩn Apple Design, vật lý lò xo (spring physics) và tương tác trực tiếp 1:1.
- [VIETNAMESE_UX_GUIDELINES.md](06-design/VIETNAMESE_UX_GUIDELINES.md): Quy luật content tiếng Việt trong trải nghiệm mua sắm đàm thoại.
- [Lab1_NET108_UseCases_StarUML.mdj](06-design/Lab1_NET108_UseCases_StarUML.mdj): File sơ đồ Use Case StarUML của hệ thống.

### 📁 `labs/` — Học Tập & Đồ Án NET108
- [LAB-REPORT-STANDARD.md](labs/LAB-REPORT-STANDARD.md): Quy chuẩn trình bày báo cáo Lab 1 – Lab 8 theo mẫu FPT Polytechnic.
- [LAB3-RUN.md](labs/LAB3-RUN.md): Cách chạy bài ADO.NET ba lớp và kiểm chứng CRUD trên SQL Server LocalDB.
- [LAB4-RUN.md](labs/LAB4-RUN.md): Cách chạy ứng dụng MVC, tạo tài khoản thử và kiểm chứng phân quyền/CRUD danh mục.
- [ASSIGNMENT-RUN.md](04-van-hanh/ASSIGNMENT-RUN.md): Chuẩn bị SQL Server, chạy solution MVC Assignment và kịch bản trình diễn trên máy chấm.
- Báo cáo [Lab 5](../File%20Lab%20và%20Dự%20Án%20cuối/Lab%201%20-%208/Lab%205/Lab5_NET108_AI_Native_Commerce.docx), [Lab 6](../File%20Lab%20và%20Dự%20Án%20cuối/Lab%201%20-%208/Lab%206/Lab6_NET108_AI_Native_Commerce.docx), [Lab 7](../File%20Lab%20và%20Dự%20Án%20cuối/Lab%201%20-%208/Lab%207/Lab7_NET108_AI_Native_Commerce.docx), [Lab 8](../File%20Lab%20và%20Dự%20Án%20cuối/Lab%201%20-%208/Lab%208/Lab8_NET108_AI_Native_Commerce.docx): Bài làm nối tiếp Assignment MVC/Razor và SQL Server, đặt trong thư mục Lab 1 - 8.
- [ADMIN-FRONTEND-STATUS.md](06-design/ADMIN-FRONTEND-STATUS.md): Các màn hình Admin, thao tác dùng API thật và phần còn chờ backend.
- [ADMIN-REFERENCE-INTEGRATION.md](02-ky-thuat/ADMIN-REFERENCE-INTEGRATION.md): Phần kho và tài khoản tham khảo từ QuanLyKho2221/Hrm.Web, API đã nối, migration và giới hạn dữ liệu.

---

## 3. Quy Tắc Cập Nhật Tài Liệu

- [STORE-MODELS-ANTIGRAVITY-HANDOFF.md](06-design/STORE-MODELS-ANTIGRAVITY-HANDOFF.md): Gói model minh họa cho 106 sản phẩm, mapping ID/SKU và lệnh tích hợp frontend dành cho Antigravity.
- [PRODUCT-ASSET-UPLOAD.md](02-ky-thuat/PRODUCT-ASSET-UPLOAD.md): Upload ảnh/GLB trong form thêm/sửa sản phẩm, API, lưu trữ và kiểm tra.
- [ADMIN-AI-AGENT-PLAN.md](02-ky-thuat/ADMIN-AI-AGENT-PLAN.md): Thiết kế đề xuất trợ lý công việc trong Admin dùng Gemini, danh sách nghiệp vụ, contract và tiêu chí nghiệm thu.
- [ADMIN-AI-API.md](02-ky-thuat/ADMIN-AI-API.md): Contract AI Admin đã có backend tra cứu, báo cáo, preview/xác nhận sửa sản phẩm và gắn file; hướng dẫn nối frontend và kiểm tra Gemini.
- [ADMIN-AI-AUTOMATION-SPEC.md](02-ky-thuat/ADMIN-AI-AUTOMATION-SPEC.md): Đặc tả kỹ thuật tự động hóa AI-Native cho trang Admin (Right-Side Copilot, OpenAPI 3.1, schema `AutonomyPolicies` & `AiOperationRuns`).
- [COMMERCE-GLOSSARY-STATE-MACHINES.md](02-ky-thuat/COMMERCE-GLOSSARY-STATE-MACHINES.md): Đối chiếu thuật ngữ, owner dữ liệu và trạng thái đơn/quote/giữ chỗ với baseline backend; tách các quyết định thanh toán còn thiếu.
1. Khi thêm tài liệu `.md` mới, luôn phân loại vào đúng 1 trong các nhóm từ `01-` đến `06-` (hoặc `99-` nếu là nháp).
2. Sau khi tạo file mới, bắt buộc cập nhật liên kết và mô tả ngắn 1 dòng vào danh mục trên.
