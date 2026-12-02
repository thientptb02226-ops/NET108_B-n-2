"""Generator for NET108 Lab 7 and Lab 8 Word Reports (.docx) + Submission ZIPs.
Strictly adheres to docs/labs/LAB-REPORT-STANDARD.md and reference/Lab1_NET108_AI_Native_Commerce.docx.
"""

from pathlib import Path
import sys
import zipfile

SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from build_lab567_reports import (
    ROOT,
    LABS_DIR,
    COLOR_PRIMARY,
    COLOR_MUTED,
    para,
    bullet,
    heading,
    add_table as _add_table,
    code_box,
    init_lab_doc,
    add_toc_page,
)


def add_table(doc, caption, headers, rows, col_widths=None):
    return _add_table(doc, caption, headers, rows)


def add_code_block(doc, text, title="Minh họa / Lệnh / Prompt"):
    return code_box(doc, title, text.splitlines())


def build_base_doc(lab_num, subtitle, plan_rows):
    doc = init_lab_doc(lab_num, subtitle, "Tháng 12 năm 2026")
    heading(doc, "KẾ HOẠCH THỰC HIỆN", 1)
    _add_table(
        doc,
        f"Bảng 0. Kế hoạch thực hiện Lab {lab_num} — Nhóm 5",
        ["STT", "Đầu việc", "Kết quả đạt được", "Trạng thái"],
        plan_rows,
    )
    doc.add_page_break()
    return doc


def add_toc(doc, items):
    formatted = [(level, f"{title} .... {page}") for (title, level, page) in items]
    return add_toc_page(doc, formatted)


def package_zip(docx_path: Path, zip_path: Path):
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.write(docx_path, arcname=docx_path.name)


