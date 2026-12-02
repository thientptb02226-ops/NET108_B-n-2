import os
import copy
import docx
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn, nsdecls

ROOT = r"c:\Net108Khai"
BASE_DOCX = os.path.join(
    ROOT,
    r"docs\labs\reference\Lab1_NET108_AI_Native_Commerce.docx",
)
OUT_DOCX = os.path.join(
    ROOT,
    r"File Lab và Dự Án cuối\Lab 1 - 8\BaoCaoCuoi.docx",
)
OUT_DOCX_MIRROR = os.path.join(
    ROOT,
    r"File Lab và Dự Án cuối\Dự án\BaoCao_DuAn_NET108_AI_Native_Commerce_Nhom5.docx",
)


def set_cell_shading(cell, fill_hex):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tcPr.append(shd)


def set_table_borders(table, color="B4C6E7"):
    tblPr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="4" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="4" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="single" w:sz="4" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="single" w:sz="4" w:space="0" w:color="{color}"/>'
        f'<w:insideH w:val="single" w:sz="4" w:space="0" w:color="{color}"/>'
        f'<w:insideV w:val="single" w:sz="4" w:space="0" w:color="{color}"/>'
        f"</w:tblBorders>"
    )
    tblPr.append(borders)


def insert_p_before(anchor_p, text, style_name="Normal", bold_prefix=None, bullet=False, align=None):
    p = anchor_p.insert_paragraph_before("", style=style_name)
    if align is not None:
        p.alignment = align
    if bullet:
        p.paragraph_format.left_indent = Cm(0.7)
        p.paragraph_format.first_line_indent = Cm(-0.35)
        p.paragraph_format.space_after = Pt(3)
        r_b = p.add_run("• ")
        r_b.font.name = "Times New Roman"
        r_b.font.size = Pt(12)
    if bold_prefix:
        r0 = p.add_run(bold_prefix)
        r0.bold = True
        r0.font.name = "Times New Roman"
        r0.font.size = Pt(12)
    r = p.add_run(text)
    if style_name == "Normal":
        r.font.name = "Times New Roman"
        r.font.size = Pt(12)
    return p


def insert_table_before(doc, anchor_p, headers, rows, caption=None):
    if caption:
        pc = anchor_p.insert_paragraph_before("", style="Normal")
        pc.paragraph_format.space_before = Pt(6)
        pc.paragraph_format.space_after = Pt(3)
        rc = pc.add_run(caption)
        rc.bold = True
        rc.font.name = "Times New Roman"
        rc.font.size = Pt(11)
        rc.font.color.rgb = RGBColor(31, 78, 121)

    t = doc.add_table(rows=1 + len(rows), cols=len(headers))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(t)

    # Repeat header row on page break
    trPr = t.rows[0]._tr.get_or_add_trPr()
    trPr.append(parse_xml(f'<w:tblHeader {nsdecls("w")}/>'))

    # Header row: light blue fill matching Lab 1 standard (#D9E2F3) + dark blue bold text
    for j, h in enumerate(headers):
        cell = t.rows[0].cells[j]
        cell.text = ""
        set_cell_shading(cell, "D9E2F3")
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(3)
        p.paragraph_format.space_after = Pt(3)
        r = p.add_run(h)
        r.bold = True
        r.font.name = "Times New Roman"
        r.font.size = Pt(11)
        r.font.color.rgb = RGBColor(31, 78, 121)

    for i, row in enumerate(rows):
        for j, val in enumerate(row):
            cell = t.rows[i + 1].cells[j]
            cell.text = ""
            if i % 2 == 1:
                set_cell_shading(cell, "F7FAFC")
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p = cell.paragraphs[0]
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.line_spacing = 1.15
            r = p.add_run(str(val))
            r.font.name = "Times New Roman"
            r.font.size = Pt(11)

    # Move table XML directly before anchor_p
    anchor_p._p.addprevious(t._tbl)
    sp = anchor_p.insert_paragraph_before("", style="Normal")
    sp.paragraph_format.space_after = Pt(4)
    return t


