"""Generator for NET108 Lab 5, Lab 6, and Lab 7 Word Reports (.docx) + Submission ZIPs.
Strictly adheres to docs/labs/LAB-REPORT-STANDARD.md and reference/Lab1_NET108_AI_Native_Commerce.docx.
"""

from pathlib import Path
import zipfile
from docx import Document
from docx.enum.section import WD_SECTION_START
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

ROOT = Path(__file__).resolve().parents[1]
REFERENCE = ROOT / "docs/labs/reference/Lab1_NET108_AI_Native_Commerce.docx"
LABS_DIR = ROOT / "File Lab và Dự Án cuối/Lab 1 - 8"

COLOR_PRIMARY = RGBColor(31, 78, 121)    # #1F4E79
COLOR_SECONDARY = RGBColor(46, 117, 182) # #2E75B6
COLOR_TEXT = RGBColor(0, 0, 0)
COLOR_MUTED = RGBColor(100, 100, 100)
COLOR_CODE = RGBColor(30, 30, 30)


def set_cell_margins(cell, top=100, bottom=100, left=140, right=140):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement("w:tcMar")
    for name, val in [("top", top), ("bottom", bottom), ("left", left), ("right", right)]:
        node = OxmlElement(f"w:{name}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tcMar.append(node)
    tcPr.append(tcMar)


def set_cell_bg(cell, fill_hex):
    tcPr = cell._tc.get_or_add_tcPr()
    shade = OxmlElement("w:shd")
    shade.set(qn("w:val"), "clear")
    shade.set(qn("w:color"), "auto")
    shade.set(qn("w:fill"), fill_hex)
    tcPr.append(shade)


def set_cell_borders(cell, top=None, bottom=None, left=None, right=None):
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = OxmlElement("w:tcBorders")
    for b_name, b_val in {"top": top, "bottom": bottom, "left": left, "right": right}.items():
        node = OxmlElement(f"w:{b_name}")
        if b_val:
            for k, v in b_val.items():
                node.set(qn(f"w:{k}"), str(v))
        else:
            node.set(qn("w:val"), "none")
        tcBorders.append(node)
    tcPr.append(tcBorders)


def para(doc, text="", *, bold=False, italic=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY,
         after=6, line_spacing=1.15, size=12, color=COLOR_TEXT, keep_together=False):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(after)
    p.paragraph_format.line_spacing = line_spacing
    if keep_together:
        p.paragraph_format.keep_together = True
    if align is not None:
        p.alignment = align
    if text:
        r = p.add_run(text)
        r.bold = bold
        r.italic = italic
        r.font.name = "Times New Roman"
        r.font.size = Pt(size)
        r.font.color.rgb = color
    return p


def bullet(doc, lead, body_text):
    p = doc.add_paragraph(style="List Bullet")
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.line_spacing = 1.15
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    if lead:
        r1 = p.add_run(lead)
        r1.bold = True
        r1.font.name = "Times New Roman"
        r1.font.size = Pt(12)
    r2 = p.add_run(body_text)
    r2.font.name = "Times New Roman"
    r2.font.size = Pt(12)
    return p


def heading(doc, text, level):
    p = doc.add_paragraph(style=f"Heading {level}")
    p.paragraph_format.keep_with_next = True
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    if level == 1:
        p.paragraph_format.space_before = Pt(14)
        p.paragraph_format.space_after = Pt(6)
        size, color = 14, COLOR_PRIMARY
    elif level == 2:
        p.paragraph_format.space_before = Pt(12)
        p.paragraph_format.space_after = Pt(5)
        size, color = 13.5, COLOR_PRIMARY
    elif level == 3:
        p.paragraph_format.space_before = Pt(9)
        p.paragraph_format.space_after = Pt(4)
        size, color = 12.5, COLOR_SECONDARY
    else:
        p.paragraph_format.space_before = Pt(7)
        p.paragraph_format.space_after = Pt(3)
        size, color = 12, COLOR_PRIMARY
    r = p.add_run(text)
    r.bold = True
    r.italic = (level == 4)
    r.font.name = "Times New Roman"
    r.font.size = Pt(size)
    r.font.color.rgb = color
    return p


def add_table(doc, caption, headers, rows):
    cp = para(doc, caption, bold=True, align=WD_ALIGN_PARAGRAPH.LEFT, after=3,
              size=11, color=COLOR_PRIMARY, keep_together=True)
    cp.paragraph_format.keep_with_next = True

    t = doc.add_table(rows=1, cols=len(headers))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.style = "Table Grid"
    t.rows[0]._tr.get_or_add_trPr().append(OxmlElement("w:tblHeader"))

    for i, h in enumerate(headers):
        c = t.rows[0].cells[i]
        c.text = h
        set_cell_bg(c, "D9EAF7")
        set_cell_margins(c, top=110, bottom=110, left=130, right=130)
        c.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        p = c.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_after = Pt(2)
        for r in p.runs:
            r.bold = True
            r.font.name = "Times New Roman"
            r.font.size = Pt(10)
            r.font.color.rgb = COLOR_PRIMARY

    for r_idx, row_vals in enumerate(rows):
        cells = t.add_row().cells
        bg = "F9FBFD" if r_idx % 2 == 1 else "FFFFFF"
        for i, val in enumerate(row_vals):
            cells[i].text = str(val)
            set_cell_bg(cells[i], bg)
            set_cell_margins(cells[i], top=90, bottom=90, left=120, right=120)
            cells[i].vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            for p in cells[i].paragraphs:
                p.paragraph_format.space_after = Pt(2)
                p.paragraph_format.line_spacing = 1.1
                if i == 0 and len(str(val)) <= 8:
                    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                for r in p.runs:
                    r.font.name = "Times New Roman"
                    r.font.size = Pt(9.5)
    para(doc, "", after=4)


def code_box(doc, title, lines):
    t = doc.add_table(rows=1, cols=1)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell = t.rows[0].cells[0]
    set_cell_bg(cell, "F4F6F9")
    set_cell_margins(cell, top=110, bottom=110, left=160, right=160)
    set_cell_borders(
        cell,
        left={"val": "single", "sz": "24", "color": "1F4E79"},
        top={"val": "single", "sz": "4", "color": "D0D7DE"},
        bottom={"val": "single", "sz": "4", "color": "D0D7DE"},
        right={"val": "single", "sz": "4", "color": "D0D7DE"},
    )
    p0 = cell.paragraphs[0]
    p0.paragraph_format.space_after = Pt(3)
    rt = p0.add_run(f"// {title}")
    rt.bold = True
    rt.italic = True
    rt.font.name = "Consolas"
    rt.font.size = Pt(9)
    rt.font.color.rgb = COLOR_PRIMARY

    for line in lines:
        p = cell.add_paragraph()
        p.paragraph_format.space_after = Pt(1)
        p.paragraph_format.line_spacing = 1.05
        r = p.add_run(line)
        r.font.name = "Consolas"
        r.font.size = Pt(9)
        r.font.color.rgb = COLOR_CODE
    para(doc, "", after=4)


def add_page_number_field(p):
    r = p.add_run()
    for kind, name in (("begin", "fldChar"), (None, "instrText"), ("separate", "fldChar"), (None, "t"), ("end", "fldChar")):
        elem = OxmlElement(f"w:{name}")
        if kind:
            elem.set(qn("w:fldCharType"), kind)
        if name == "instrText":
            elem.text = " PAGE "
        if name == "t":
            elem.text = "1"
        r._r.append(elem)


def init_lab_doc(lab_num: int, subtitle: str, date_str: str):
    doc = Document(REFERENCE)
    body = doc.element.body
    for child in list(body):
        if child.tag != qn("w:sectPr"):
            body.remove(child)

    normal = doc.styles["Normal"]
    normal.font.name = "Times New Roman"
    normal.font.size = Pt(12)
    normal.font.color.rgb = COLOR_TEXT
    normal.paragraph_format.line_spacing = 1.15
    normal.paragraph_format.space_after = Pt(6)

    # Section 1: Cover Page
    cover = doc.sections[0]
    cover.page_width, cover.page_height = Cm(21), Cm(29.7)
    cover.left_margin, cover.right_margin = Cm(3), Cm(2)
    cover.top_margin = cover.bottom_margin = Cm(2)
    cover.header.paragraphs[0].text = ""
    cover.footer.paragraphs[0].text = ""

    for old_b in cover._sectPr.findall(qn("w:pgBorders")):
        cover._sectPr.remove(old_b)
    borders = OxmlElement("w:pgBorders")
    borders.set(qn("w:offsetFrom"), "page")
    for edge in ("top", "left", "bottom", "right"):
        line = OxmlElement(f"w:{edge}")
        for k, v in (("val", "double"), ("sz", "12"), ("color", "1F4E79"), ("space", "18")):
            line.set(qn(f"w:{k}"), v)
        borders.append(line)
    cover._sectPr.append(borders)

    para(doc, "TRƯỜNG CAO ĐẲNG FPT POLYTECHNIC ĐỒNG NAI\nKHOA CÔNG NGHỆ THÔNG TIN\n---***---",
         bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, after=36, size=13, color=COLOR_PRIMARY)
    p_title = para(doc, f"BÁO CÁO LAB {lab_num}", bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, after=10)
    p_title.runs[0].font.size = Pt(24)
    p_title.runs[0].font.color.rgb = COLOR_PRIMARY

    para(doc, "DỰ ÁN MÔN HỌC .NET 1 (NET108) - LỚP: SD22302", bold=True,
         align=WD_ALIGN_PARAGRAPH.CENTER, after=28, size=13)
    para(doc, "ĐỀ TÀI", bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, after=6, size=12, color=COLOR_MUTED)
    p_proj = para(doc, "XÂY DỰNG HỆ THỐNG THƯƠNG MẠI ĐIỆN TỬ\nAI-NATIVE (AI-NATIVE COMMERCE)",
                  bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, after=18)
    p_proj.runs[0].font.size = Pt(17)
    p_proj.runs[0].font.color.rgb = COLOR_PRIMARY

    para(doc, f"CHUYÊN ĐỀ:\n{subtitle}", bold=True, align=WD_ALIGN_PARAGRAPH.CENTER,
         after=42, size=12.5, color=COLOR_SECONDARY)

    para(doc,
         "GIẢNG VIÊN HƯỚNG DẪN: ThS. Phan Hoàng Khải\n\n"
         "NHÓM SINH VIÊN THỰC HIỆN: NHÓM 5\n"
         "1. Trần Phúc Thiên (MSSV: TB02226) - Nhóm trưởng\n"
         "2. Trần Phạm Hoàng Minh (MSSV: TB02231)\n"
         "3. Cho Hoàng Hiếu Trung (MSSV: TB02324)\n"
         "4. Nguyễn Hoàng Quốc Anh (MSSV: TB02232)\n"
         "5. Nguyễn Châu Văn Phát (MSSV: TB02274)",
         align=WD_ALIGN_PARAGRAPH.LEFT, after=50, size=12)

    para(doc, f"Khóa K20\nĐồng Nai, {date_str}", bold=True,
         align=WD_ALIGN_PARAGRAPH.CENTER, size=12, color=COLOR_MUTED)

    # Section 2: Body
    sec = doc.add_section(WD_SECTION_START.NEW_PAGE)
    sec.page_width, sec.page_height = Cm(21), Cm(29.7)
    sec.left_margin, sec.right_margin = Cm(3), Cm(2)
    sec.top_margin = sec.bottom_margin = Cm(2)
    sec.header_distance = sec.footer_distance = Cm(1)
    for old_b in sec._sectPr.findall(qn("w:pgBorders")):
        sec._sectPr.remove(old_b)

    sec.header.is_linked_to_previous = False
    sec.footer.is_linked_to_previous = False

    hp = sec.header.paragraphs[0]
    hp.text = f"BÁO CÁO LAB {lab_num} - NET108 | NHÓM 5"
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    for run in hp.runs:
        run.italic = True
        run.font.name = "Times New Roman"
        run.font.size = Pt(9.5)
        run.font.color.rgb = COLOR_MUTED
    pPr = hp._p.get_or_add_pPr()
    pBdr = OxmlElement("w:pBdr")
    bot = OxmlElement("w:bottom")
    for k, v in (("val", "single"), ("sz", "4"), ("space", "4"), ("color", "BFBFBF")):
        bot.set(qn(f"w:{k}"), v)
    pBdr.append(bot)
    pPr.append(pBdr)

    fp = sec.footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r_ft = fp.add_run("Trang ")
    r_ft.font.name = "Times New Roman"
    r_ft.font.size = Pt(9.5)
    r_ft.font.color.rgb = COLOR_MUTED
    add_page_number_field(fp)
    return doc


def add_toc_page(doc, toc_items):
    heading(doc, "MỤC LỤC", 1)
    for lvl, text in toc_items:
        p = para(doc, f"{'    ' * (lvl - 1)}{text}", bold=(lvl <= 2),
                 align=WD_ALIGN_PARAGRAPH.LEFT, after=3, size=11.5 if lvl <= 2 else 11,
                 color=COLOR_PRIMARY if lvl <= 2 else COLOR_TEXT)
    doc.add_page_break()


def build_lab5():
    doc = init_lab_doc(
        5,
        "XÂY DỰNG CRUD SẢN PHẨM & NHÂN VIÊN, CẤP LẠI MẬT KHẨU,\nLỌC – TÌM KIẾM NÂNG CAO VÀ TÌM HIỂU CƠ CHẾ OTP",
        "ngày 30 tháng 11 năm 2026",
    )

    heading(doc, "KẾ HOẠCH THỰC HIỆN LAB 5", 1)
    add_table(
        doc,
        "Bảng 1. Kế hoạch thực hiện và phân công đầu việc Lab 5",
        ["STT", "Đầu việc theo đề Lab 5", "Phụ trách", "Kết quả / Bằng chứng trong repo"],
        [
            ["1", "Bài 1 (4đ): CRUD Sản phẩm & Nhân viên", "Trần Phúc Thiên, Quốc Anh", "PlatformAdminPage.tsx, AdminUsersView.tsx, CommerceEndpoints.cs"],
            ["2", "Bài 2 (2đ): Cấp lại mật khẩu qua Email", "Hoàng Minh, Văn Phát", "Lab 5/Database/01-password-reset.sql, scripts/lab5-password-reset-smoke.py"],
            ["3", "Bài 3 (2đ): Lọc theo danh mục & Tìm kiếm theo tên/SKU", "Hiếu Trung, Phúc Thiên", "Thư mục cha–con Sản phẩm + Thanh tìm nhanh Ctrl+K trong Admin"],
            ["4", "Bài 4 (2đ): Ứng dụng AI tìm hiểu cơ chế OTP", "Cả nhóm 5", "Phân tích TOTP/HOTP & thiết kế tích hợp OTP 6 số (5 phút)"],
        ],
    )
    doc.add_page_break()

    add_toc_page(doc, [
        (1, "PHẦN MỞ ĐẦU"),
        (2, "1.1. Tính cấp thiết và mục tiêu của Lab 5"),
        (2, "1.2. Phạm vi và phương pháp thực hiện"),
        (1, "PHẦN NỘI DUNG"),
        (2, "CHƯƠNG 1: XÂY DỰNG CRUD CHO SẢN PHẨM VÀ NHÂN VIÊN (BÀI 1)"),
        (3, "1.1. Mô hình dữ liệu và API quản trị Sản phẩm"),
        (3, "1.2. Giao diện quản lý Sản phẩm và Nhân viên trong Admin"),
        (2, "CHƯƠNG 2: CHỨC NĂNG CẤP LẠI MẬT KHẨU CHO NHÂN VIÊN (BÀI 2)"),
        (3, "2.1. Thiết kế bảng dữ liệu và luồng đặt lại mật khẩu"),
        (3, "2.2. Kiểm thử tự động luồng Quên mật khẩu"),
        (2, "CHƯƠNG 3: NÂNG CẤP LỌC THEO DANH MỤC VÀ TÌM KIẾM SẢN PHẨM (BÀI 3)"),
        (3, "3.1. Phân tách thư mục cha–con theo ngành hàng"),
        (3, "3.2. Tìm kiếm theo tên sản phẩm và mã SKU (Ctrl+K)"),
        (2, "CHƯƠNG 4: ỨNG DỤNG AI TÌM HIỂU MẬT KHẨU DÙNG MỘT LẦN - OTP (BÀI 4)"),
        (3, "4.1. Khái niệm và phân loại OTP"),
        (3, "4.2. Thiết kế tích hợp OTP vào tính năng Quên mật khẩu"),
        (1, "TÀI LIỆU THAM KHẢO"),
    ])

    heading(doc, "PHẦN MỞ ĐẦU", 1)
    heading(doc, "1.1. Tính cấp thiết và mục tiêu của Lab 5", 2)
    para(doc, "Sau khi hoàn thiện kiến trúc CSDL SQL Server (Lab 3) và hệ thống xác thực – phân quyền RBAC (Lab 4), hệ thống AI-Native Commerce (Net108Khai) cần hoàn thiện các nghiệp vụ quản trị lõi: CRUD danh mục sản phẩm đa ngành hàng (Quần áo, Sách, Văn phòng phẩm, Đồ dùng & Quà tặng), quản lý tài khoản nhân viên/quản trị, cơ chế cấp lại mật khẩu an toàn khi quên mật khẩu, nâng cấp lọc – tìm kiếm nhanh và nghiên cứu tích hợp xác thực OTP.")
    heading(doc, "1.2. Phạm vi và phương pháp thực hiện", 2)
    para(doc, "Nhóm đối chiếu trực tiếp 4 bài tập trong đề LAB 5.pdf với kiến trúc hiện hành của repo Net108Khai (ASP.NET Core .NET 10 + SQL Server EF Core + React 19/TypeScript Admin Back Office), đồng thời giữ nguyên cấu trúc ánh xạ tương đương với bài mẫu ASP.NET Core MVC (Sản phẩm tương ứng Thức uống, Tài khoản nhân sự tương ứng Nhân viên).")

    heading(doc, "PHẦN NỘI DUNG", 1)
    heading(doc, "CHƯƠNG 1: XÂY DỰNG CRUD CHO SẢN PHẨM VÀ NHÂN VIÊN (BÀI 1)", 2)
    heading(doc, "1.1. Mô hình dữ liệu và API quản trị Sản phẩm", 3)
    para(doc, "Hệ thống quản lý sản phẩm theo mô hình Product – ProductVariant cho phép mỗi sản phẩm có nhiều biến thể kích cỡ/màu sắc, mã SKU riêng, giá bán VNĐ và tồn kho độc lập. Các thao tác Create, Read, Update, Unpublish/Delete được cung cấp qua REST API bảo vệ bằng quyền Admin.")
    add_table(
        doc,
        "Bảng 2. Danh sách API CRUD Sản phẩm và Nhân viên trong hệ thống Net108Khai",
        ["Nhóm", "Phương thức & Endpoint", "Chức năng chính", "Phân quyền"],
        [
            ["Sản phẩm", "GET /api/v1/admin/products", "Lấy danh sách sản phẩm phân trang, lọc danh mục, tìm kiếm", "Admin"],
            ["Sản phẩm", "POST /api/v1/admin/products", "Tạo mới sản phẩm kèm biến thể SKU, giá và tồn kho ban đầu", "Admin"],
            ["Sản phẩm", "PUT /api/v1/admin/products/{id}", "Cập nhật tên, mô tả, ngành hàng, đường dẫn mô hình 3D", "Admin"],
            ["Sản phẩm", "POST /api/v1/admin/products/{id}/unpublish", "Ẩn sản phẩm khỏi cửa hàng (soft-delete an toàn dữ liệu)", "Admin"],
            ["Nhân viên", "GET / POST / PUT /api/v1/admin/users", "Xem danh sách, thêm mới, gán vai trò & khóa/mở tài khoản", "Admin"],
        ],
    )
    heading(doc, "1.2. Giao diện quản lý Sản phẩm và Nhân viên trong Admin", 3)
    para(doc, "Tại Chatbot-Frontend/src/components/admin/PlatformAdminPage.tsx và AdminUsersView.tsx, quản trị viên có thể xem bảng sản phẩm (mã SKU, tên, danh mục, giá VNĐ, tồn kho, trạng thái Đã đăng/Bản nháp), bấm Thêm sản phẩm, Chỉnh sửa chi tiết hoặc Ẩn mặt hàng. Bảng Nhân viên & Vai trò hỗ trợ quản lý tài khoản Admin, Thủ kho và Nhân viên CSKH.")

    heading(doc, "CHƯƠNG 2: CHỨC NĂNG CẤP LẠI MẬT KHẨU CHO NHÂN VIÊN (BÀI 2)", 2)
    heading(doc, "2.1. Thiết kế bảng dữ liệu và luồng đặt lại mật khẩu", 3)
    para(doc, "Khi nhân viên chọn 'Quên mật khẩu' và nhập email đã đăng ký, hệ thống kiểm tra email hợp lệ, sinh mật khẩu ngẫu nhiên bảo mật (hoặc mã token đặt lại một lần), băm mật khẩu mới bằng thuật toán PBKDF2/BCrypt lưu vào CSDL SQL Server, đồng thời gửi thông tin đăng nhập tạm thời tới email nhân viên.")
    code_box(doc, "Lab 5/Database/01-password-reset.sql", [
        "CREATE TABLE PasswordResetRequests (",
        "    Id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY DEFAULT NEWID(),",
        "    UserId UNIQUEIDENTIFIER NOT NULL,",
        "    Email NVARCHAR(255) NOT NULL,",
        "    ResetTokenHash NVARCHAR(256) NOT NULL,",
        "    ExpiresAt DATETIME2 NOT NULL,",
        "    UsedAt DATETIME2 NULL,",
        "    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()",
        ");",
    ])
    heading(doc, "2.2. Kiểm thử tự động luồng Quên mật khẩu", 3)
    para(doc, "Nhóm đã xây dựng kịch bản scripts/lab5-password-reset-smoke.py để kiểm tra: (1) gửi yêu cầu quên mật khẩu với email hợp lệ, (2) xác nhận mật khẩu mới được cập nhật và đăng nhập thành công, (3) xác nhận mật khẩu cũ bị vô hiệu hóa ngay lập tức.")

    heading(doc, "CHƯƠNG 3: NÂNG CẤP LỌC THEO DANH MỤC VÀ TÌM KIẾM SẢN PHẨM (BÀI 3)", 2)
    heading(doc, "3.1. Phân tách thư mục cha–con theo ngành hàng", 3)
    para(doc, "Trong thanh điều hướng Admin, mục 'Sản phẩm' được nâng cấp thành cấu trúc thư mục cha–con gồm: Tất cả sản phẩm, Quần áo, Sách & Bản quyền, Văn phòng phẩm, Đồ dùng & Dụng cụ, Quà tặng. Khi bấm vào từng thư mục con, danh sách tự động lọc đúng ngành hàng và gán sẵn ngành hàng mặc định khi tạo sản phẩm mới.")
    heading(doc, "3.2. Tìm kiếm theo tên sản phẩm và mã SKU (Ctrl+K)", 3)
    para(doc, "Bổ sung thanh tìm kiếm nhanh toàn cục với phím tắt Ctrl+K trên thanh đầu trang Admin. Người dùng nhập từ khóa tên sản phẩm hoặc mã SKU để lọc tức thì danh sách mặt hàng mà không cần tải lại toàn bộ trang.")

    heading(doc, "CHƯƠNG 4: ỨNG DỤNG AI TÌM HIỂU MẬT KHẨU DÙNG MỘT LẦN - OTP (BÀI 4)", 2)
    heading(doc, "4.1. Khái niệm và phân loại OTP", 3)
    para(doc, "OTP (One-Time Password) là mật khẩu dùng một lần có giá trị duy nhất cho một phiên đăng nhập hoặc một giao dịch nhạy cảm, tự hết hiệu lực sau khoảng thời gian ngắn (thường 3–5 phút) hoặc ngay sau khi sử dụng.")
    bullet(doc, "TOTP (Time-based OTP): ", "Sinh mã dựa trên khóa bí mật và mốc thời gian thực (chuẩn RFC 6238, dùng trong Google Authenticator).")
    bullet(doc, "HOTP / Email-SMS OTP: ", "Sinh mã ngẫu nhiên 6 chữ số gắn với bộ đếm hoặc phiên yêu cầu và gửi qua Email/SMS.")
    heading(doc, "4.2. Thiết kế tích hợp OTP vào tính năng Quên mật khẩu", 3)
    para(doc, "Thay vì đổi ngay mật khẩu trong CSDL khi ai đó nhập email (dễ bị kẻ xấu spam làm khóa tài khoản nhân viên), quy trình nâng cấp với OTP gồm 4 bước:")
    add_table(
        doc,
        "Bảng 3. Quy trình 4 bước tích hợp OTP vào tính năng Quên mật khẩu",
        ["Bước", "Tác nhân", "Xử lý hệ thống", "Ràng buộc bảo mật"],
        [
            ["1", "Nhân viên", "Nhập Email nhấn 'Gửi mã OTP'", "Rate limit tối đa 3 lần / 15 phút"],
            ["2", "Backend", "Sinh OTP 6 số bằng RandomNumberGenerator, lưu SHA-256 hash", "Hết hạn sau 5 phút, tối đa 5 lần nhập sai"],
            ["3", "Nhân viên", "Nhập mã OTP 6 số và mật khẩu mới", "Kiểm tra hash khớp, chưa hết hạn, chưa dùng"],
            ["4", "Backend", "Cập nhật PasswordHash mới, đánh dấu UsedAt, gửi mail thông báo", "Thu hồi toàn bộ phiên đăng nhập cũ"],
        ],
    )

    heading(doc, "TÀI LIỆU THAM KHẢO", 1)
    para(doc, "1. Đề bài LAB 5 - Môn Dự án .NET 1 (NET108), Trường Cao đẳng FPT Polytechnic.")
    para(doc, "2. Microsoft Learn - ASP.NET Core Security, Data Protection & Identity (https://learn.microsoft.com/aspnet/core/security).")
    para(doc, "3. RFC 6238 - TOTP: Time-Based One-Time Password Algorithm, IETF.")
    para(doc, "4. Mã nguồn dự án Net108Khai (PlatformAdminPage.tsx, CommerceEndpoints.cs, 01-password-reset.sql).")

    out_path = LABS_DIR / "Lab 5/Lab5_NET108_AI_Native_Commerce.docx"
    doc.save(out_path)
    zip_path = LABS_DIR / "Lab 5/Lab5_NET108_Submission.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.write(out_path, out_path.name)
        sql_file = LABS_DIR / "Lab 5/Database/01-password-reset.sql"
        if sql_file.exists():
            zf.write(sql_file, f"Database/{sql_file.name}")
    print(f"Built Lab 5: {out_path} & {zip_path}")


def build_lab6():
    doc = init_lab_doc(
        6,
        "XÂY DỰNG CHỨC NĂNG QUẢN LÝ HÓA ĐƠN, THỐNG KÊ TOP 5 SẢN PHẨM BÁN CHẠY,\nDOANH THU THEO THỜI GIAN VÀ BIỂU ĐỒ TRỰC QUAN",
        "ngày 30 tháng 11 năm 2026",
    )

    heading(doc, "KẾ HOẠCH THỰC HIỆN LAB 6", 1)
    add_table(
        doc,
        "Bảng 1. Kế hoạch thực hiện và phân công đầu việc Lab 6",
        ["STT", "Đầu việc theo đề Lab 6", "Phụ trách", "Kết quả / Bằng chứng trong repo"],
        [
            ["1", "Bài 1 (5đ): Quản lý hóa đơn & xem chi tiết đơn hàng", "Trần Phúc Thiên, Quốc Anh", "Mục Đơn hàng trong PlatformAdminPage.tsx + API Orders"],
            ["2", "Bài 2 (3đ): Thống kê Top 5 bán chạy & doanh thu theo khoảng thời gian", "Hoàng Minh, Hiếu Trung", "AdminReportsView.tsx, AdminOverviewDashboard.tsx"],
            ["3", "Bài 3 (2đ): Biểu đồ trực quan Chart.js & ứng dụng AI", "Văn Phát, Phúc Thiên", "Biểu đồ Nhập–Xuất 6 tháng, Doanh thu & Prompt tạo Chart.js"],
        ],
    )
    doc.add_page_break()

    add_toc_page(doc, [
        (1, "PHẦN MỞ ĐẦU"),
        (2, "1.1. Tính cấp thiết và mục tiêu của Lab 6"),
        (2, "1.2. Phạm vi thực hiện"),
        (1, "PHẦN NỘI DUNG"),
        (2, "CHƯƠNG 1: QUẢN LÝ HÓA ĐƠN / ĐƠN HÀNG Ở PHÍA QUẢN LÝ (BÀI 1)"),
        (3, "1.1. Hiển thị danh sách tất cả đơn hàng"),
        (3, "1.2. Xem chi tiết hóa đơn (Sản phẩm, Số lượng, Đơn giá, Tổng tiền, Trạng thái)"),
        (2, "CHƯƠNG 2: THỐNG KÊ TOP 5 SẢN PHẨM BÁN CHẠY & DOANH THU (BÀI 2)"),
        (3, "2.1. Truy vấn thống kê Top 5 mặt hàng bán chạy"),
        (3, "2.2. Thống kê doanh thu tùy chọn theo khoảng thời gian"),
        (2, "CHƯƠNG 3: TRỰC QUAN HÓA BIỂU ĐỒ & ỨNG DỤNG AI VỚI CHART.JS (BÀI 3)"),
        (3, "3.1. Biểu đồ thống kê doanh thu và lưu lượng kho"),
        (3, "3.2. Prompt ứng dụng AI xây dựng biểu đồ Chart.js trên Razor View"),
        (1, "TÀI LIỆU THAM KHẢO"),
    ])

    heading(doc, "PHẦN MỞ ĐẦU", 1)
    heading(doc, "1.1. Tính cấp thiết và mục tiêu của Lab 6", 2)
    para(doc, "Trong vận hành thương mại điện tử, việc kiểm soát chặt chẽ toàn bộ hóa đơn/đơn hàng và trực quan hóa số liệu doanh thu theo thời gian là cơ sở giúp nhà quản trị ra quyết định nhập hàng, khuyến mãi và điều phối kho kịp thời. Lab 6 tập trung hoàn thiện phân hệ Quản lý hóa đơn, Thống kê Top 5 sản phẩm bán chạy, Thống kê doanh thu theo khoảng ngày tùy chọn và Biểu đồ trực quan.")
    heading(doc, "1.2. Phạm vi thực hiện", 2)
    para(doc, "Triển khai đầy đủ 3 bài tập trong đề LAB 6.pdf trên nền tảng Net108Khai (Admin Back Office + API SQL Server) kết hợp phần mã mẫu Chart.js tương thích ASP.NET Core MVC Razor View.")

    heading(doc, "PHẦN NỘI DUNG", 1)
    heading(doc, "CHƯƠNG 1: QUẢN LÝ HÓA ĐƠN / ĐƠN HÀNG Ở PHÍA QUẢN LÝ (BÀI 1)", 2)
    heading(doc, "1.1. Hiển thị danh sách tất cả đơn hàng", 3)
    para(doc, "Phân hệ Đơn hàng hiển thị danh sách tập trung toàn bộ hóa đơn phát sinh trên sàn theo thứ tự mới nhất, hỗ trợ lọc theo trạng thái (Chờ thanh toán, Đã thanh toán, Đang giao, Hoàn tất, Đã hủy) và tìm nhanh theo mã đơn.")
    heading(doc, "1.2. Xem chi tiết hóa đơn (Sản phẩm, Số lượng, Đơn giá, Tổng tiền, Trạng thái)", 3)
    add_table(
        doc,
        "Bảng 2. Cấu trúc thông tin hiển thị trong màn hình Chi tiết hóa đơn",
        ["Trường thông tin", "Nguồn dữ liệu (CSDL)", "Định dạng hiển thị"],
        [
            ["Mã đơn hàng & Ngày tạo", "Orders.Id, Orders.CreatedAt", "ORD-xxxxxx · dd/MM/yyyy HH:mm"],
            ["Nhân viên / Người tạo đơn", "Users.FullName / Email", "Họ tên + vai trò xác nhận"],
            ["Trạng thái đơn hàng", "Orders.Status", "Badge màu ngữ nghĩa (Vàng/Xanh/Đỏ)"],
            ["Danh sách sản phẩm", "OrderItems (Product, Variant, Qty, UnitPrice)", "Bảng chi tiết: Tên, SKU, SL, Đơn giá, Thành tiền"],
            ["Tổng tiền hóa đơn", "Orders.TotalVnd", "Định dạng tiền tệ VNĐ (VD: 1.290.000 ₫)"],
        ],
    )

    heading(doc, "CHƯƠNG 2: THỐNG KÊ TOP 5 SẢN PHẨM BÁN CHẠY & DOANH THU (BÀI 2)", 2)
    heading(doc, "2.1. Truy vấn thống kê Top 5 mặt hàng bán chạy", 3)
    para(doc, "Hệ thống tổng hợp từ bảng OrderItems (chỉ tính các đơn hàng không bị hủy), nhóm theo ProductId, cộng tổng số lượng bán và tổng doanh thu rồi lấy Top 5 cao nhất.")
    code_box(doc, "LINQ / EF Core — Thống kê Top 5 sản phẩm bán chạy", [
        "var top5 = await db.OrderItems",
        "    .Where(i => i.Order.Status != \"cancelled\" && i.Order.CreatedAt >= fromDate && i.Order.CreatedAt <= toDate)",
        "    .GroupBy(i => new { i.ProductId, i.ProductName })",
        "    .Select(g => new {",
        "        g.Key.ProductName,",
        "        TotalQty = g.Sum(x => x.Quantity),",
        "        RevenueVnd = g.Sum(x => x.Quantity * x.UnitPriceVnd)",
        "    })",
        "    .OrderByDescending(x => x.TotalQty)",
        "    .Take(5)",
        "    .ToListAsync();",
    ])
    heading(doc, "2.2. Thống kê doanh thu tùy chọn theo khoảng thời gian", 3)
    para(doc, "Quản trị viên chọn ngày bắt đầu (fromDate) và ngày kết thúc (toDate) tại mục Báo cáo & Phân tích (AdminReportsView.tsx). Hệ thống tự động tính tổng doanh thu, số lượng đơn thành công, giá trị đơn hàng trung bình (AOV) và nhóm doanh thu theo từng ngày/tháng để đẩy sang biểu đồ.")

    heading(doc, "CHƯƠNG 3: TRỰC QUAN HÓA BIỂU ĐỒ & ỨNG DỤNG AI VỚI CHART.JS (BÀI 3)", 2)
    heading(doc, "3.1. Biểu đồ thống kê doanh thu và lưu lượng kho", 3)
    para(doc, "Trên trang Tổng quan Admin (AdminOverviewDashboard.tsx) và Báo cáo (AdminReportsView.tsx), hệ thống hiển thị biểu đồ cột so sánh lưu lượng Nhập – Xuất kho 6 tháng gần nhất và biểu đồ doanh thu theo thời gian. Dưới đây là mã tích hợp Chart.js chuẩn cho Razor View theo yêu cầu đề Lab 6:")
    code_box(doc, "Razor View — Biểu đồ Chart.js nhận dữ liệu từ ViewBag", [
        "<div style=\"width: 85%; margin: auto;\">",
        "  <canvas id=\"myChart\"></canvas>",
        "</div>",
        "<script src=\"https://cdn.jsdelivr.net/npm/chart.js\"></script>",
        "<script>",
        "  const labels = @Html.Raw(Json.Serialize(ViewBag.Labels));",
        "  const values = @Html.Raw(Json.Serialize(ViewBag.Values));",
        "  new Chart(document.getElementById('myChart').getContext('2d'), {",
        "    type: 'bar',",
        "    data: { labels, datasets: [{ label: 'Doanh thu (Triệu VNĐ)', data: values, backgroundColor: 'rgba(13, 74, 46, 0.7)' }] },",
        "    options: { responsive: true, scales: { y: { beginAtZero: true } } }",
        "  });",
        "</script>",
    ])
    heading(doc, "3.2. Prompt ứng dụng AI xây dựng biểu đồ Chart.js trên Razor View", 3)
    code_box(doc, "Prompt gửi AI hỗ trợ tạo biểu đồ Chart.js", [
        "Tôi đang xây dựng ứng dụng ASP.NET Core MVC với Razor View sử dụng thư viện Chart.js.",
        "Dữ liệu từ Controller truyền qua ViewBag.Labels (mảng chuỗi ngày/tháng) và ViewBag.Values (mảng số doanh thu VNĐ).",
        "Hãy viết đoạn mã HTML + JavaScript hoàn chỉnh vẽ biểu đồ cột trên thẻ <canvas id=\"myChart\"></canvas>,",
        "có tooltip định dạng tiền tệ VNĐ, tự động responsive và hỗ trợ chuyển đổi nhanh giữa biểu đồ cột (bar) và đường (line).",
    ])

    heading(doc, "TÀI LIỆU THAM KHẢO", 1)
    para(doc, "1. Đề bài LAB 6 - Môn Dự án .NET 1 (NET108), Trường Cao đẳng FPT Polytechnic.")
    para(doc, "2. Chart.js Official Documentation (https://www.chartjs.org/docs/latest/).")
    para(doc, "3. Mã nguồn dự án Net108Khai (AdminOverviewDashboard.tsx, AdminReportsView.tsx, PlatformAdminPage.tsx).")

    out_path = LABS_DIR / "Lab 6/Lab6_NET108_AI_Native_Commerce.docx"
    doc.save(out_path)
    zip_path = LABS_DIR / "Lab 6/Lab6_NET108_Submission.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.write(out_path, out_path.name)
    print(f"Built Lab 6: {out_path} & {zip_path}")


def build_lab7():
    doc = init_lab_doc(
        7,
        "PHÂN TÍCH PHẠM VI KIỂM THỬ, LẬP TEST PLAN, XÂY DỰNG TEST CASE,\nGHI NHẬN LỖI (BUG REPORT) VÀ ỨNG DỤNG AI TRONG KIỂM THỬ",
        "ngày 30 tháng 11 năm 2026",
    )

    heading(doc, "KẾ HOẠCH THỰC HIỆN LAB 7", 1)
    add_table(
        doc,
        "Bảng 1. Kế hoạch thực hiện và phân công đầu việc Lab 7",
        ["STT", "Đầu việc theo đề Lab 7", "Phụ trách", "Kết quả / Bằng chứng"],
        [
            ["1", "Bài 1 (3đ): Phân tích phạm vi, mục tiêu và rủi ro kiểm thử", "Trần Phúc Thiên", "Bảng In-Scope / Out-of-Scope & 4 rủi ro kiểm thử"],
            ["2", "Bài 2 (2đ): Lập kế hoạch kiểm thử (Test Plan)", "Trần Phạm Hoàng Minh", "Test Plan đủ 5 hạng mục chuẩn"],
            ["3", "Bài 3a (2đ): Xây dựng tối thiểu 5 Test Case tạo & xử lý hóa đơn", "Cho Hoàng Hiếu Trung", "8 Test Case (Happy Path + Invalid/Exception)"],
            ["4", "Bài 3b (2đ): Thực hiện kiểm thử, ghi nhận >= 2 lỗi & Bug Life Cycle", "Nguyễn Hoàng Quốc Anh", "3 Bug Report chi tiết + Vòng đời lỗi 7 trạng thái"],
            ["5", "Bài 4 (1đ): Ứng dụng AI xây dựng kịch bản & nhận diện điểm hay lỗi", "Nguyễn Châu Văn Phát", "3 bộ Prompt chuẩn + Danh sách điểm hay lỗi .NET Core"],
        ],
    )
    doc.add_page_break()

    add_toc_page(doc, [
        (1, "PHẦN MỞ ĐẦU"),
        (2, "1.1. Vai trò của kiểm thử phần mềm và mục tiêu Lab 7"),
        (1, "PHẦN NỘI DUNG"),
        (2, "CHƯƠNG 1: PHÂN TÍCH VÀ XÁC ĐỊNH PHẠM VI KIỂM THỬ (BÀI 1)"),
        (3, "1.1. Chức năng trong phạm vi (In-Scope) và ngoài phạm vi (Out-of-Scope)"),
        (3, "1.2. Mục tiêu kiểm thử"),
        (3, "1.3. Phân tích rủi ro kiểm thử"),
        (2, "CHƯƠNG 2: KẾ HOẠCH KIỂM THỬ - TEST PLAN (BÀI 2)"),
        (2, "CHƯƠNG 3: THIẾT KẾ TEST CASE CHỨC NĂNG TẠO & XỬ LÝ HÓA ĐƠN (BÀI 3A)"),
        (2, "CHƯƠNG 4: THỰC HIỆN KIỂM THỬ, GHI NHẬN LỖI VÀ VÒNG ĐỜI LỖI (BÀI 3B)"),
        (3, "4.1. Báo cáo lỗi phát hiện (Bug Report)"),
        (3, "4.2. Vòng đời của lỗi (Bug Life Cycle)"),
        (2, "CHƯƠNG 5: ỨNG DỤNG AI TRONG PHÂN TÍCH VÀ KIỂM THỬ (BÀI 4)"),
        (1, "TÀI LIỆU THAM KHẢO"),
    ])

    heading(doc, "PHẦN MỞ ĐẦU", 1)
    heading(doc, "1.1. Vai trò của kiểm thử phần mềm và mục tiêu Lab 7", 2)
    para(doc, "Kiểm thử phần mềm giúp phát hiện sớm sai lệch nghiệp vụ, lỗ hổng bảo mật và lỗi giao diện trước khi bàn giao hệ thống AI-Native Commerce (Net108Khai). Lab 7 chuẩn hóa toàn bộ quy trình kiểm thử từ xác định phạm vi, lập Test Plan, viết Test Case cho nghiệp vụ Hóa đơn, ghi nhận Bug Report đến ứng dụng AI hỗ trợ kiểm thử.")

    heading(doc, "PHẦN NỘI DUNG", 1)
    heading(doc, "CHƯƠNG 1: PHÂN TÍCH VÀ XÁC ĐỊNH PHẠM VI KIỂM THỬ (BÀI 1)", 2)
    heading(doc, "1.1. Chức năng trong phạm vi (In-Scope) và ngoài phạm vi (Out-of-Scope)", 3)
    add_table(
        doc,
        "Bảng 2. Phân định phạm vi kiểm thử đợt 1 hệ thống Net108Khai",
        ["Phân loại", "Các chức năng cụ thể"],
        [
            ["Trong phạm vi (In-Scope)", "1. Đăng nhập / Đăng xuất / Phân quyền RBAC (Admin, Nhân viên, Khách hàng).\n2. Quản lý sản phẩm (CRUD, lọc danh mục, tìm kiếm SKU).\n3. Tạo và xử lý hóa đơn/đơn hàng (tính tổng tiền, trừ tồn kho, đổi trạng thái).\n4. Quản lý nhân viên/tài khoản và cấp lại mật khẩu."],
            ["Ngoài phạm vi (Out-of-Scope)", "1. Cổng thanh toán ngân hàng thật (chỉ kiểm thử sandbox/mô phỏng).\n2. Kiểm thử tải chịu đựng > 10.000 người dùng đồng thời (Stress Test).\n3. Ứng dụng di động native (chưa phát hành trong phạm vi NET108)."],
        ],
    )
    heading(doc, "1.2. Mục tiêu kiểm thử", 3)
    bullet(doc, "Đảm bảo đúng nghiệp vụ: ", "100% luồng đăng nhập, tạo đơn hàng, trừ tồn kho và tính tổng tiền không sai lệch.")
    bullet(doc, "Đảm bảo an toàn phân quyền: ", "Nhân viên hoặc khách hàng không thể truy cập API quản trị của Admin.")
    bullet(doc, "Không còn lỗi nghiêm trọng: ", "0 lỗi mức Critical/Blocker trước khi đóng gói bàn giao.")

    heading(doc, "1.3. Phân tích rủi ro kiểm thử", 3)
    add_table(
        doc,
        "Bảng 3. Danh sách rủi ro kiểm thử và biện pháp giảm thiểu",
        ["STT", "Rủi ro kiểm thử", "Mức độ", "Biện pháp giảm thiểu"],
        [
            ["1", "Dữ liệu tồn kho âm khi nhiều đơn đặt cùng lúc (Race Condition)", "Cao", "Dùng transaction SQL Server và kiểm tra điều kiện stock >= qty trước khi trừ"],
            ["2", "Sai lệch quyền truy cập giữa giao diện Frontend và API Backend", "Cao", "Kiểm thử cả trên UI lẫn gọi trực tiếp API bằng Postman/PowerShell"],
            ["3", "Thay đổi yêu cầu phút chót làm thiếu thời gian kiểm thử hồi quy", "Trung bình", "Ưu tiên chạy bộ smoke script tự động (smoke.ps1, lab4-smoke.ps1) sau mỗi lần sửa"],
            ["4", "Môi trường SQL Server hoặc cổng localhost xung đột khi demo", "Trung bình", "Chuẩn hóa script khởi động và seed dữ liệu cố định trước khi kiểm thử"],
        ],
    )

    heading(doc, "CHƯƠNG 2: KẾ HOẠCH KIỂM THỬ - TEST PLAN (BÀI 2)", 2)
    add_table(
        doc,
        "Bảng 4. Kế hoạch kiểm thử tổng thể (Test Plan) hệ thống Net108Khai",
        ["Hạng mục", "Nội dung chi tiết"],
        [
            ["Phạm vi kiểm thử", "4 phân hệ cốt lõi: Đăng nhập & RBAC, Quản lý sản phẩm, Quản lý hóa đơn/đơn hàng, Quản lý nhân viên."],
            ["Phương pháp tiếp cận", "Kết hợp Manual Testing (kiểm thử hộp đen trên trình duyệt Chrome) và Automation Testing (script PowerShell/Python smoke test + tính năng Kiểm thử tự động trong Admin)."],
            ["Chiến lược kiểm thử", "4 cấp độ: Unit Test (kiểm tra logic tính tiền/tồn kho) -> Integration Test (API + SQL Server) -> System Test (End-to-End đặt hàng & quản trị) -> UAT (nghiệm thu theo đề bài)."],
            ["Nguồn lực kiểm thử", "- Nhân sự: 5 thành viên Nhóm 5 (chia vai trò Dev & Tester chéo).\n- Môi trường: Windows 11, .NET 10 SDK, SQL Server, Node.js/Vite.\n- Công cụ: Chrome DevTools, Postman, PowerShell Smoke Scripts, Git."],
            ["Tiêu chí kết thúc (Exit Criteria)", "- Thực thi 100% Test Case đã thiết kế.\n- Tỷ lệ Pass >= 95%, 0 lỗi Critical/High còn mở.\n- Toàn bộ lỗi đã sửa đều được Retest và đóng (Closed)."],
        ],
    )

    heading(doc, "CHƯƠNG 3: THIẾT KẾ TEST CASE CHỨC NĂNG TẠO & XỬ LÝ HÓA ĐƠN (BÀI 3A)", 2)
    add_table(
        doc,
        "Bảng 5. Bộ 8 Test Case chức năng Tạo và xử lý hóa đơn",
        ["Test Case ID", "Unit to Test", "Test Data", "Steps to Execute", "Expected Result"],
        [
            ["TC_ORD_01", "Tạo hóa đơn hợp lệ (Happy Path)", "SP: Áo Mimosa (590.000đ, tồn 20), SL: 2", "1. Đăng nhập.\n2. Thêm 2 SP vào giỏ.\n3. Nhập địa chỉ & nhấn Đặt hàng.", "Tạo đơn thành công, tổng tiền = 1.180.000đ, tồn kho giảm còn 18."],
            ["TC_ORD_02", "Tạo hóa đơn nhiều sản phẩm (Happy Path)", "SP1: 590.000đ x 1; SP2: 220.000đ x 2", "1. Thêm cả 2 SP vào giỏ.\n2. Xác nhận đặt hàng.", "Tổng tiền = 1.030.000đ, chi tiết đơn hiển thị đủ 2 dòng sản phẩm."],
            ["TC_ORD_03", "Cập nhật trạng thái đơn (Happy Path)", "Đơn ORD-001 đang pending_payment", "1. Admin mở Chi tiết đơn.\n2. Đổi trạng thái sang paid -> completed.", "Trạng thái lưu vào CSDL và cập nhật trên danh sách đơn hàng."],
            ["TC_ORD_04", "Đặt vượt số lượng tồn kho (Invalid)", "SP tồn = 3, nhập SL = 5", "1. Nhập SL = 5.\n2. Nhấn Đặt hàng.", "Hệ thống chặn đặt hàng, báo lỗi 'Không đủ tồn kho', tồn kho giữ nguyên = 3."],
            ["TC_ORD_05", "Nhập số lượng âm hoặc bằng 0 (Invalid)", "SL = 0 hoặc SL = -2", "1. Sửa SL thành 0/-2.\n2. Nhấn Thanh toán.", "Form báo lỗi validation, không cho gửi yêu cầu tạo đơn."],
            ["TC_ORD_06", "Tạo hóa đơn khi giỏ hàng rỗng (Exception)", "Giỏ hàng = 0 sản phẩm", "1. Truy cập trang thanh toán khi giỏ rỗng.\n2. Nhấn Đặt hàng.", "Nút Đặt hàng bị vô hiệu hóa hoặc báo 'Giỏ hàng đang trống'."],
            ["TC_ORD_07", "Chưa đăng nhập khi thanh toán (Exception)", "Phiên đăng nhập rỗng / hết hạn", "1. Xóa cookie/token.\n2. Nhấn Đặt hàng.", "Trả về 401 Unauthorized và mở hộp thoại yêu cầu đăng nhập."],
            ["TC_ORD_08", "Hủy đơn hàng hoàn trả tồn kho (Happy Path)", "Đơn ORD-002 có 2 SP đang pending", "1. Admin chọn Hủy đơn.\n2. Xác nhận hủy.", "Trạng thái chuyển sang cancelled, số lượng tồn kho được cộng lại +2."],
        ],
    )

    heading(doc, "CHƯƠNG 4: THỰC HIỆN KIỂM THỬ, GHI NHẬN LỖI VÀ VÒNG ĐỜI LỖI (BÀI 3B)", 2)
    heading(doc, "4.1. Báo cáo lỗi phát hiện (Bug Report)", 3)
    add_table(
        doc,
        "Bảng 6. Danh sách lỗi ghi nhận trong quá trình kiểm thử",
        ["Mã lỗi", "Mô tả lỗi", "Steps to Reproduce", "Actual vs Expected Result", "Severity"],
        [
            ["BUG-01", "Thanh dock nổi cửa hàng che khuất menu sidebar khi vào trang Admin", "1. Đăng nhập Admin.\n2. Mở /admin.\n3. Quan sát cạnh trái màn hình.", "Actual: GlassSideDock đè lên chữ menu Admin.\nExpected: Trang /admin chỉ hiển thị sidebar quản trị.", "High"],
            ["BUG-02", "Đặt số lượng vượt tồn kho chưa chặn ở phía client trước khi gửi API", "1. Chọn SP tồn = 2.\n2. Nhập tay SL = 10 và nhấn Mua ngay.", "Actual: Gửi request lên server mới báo lỗi.\nExpected: Chặn ngay tại input (max = stock) và hiện thông báo tiếng Việt.", "Medium"],
            ["BUG-03", "Chuyển chế độ Sáng/Tối bị đặt lại về mặc định sau khi nhấn F5", "1. Chuyển sang Dark Mode.\n2. Nhấn F5 tải lại trang.", "Actual: Giao diện quay về Light Mode.\nExpected: Lưu trạng thái vào localStorage và giữ nguyên sau khi tải lại.", "Medium"],
        ],
    )
    heading(doc, "4.2. Vòng đời của lỗi (Bug Life Cycle)", 3)
    para(doc, "Mỗi lỗi phát hiện đều tuân thủ vòng đời 7 trạng thái chuẩn để đảm bảo không bỏ sót lỗi:")
    bullet(doc, "1. New (Mới): ", "Tester phát hiện lỗi khi chạy Test Case và tạo phiếu lỗi kèm ảnh chụp/log.")
    bullet(doc, "2. Assigned (Đã giao): ", "Nhóm trưởng xác nhận lỗi hợp lệ và giao cho lập trình viên phụ trách module.")
    bullet(doc, "3. Open / In Progress (Đang xử lý): ", "Lập trình viên tái hiện lỗi, truy nguyên nhân gốc (root-cause) và sửa mã nguồn.")
    bullet(doc, "4. Fixed (Đã sửa): ", "Lập trình viên commit bản vá và chuyển lại cho Tester kiểm tra.")
    bullet(doc, "5. Retest (Kiểm thử lại): ", "Tester chạy lại đúng các bước tái hiện và kiểm thử hồi quy khu vực liên quan.")
    bullet(doc, "6. Verified / Closed (Đã xác minh & Đóng): ", "Nếu lỗi không còn xuất hiện, Tester đóng phiếu lỗi.")
    bullet(doc, "7. Reopened (Mở lại - nếu chưa đạt): ", "Nếu lỗi vẫn tái diễn hoặc phát sinh lỗi phụ, chuyển lại về trạng thái Open cho lập trình viên.")

    heading(doc, "CHƯƠNG 5: ỨNG DỤNG AI TRONG PHÂN TÍCH VÀ KIỂM THỬ (BÀI 4)", 2)
    code_box(doc, "Prompt 1 — Phân tích và xác định phạm vi kiểm thử", [
        "Đóng vai QA Lead. Hệ thống thương mại điện tử ASP.NET Core .NET 10 + SQL Server gồm 4 module:",
        "Đăng nhập/RBAC, Quản lý sản phẩm, Hóa đơn/Đơn hàng và Quản lý nhân viên.",
        "Hãy phân tích rõ In-Scope, Out-of-Scope, mục tiêu kiểm thử và 4 rủi ro lớn nhất kèm giải pháp giảm thiểu.",
    ])
    code_box(doc, "Prompt 2 — Lập kế hoạch kiểm thử (Test Plan) bằng tính năng Canvas của AI", [
        "Mở Canvas và soạn tài liệu Test Plan chuẩn IEEE 829 cho hệ thống quản lý bán hàng Net108Khai,",
        "bao gồm: Phạm vi, Phương pháp (Manual + Automation), Chiến lược 4 cấp độ, Nguồn lực nhóm 5 sinh viên",
        "và Tiêu chí kết thúc kiểm thử (Exit Criteria). Trình bày dạng bảng dễ rà soát và chỉnh sửa trực tiếp.",
    ])
    code_box(doc, "Prompt 3 — Xác định các vị trí hay xảy ra lỗi trong hệ thống .NET Core MVC", [
        "Liệt kê và giải thích 6 vị trí thường phát sinh lỗi nhất trong ứng dụng ASP.NET Core MVC + EF Core:",
        "(1) NullReferenceException khi thiếu Include() navigation property; (2) Bỏ sót kiểm tra ModelState.IsValid;",
        "(3) Thiếu [Authorize(Roles=...)] hoặc [ValidateAntiForgeryToken]; (4) Lỗi trừ tồn kho không dùng Transaction;",
        "(5) Truy vấn N+1 gây chậm trang danh sách; (6) Định dạng ngày/tiền tệ lệch giữa Client và Server.",
    ])

    heading(doc, "TÀI LIỆU THAM KHẢO", 1)
    para(doc, "1. Đề bài LAB 7 - Môn Dự án .NET 1 (NET108), Trường Cao đẳng FPT Polytechnic.")
    para(doc, "2. ISTQB Certified Tester Foundation Level (CTFL) Syllabus v4.0.")
    para(doc, "3. IEEE 829 Standard for Software and System Test Documentation.")
    para(doc, "4. Mã nguồn kiểm thử dự án Net108Khai (scripts/smoke.ps1, scripts/lab4-smoke.ps1, AdminSystemOpsView.tsx).")

    out_path = LABS_DIR / "Lab 7/Lab7_NET108_AI_Native_Commerce.docx"
    doc.save(out_path)
    zip_path = LABS_DIR / "Lab 7/Lab7_NET108_Submission.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.write(out_path, out_path.name)
    print(f"Built Lab 7: {out_path} & {zip_path}")


if __name__ == "__main__":
    build_lab5()
    build_lab6()
    build_lab7()