def build_lab7():
    plan_rows = [
        ("1", "Bài 1: Phân tích phạm vi kiểm thử, mục tiêu & rủi ro", "Xác định In-Scope / Out-of-Scope, mục tiêu định lượng và 5 rủi ro kiểm thử", "Hoàn thành"),
        ("2", "Bài 2: Lập kế hoạch kiểm thử (Test Plan)", "Phương pháp Manual + Automation, chiến lược 5 tầng, nguồn lực & Entry/Exit Criteria", "Hoàn thành"),
        ("3", "Bài 3A: Thiết kế Test Case Tạo & xử lý hóa đơn", "8 Test Case đầy đủ 5 thành phần (Happy Path + Invalid/Exception Cases)", "Hoàn thành"),
        ("4", "Bài 3B: Thực hiện kiểm thử, Bug Report & Bug Life Cycle", "Chạy kiểm thử thực tế, ghi nhận 3 lỗi chi tiết & mô tả vòng đời lỗi 7 trạng thái", "Hoàn thành"),
        ("5", "Bài 4: Ứng dụng AI trong phân tích & kiểm thử", "3 bộ Prompt chuẩn (Phạm vi, Test Plan dùng Canvas, Điểm hay lỗi .NET Core MVC)", "Hoàn thành"),
    ]
    doc = build_base_doc(
        7,
        "KIỂM THỬ PHẦN MỀM — TEST PLAN, TEST CASE, GHI NHẬN LỖI VÀ ỨNG DỤNG AI",
        plan_rows,
    )

    add_toc(doc, [
        ("PHẦN MỞ ĐẦU", 1, 4),
        ("PHẦN NỘI DUNG", 1, 4),
        ("CHƯƠNG 1: PHÂN TÍCH VÀ XÁC ĐỊNH PHẠM VI KIỂM THỬ (BÀI 1)", 2, 4),
        ("1.1. Xác định chức năng trong và ngoài phạm vi kiểm thử", 3, 4),
        ("1.2. Mục tiêu của đợt kiểm thử", 3, 5),
        ("1.3. Phân tích rủi ro kiểm thử", 3, 5),
        ("CHƯƠNG 2: KẾ HOẠCH KIỂM THỬ — TEST PLAN (BÀI 2)", 2, 6),
        ("2.1. Phạm vi và phương pháp tiếp cận kiểm thử", 3, 6),
        ("2.2. Chiến lược kiểm thử và nguồn lực", 3, 6),
        ("2.3. Tiêu chí bắt đầu và kết thúc kiểm thử", 3, 7),
        ("CHƯƠNG 3: THIẾT KẾ TEST CASE CHỨC NĂNG TẠO & XỬ LÝ HÓA ĐƠN (BÀI 3A)", 2, 7),
        ("CHƯƠNG 4: THỰC HIỆN KIỂM THỬ, GHI NHẬN LỖI VÀ VÒNG ĐỜI LỖI (BÀI 3B)", 2, 9),
        ("4.1. Kết quả thực hiện kiểm thử trên hệ thống", 3, 9),
        ("4.2. Báo cáo lỗi phát hiện (Bug Reports)", 3, 9),
        ("4.3. Vòng đời của lỗi (Bug Life Cycle)", 3, 10),
        ("CHƯƠNG 5: ỨNG DỤNG AI TRONG PHÂN TÍCH VÀ KIỂM THỬ (BÀI 4)", 2, 11),
        ("TÀI LIỆU THAM KHẢO", 1, 12),
    ])

    # PHẦN MỞ ĐẦU
    heading(doc, "PHẦN MỞ ĐẦU", 1)
    bullet(doc, "Tính cấp thiết: ", "Kiểm thử phần mềm là bước bắt buộc trước khi bàn giao hệ thống quản lý bán đồ uống (Lab4.Web — ASP.NET Core MVC) và sàn thương mại điện tử Net108Khai, nhằm phát hiện sớm sai lệch nghiệp vụ tính tiền, phân quyền và trải nghiệm giao diện.")
    bullet(doc, "Mục tiêu Lab 7: ", "Xác định rõ phạm vi kiểm thử, lập Test Plan hoàn chỉnh, xây dựng tối thiểu 5 Test Case (nhóm thực hiện 8 Test Case) cho chức năng Tạo & xử lý hóa đơn, thực hiện kiểm thử kèm báo cáo lỗi (Bug Report) và ứng dụng AI hỗ trợ phân tích điểm dễ phát sinh lỗi trong .NET Core MVC.")
    bullet(doc, "Đối tượng & phạm vi: ", "Các phân hệ cốt lõi gồm Đăng nhập & phân quyền, Quản lý đồ uống/sản phẩm, Tạo & xử lý hóa đơn/đơn hàng, Quản lý nhân viên trên nhánh feat/lab4-mvc của repository Net108Khai.")

    # PHẦN NỘI DUNG
    heading(doc, "PHẦN NỘI DUNG", 1)

    # CHƯƠNG 1
    heading(doc, "CHƯƠNG 1: PHÂN TÍCH VÀ XÁC ĐỊNH PHẠM VI KIỂM THỬ (BÀI 1)", 2)
    heading(doc, "1.1. Xác định chức năng trong và ngoài phạm vi kiểm thử", 3)
    para(doc, "Dựa trên yêu cầu bài Lab 7 và mã nguồn thực tế trong dự án (Lab4.Web và Net108Khai Commerce), nhóm phân tách rõ phạm vi kiểm thử như Bảng 1.")
    add_table(
        doc,
        "Bảng 1. Phân định phạm vi kiểm thử (In-Scope và Out-of-Scope)",
        ["Phân loại", "Phân hệ / Chức năng", "Mô tả chi tiết phạm vi kiểm thử"],
        [
            ("Trong phạm vi (In-Scope)", "1. Đăng nhập & Phân quyền", "Đăng nhập bằng tài khoản Admin/Nhân viên, kiểm tra sai mật khẩu, khóa truy cập trái phép (AccessDenied), quên mật khẩu."),
            ("Trong phạm vi (In-Scope)", "2. Quản lý đồ uống / Sản phẩm", "Thêm, sửa, xóa mềm, tìm kiếm, lọc theo loại đồ uống/danh mục; kiểm tra giá >= 0 và trạng thái tồn kho."),
            ("Trong phạm vi (In-Scope)", "3. Tạo & Xử lý hóa đơn", "Tạo hóa đơn mới, thêm/sửa/xóa món trong chi tiết hóa đơn, tính tổng tiền tự động, cập nhật trạng thái thanh toán, hủy đơn và thống kê doanh thu."),
            ("Trong phạm vi (In-Scope)", "4. Quản lý nhân viên", "CRUD nhân viên, phân quyền Admin/Staff, chặn nhân viên thường truy cập trang quản trị nhân sự."),
            ("Ngoài phạm vi (Out-of-Scope)", "1. Cổng thanh toán ngân hàng thật", "Không kiểm thử giao dịch tiền thật qua VNPay/MoMo production; chỉ kiểm thử luồng mô phỏng nội bộ."),
            ("Ngoài phạm vi (Out-of-Scope)", "2. Kiểm thử tải quy mô lớn", "Không thực hiện Stress Test > 10.000 người dùng đồng thời do chạy trên môi trường cục bộ SQL Server LocalDB/Express."),
            ("Ngoài phạm vi (Out-of-Scope)", "3. Hạ tầng Cloud / VPS Production", "Không kiểm thử cấu hình tường lửa mạng vật lý, chứng chỉ SSL thương mại hay cân bằng tải đa vùng."),
        ],
        col_widths=[3.2, 4.3, 8.5],
    )

    heading(doc, "1.2. Mục tiêu của đợt kiểm thử", 3)
    bullet(doc, "Đảm bảo đúng nghiệp vụ cốt lõi: ", "100% luồng chính (Happy Path) của Đăng nhập, Quản lý đồ uống, Tạo & xử lý hóa đơn, Quản lý nhân viên hoạt động chính xác, không sai lệch phép tính tổng tiền.")
    bullet(doc, "Kiểm soát dữ liệu biên & ngoại lệ: ", "Hệ thống chặn được dữ liệu không hợp lệ (số lượng <= 0, giá âm, hóa đơn rỗng, sai định dạng) và hiển thị thông báo lỗi tiếng Việt rõ ràng.")
    bullet(doc, "Đảm bảo an toàn phân quyền: ", "Người dùng chưa đăng nhập hoặc sai vai trò (Staff cố truy cập /Employees hoặc /admin) đều bị chặn và điều hướng đúng quy định.")
    bullet(doc, "Không còn lỗi nghiêm trọng: ", "0 lỗi mức Blocker/Critical và 0 lỗi biên dịch (dotnet build, tsc && vite build) trước khi bàn giao.")

    heading(doc, "1.3. Phân tích rủi ro kiểm thử", 3)
    add_table(
        doc,
        "Bảng 2. Phân tích 5 rủi ro kiểm thử và phương án giảm thiểu",
        ["Mã", "Rủi ro kiểm thử", "Mức độ", "Ảnh hưởng", "Biện pháp giảm thiểu"],
        [
            ("R01", "Sai lệch tính tổng tiền khi cập nhật đồng thời nhiều dòng hóa đơn", "Cao", "Thất thoát doanh thu, báo cáo thống kê sai", "Viết Test Case kiểm tra cộng dồn, xóa món, sửa số lượng và đối chiếu trực tiếp với SQL Server."),
            ("R02", "Lỗ hổng phân quyền (Broken Access Control) trên controller MVC", "Cao", "Nhân viên thường xem/sửa được dữ liệu nhân sự hoặc hóa đơn của quản trị", "Kiểm thử truy cập trực tiếp URL bằng cookie của từng vai trò (Admin, Staff, Anonymous)."),
            ("R03", "Dữ liệu kiểm thử không đồng nhất giữa môi trường máy các thành viên", "Trung bình", "Khó tái hiện lỗi, Test Case chạy lúc đạt lúc trượt", "Chuẩn hóa script seed dữ liệu mẫu (DemoData.cs / SQL seed) và khôi phục DB trước mỗi đợt test."),
            ("R04", "Thiếu thời gian kiểm thử hồi quy khi sửa giao diện Light/Dark Mode", "Trung bình", "Phát sinh lỗi chữ chìm, nút bị che khuất trên trình duyệt", "Kết hợp kiểm thử tự động (commerce.test.mjs, smoke script) để rút ngắn thời gian hồi quy."),
            ("R05", "Lỗi tương thích trình duyệt và thiết bị di động (Responsive)", "Thấp", "Vỡ bố cục bảng hóa đơn hoặc thanh tìm kiếm trên màn hình nhỏ", "Kiểm tra hiển thị tại các mốc 1440px, 1024px, 768px và 390px."),
        ],
        col_widths=[1.2, 4.2, 1.8, 3.8, 5.0],
    )

    # CHƯƠNG 2
    heading(doc, "CHƯƠNG 2: KẾ HOẠCH KIỂM THỬ — TEST PLAN (BÀI 2)", 2)
    heading(doc, "2.1. Phạm vi và phương pháp tiếp cận kiểm thử", 3)
    para(doc, "Đợt kiểm thử áp dụng kết hợp Kiểm thử thủ công (Manual Testing) theo kỹ thuật Hộp đen (phân vùng tương đương, giá trị biên, đoán lỗi) và Kiểm thử tự động (Automation Testing) cho các kịch bản hồi quy:")
    bullet(doc, "Manual Testing: ", "Thực thi trực tiếp 8 Test Case chức năng hóa đơn và các luồng UI trên trình duyệt Chrome/Edge (cả Light Mode và Dark Mode), kiểm tra từng bước thao tác, thông báo lỗi và dữ liệu lưu trong SQL Server.")
    bullet(doc, "Automation Testing (đã có trong repo): ", "Chạy bộ unit/contract test Frontend (npm --prefix Chatbot-Frontend run test gồm 5 test cases commerce.test.mjs và camera-gestures.test.mjs), script smoke API (scripts/lab4-smoke.ps1, scripts/warehouse-integration-smoke.ps1) và bảng kiểm thử tự động 8 kịch bản trong trang quản trị AdminSystemOpsView.tsx.")

    heading(doc, "2.2. Chiến lược kiểm thử và nguồn lực", 3)
    add_table(
        doc,
        "Bảng 3. Chiến lược kiểm thử và phân bổ nguồn lực Nhóm 5",
        ["Hạng mục", "Nội dung chi tiết"],
        [
            ("Chiến lược 5 mức", "1. Unit Test (logic tính tiền, format VNĐ, validation) → 2. Integration Test (Controller ↔ Repository/EF Core ↔ SQL Server) → 3. System Test (luồng E2E từ đăng nhập đến thanh toán hóa đơn) → 4. Regression Test (chạy lại sau mỗi bản vá) → 5. UAT (nghiệm thu theo đề Lab)."),
            ("Nhân sự kiểm thử", "Nhóm 5 (Lớp SD22302): phân công chéo — thành viên viết code không tự nghiệm thu chức năng của mình; 1 bạn phụ trách Test Plan & Hóa đơn, 1 bạn phụ trách Auth & Nhân viên, 1 bạn phụ trách UI/Responsive & Smoke Test."),
            ("Môi trường kiểm thử", "HĐH Windows 11, .NET 10 SDK, ASP.NET Core MVC (Lab4.Web) & Minimal API (Net108Khai.Api), SQL Server 2022 / LocalDB, Node.js 20 + React 19 (Vite port 3000), trình duyệt Google Chrome bản mới nhất."),
            ("Công cụ hỗ trợ", "Visual Studio / VS Code, SQL Server Management Studio (SSMS), Chrome DevTools, PowerShell Smoke Scripts, Node Test Runner, Git/GitHub quản lý phiên bản và lịch sử vá lỗi."),
        ],
        col_widths=[3.8, 12.2],
    )

    heading(doc, "2.3. Tiêu chí bắt đầu và kết thúc kiểm thử", 3)
    bullet(doc, "Tiêu chí bắt đầu (Entry Criteria): ", "Mã nguồn biên dịch thành công (0 lỗi), CSDL SQL Server đã tạo bảng và nạp dữ liệu mẫu, danh sách Test Case đã được duyệt.")
    bullet(doc, "Tiêu chí kết thúc (Exit Criteria): ", "100% Test Case đã được thực thi; tỷ lệ đạt (Pass) >= 95%; 0 lỗi mức Blocker/Critical còn mở; mọi lỗi High đã được sửa và kiểm thử lại (Verified/Closed); báo cáo kiểm thử hoàn tất.")

    # CHƯƠNG 3
    heading(doc, "CHƯƠNG 3: THIẾT KẾ TEST CASE CHỨC NĂNG TẠO & XỬ LÝ HÓA ĐƠN (BÀI 3A)", 2)
    para(doc, "Bảng 4 trình bày 8 Test Case chi tiết cho chức năng Tạo và xử lý hóa đơn (vượt mức tối thiểu 5 Test Case của đề bài), bao gồm cả các trường hợp hợp lệ (Happy Path) và trường hợp lỗi/ngoại lệ (Invalid/Exception Cases).")
    add_table(
        doc,
        "Bảng 4. Danh sách 8 Test Case chức năng Tạo và xử lý hóa đơn",
        ["Test Case ID", "Unit to Test", "Test Data", "Steps to Execute", "Expected Result"],
        [
            ("TC_BILL_01 (Happy Path)", "BillsController.Create — Tạo hóa đơn mới hợp lệ", "Nhân viên: staff01; Đồ uống: Cà phê sữa (29.000đ) x 2, Trà đào (35.000đ) x 1", "1. Đăng nhập tài khoản staff01.\n2. Vào mục Hóa đơn → Tạo mới.\n3. Thêm 2 Cà phê sữa, 1 Trà đào.\n4. Bấm Lưu hóa đơn.", "Hệ thống tạo hóa đơn thành công, trạng thái Chờ thanh toán, Tổng tiền = 93.000đ, lưu đúng vào bảng Bills và BillDetails."),
            ("TC_BILL_02 (Happy Path)", "BillsController.Pay — Thanh toán hóa đơn hợp lệ", "Mã hóa đơn vừa tạo ở TC_BILL_01 (93.000đ), Khách đưa: 100.000đ", "1. Mở chi tiết hóa đơn.\n2. Chọn phương thức Tiền mặt.\n3. Bấm Xác nhận thanh toán.", "Trạng thái chuyển sang Đã thanh toán, ghi nhận thời gian thanh toán, không cho phép thêm/sửa món sau khi đã thanh toán."),
            ("TC_BILL_03 (Happy Path)", "BillsController.UpdateItem — Cập nhật số lượng món trong hóa đơn", "Hóa đơn đang mở; Đổi Cà phê sữa từ 2 → 4 ly", "1. Mở hóa đơn trạng thái Chờ thanh toán.\n2. Sửa số lượng Cà phê sữa = 4.\n3. Bấm Cập nhật.", "Thành tiền dòng cập nhật thành 116.000đ, Tổng hóa đơn tự động tính lại thành 151.000đ."),
            ("TC_BILL_04 (Happy Path)", "BillsController.Statistics — Thống kê doanh thu sau thanh toán", "Khoảng ngày: Hôm nay; Có 1 hóa đơn Đã thanh toán 93.000đ", "1. Đăng nhập Admin.\n2. Vào mục Thống kê doanh thu.\n3. Chọn lọc theo ngày hôm nay.", "Biểu đồ và bảng tổng hợp cộng đúng 93.000đ vào doanh thu ngày; không cộng hóa đơn đã hủy."),
            ("TC_BILL_05 (Invalid Case)", "BillsController.AddItem — Nhập số lượng <= 0", "Đồ uống: Trà đào; Số lượng: 0 hoặc -2", "1. Mở hóa đơn mới.\n2. Chọn Trà đào, nhập số lượng = -2.\n3. Bấm Thêm món.", "Hệ thống từ chối thêm, giữ nguyên tổng tiền, hiển thị thông báo: 'Số lượng phải lớn hơn 0'."),
            ("TC_BILL_06 (Invalid Case)", "BillsController.Create — Lưu hóa đơn rỗng (không có món)", "Danh sách món: trống (0 dòng)", "1. Vào màn hình Tạo hóa đơn.\n2. Không chọn đồ uống nào.\n3. Bấm Lưu / Thanh toán.", "Hệ thống chặn lưu hóa đơn, không sinh bản ghi rác trong CSDL, báo lỗi: 'Vui lòng chọn ít nhất 1 đồ uống'."),
            ("TC_BILL_07 (Exception Case)", "BillsController.Cancel — Hủy hóa đơn đã thanh toán", "Hóa đơn ID đã ở trạng thái Đã thanh toán (Paid)", "1. Mở chi tiết hóa đơn đã thanh toán.\n2. Gửi yêu cầu Hủy hóa đơn.", "Hệ thống từ chối hủy trực tiếp, giữ nguyên trạng thái Đã thanh toán và thông báo không thể hủy hóa đơn đã chốt."),
            ("TC_BILL_08 (Security Case)", "BillsController — Truy cập tạo/xóa hóa đơn khi chưa đăng nhập", "Trình duyệt ẩn danh (chưa có Session/Cookie đăng nhập)", "1. Mở trình duyệt ẩn danh.\n2. Truy cập trực tiếp URL /Bills/Create.", "Hệ thống chặn truy cập và tự động chuyển hướng về trang /Login."),
        ],
        col_widths=[2.2, 2.8, 3.0, 4.0, 4.0],
    )

    # CHƯƠNG 4
    heading(doc, "CHƯƠNG 4: THỰC HIỆN KIỂM THỬ, GHI NHẬN LỖI VÀ VÒNG ĐỜI LỖI (BÀI 3B)", 2)
    heading(doc, "4.1. Kết quả thực hiện kiểm thử trên hệ thống", 3)
    para(doc, "Nhóm tiến hành chạy kiểm thử thủ công 8 Test Case hóa đơn trên Lab4.Web cùng bộ kiểm thử tự động trên Chatbot-Frontend (npm --prefix Chatbot-Frontend run test: 5/5 PASS; npm --prefix Chatbot-Frontend run build: 0 lỗi). Trong quá trình kiểm thử vòng 1, nhóm phát hiện và ghi nhận 3 lỗi tiêu biểu như Bảng 5.")

    heading(doc, "4.2. Báo cáo lỗi phát hiện (Bug Reports)", 3)
    add_table(
        doc,
        "Bảng 5. Nhật ký 3 lỗi phát hiện trong quá trình kiểm thử (Bug Reports)",
        ["Bug ID", "Mô tả lỗi", "Steps to Reproduce", "Actual vs Expected Result", "Severity & Trạng thái"],
        [
            ("BUG-01", "Tổng tiền hóa đơn bị âm khi gửi giá trị số lượng âm qua form cập nhật chi tiết", "1. Tạo hóa đơn có 1 Trà đào (35.000đ).\n2. Sửa ô số lượng thành -3 (hoặc sửa request POST).\n3. Bấm Cập nhật.", "Actual: Tổng tiền tính thành -105.000đ và lưu vào DB.\nExpected: Chặn ở cả Client và Server (ModelState), báo lỗi 'Số lượng phải >= 1'.", "Severity: Critical\nStatus: Closed (Đã vá validate phía Server & Client)"),
            ("BUG-02", "Tài khoản Nhân viên (Staff) vẫn nhìn thấy liên kết quản lý nhân sự trên thanh menu", "1. Đăng nhập bằng tài khoản role Staff.\n2. Quan sát thanh điều hướng trên cùng.\n3. Bấm vào mục Nhân viên.", "Actual: Menu vẫn hiển thị mục Nhân viên; bấm vào mới báo AccessDenied.\nExpected: Ẩn mục quản trị nhân sự với role Staff và chặn ở [Authorize(Roles=\"Admin\")].", "Severity: High\nStatus: Closed (Đã ẩn menu theo Role và giữ Authorize)"),
            ("BUG-03", "Chữ trên thanh tìm kiếm và nút 'Thêm vào giỏ hàng' bị mờ/chìm màu ở chế độ Light Mode", "1. Bật giao diện Light Mode trên máy có OS Dark Mode.\n2. Mở trang chi tiết sản phẩm.\n3. Quan sát thanh tìm kiếm và nút Thêm vào giỏ hàng.", "Actual: Chữ trắng trùng nền xanh nhạt và placeholder bị mờ.\nExpected: Chữ xanh đậm #0A5C36 trên nền sáng, viền ô tìm kiếm rõ nét #9EB3A7.", "Severity: Medium\nStatus: Closed (Đã vá tại Chatbot-Frontend/src/index.css)"),
        ],
        col_widths=[1.6, 3.2, 3.8, 4.4, 3.0],
    )

    heading(doc, "4.3. Vòng đời của lỗi (Bug Life Cycle)", 3)
    para(doc, "Mọi lỗi phát hiện trong dự án Net108Khai đều đi qua quy trình chuẩn 7 trạng thái để đảm bảo không bỏ sót lỗi và tránh lỗi tái diễn:")
    add_code_block(
        doc,
        "[New] ──► [Assigned] ──► [Open / In Progress] ──► [Fixed] ──► [Retest]\n"
        "                                                                 │\n"
        "                         ┌──── (Nếu còn lỗi: Reopened) ──────────┤\n"
        "                         ▼                                       ▼ (Nếu đạt)\n"
        "                 [Open / In Progress]                      [Verified] ──► [Closed]",
    )
    bullet(doc, "1. New (Mới): ", "Tester phát hiện lỗi khi chạy Test Case, tạo Bug Report đầy đủ bước tái hiện, ảnh chụp và mức độ Severity.")
    bullet(doc, "2. Assigned (Đã giao): ", "Trưởng nhóm xác nhận lỗi hợp lệ (không trùng lặp) và giao cho lập trình viên phụ trách module.")
    bullet(doc, "3. Open / In Progress (Đang xử lý): ", "Lập trình viên tái hiện lỗi, phân tích nguyên nhân gốc (root-cause) và viết bản vá.")
    bullet(doc, "4. Fixed (Đã sửa): ", "Lập trình viên commit bản vá lên nhánh Git, kiểm tra build xanh và chuyển lại cho Tester.")
    bullet(doc, "5. Retest (Kiểm thử lại): ", "Tester chạy lại đúng Test Case thất bại trước đó và các Test Case liên quan (Regression).")
    bullet(doc, "6. Verified / Reopened: ", "Nếu lỗi hết hoàn toàn → chuyển Verified; nếu vẫn tái hiện → chuyển Reopened quay về bước Open.")
    bullet(doc, "7. Closed (Đóng lỗi): ", "Sau khi bản vá được xác nhận ổn định trên nhánh chính, lỗi được đóng và lưu hồ sơ.")

    # CHƯƠNG 5
    heading(doc, "CHƯƠNG 5: ỨNG DỤNG AI TRONG PHÂN TÍCH VÀ KIỂM THỬ (BÀI 4)", 2)
    para(doc, "Nhóm xây dựng 3 bộ Prompt chuẩn hóa để khai thác AI hỗ trợ phân tích phạm vi, lập Test Plan bằng tính năng Canvas và rà soát các vị trí hay xảy ra lỗi đặc thù của ASP.NET Core MVC.")

    heading(doc, "5.1. Prompt 1 — Phân tích và xác định phạm vi kiểm thử", 3)
    add_code_block(
        doc,
        "Vai trò: Bạn là QA Lead giàu kinh nghiệm kiểm thử hệ thống Web ASP.NET Core MVC & SQL Server.\n"
        "Bối cảnh: Hệ thống quản lý bán đồ uống gồm 4 module: Đăng nhập/Phân quyền, Quản lý đồ uống,\n"
        "Tạo & xử lý hóa đơn, Quản lý nhân viên.\n"
        "Yêu cầu:\n"
        "1. Lập bảng phân tách In-Scope và Out-of-Scope phù hợp môi trường đồ án chạy cục bộ.\n"
        "2. Đề xuất 4 mục tiêu kiểm thử có chỉ số đo lường cụ thể (KPI).\n"
        "3. Phân tích 5 rủi ro kiểm thử (mức độ, tác động, biện pháp giảm thiểu).",
    )

    heading(doc, "5.2. Prompt 2 — Lập kế hoạch kiểm thử (sử dụng tính năng Canvas của AI)", 3)
    add_code_block(
        doc,
        "Hãy mở chế độ Canvas để cùng tôi soạn thảo và chỉnh sửa trực tiếp tài liệu Test Plan chuẩn\n"
        "cho hệ thống quản lý bán đồ uống ASP.NET Core MVC (.NET 10 + SQL Server).\n"
        "Cấu trúc tài liệu trong Canvas cần có:\n"
        "- Mục 1: Phạm vi kiểm thử (In-Scope / Out-of-Scope)\n"
        "- Mục 2: Phương pháp tiếp cận (Manual Testing + Automation Smoke Script)\n"
        "- Mục 3: Chiến lược kiểm thử 5 tầng (Unit, Integration, System, Regression, UAT)\n"
        "- Mục 4: Nguồn lực (Nhân sự nhóm 5 người, môi trường, công cụ)\n"
        "- Mục 5: Tiêu chí Entry Criteria & Exit Criteria\n"
        "Trình bày dạng bảng dễ đọc, dùng tiếng Việt chuyên ngành kiểm thử phần mềm.",
    )

    heading(doc, "5.3. Prompt 3 — Xác định các vị trí hay xảy ra lỗi trong hệ thống .NET Core MVC", 3)
    add_code_block(
        doc,
        "Vai trò: Senior .NET Core Security & QA Architect.\n"
        "Hãy liệt kê các vị trí dễ phát sinh lỗi nhất trong ứng dụng ASP.NET Core MVC sử dụng\n"
        "EF Core / ADO.NET và SQL Server, kèm ví dụ triệu chứng và cách viết Test Case để bắt lỗi:\n"
        "1. Model Binding & Validation (số âm, chuỗi rỗng, Over-posting)\n"
        "2. Authentication & Authorization ([Authorize(Roles=...)], hết hạn Session/Cookie)\n"
        "3. CSRF ([ValidateAntiForgeryToken]) trên form POST/PUT/DELETE\n"
        "4. Xử lý dữ liệu & Transaction khi lưu Hóa đơn (Bills + BillDetails)\n"
        "5. NullReferenceException trong Razor View (.cshtml) và cấu hình ConnectionString.",
    )

    para(doc, "Từ kết quả phản hồi của AI, nhóm đã đối chiếu trực tiếp vào mã nguồn Lab4.Web (BillsController.cs, DrinksController.cs, EmployeesController.cs) để bổ sung kiểm tra ModelState, phân quyền theo vai trò và chống lưu hóa đơn rỗng.")

    # TÀI LIỆU THAM KHẢO
    heading(doc, "TÀI LIỆU THAM KHẢO", 1)
    bullet(doc, "[1] ", "FPT Polytechnic, Đề bài Lab 7 — Môn Dự án .NET 1 (NET108), file LAB 7.pdf.")
    bullet(doc, "[2] ", "Microsoft Learn, Testing in ASP.NET Core (Unit, Integration & Functional Testing), https://learn.microsoft.com/aspnet/core/test/.")
    bullet(doc, "[3] ", "ISTQB, Certified Tester Foundation Level (CTFL) Syllabus v4.0 — Test Planning, Test Design & Defect Management.")
    bullet(doc, "[4] ", "Repository dự án Net108Khai (nhánh feat/lab4-mvc): Lab4.Web, Chatbot-Frontend/tests/commerce.test.mjs, scripts/lab4-smoke.ps1.")

    out_dir = LABS_DIR / "Lab 7"
    out_dir.mkdir(parents=True, exist_ok=True)
    docx_path = out_dir / "Lab7_NET108_AI_Native_Commerce.docx"
    zip_path = out_dir / "Lab7_NET108_Submission.zip"
    doc.save(str(docx_path))
    package_zip(docx_path, zip_path)
    print(f"Generated {docx_path} ({docx_path.stat().st_size:,} bytes) + {zip_path.name}")