def clone_toc_line(ref_p, anchor_p, text):
    """Clone exact XML formatting of an existing TOC line from Lab 1."""
    new_p = copy.deepcopy(ref_p._p)
    # Remove existing runs
    for child in list(new_p):
        if child.tag.endswith("}r"):
            new_p.remove(child)
    # Copy rPr from first run of ref_p if present
    ref_runs = [c for c in ref_p._p if c.tag.endswith("}r")]
    r_el = OxmlElement("w:r")
    if ref_runs:
        ref_rPr = ref_runs[0].find(qn("w:rPr"))
        if ref_rPr is not None:
            r_el.append(copy.deepcopy(ref_rPr))
    # Split by tab if present
    parts = text.split("\t")
    for idx, part in enumerate(parts):
        if idx > 0:
            r_el.append(OxmlElement("w:tab"))
        t_el = OxmlElement("w:t")
        t_el.set(qn("xml:space"), "preserve")
        t_el.text = part
        r_el.append(t_el)
    new_p.append(r_el)
    anchor_p._p.addprevious(new_p)


def build():
    doc = Document(BASE_DOCX)

    # 1. Update Cover Page title ("BÁO CÁO LAB 1" -> "BÁO CÁO CUỐI MÔN") preserving exact run formatting & frame
    for p in doc.paragraphs[:5]:
        for r in p.runs:
            if "BÁO CÁO LAB 1" in r.text:
                r.text = r.text.replace("BÁO CÁO LAB 1", "BÁO CÁO CUỐI MÔN")
            elif "LAB 1" in r.text:
                r.text = r.text.replace("LAB 1", "CUỐI MÔN")

    # 1b. Update Header text gently (keep exact styling/borders)
    for sec in doc.sections:
        for hdr in (sec.header, sec.first_page_header, sec.even_page_header):
            if hdr is None:
                continue
            for p in hdr.paragraphs:
                for r in p.runs:
                    if "LAB 1" in r.text:
                        r.text = r.text.replace("LAB 1", "CUỐI MÔN (ASSIGNMENT)")

    # 1c. Update Jira Plan Table (Table 0) to reflect full Final Assignment progress (W01–W06)
    if len(doc.tables) > 0:
        t0 = doc.tables[0]
        plan_rows = [
            ("NET-1", "[EPIC 1] G1–G2: Khảo sát AI, Phân tích yêu cầu SRS (14 UC) & Thiết kế UML/ERD", "Epic", "Trần Phúc Thiên (TB02226)", "Hoàn thành"),
            ("NET-2", "[EPIC 2] G3: Xây dựng CSDL SQL Server (EF Core Code First, 18+ Migrations, Seed)", "Epic", "Cho Hoàng Hiếu Trung (TB02324)", "Hoàn thành"),
            ("NET-3", "[EPIC 3] G4: Xác thực ASP.NET Core Identity, Bearer Token & Phân quyền RBAC 5 vai trò", "Epic", "Nguyễn Hoàng Quốc Anh (TB02232)", "Hoàn thành"),
            ("NET-4", "[EPIC 4] G5–G6: CRUD Danh mục, Sản phẩm/Biến thể, Giỏ hàng, Checkout Idempotency & Kho", "Epic", "Trần Phạm Hoàng Minh (TB02231)", "Hoàn thành"),
            ("NET-5", "[EPIC 5] G7 & Y3–Y4: Admin Dashboard, Liên hệ /contact, Trợ lý AI & Thử áo 3D AR", "Epic", "Nguyễn Châu Văn Phát (TB02274)", "Hoàn thành"),
            ("NET-6", "[EPIC 6] G8 & N1–N4: Kiểm thử hệ thống, Build Release, Publish & Đóng gói Assignment", "Epic", "Toàn bộ Nhóm 5", "Hoàn thành"),
        ]
        for idx, row_data in enumerate(plan_rows, start=1):
            if idx < len(t0.rows):
                for col_i, val in enumerate(row_data):
                    cell = t0.rows[idx].cells[col_i]
                    if cell.paragraphs and cell.paragraphs[0].runs:
                        cell.paragraphs[0].runs[0].text = val
                        for extra_r in cell.paragraphs[0].runs[1:]:
                            extra_r.text = ""
                    else:
                        cell.text = val

    # 2. Update TOC gently by cloning exact Lab 1 TOC line styles
    toc_major_ref = None
    toc_sub_ref = None
    toc_insert_anchor = None
    for i, p in enumerate(doc.paragraphs):
        t = p.text.strip()
        if t.startswith("CHƯƠNG 3:"):
            toc_major_ref = p
        elif t.startswith("3.2. Thiết kế UI"):
            toc_sub_ref = p
        elif t.startswith("3.2.3. Thiết kế các chức năng") and i < 45:
            toc_insert_anchor = doc.paragraphs[i + 1]
            break

    if toc_major_ref is not None and toc_sub_ref is not None and toc_insert_anchor is not None:
        clone_toc_line(toc_major_ref, toc_insert_anchor, "CHƯƠNG 4: CÀI ĐẶT, KIỂM THỬ VÀ TRIỂN KHAI (ASSIGNMENT)\t42")
        clone_toc_line(toc_sub_ref, toc_insert_anchor, "4.1. Tổ chức dự án, Công cụ và Kiến trúc mã nguồn (Y1, G3)\t42")
        clone_toc_line(toc_sub_ref, toc_insert_anchor, "4.2. Cài đặt Xác thực, Phân quyền RBAC và Validation (G4, Y2)\t43")
        clone_toc_line(toc_sub_ref, toc_insert_anchor, "4.3. Cài đặt các chức năng CRUD, Thống kê và Giao diện Responsive (G5–G7, Y3)\t43")
        clone_toc_line(toc_sub_ref, toc_insert_anchor, "4.4. Tính sáng tạo: Trợ lý mua sắm AI & Thử áo 3D AR qua Camera (Y4)\t44")
        clone_toc_line(toc_sub_ref, toc_insert_anchor, "4.5. Kiểm thử hệ thống (G8)\t45")
        clone_toc_line(toc_sub_ref, toc_insert_anchor, "4.6. Đóng gói sản phẩm, Hướng dẫn triển khai và Đối chiếu Assignment (N1–N4)\t46")
        clone_toc_line(toc_major_ref, toc_insert_anchor, "PHẦN KẾT LUẬN\t47")
        clone_toc_line(toc_sub_ref, toc_insert_anchor, "1.1. Kết quả đạt được\t47")
        clone_toc_line(toc_sub_ref, toc_insert_anchor, "1.2. Ưu điểm và nhược điểm\t47")
        clone_toc_line(toc_sub_ref, toc_insert_anchor, "1.3. Hướng phát triển\t47")
        clone_toc_line(toc_major_ref, toc_insert_anchor, "TÀI LIỆU THAM KHẢO\t48")

    # 3. Locate "TÀI LIỆU THAM KHẢO" to insert CHƯƠNG 4 & PHẦN KẾT LUẬN right before it
    ref_anchor = None
    for p in doc.paragraphs:
        if p.text.strip() == "TÀI LIỆU THAM KHẢO":
            ref_anchor = p
            break

    if ref_anchor is None:
        raise RuntimeError("Could not find 'TÀI LIỆU THAM KHẢO' in base document.")

    # =========================================================================
    # CHƯƠNG 4: CÀI ĐẶT, KIỂM THỬ VÀ TRIỂN KHAI (ASSIGNMENT)
    # =========================================================================
    insert_p_before(ref_anchor, "CHƯƠNG 4: CÀI ĐẶT, KIỂM THỬ VÀ TRIỂN KHAI (ASSIGNMENT)", "Heading 2")

    insert_p_before(ref_anchor, "4.1. Tổ chức dự án, Công cụ và Kiến trúc mã nguồn (Y1, G3)", "Heading 3")
    insert_p_before(ref_anchor, "Visual Studio 2022 / VS Code / Antigravity IDE (C# .NET 10, React 19 TypeScript), SQL Server Management Studio (SSMS), EF Core CLI (dotnet ef), Docker Desktop, Mailpit và Git/GitHub.", "Normal", "Công cụ phát triển: ", bullet=True)
    insert_p_before(
        ref_anchor,
        "Backend (src/Net108Khai.Api) được tổ chức khoa học theo phân lớp: Domain/ (thực thể miền CommerceEntities.cs, WarehouseEntities.cs), Data/ (CommerceDbContext.cs kết nối Microsoft SQL Server qua EF Core Code First, DemoData.cs và hơn 18 file Migrations), Features/ (các nhóm Endpoint cho Auth, Commerce, CheckoutBatch, Warehouse, StockDocument, Shipment, Return, Knowledge, Notification, AiInvocation, AdminOverview, AdminStaff) và Infrastructure/ (OrderExpiryWorker tự động hoàn tồn sau 30 phút, CommerceOutboxWorker, EmailCodeService, AiSelectionGateway).",
        "Normal",
        "Tổ chức Backend & Tầng dữ liệu SQL Server (G3): ",
        bullet=True,
    )
    insert_p_before(
        ref_anchor,
        "Frontend (Chatbot-Frontend/src) tách biệt rõ ràng theo components/ (admin/, shop/, tryon/, contact/), services/ (giao tiếp API /api/v1), hooks/ và styles/ (TailwindCSS + Responsive + Light/Dark Mode).",
        "Normal",
        "Tổ chức Frontend (Y1): ",
        bullet=True,
    )

    insert_p_before(ref_anchor, "4.2. Cài đặt Xác thực, Phân quyền RBAC và Validation (G4, Y2)", "Heading 3")
    insert_p_before(ref_anchor, "Sử dụng ASP.NET Core Identity kết hợp Middleware Authentication & Authorization (Bearer access/refresh token), bắt buộc xác nhận email OTP (hiệu lực 15 phút) trước khi đăng nhập và hỗ trợ khôi phục mật khẩu qua SMTP/Mailpit.", "Normal", "Đăng nhập / Đăng xuất & Bảo mật phiên: ", bullet=True)
    insert_p_before(ref_anchor, "Triển khai 5 vai trò rõ ràng (vượt mức tối thiểu 2 role của Assignment): Customer, Admin, CatalogManager, InventoryManager và SupportAgent. Mọi endpoint quản trị đều áp chính sách RequireAuthorization theo vai trò; người dùng không đủ quyền nhận mã lỗi 403 Forbidden.", "Normal", "Phân quyền RBAC (5 vai trò): ", bullet=True)
    insert_p_before(ref_anchor, "Kiểm lỗi đồng thời ở 2 lớp: phía Client (validate biểu mẫu tiếng Việt, hiển thị lỗi inline ngay dưới trường nhập liệu) và phía Server (kiểm tra định dạng email, độ mạnh mật khẩu, giá > 0, số lượng 1–99, tồn kho thực tế trong transaction và Idempotency-Key khi đặt hàng).", "Normal", "Validation 2 lớp (Client & Server): ", bullet=True)

    insert_p_before(ref_anchor, "4.3. Cài đặt các chức năng CRUD, Thống kê và Giao diện Responsive (G5–G7, Y3)", "Heading 3")
    insert_p_before(ref_anchor, "Hệ thống triển khai CRUD đầy đủ trên nhiều hơn 3 thực thể cốt lõi theo yêu cầu Assignment: (1) Sản phẩm & Biến thể (SKU, giá VND, tồn kho, xuất bản/ngừng bán); (2) Giỏ hàng & Chi tiết giỏ hàng; (3) Đơn hàng & Chi tiết đơn hàng (chốt giá, giữ tồn 30 phút, hủy đơn hoàn tồn); (4) Kho hàng & Phiếu nhập/xuất/chuyển kho; (5) Tài khoản nhân sự & Phân quyền; (6) Phiếu liên hệ hỗ trợ tại /contact (ContactPageView.tsx, tự sinh mã phiếu #LH-...).", "Normal", "CRUD đa thực thể & Quản lý bán hàng/danh mục (G5, G6): ", bullet=True)
    insert_p_before(ref_anchor, "Bảng điều khiển Quản trị (PlatformAdminPage.tsx cùng AdminOverview, AdminUsersView, AdminReportsView, AdminSettingsView) cung cấp số liệu tổng quan doanh thu, đơn hàng, tồn kho và quản trị người dùng.", "Normal", "Thống kê & Quản trị hệ thống (G7): ", bullet=True)
    insert_p_before(ref_anchor, "Giao diện tuân thủ tính thẩm mỹ hiện đại, sử dụng TailwindCSS kết hợp hệ thống icon sắc nét, tương thích đa màn hình (Desktop, Tablet, Mobile) và hỗ trợ chuyển đổi mượt mà giữa chế độ Sáng/Tối (Light/Dark Mode).", "Normal", "Tính thẩm mỹ & Responsive (Y3): ", bullet=True)

    insert_p_before(ref_anchor, "4.4. Tính sáng tạo: Trợ lý mua sắm AI & Thử áo 3D AR qua Camera (Y4)", "Heading 3")
    insert_p_before(ref_anchor, "Endpoint POST /api/v1/assistant/recommend tích hợp mô hình AI gợi ý sản phẩm theo nhu cầu tự nhiên của khách hàng. Điểm khác biệt cốt lõi là cơ chế chống ảo giác (Anti-Hallucination): AI chỉ đề xuất mã SKU, toàn bộ giá bán và tồn kho đều do Backend đối chiếu lại trực tiếp từ SQL Server trước khi trả về giao diện.", "Normal", "Trợ lý mua sắm AI đối chiếu dữ liệu thật: ", bullet=True)
    insert_p_before(ref_anchor, "Component LiveCameraTryOn.tsx mở webcam trực tiếp trên trình duyệt, sử dụng @mediapipe/tasks-vision (PoseLandmarker) bám tọa độ khung vai theo thời gian thực để đặt mô hình áo 3D (.glb) qua @google/model-viewer, cho phép xoay góc nhìn, đổi 6 màu vải PBR thời trang và chụp ảnh PNG tải về máy.", "Normal", "Thử áo 3D AR trực tiếp qua Camera: ", bullet=True)

    insert_p_before(ref_anchor, "4.5. Kiểm thử hệ thống (G8)", "Heading 3")
    insert_p_before(
        ref_anchor,
        "Nhóm tiến hành kiểm thử biên dịch (dotnet build và npm --prefix Chatbot-Frontend run build gồm tsc && vite build — đều đạt exit code 0), chạy các kịch bản smoke test API (scripts/ai-smoke.ps1, scripts/warehouse-integration-smoke.ps1) và kiểm thử chức năng đầu-cuối trên trình duyệt.",
        "Normal",
        align=WD_ALIGN_PARAGRAPH.JUSTIFY,
    )
    insert_table_before(
        doc,
        ref_anchor,
        ["Mã TC", "Hạng mục kiểm thử", "Kịch bản thực hiện", "Kết quả mong đợi", "Kết quả"],
        [
            ["TC-01", "Đăng ký & Xác nhận email", "Đăng ký tài khoản mới, lấy mã OTP từ Mailpit và xác nhận.", "Tài khoản kích hoạt thành công; chưa xác nhận không thể đăng nhập.", "Đạt (Pass)"],
            ["TC-02", "Đăng nhập & Phân quyền RBAC", "Khách hàng gọi endpoint /api/v1/admin/products.", "Hệ thống từ chối truy cập với mã lỗi 403 Forbidden.", "Đạt (Pass)"],
            ["TC-03", "Tìm kiếm & Chi tiết sản phẩm", "Tìm sản phẩm theo từ khóa và chọn biến thể trên trang chi tiết.", "Hiển thị đúng giá VND, tồn kho thực và nút hành động rõ nét ở cả Light/Dark Mode.", "Đạt (Pass)"],
            ["TC-04", "Checkout Idempotency", "Gửi 2 lần POST /api/v1/carts/{id}/checkout cùng Idempotency-Key.", "Chỉ tạo duy nhất 1 đơn hàng pending_payment, không trừ tồn kho 2 lần.", "Đạt (Pass)"],
            ["TC-05", "Tự động hoàn tồn đơn hết hạn", "Để đơn pending_payment quá 30 phút hoặc khách tự hủy đơn.", "OrderExpiryWorker/API chuyển trạng thái hủy và cộng lại tồn kho chính xác.", "Đạt (Pass)"],
            ["TC-06", "Trợ lý mua sắm AI", "Gửi câu hỏi tìm sản phẩm qua giao diện chat AI.", "Trả về gợi ý SKU đã được Backend kiểm chứng giá/tồn hoặc thông báo 503 khi thiếu key.", "Đạt (Pass)"],
            ["TC-07", "Thử áo 3D AR qua Camera", "Nhấn 'Thử áo qua camera' trên sản phẩm thời trang, đổi màu và chụp ảnh.", "Webcam hiển thị mượt, mô hình 3D bám khung vai, đổi màu vải và tải được ảnh PNG.", "Đạt (Pass)"],
            ["TC-08", "Trang Liên hệ (/contact)", "Gửi biểu mẫu liên hệ hợp lệ và kiểm tra lịch sử yêu cầu.", "Sinh mã phiếu #LH-..., lưu lịch sử hiển thị ngay và báo lỗi inline nếu thiếu thông tin.", "Đạt (Pass)"],
            ["TC-09", "Build Production", "Chạy dotnet build và npm run build (tsc && vite build).", "Biên dịch thành công hoàn toàn, không lỗi TypeScript hay C#.", "Đạt (Pass)"],
        ],
        caption="Bảng 27. Bảng kịch bản kiểm thử hệ thống (System & Integration Test Cases)",
    )

    insert_p_before(ref_anchor, "4.6. Đóng gói sản phẩm, Hướng dẫn triển khai và Đối chiếu Assignment (N1–N4)", "Heading 3")
    insert_p_before(
        ref_anchor,
        "Nhằm đáp ứng đầy đủ 4 sản phẩm phải nộp (N1–N4) và các tiêu chí đánh giá (G1–G8, Y1–Y4) trong đề bài Assignment môn Dự án .NET 1 (NET108), Nhóm 5 đã đóng gói toàn bộ sản phẩm bàn giao tại thư mục Dự án:",
        "Normal",
        align=WD_ALIGN_PARAGRAPH.JUSTIFY,
    )
    insert_p_before(ref_anchor, "Giải pháp Assignment.Net108Khai.slnx kèm mã nguồn Backend (src/Net108Khai.Api) và Frontend (Chatbot-Frontend), tổ chức phân lớp khoa học.", "Normal", "N1 — Mã nguồn dự án: ", bullet=True)
    insert_p_before(ref_anchor, "Script khởi tạo đầy đủ bảng, khóa ngoại, chỉ mục và dữ liệu mẫu cho Microsoft SQL Server (scripts/sql/commerce-through-*.sql) cùng bộ 18+ EF Core Code First Migrations.", "Normal", "N2 — CSDL dạng script có dữ liệu: ", bullet=True)
    insert_p_before(ref_anchor, "Bản biên dịch Release sẵn sàng triển khai (Net108Khai_Publish.zip) và gói tổng hợp nộp LMS (Net108Khai_Assignment.zip).", "Normal", "N3 — File nén thư mục Publish: ", bullet=True)
    insert_p_before(ref_anchor, "Bước 1: Chạy script SQL Server hoặc 'dotnet ef database update'; Bước 2: Cấu hình chuỗi kết nối trong appsettings.json; Bước 3: Khởi chạy API ('dotnet run --project src/Net108Khai.Api'); Bước 4: Khởi chạy Frontend ('npm --prefix Chatbot-Frontend install && npm --prefix Chatbot-Frontend run dev').", "Normal", "N4 — Hướng dẫn cài đặt và triển khai: ", bullet=True)

    insert_table_before(
        doc,
        ref_anchor,
        ["Mã tiêu chí", "Yêu cầu trong đề Assignment", "Kết quả triển khai của Nhóm 5", "Trạng thái"],
        [
            ["G1 – G2 / Y1", "Phân tích đặc tả, thiết kế & tổ chức dự án khoa học", "Đầy đủ 14 UC, ERD, Sequence, Appmap; cấu trúc thư mục sạch theo phân lớp.", "Đạt"],
            ["G3", "Xây dựng tầng dữ liệu, kết nối SQL Server & script DB", "EF Core Code First trên SQL Server, hơn 18 migrations, DemoData & script SQL.", "Đạt"],
            ["G4 / Y2", "Đăng nhập, đăng xuất, phân quyền (>= 2 role), validation", "ASP.NET Core Identity + Bearer Token, 5 vai trò RBAC, validate client & server.", "Đạt"],
            ["G5 – G6", "CRUD >= 3 thực thể chính, quản lý bán hàng & danh mục", "CRUD đầy đủ Sản phẩm/Biến thể, Giỏ hàng, Đơn hàng, Kho/Phiếu kho, Vận chuyển.", "Đạt"],
            ["G7 / Y3", "Thống kê, quản trị, giao diện thẩm mỹ & Responsive", "Admin Dashboard (Overview, Users, Reports, Settings), Light/Dark Mode, Responsive.", "Đạt"],
            ["Y4", "Tính sáng tạo & ứng dụng công nghệ mới / AI", "Trợ lý mua sắm AI đối chiếu DB thật + Thử áo 3D AR qua webcam (MediaPipe + model-viewer).", "Đạt"],
            ["G8 / N1–N4", "Kiểm thử, Publish và đóng gói sản phẩm nộp", "Build 0 lỗi, smoke test đạt, đóng gói đủ N1–N4 và tài liệu hướng dẫn triển khai.", "Đạt"],
        ],
        caption="Bảng 28. Ma trận đối chiếu mức độ đáp ứng yêu cầu Assignment (G1–G8, Y1–Y4, N1–N4)",
    )

    # =========================================================================
    # PHẦN KẾT LUẬN
    # =========================================================================
    insert_p_before(ref_anchor, "PHẦN KẾT LUẬN", "Heading 1")
    insert_p_before(ref_anchor, "1.1. Kết quả đạt được", "Heading 2")
    insert_p_before(ref_anchor, "Hoàn thiện trọn vẹn 5 nhóm chức năng cốt lõi của sàn thương mại điện tử: Sản phẩm, Tìm kiếm, Giỏ hàng, Đặt hàng và Liên hệ (/contact).", "Normal", bullet=True)
    insert_p_before(ref_anchor, "Xây dựng thành công Backend ASP.NET Core .NET 10 kết nối SQL Server qua EF Core Code First với phân quyền RBAC, Idempotency-Key, tự động hoàn tồn sau 30 phút và quản lý đa kho.", "Normal", bullet=True)
    insert_p_before(ref_anchor, "Tích hợp trải nghiệm AI-Native khác biệt: Trợ lý mua sắm AI đối chiếu dữ liệu thật từ DB và tính năng Thử áo 3D AR trực tiếp qua camera bằng MediaPipe + model-viewer.", "Normal", bullet=True)
    insert_p_before(ref_anchor, "Xây dựng giao diện React 19 hiện đại, Responsive, hỗ trợ Light/Dark Mode và bảng điều khiển quản trị Admin.", "Normal", bullet=True)

    insert_p_before(ref_anchor, "1.2. Ưu điểm và nhược điểm", "Heading 2")
    insert_p_before(ref_anchor, "Kiến trúc tách biệt rõ ràng, type-safe ở cả Backend (C# .NET 10) và Frontend (TypeScript); kiểm soát chặt chẽ toàn vẹn tồn kho và chống ảo giác giá AI; giao diện trực quan, tính năng thử áo 3D AR sáng tạo.", "Normal", "Ưu điểm: ", bullet=True)
    insert_p_before(ref_anchor, "Cổng thanh toán trực tuyến thật (VNPay/MoMo/VietQR) và tìm kiếm ngữ nghĩa bằng Vector Database mới ở mức thiết kế mở rộng; tính năng thử áo 3D AR phụ thuộc vào ánh sáng và hiệu năng GPU thiết bị.", "Normal", "Nhược điểm: ", bullet=True)

    insert_p_before(ref_anchor, "1.3. Hướng phát triển", "Heading 2")
    insert_p_before(ref_anchor, "Tích hợp hoàn chỉnh cổng thanh toán trực tuyến (VNPay / VietQR) với cơ chế xác minh chữ ký Webhook và đối soát tự động.", "Normal", bullet=True)
    insert_p_before(ref_anchor, "Mở rộng tìm kiếm ngữ nghĩa (Semantic Hybrid Search) kết hợp Vector Database và lịch sử hội thoại đa lượt.", "Normal", bullet=True)
    insert_p_before(ref_anchor, "Hoàn thiện giao thức Agentic Commerce Protocol (ACP) cho phép tác tử AI bên ngoài tương tác mua sắm an toàn dưới sự ủy quyền và kiểm toán của người dùng.", "Normal", bullet=True)

    os.makedirs(os.path.dirname(OUT_DOCX), exist_ok=True)
    try:
        doc.save(OUT_DOCX)
        print(f"SUCCESS: Saved {OUT_DOCX} ({os.path.getsize(OUT_DOCX):,} bytes)")
    except PermissionError:
        alt = OUT_DOCX.replace(".docx", "_ChuanKhung.docx")
        doc.save(alt)
        print(f"LOCKED: {OUT_DOCX} is open in Word. Saved instead to {alt} ({os.path.getsize(alt):,} bytes)")

    os.makedirs(os.path.dirname(OUT_DOCX_MIRROR), exist_ok=True)
    doc.save(OUT_DOCX_MIRROR)
    print(f"SUCCESS: Mirrored {OUT_DOCX_MIRROR} ({os.path.getsize(OUT_DOCX_MIRROR):,} bytes)")


if __name__ == "__main__":
    build()