def build_lab8():
    plan_rows = [
        ("1", "Bài 1: Phân tích & lập danh mục tài liệu kỹ thuật", "5 nhóm đối tượng đọc, danh mục 6 tài liệu kỹ thuật ánh xạ thư mục docs/ & mục tiêu từng loại", "Hoàn thành"),
        ("2", "Bài 2: Giới thiệu dự án & Kiến trúc hệ thống", "Tổng quan dự án, luồng hoạt động, mô hình Client–Server, MVC, Client/Server/DB & nguyên tắc thiết kế", "Hoàn thành"),
        ("3", "Bài 3: Mô tả công nghệ & Cấu trúc source code", "Bảng công nghệ thực tế (.NET 10, SQL Server, React 19), cấu trúc MVC & quy ước code chuẩn", "Hoàn thành"),
        ("4", "Bài 4A: Hướng dẫn cài đặt & triển khai", "Yêu cầu phần mềm, cấu hình ConnectionString/DB, chạy cục bộ & triển khai VPS/Docker, checklist kiểm tra", "Hoàn thành"),
        ("5", "Bài 4B: Ứng dụng AI kiểm tra, đánh giá tài liệu", "Prompt rà soát tài liệu + nhật ký 6 lỗi đã phát hiện & sửa (JSP→Razor, PostgreSQL→SQL Server...)", "Hoàn thành"),
    ]
    doc = build_base_doc(
        8,
        "TÀI LIỆU KỸ THUẬT, KIẾN TRÚC HỆ THỐNG, TRIỂN KHAI VÀ ĐÁNH GIÁ BẰNG AI",
        plan_rows,
    )

    add_toc(doc, [
        ("PHẦN MỞ ĐẦU", 1, 4),
        ("PHẦN NỘI DUNG", 1, 4),
        ("CHƯƠNG 1: PHÂN TÍCH VÀ LẬP DANH MỤC TÀI LIỆU KỸ THUẬT (BÀI 1)", 2, 4),
        ("1.1. Xác định đối tượng đọc tài liệu kỹ thuật", 3, 4),
        ("1.2. Danh mục tài liệu kỹ thuật và mục tiêu từng loại", 3, 5),
        ("CHƯƠNG 2: GIỚI THIỆU DỰ ÁN VÀ KIẾN TRÚC HỆ THỐNG (BÀI 2)", 2, 6),
        ("2.1. Giới thiệu tổng quan dự án", 3, 6),
        ("2.2. Kiến trúc hệ thống (Client–Server & MVC)", 3, 7),
        ("CHƯƠNG 3: CÔNG NGHỆ VÀ CẤU TRÚC SOURCE CODE (BÀI 3)", 2, 8),
        ("3.1. Danh sách công nghệ sử dụng trong dự án", 3, 8),
        ("3.2. Cấu trúc source code theo mô hình MVC", 3, 9),
        ("3.3. Các quy ước lập trình (Coding Conventions)", 3, 10),
        ("CHƯƠNG 4: HƯỚNG DẪN CÀI ĐẶT VÀ TRIỂN KHAI (BÀI 4A)", 2, 10),
        ("4.1. Yêu cầu phần mềm và môi trường", 3, 10),
        ("4.2. Các bước cấu hình và khởi chạy hệ thống", 3, 11),
        ("4.3. Cách kiểm tra ứng dụng chạy thành công", 3, 11),
        ("CHƯƠNG 5: ỨNG DỤNG AI TRONG KIỂM TRA, ĐÁNH GIÁ TÀI LIỆU (BÀI 4B)", 2, 12),
        ("TÀI LIỆU THAM KHẢO", 1, 13),
    ])

    # PHẦN MỞ ĐẦU
    heading(doc, "PHẦN MỞ ĐẦU", 1)
    bullet(doc, "Tính cấp thiết: ", "Một sản phẩm phần mềm hoàn chỉnh không chỉ cần chạy ổn định mà còn phải có bộ tài liệu kỹ thuật rõ ràng, chính xác để hỗ trợ bảo trì, mở rộng và bàn giao vận hành.")
    bullet(doc, "Mục tiêu Lab 8: ", "Xây dựng đầy đủ bộ tài liệu kỹ thuật cho dự án Net108Khai (bao gồm ứng dụng Web C# ASP.NET Core MVC Lab4.Web và hệ thống AI-Native Commerce), trình bày kiến trúc, công nghệ, cấu trúc mã nguồn, hướng dẫn cài đặt/triển khai và dùng AI kiểm định chất lượng tài liệu.")
    bullet(doc, "Phạm vi đối chiếu: ", "Toàn bộ thông số phiên bản, đường dẫn file, cấu trúc thư mục và lệnh chạy trong báo cáo đều được kiểm chứng trực tiếp từ repository Net108Khai (nhánh feat/lab4-mvc).")

    # PHẦN NỘI DUNG
    heading(doc, "PHẦN NỘI DUNG", 1)

    # CHƯƠNG 1
    heading(doc, "CHƯƠNG 1: PHÂN TÍCH VÀ LẬP DANH MỤC TÀI LIỆU KỸ THUẬT (BÀI 1)", 2)
    heading(doc, "1.1. Xác định đối tượng đọc tài liệu kỹ thuật", 3)
    add_table(
        doc,
        "Bảng 1. Các nhóm đối tượng đọc tài liệu kỹ thuật của dự án Net108Khai",
        ["STT", "Đối tượng đọc", "Nhu cầu thông tin chính"],
        [
            ("1", "Lập trình viên mới (Developer)", "Hiểu nhanh kiến trúc tổng thể, cấu trúc thư mục MVC/API, quy ước code và cách cài đặt môi trường để bắt đầu phát triển."),
            ("2", "Kỹ sư kiểm thử (QA / Tester)", "Nắm rõ luồng nghiệp vụ, danh sách API/Controller, điều kiện biên và cách nạp dữ liệu mẫu để thực thi Test Case."),
            ("3", "Kỹ sư vận hành (DevOps / Admin)", "Cần hướng dẫn triển khai lên Server/VPS/Docker, cấu hình chuỗi kết nối SQL Server, biến môi trường và sao lưu dữ liệu."),
            ("4", "Giảng viên hướng dẫn / Quản lý dự án", "Đánh giá tính đầy đủ của sản phẩm, mức độ tuân thủ kiến trúc chuẩn và đối chiếu tiến độ giữa thiết kế với mã nguồn."),
            ("5", "Người dùng quản trị (Store/Warehouse Admin)", "Hiểu cách vận hành hệ thống sản phẩm, hóa đơn, tồn kho, phân quyền và xử lý sự cố cơ bản."),
        ],
        col_widths=[1.2, 4.8, 10.0],
    )

    heading(doc, "1.2. Danh mục tài liệu kỹ thuật và mục tiêu từng loại", 3)
    para(doc, "Hệ thống tài liệu kỹ thuật của dự án được tổ chức tập trung trong thư mục docs/ ở gốc repository, đáp ứng đầy đủ 3 nhóm bắt buộc của Lab 8 và mở rộng thêm 3 nhóm bổ trợ:")
    add_table(
        doc,
        "Bảng 2. Danh mục tài liệu kỹ thuật của dự án Net108Khai",
        ["STT", "Loại tài liệu kỹ thuật", "Vị trí trong repo", "Mục tiêu của tài liệu"],
        [
            ("1", "Tài liệu tổng quan hệ thống (Bắt buộc)", "docs/01-tong-quan/\ndocs/03-san-pham/", "Giới thiệu mục tiêu nghiệp vụ, phạm vi chức năng, đối tượng sử dụng, lộ trình phát triển và phân công công việc."),
            ("2", "Tài liệu kiến trúc & thiết kế (Bắt buộc)", "docs/02-ky-thuat/\ndocs/06-design/", "Mô tả kiến trúc Client–Server, mô hình MVC, sơ đồ CSDL SQL Server, hợp đồng API v1 và hệ thống thiết kế giao diện."),
            ("3", "Tài liệu cài đặt & triển khai (Bắt buộc)", "docs/04-van-hanh/\nCOMMERCE-SQLSERVER-RUNBOOK.md", "Hướng dẫn chi tiết cài đặt môi trường, cấu hình SQL Server, chạy ứng dụng cục bộ, triển khai VPS/Docker và kiểm tra vận hành."),
            ("4", "Tài liệu bảo mật & xác thực", "docs/02-ky-thuat/BACKEND-AUTH.md", "Quy định cơ chế đăng nhập, băm mật khẩu, phân quyền vai trò (Admin/Staff/Customer), chống CSRF và quản lý khóa."),
            ("5", "Tài liệu kiểm thử & nghiệm thu", "docs/05-mau/\nLab 7 Report", "Lưu trữ Test Plan, Test Case, checklist nghiệm thu chức năng và nhật ký theo dõi lỗi (Bug Reports)."),
            ("6", "Chỉ mục điều hướng tài liệu", "docs/README.md", "Cung cấp bản đồ tra cứu nhanh toàn bộ tài liệu trong dự án, tránh phân tán file rác ở thư mục gốc."),
        ],
        col_widths=[1.0, 4.2, 4.3, 6.5],
    )

    # CHƯƠNG 2
    heading(doc, "CHƯƠNG 2: GIỚI THIỆU DỰ ÁN VÀ KIẾN TRÚC HỆ THỐNG (BÀI 2)", 2)
    heading(doc, "2.1. Giới thiệu tổng quan dự án", 3)
    bullet(doc, "Tên dự án: ", "Net108Khai — Hệ thống Thương mại Điện tử AI-Native & Quản lý Bán Đồ Uống ASP.NET Core MVC.")
    bullet(doc, "Mục tiêu nghiệp vụ: ", "Số hóa toàn bộ quy trình bán hàng đa danh mục (Quần áo, Văn phòng phẩm, Quà tặng, Sách) và quản lý quán đồ uống (Lab4.Web), tích hợp trợ lý AI tư vấn, thử đồ 3D qua camera, quản lý kho (WMS) và thống kê doanh thu chính xác.")
    bullet(doc, "Phạm vi chức năng chính: ", "Đáp ứng trọn vẹn 5 nhóm chức năng cốt lõi của hệ thống thương mại (1. Sản phẩm, 2. Tìm kiếm, 3. Giỏ hàng, 4. Đặt hàng & Hóa đơn, 5. Liên hệ /contact) cùng phân hệ Quản trị Admin (Quản lý sản phẩm, kho bãi, nhân viên, đơn hàng, báo cáo doanh thu) và ứng dụng MVC Lab4.Web (Đăng nhập, Đồ uống, Hóa đơn, Nhân viên, Thống kê).")
    bullet(doc, "Đối tượng sử dụng: ", "Khách hàng mua sắm trực tuyến, Nhân viên bán hàng (Staff) và Quản trị viên hệ thống (Admin).")
    bullet(doc, "Tổng quan luồng hoạt động: ", "Người dùng truy cập trình duyệt → Tìm kiếm/xem sản phẩm (hỗ trợ xem 3D & thử áo 3D qua Camera) → Thêm vào giỏ hàng → Tạo đơn hàng/hóa đơn → Thanh toán & theo dõi đơn → Quản trị viên xác nhận, xuất kho và xem báo cáo doanh thu.")

    heading(doc, "2.2. Kiến trúc hệ thống (Client–Server & MVC)", 3)
    para(doc, "Hệ thống được thiết kế theo mô hình Client–Server kết hợp kiến trúc phân lớp MVC (Model – View – Controller):")
    add_code_block(
        doc,
        "[Client: Trình duyệt Web (Razor Views .cshtml / React 19 SPA)]\n"
        "                        │  HTTP/HTTPS (GET/POST/JSON)\n"
        "                        ▼\n"
        "[Application Server: Kestrel — ASP.NET Core 10 (MVC Controllers / Minimal API)]\n"
        "                        │  Business Logic & Validation\n"
        "                        ▼\n"
        "[Data Access Layer: Entity Framework Core Code First + ADO.NET/DBUtil Repositories]\n"
        "                        │  TDS Protocol (TCP 1433)\n"
        "                        ▼\n"
        "[Database Server: Microsoft SQL Server (Net108Khai / PolyCafe DB)]",
    )
    add_table(
        doc,
        "Bảng 3. Mô tả 3 thành phần chính trong kiến trúc Client–Server",
        ["Thành phần", "Vai trò & Trách nhiệm trong hệ thống"],
        [
            ("Client (Trình khách)", "Hiển thị giao diện người dùng (Razor View .cshtml ở Lab4.Web và React 19 + TailwindCSS ở Chatbot-Frontend), kiểm tra dữ liệu đầu vào sơ bộ, gửi yêu cầu HTTP/HTTPS và hiển thị kết quả/thông báo."),
            ("Server (Máy chủ ứng dụng)", "ASP.NET Core 10 chạy trên Kestrel: tiếp nhận request tại Controller/Endpoint, xác thực phiên đăng nhập & phân quyền, thực thi nghiệp vụ (tính tổng hóa đơn, kiểm tra tồn kho, quản lý đơn hàng) và trả về HTML View hoặc JSON."),
            ("Database (Cơ sở dữ liệu)", "Microsoft SQL Server lưu trữ bền vững toàn bộ dữ liệu sản phẩm, danh mục, đồ uống, hóa đơn, chi tiết hóa đơn, nhân viên, kho bãi và nhật ký hệ thống, đảm bảo toàn vẹn khóa ngoại (Foreign Key) và giao dịch (Transaction)."),
        ],
        col_widths=[3.6, 12.4],
    )
    para(doc, "Các nguyên tắc thiết kế áp dụng: Tách biệt mối quan tâm (Separation of Concerns giữa View – Controller – Repository), Thiết kế module sâu (Deep Modules), Bảo mật theo chiều sâu (Validate ở cả Client & Server, Anti-Forgery Token, phân quyền theo Role) và Dễ kiểm thử/mở rộng.")

    # CHƯƠNG 3
    heading(doc, "CHƯƠNG 3: CÔNG NGHỆ VÀ CẤU TRÚC SOURCE CODE (BÀI 3)", 2)
    heading(doc, "3.1. Danh sách công nghệ sử dụng trong dự án", 3)
    add_table(
        doc,
        "Bảng 4. Danh mục công nghệ thực tế của dự án Net108Khai",
        ["Nhóm công nghệ", "Công nghệ sử dụng", "Phiên bản / Vai trò cụ thể"],
        [
            ("Ngôn ngữ lập trình", "C#, TypeScript, SQL (T-SQL)", "C# 13 (.NET 10) cho Backend & MVC; TypeScript 5.8 (strict mode) cho Frontend; T-SQL cho truy vấn SQL Server."),
            ("Framework / Công nghệ Web", "ASP.NET Core MVC, ASP.NET Core Minimal API, React, TailwindCSS", "ASP.NET Core 10 xây dựng Web MVC (Lab4.Web) và REST API (Net108Khai.Api); React 19 + TailwindCSS 4 cho giao diện Commerce."),
            ("Application Server", "Kestrel, Vite Dev Server, Nginx (reverse proxy)", "Kestrel là máy chủ web hiệu năng cao tích hợp sẵn của .NET 10; Vite 6 phục vụ phát triển và đóng gói Frontend."),
            ("Database & ORM", "Microsoft SQL Server, EF Core Code First, ADO.NET (Microsoft.Data.SqlClient)", "SQL Server lưu trữ dữ liệu chính thức từ Lab 3; EF Core quản lý Migration cho Commerce API; ADO.NET/DBUtil cho Lab 3 & Lab 4."),
            ("Công cụ hỗ trợ", "Visual Studio / VS Code, SSMS, Git/GitHub, Docker, MediaPipe, @google/model-viewer", "Quản lý mã nguồn, kiểm thử tự động (Node Test, PowerShell Smoke), hiển thị mô hình 3D .glb và nhận diện khung vai qua webcam."),
        ],
        col_widths=[3.4, 4.8, 7.8],
    )

    heading(doc, "3.2. Cấu trúc source code theo mô hình MVC", 3)
    para(doc, "Lưu ý kỹ thuật quan trọng: Đề bài Lab 8 có nhắc 'View (JSP)' theo khuôn mẫu Java Web, tuy nhiên dự án thuộc môn .NET 1 (C#) nên tầng View sử dụng Razor View (.cshtml). Cấu trúc mã nguồn thực tế trong Lab4.Web và Net108Khai.Api được phân tầng rõ ràng như Bảng 5.")
    add_table(
        doc,
        "Bảng 5. Ánh xạ cấu trúc source code theo mô hình MVC",
        ["Tầng MVC", "Thư mục / File thực tế trong repo", "Chức năng chính"],
        [
            ("Controller", "Lab4.Web/Controllers/ (BillsController, DrinksController, CategoriesController, EmployeesController, LoginController)\nNet108Khai.Api/Features/ (*Endpoints.cs)", "Tiếp nhận HTTP request, kiểm tra phân quyền, gọi lớp nghiệp vụ/Repository và trả về View hoặc JSON response."),
            ("Service / Infrastructure", "Net108Khai.Api/Infrastructure/ (OrderExpiryWorker, CommerceOutboxWorker)\nChatbot-Frontend/src/api.ts", "Xử lý logic nghiệp vụ dùng chung, tác vụ nền (hết hạn đơn hàng, outbox) và giao tiếp API chuẩn hóa."),
            ("DAO / Repository", "Lab3.Data/ (Repositories.cs, PasswordResetDal.cs, DBUtil)\nNet108Khai.Api/Data/CommerceDbContext.cs", "Truy vấn trực tiếp SQL Server bằng ADO.NET (Parameterized Query chống SQL Injection) và EF Core DbContext."),
            ("Entity / Model", "Lab4.Web/Models/ (LoginViewModel, EmployeeForm, PasswordResetForms)\nNet108Khai.Api/Domain/ (CommerceEntities.cs, WarehouseEntities.cs)", "Định nghĩa thực thể dữ liệu ánh xạ bảng SQL Server và ViewModel kèm thuộc tính DataAnnotations để validate."),
            ("View (Razor .cshtml)", "Lab4.Web/Views/ (Bills/, Drinks/, Categories/, Employees/, Login/, Shared/_Layout.cshtml)\nChatbot-Frontend/src/components/", "Hiển thị giao diện HTML/CSS động bằng Razor Engine (.cshtml) và các thành phần React (Catalog, Cart, Checkout, Contact, Admin)."),
        ],
        col_widths=[2.8, 6.2, 7.0],
    )

    heading(doc, "3.3. Các quy ước lập trình (Coding Conventions)", 3)
    bullet(doc, "Quy tắc đặt tên: ", "C# dùng PascalCase cho Class, Method, Property và camelCase cho biến cục bộ/tham số; TypeScript dùng PascalCase cho Component/Interface và camelCase cho hàm/biến.")
    bullet(doc, "An toàn kiểu dữ liệu: ", "Bật <Nullable>enable</Nullable> trong C# và strict: true trong TypeScript; tránh ép kiểu bừa bãi.")
    bullet(doc, "Bảo mật truy vấn & Form: ", "100% câu lệnh SQL trong ADO.NET dùng tham số SqlParameter; mọi form POST trong MVC gắn @Html.AntiForgeryToken() và kiểm tra ModelState.IsValid.")
    bullet(doc, "Kỷ luật Git & Tổ chức thư mục: ", "Commit theo từng tác vụ nguyên tử (Atomic Commit), đặt toàn bộ tài liệu Markdown trong docs/ và giữ thư mục gốc sạch sẽ theo AGENTS.md.")

    # CHƯƠNG 4
    heading(doc, "CHƯƠNG 4: HƯỚNG DẪN CÀI ĐẶT VÀ TRIỂN KHAI (BÀI 4A)", 2)
    heading(doc, "4.1. Yêu cầu phần mềm và môi trường", 3)
    bullet(doc, "Backend (.NET): ", ".NET 10.0 SDK (kiểm tra bằng lệnh dotnet --version).")
    bullet(doc, "Cơ sở dữ liệu: ", "Microsoft SQL Server 2019/2022 hoặc SQL Server Express / LocalDB.")
    bullet(doc, "Frontend: ", "Node.js >= 20.x và npm >= 10.x.")
    bullet(doc, "Công cụ triển khai (tùy chọn VPS/Server): ", "Docker Desktop / Docker Compose hoặc IIS / Nginx trên Windows/Linux Server.")

    heading(doc, "4.2. Các bước cấu hình và khởi chạy hệ thống", 3)
    para(doc, "Bước 1 — Clone mã nguồn và chuyển đúng nhánh làm việc:")
    add_code_block(
        doc,
        "git clone https://github.com/thientptb02226-ops/NET108_B-n-2.git\n"
        "cd NET108_B-n-2\n"
        "git checkout feat/lab4-mvc",
    )
    para(doc, "Bước 2 — Cấu hình chuỗi kết nối SQL Server trong appsettings.json (tại src/Net108Khai.Api/appsettings.json và Lab4.Web/appsettings.json):")
    add_code_block(
        doc,
        "{\n"
        "  \"ConnectionStrings\": {\n"
        "    \"DefaultConnection\": \"Server=(localdb)\\\\MSSQLLocalDB;Database=Net108KhaiCommerce;Trusted_Connection=True;TrustServerCertificate=True;\"\n"
        "  }\n"
        "}",
    )
    para(doc, "Bước 3 — Khởi tạo CSDL & chạy Backend (.NET 10) và Frontend (React 19):")
    add_code_block(
        doc,
        "# 1. Chạy Commerce API (port 5274)\n"
        "dotnet ef database update --project src/Net108Khai.Api\n"
        "dotnet run --project src/Net108Khai.Api\n\n"
        "# 2. Chạy Frontend Commerce (port 3000)\n"
        "npm --prefix Chatbot-Frontend install\n"
        "npm --prefix Chatbot-Frontend run dev\n\n"
        "# 3. Chạy ứng dụng MVC Lab4.Web (nếu kiểm thử riêng phân hệ đồ uống)\n"
        "dotnet run --project \"File Lab và Dự Án cuối/Lab 1 - 8/Lab 4/Source/Lab4.Web\"",
    )
    para(doc, "Bước 4 — Triển khai lên Server/VPS: Biên dịch bản Release bằng lệnh dotnet publish -c Release -o ./publish và npm --prefix Chatbot-Frontend run build, cấu hình Reverse Proxy (Nginx/IIS) trỏ /api sang Kestrel (port 5274) và phục vụ thư mục Chatbot-Frontend/dist kèm chứng chỉ HTTPS.")

    heading(doc, "4.3. Cách kiểm tra ứng dụng chạy thành công", 3)
    add_table(
        doc,
        "Bảng 6. Checklist xác nhận ứng dụng triển khai thành công",
        ["STT", "Hạng mục kiểm tra", "Cách thực hiện / URL", "Kết quả mong đợi"],
        [
            ("1", "Build & Test Frontend", "npm --prefix Chatbot-Frontend run test && npm --prefix Chatbot-Frontend run build", "5/5 test PASS, tsc && vite build thoát với mã 0 (0 lỗi)."),
            ("2", "Trang chủ & 5 chức năng", "Mở http://localhost:3000/, /categories/fashion, /contact", "Hiển thị đầy đủ Sản phẩm, Tìm kiếm, Giỏ hàng, Đặt hàng và trang Liên hệ; hỗ trợ Light/Dark Mode."),
            ("3", "Trang Quản trị Admin", "Mở http://localhost:3000/admin", "Tải bảng điều khiển, quản lý sản phẩm, kho bãi, nhân viên và báo cáo."),
            ("4", "API Health & Database", "Gọi GET http://localhost:5274/api/v1/products", "Trả về HTTP 200 OK kèm danh sách sản phẩm đọc từ SQL Server."),
            ("5", "Ứng dụng MVC Lab4.Web", "Đăng nhập /Login, mở /Drinks, /Bills, /Bills/Statistics", "Đăng nhập thành công, tạo và thanh toán hóa đơn lưu được vào SQL Server."),
        ],
        col_widths=[1.0, 3.6, 5.4, 6.0],
    )

    # CHƯƠNG 5
    heading(doc, "CHƯƠNG 5: ỨNG DỤNG AI TRONG KIỂM TRA, ĐÁNH GIÁ TÀI LIỆU (BÀI 4B)", 2)
    para(doc, "Nhóm sử dụng AI (Antigravity / Gemini) để rà soát chéo toàn bộ tài liệu kỹ thuật Lab 8 với mã nguồn thực tế nhằm phát hiện lỗi chính tả, sai tên công nghệ và nhầm lẫn giữa Framework với thư viện.")

    heading(doc, "5.1. Prompt rà soát và đánh giá tài liệu kỹ thuật", 3)
    add_code_block(
        doc,
        "Vai trò: Technical Writer & Principal .NET Architect.\n"
        "Hãy rà soát bản nháp tài liệu kỹ thuật Lab 8 của dự án Net108Khai theo 4 tiêu chí:\n"
        "1. Phát hiện lỗi đánh máy, diễn đạt thiếu nhất quán hoặc lỗi định dạng.\n"
        "2. Kiểm tra độ chính xác tên công nghệ so với mã nguồn thực tế (.NET 10, SQL Server, React 19).\n"
        "3. Phân biệt chính xác Framework (ASP.NET Core, React) với Thư viện (Lucide, MediaPipe, TailwindCSS).\n"
        "4. Lập bảng tổng hợp: Lỗi phát hiện → Nguyên nhân → Nội dung đã chỉnh sửa.",
    )

    heading(doc, "5.2. Kết quả phát hiện và sửa lỗi tài liệu bằng AI", 3)
    add_table(
        doc,
        "Bảng 7. Nhật ký 6 lỗi tài liệu kỹ thuật đã được AI phát hiện và khắc phục",
        ["STT", "Loại lỗi", "Nội dung sai trong bản nháp / đề mẫu", "Nội dung đã chỉnh sửa chuẩn xác"],
        [
            ("1", "Sai công nghệ View", "Ghi 'View (JSP)' theo khuôn mẫu Java Servlet/JSP trong đề bài.", "Đính chính thành 'Razor View (.cshtml)' đúng chuẩn ASP.NET Core MVC và ghi chú rõ sự khác biệt."),
            ("2", "Sai tên CSDL hiện hành", "Vẫn ghi PostgreSQL từ bản baseline Lab 1–2 cũ.", "Cập nhật thành Microsoft SQL Server (EF Core Code First + ADO.NET/DBUtil) theo quyết định chuyển provider từ Lab 3."),
            ("3", "Nhầm lẫn Framework & Thư viện", "Gọi TailwindCSS, Lucide Icons và MediaPipe là 'Framework'.", "Phân loại lại chính xác: ASP.NET Core MVC & React là Framework/UI Core; TailwindCSS, Lucide, MediaPipe, @google/model-viewer là Thư viện hỗ trợ."),
            ("4", "Sai phiên bản Runtime", "Ghi .NET 8 / React 18 không khớp với package.json và .csproj.", "Đối chiếu mã nguồn và cập nhật đúng .NET 10 SDK và React 19.0.0."),
            ("5", "Thiếu chức năng Liên hệ", "Mục phạm vi chức năng chỉ liệt kê 4 chức năng, thiếu Liên hệ.", "Đã bổ sung trang Liên hệ (/contact) trong mã nguồn và cập nhật đủ 5/5 chức năng vào tài liệu."),
            ("6", "Lỗi trình bày bìa & mục lục", "Bản nháp Lab 8 cũ bị dính chữ tiêu đề bìa và thiếu Chương 4B (AI).", "Dựng lại toàn bộ theo chuẩn LAB-REPORT-STANDARD.md với bìa viền xanh kép, đủ 5 chương và mục lục khớp số trang."),
        ],
        col_widths=[1.0, 3.2, 5.4, 6.4],
    )

    # TÀI LIỆU THAM KHẢO
    heading(doc, "TÀI LIỆU THAM KHẢO", 1)
    bullet(doc, "[1] ", "FPT Polytechnic, Đề bài Lab 8 — Môn Dự án .NET 1 (NET108), file LAB 8.pdf.")
    bullet(doc, "[2] ", "Microsoft Learn, ASP.NET Core MVC Overview & Deployment Guide, https://learn.microsoft.com/aspnet/core/.")
    bullet(doc, "[3] ", "Microsoft Learn, Entity Framework Core & SQL Server Provider, https://learn.microsoft.com/ef/core/.")
    bullet(doc, "[4] ", "Tài liệu nội bộ dự án Net108Khai: docs/README.md, docs/02-ky-thuat/SQLSERVER-TRANSITION-LAB3.md, docs/04-van-hanh/COMMERCE-SQLSERVER-RUNBOOK.md.")

    out_dir = LABS_DIR / "Lab 8"
    out_dir.mkdir(parents=True, exist_ok=True)
    docx_path = out_dir / "Lab8_NET108_AI_Native_Commerce.docx"
    zip_path = out_dir / "Lab8_NET108_Submission.zip"
    doc.save(str(docx_path))
    package_zip(docx_path, zip_path)
    print(f"Generated {docx_path} ({docx_path.stat().st_size:,} bytes) + {zip_path.name}")


if __name__ == "__main__":
    build_lab7()
    build_lab8()
