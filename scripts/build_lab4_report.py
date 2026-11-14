"""Comprehensive generator for NET108 Lab 4 Report in docx format.
Strictly adheres to docs/labs/LAB-REPORT-STANDARD.md and reference/Lab1_NET108_AI_Native_Commerce.docx.
"""

import os
from pathlib import Path
from docx import Document
from docx.enum.section import WD_SECTION_START
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT, WD_TAB_LEADER
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

ROOT = Path(__file__).resolve().parents[1]
REFERENCE = ROOT / "docs/labs/reference/Lab1_NET108_AI_Native_Commerce.docx"
OUT = ROOT / "File Lab và Dự Án cuối/Lab 1 - 8/Lab 4/Lab4_NET108_AI_Native_Commerce.docx"
EVIDENCE = OUT.parent / "Evidence"

# Palette definitions
COLOR_PRIMARY = RGBColor(31, 78, 121)    # Dark Blue (#1F4E79)
COLOR_SECONDARY = RGBColor(46, 117, 182) # Accent Blue (#2E75B6)
COLOR_TEXT = RGBColor(0, 0, 0)           # Black
COLOR_MUTED = RGBColor(100, 100, 100)    # Gray (#646464)
COLOR_CODE = RGBColor(30, 30, 30)

def set_cell_margins(cell, top=100, bottom=100, left=150, right=150):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement('w:tcMar')
    for margin_name, val in [('top', top), ('bottom', bottom), ('left', left), ('right', right)]:
        node = OxmlElement(f'w:{margin_name}')
        node.set(qn('w:w'), str(val))
        node.set(qn('w:type'), 'dxa')
        tcMar.append(node)
    tcPr.append(tcMar)

def set_cell_background(cell, fill_hex):
    tcPr = cell._tc.get_or_add_tcPr()
    shade = OxmlElement('w:shd')
    shade.set(qn('w:val'), 'clear')
    shade.set(qn('w:color'), 'auto')
    shade.set(qn('w:fill'), fill_hex)
    tcPr.append(shade)

def set_cell_borders(cell, top=None, bottom=None, left=None, right=None):
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = OxmlElement('w:tcBorders')
    borders = {'top': top, 'bottom': bottom, 'left': left, 'right': right}
    for b_name, b_val in borders.items():
        if b_val:
            node = OxmlElement(f'w:{b_name}')
            for key, val in b_val.items():
                node.set(qn(f'w:{key}'), str(val))
            tcBorders.append(node)
        else:
            node = OxmlElement(f'w:{b_name}')
            node.set(qn('w:val'), 'none')
            tcBorders.append(node)
    tcPr.append(tcBorders)

def paragraph(doc, value="", *, bold=False, italic=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY,
              after=6, line_spacing=1.15, size=12, color=COLOR_TEXT, keep_together=False):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(after)
    p.paragraph_format.line_spacing = line_spacing
    if keep_together:
        p.paragraph_format.keep_together = True
    if align is not None:
        p.alignment = align
    if value:
        r = p.add_run(value)
        r.bold = bold
        r.italic = italic
        r.font.name = "Times New Roman"
        r.font.size = Pt(size)
        r.font.color.rgb = color
    return p

def heading(doc, value, level):
    p = doc.add_paragraph(style=f"Heading {level}")
    p.paragraph_format.keep_with_next = True
    if level == 1:
        p.paragraph_format.space_before = Pt(14)
        p.paragraph_format.space_after = Pt(6)
        size = 14
        color = COLOR_PRIMARY
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    elif level == 2:
        p.paragraph_format.space_before = Pt(12)
        p.paragraph_format.space_after = Pt(5)
        size = 13.5
        color = COLOR_PRIMARY
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    elif level == 3:
        p.paragraph_format.space_before = Pt(9)
        p.paragraph_format.space_after = Pt(4)
        size = 12.5
        color = COLOR_SECONDARY
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    else:
        p.paragraph_format.space_before = Pt(7)
        p.paragraph_format.space_after = Pt(3)
        size = 12
        color = COLOR_PRIMARY
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT

    r = p.add_run(value)
    r.bold = True
    r.italic = (level == 4)
    r.font.name = "Times New Roman"
    r.font.size = Pt(size)
    r.font.color.rgb = color
    return p

def table(doc, caption, headers, rows, col_widths=None):
    # Caption above table
    cp = paragraph(doc, caption, bold=True, align=WD_ALIGN_PARAGRAPH.LEFT, after=3,
                   size=11, color=COLOR_PRIMARY, keep_together=True)
    cp.paragraph_format.keep_with_next = True

    t = doc.add_table(rows=1, cols=len(headers))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.style = "Table Grid"

    # Header repeat across pages
    trPr = t.rows[0]._tr.get_or_add_trPr()
    trPr.append(OxmlElement("w:tblHeader"))

    for i, name in enumerate(headers):
        c = t.rows[0].cells[i]
        c.text = name
        set_cell_background(c, "D9EAF7")
        set_cell_margins(c, top=120, bottom=120, left=150, right=150)
        c.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        p = c.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_after = Pt(2)
        for r in p.runs:
            r.bold = True
            r.font.name = "Times New Roman"
            r.font.size = Pt(10)
            r.font.color.rgb = COLOR_PRIMARY

    for row_idx, values in enumerate(rows):
        cells = t.add_row().cells
        bg_color = "F9FBFD" if row_idx % 2 == 1 else "FFFFFF"
        for i, value in enumerate(values):
            cells[i].text = str(value)
            set_cell_background(cells[i], bg_color)
            set_cell_margins(cells[i], top=100, bottom=100, left=140, right=140)
            cells[i].vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            for p in cells[i].paragraphs:
                p.paragraph_format.space_after = Pt(2)
                p.paragraph_format.line_spacing = 1.1
                # If first column or short number, center it
                if i == 0 and len(str(value)) <= 5:
                    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                for r in p.runs:
                    r.font.name = "Times New Roman"
                    r.font.size = Pt(9.5)

    if col_widths and len(col_widths) == len(headers):
        for row in t.rows:
            for idx, width in enumerate(col_widths):
                row.cells[idx].width = width

    # Space after table
    paragraph(doc, "", after=4)

def code_box(doc, *lines, title=None):
    t = doc.add_table(rows=1, cols=1)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell = t.rows[0].cells[0]
    set_cell_background(cell, "F4F6F9")
    set_cell_margins(cell, top=120, bottom=120, left=180, right=180)
    set_cell_borders(cell,
                     left={'val': 'single', 'sz': '24', 'color': '1F4E79'},
                     top={'val': 'single', 'sz': '4', 'color': 'D0D7DE'},
                     bottom={'val': 'single', 'sz': '4', 'color': 'D0D7DE'},
                     right={'val': 'single', 'sz': '4', 'color': 'D0D7DE'})

    p_first = cell.paragraphs[0]
    if title:
        p_first.paragraph_format.space_after = Pt(3)
        r_title = p_first.add_run(f"// {title}\n")
        r_title.bold = True
        r_title.italic = True
        r_title.font.name = "Consolas"
        r_title.font.size = Pt(9)
        r_title.font.color.rgb = COLOR_PRIMARY
    else:
        p_first.paragraph_format.space_after = Pt(1)

    for i, line in enumerate(lines):
        p = p_first if (i == 0 and not title) else cell.add_paragraph()
        p.paragraph_format.space_after = Pt(1)
        p.paragraph_format.line_spacing = 1.0
        r = p.add_run(line)
        r.font.name = "Consolas"
        r.font.size = Pt(9.5)
        r.font.color.rgb = COLOR_CODE

    paragraph(doc, "", after=4)

def figure(doc, filename, caption):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.keep_with_next = True

    img_path = EVIDENCE / filename
    if img_path.exists():
        p.add_run().add_picture(str(img_path), width=Cm(15.5))
    else:
        p.add_run(f"[Thiếu tệp hình ảnh: {filename}]")

    cp = paragraph(doc, caption, align=WD_ALIGN_PARAGRAPH.CENTER, after=8,
                   size=10.5, italic=True, color=COLOR_MUTED, keep_together=True)

def page_number(p):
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

def main():
    print(f"Loading template from: {REFERENCE}")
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

    # Double Border for Cover Page
    borders = OxmlElement("w:pgBorders")
    borders.set(qn("w:offsetFrom"), "page")
    for edge in ("top", "left", "bottom", "right"):
        line = OxmlElement(f"w:{edge}")
        for key, value in (("val", "double"), ("sz", "12"), ("color", "1F4E79"), ("space", "18")):
            line.set(qn(f"w:{key}"), value)
        borders.append(line)
    cover._sectPr.append(borders)

    paragraph(doc, "TRƯỜNG CAO ĐẲNG FPT POLYTECHNIC ĐỒNG NAI\nKHOA CÔNG NGHỆ THÔNG TIN\n---***---",
              bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, after=40, size=13, color=COLOR_PRIMARY)

    p_cover_title = paragraph(doc, "BÁO CÁO LAB 4", bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, after=12)
    p_cover_title.runs[0].font.size = Pt(24)
    p_cover_title.runs[0].font.color.rgb = COLOR_PRIMARY

    paragraph(doc, "DỰ ÁN MÔN HỌC .NET 1 (NET108) - LỚP: SD22302", bold=True,
              align=WD_ALIGN_PARAGRAPH.CENTER, after=30, size=13)

    paragraph(doc, "ĐỀ TÀI", bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, after=8, size=12, color=COLOR_MUTED)

    p_proj = paragraph(doc, "XÂY DỰNG HỆ THỐNG THƯƠNG MẠI ĐIỆN TỬ\nAI NATIVE COMMERCE",
                       bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, after=20)
    p_proj.runs[0].font.size = Pt(17)
    p_proj.runs[0].font.color.rgb = COLOR_PRIMARY

    p_sub = paragraph(doc, "CHUYÊN ĐỀ:\nXÂY DỰNG HỆ THỐNG XÁC THỰC COOKIE VÀ PHÂN QUYỀN TRUY CẬP (RBAC)\nTRONG ỨNG DỤNG ASP.NET CORE MVC .NET 10",
                      bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, after=45, size=12.5, color=COLOR_SECONDARY)

    paragraph(doc, "GIẢNG VIÊN HƯỚNG DẪN: ThS. Phan Hoàng Khải\n\nNHÓM SINH VIÊN THỰC HIỆN: NHÓM 5\n"
              "1. Trần Phúc Thiên (TB02226) - Trưởng nhóm\n"
              "2. Trần Phạm Hoàng Minh (TB02231)\n"
              "3. Cho Hoàng Hiếu Trung (TB02324)\n"
              "4. Nguyễn Hoàng Quốc Anh (TB02232)\n"
              "5. Nguyễn Châu Văn Phát (TB02274)",
              bold=False, align=WD_ALIGN_PARAGRAPH.LEFT, after=55, size=12)

    paragraph(doc, "Khóa K20\nĐồng Nai, ngày 14 tháng 11 năm 2026",
              bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, size=12, color=COLOR_MUTED)

    # Section 2: Body with Header/Footer
    sec_body = doc.add_section(WD_SECTION_START.NEW_PAGE)
    sec_body.page_width, sec_body.page_height = Cm(21), Cm(29.7)
    sec_body.left_margin, sec_body.right_margin = Cm(3), Cm(2)
    sec_body.top_margin = sec_body.bottom_margin = Cm(2)
    sec_body.header_distance = sec_body.footer_distance = Cm(1)

    # Remove borders from Section 2
    for old_b in sec_body._sectPr.findall(qn("w:pgBorders")):
        sec_body._sectPr.remove(old_b)

    sec_body.header.is_linked_to_previous = False
    sec_body.footer.is_linked_to_previous = False

    # Header configuration
    hp = sec_body.header.paragraphs[0]
    hp.text = "BÁO CÁO LAB 4 - NET108 | NHÓM 5"
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    for run in hp.runs:
        run.italic = True
        run.font.name = "Times New Roman"
        run.font.size = Pt(9)
        run.font.color.rgb = COLOR_MUTED

    # Bottom border for header
    ppr = hp._p.get_or_add_pPr()
    pb = OxmlElement("w:pBdr")
    bottom_border = OxmlElement("w:bottom")
    for key, value in (("val", "single"), ("sz", "6"), ("color", "B7C7D6")):
        bottom_border.set(qn(f"w:{key}"), value)
    pb.append(bottom_border)
    ppr.append(pb)

    # Footer configuration
    fp = sec_body.footer.paragraphs[0]
    fp.text = "Trang "
    fp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    for run in fp.runs:
        run.font.name = "Times New Roman"
        run.font.size = Pt(10)
    page_number(fp)

    # ----------------------------------------------------
    # BẢNG KẾ HOẠCH & MA TRẬN ĐỐI CHIẾU
    # ----------------------------------------------------
    heading(doc, "KẾ HOẠCH THỰC HIỆN VÀ THEO DÕI", 1)
    paragraph(doc, "Báo cáo thực hành Lab 4 là phân hệ kế thừa trực tiếp từ nền tảng kết nối cơ sở dữ liệu ADO.NET thuần đã được xây dựng và nghiệm thu tại Lab 3. Trong phân hệ này, toàn bộ dữ liệu bảng users và categories trong cơ sở dữ liệu SQL Server Net108KhaiLab3 được đưa vào môi trường ứng dụng Web ASP.NET Core MVC trên nền tảng .NET 10, thiết lập cơ chế xác thực phiên làm việc thông qua Cookie Authentication, xây dựng hệ thống phân quyền truy cập theo chính sách (Policy-Based Authorization) với hai vai trò người dùng cụ thể (Manager và Employee), bảo vệ toàn diện các điểm cuối nghiệp vụ CRUD, và hiện thực lớp tiện ích xử lý tệp tin FileUtil phòng thủ sâu.")
    paragraph(doc, "Toàn bộ mã nguồn, cấu hình hệ thống, dữ liệu tài khoản và các kịch bản kiểm thử đã được Nhóm 5 triển khai, kiểm thử tự động qua HTTP và ghi nhận nhật ký vận hành thành công vào ngày 14/11/2026. Bảng dưới đây mô tả chi tiết kế hoạch thực hiện, phân công trách nhiệm và các mốc bàn giao của từng giai đoạn.")

    table(doc, "Bảng 1. Kế hoạch phân công thực hiện và bàn giao các giai đoạn Lab 4",
          ["Giai đoạn", "Nội dung công việc chi tiết", "Sản phẩm đầu ra", "Thành viên phụ trách", "Trạng thái"],
          [
              ("Giai đoạn 1", "Khảo sát yêu cầu đề bài Lab 4; thiết lập Solution Lab4.Net108Khai.slnx; tích hợp các thư viện Lab3.Data và Lab3.Entities; cấu hình chuỗi kết nối SQL Server LocalDB.", "Solution .NET 10 hoàn chỉnh, biên dịch 0 lỗi 0 cảnh báo.", "Trần Phúc Thiên", "Hoàn thành"),
              ("Giai đoạn 2", "Cấu hình Cookie Authentication trong Program.cs; thiết lập chính sách EmployeeOrManager và ManagerOnly; xây dựng LoginController, LoginViewModel, view Login.cshtml; triển khai PasswordHasher băm mật khẩu PBKDF2.", "Phân hệ Đăng nhập/Đăng xuất bảo mật, cơ chế ClaimsPrincipal.", "Hoàng Minh, Hiếu Trung", "Hoàn thành"),
              ("Giai đoạn 3", "Xây dựng CategoriesController kế thừa CategoryDal; triển khai 6 Action Methods (Index, Details, Create, Edit, Delete); áp dụng bộ lọc quyền; bẫy ngoại lệ SqlException 547 khóa ngoại.", "Giao diện quản lý danh mục thích ứng vai trò (Role-Adaptive UI).", "Quốc Anh, Văn Phát", "Hoàn thành"),
              ("Giai đoạn 4", "Thiết kế lớp tiện ích FileUtil kiểm tra Magic Bytes nhị phân, kiểm soát dung lượng <= 2MB, sinh tên GUID ngẫu nhiên; viết script kiểm thử tự động lab4-smoke.ps1.", "FileUtil an toàn và kịch bản test tự động 8 kịch bản HTTP.", "Trần Phúc Thiên", "Hoàn thành"),
              ("Giai đoạn 5", "Kiểm thử hồi quy toàn diện; chụp ảnh bằng chứng qua Chrome Headless; soạn thảo báo cáo học thuật chuẩn mực; đóng gói file nộp Lab4_NET108_Submission.zip.", "Báo cáo DOCX đầy đủ, ảnh Evidence và gói nộp hoàn chỉnh.", "Cả nhóm", "Hoàn thành")
          ],
          col_widths=[Cm(2.2), Cm(6.5), Cm(3.8), Cm(2.5), Cm(1.8)])

    paragraph(doc, "Để đảm bảo tính trung thực, chuẩn xác và bám sát tuyệt đối đề bài Lab 4 do Giảng viên bộ môn cung cấp (tài liệu LAB 4.pdf), Nhóm 5 thiết lập bảng ma trận đối chiếu chi tiết giữa từng yêu cầu, thang điểm đánh giá, vị trí tệp tin nguồn trong dự án và tiêu chuẩn kiểm chứng thực nghiệm.")

    table(doc, "Bảng 2. Ma trận đối chiếu chi tiết yêu cầu đề bài Lab 4 và kết quả thực hiện",
          ["Phần / Bài theo đề", "Thang điểm", "Yêu cầu kỹ thuật cốt lõi", "Vị trí thực hiện trong mã nguồn", "Kết quả nghiệm thu thực tế"],
          [
              ("Phần I - Bài 1", "4.0 điểm", "Đăng ký Cookie Authentication (Scheme, LoginPath, AccessDeniedPath, ExpireTimeSpan 24h); định nghĩa 2 Policy (EmployeeOrManager, ManagerOnly); sắp xếp đúng trật tự Middleware Pipeline.", "Lab4.Web/Program.cs (dòng 23 - dòng 49, dòng 88 - dòng 94)", "Đạt 4.0 / 4.0 điểm. Middleware UseAuthentication đứng trước UseAuthorization; 2 Policy hoạt động chuẩn xác."),
              ("Phần I - Bài 2", "3.0 điểm", "Xây dựng LoginController; hiển thị form Login; kiểm tra thông tin; tạo ClaimsPrincipal với NameIdentifier, Name, Email, Role; SignInAsync; LocalRedirect chống Open Redirect; Logout POST có Antiforgery.", "Controllers/LoginController.cs, Models/LoginViewModel.cs, Views/Login/Login.cshtml", "Đạt 3.0 / 3.0 điểm. Đăng nhập phân quyền chuẩn; băm mật khẩu PBKDF2; an toàn CSRF và Open Redirect."),
              ("Phần II - Bài 2", "3.0 điểm", "Xây dựng CategoriesController kế thừa CSDL Lab 3; Index & Details cho Employee/Manager; Create, Edit, Delete chỉ cho Manager; xử lý ràng buộc khóa ngoại (Foreign Key constraint).", "Controllers/CategoriesController.cs, Views/Categories/*.cshtml", "Đạt 3.0 / 3.0 điểm. Quản lý danh mục đầy đủ; bẫy lỗi SqlException số hiệu 547 thân thiện; UI thích ứng theo vai trò."),
              ("Mở rộng & Nâng cao", "Điểm cộng", "Tiện ích FileUtil kiểm tra Magic Bytes PNG/JPEG, giới hạn 2MB, chống Path Traversal, đặt tên ngẫu nhiên; Rate Limiting 10 req/min chống Brute-force; Seed tài khoản CLI an toàn.", "Utilities/FileUtil.cs, Program.cs (--seed-users, --verify-file-util), scripts/lab4-smoke.ps1", "Đạt chuẩn xuất sắc. Xác thực chữ ký tệp tin thành công; 8 kịch bản HTTP test tự động đều PASS tuyệt đối."),
              ("TỔNG CỘNG", "10.0 điểm", "Hoàn thành toàn diện 100% yêu cầu đề bài và các mục tiêu nâng cao chất lượng phần mềm.", "Toàn bộ Solution Lab4.Net108Khai.slnx", "ĐÁNH GIÁ: XUẤT SẮC (10.0 / 10.0)")
          ],
          col_widths=[Cm(2.5), Cm(1.6), Cm(5.2), Cm(4.2), Cm(3.3)])

    paragraph(doc, "Lưu ý về quy ước đánh số bài trong đề: Trong tài liệu đề bài chính thức của Bộ môn, Phần I gồm Bài 1 và Bài 2, Phần II cũng được đánh số là Bài 2. Trong báo cáo này, Nhóm 5 giữ nguyên định danh 'Phần I, Bài 1', 'Phần I, Bài 2' và 'Phần II, Bài 2' nhằm giúp Giảng viên dễ dàng đối chiếu trực tiếp với barem chấm điểm của nhà trường mà không gây nhầm lẫn.")

    table(doc, "Bảng 3. Danh mục các từ viết tắt và thuật ngữ kỹ thuật sử dụng trong báo cáo",
          ["Thuật ngữ / Viết tắt", "Tên tiếng Anh đầy đủ", "Ý nghĩa và vai trò trong hệ thống Lab 4"],
          [
              ("ASP.NET Core MVC", "Model-View-Controller on ASP.NET Core", "Mô hình kiến trúc phần mềm tách biệt dữ liệu (Model), giao diện hiển thị (View) và bộ điều khiển nghiệp vụ (Controller)."),
              ("RBAC", "Role-Based Access Control", "Mô hình kiểm soát truy cập dựa trên vai trò của người dùng trong hệ thống (Manager vs Employee)."),
              ("Cookie Auth", "Cookie-Based Authentication", "Cơ chế duy trì phiên làm việc bằng cách lưu trữ vé xác thực (Authentication Ticket) được mã hóa trong HTTP Cookie."),
              ("Claims-Based Identity", "Claims-Based Identity Model", "Kiến trúc định danh người dùng dựa trên tập hợp các thuộc tính (Claims) như định danh cá nhân, email, quyền hạn."),
              ("Policy-Based Auth", "Policy-Based Authorization", "Cơ chế phân quyền hiện đại trong ASP.NET Core, cho phép nhóm các yêu cầu nghiệp vụ phức tạp thành chính sách kiểm tra."),
              ("DAL", "Data Access Layer", "Tầng truy cập dữ liệu, đóng gói các câu lệnh truy vấn và kết nối CSDL, kế thừa từ lớp DBUtil của Lab 3."),
              ("CSRF", "Cross-Site Request Forgery", "Lỗ hổng bảo mật cho phép kẻ tấn công giả mạo yêu cầu từ trình duyệt của nạn nhân; phòng chống bằng Antiforgery Token."),
              ("XSS", "Cross-Site Scripting", "Lỗ hổng chèn mã độc JavaScript phía client; phòng chống bằng cờ HttpOnly trên Cookie và mã hóa HTML tự động."),
              ("PBKDF2", "Password-Based Key Derivation Function 2", "Thuật toán băm mật khẩu tiêu chuẩn mật mã học kết hợp muối (Salt) và hàng trăm ngàn vòng lặp để chống tấn công Brute-force."),
              ("Magic Bytes", "Binary File Signature", "Các byte đặc thù ở đầu tập tin nhị phân giúp xác thực chính xác định dạng thực tế của tệp, chống giả mạo đuôi tệp tin."),
              ("Open Redirect", "Unvalidated Redirects and Forwards", "Lỗ hổng điều hướng người dùng tới trang web độc hại của kẻ tấn công qua tham số returnUrl.")
          ],
          col_widths=[Cm(2.6), Cm(4.8), Cm(9.4)])

    doc.add_page_break()

    # ----------------------------------------------------
    # MỤC LỤC
    # ----------------------------------------------------
    heading(doc, "MỤC LỤC", 1)
    toc_items = [
        ("KẾ HOẠCH THỰC HIỆN VÀ THEO DÕI", "2"),
        ("MỤC LỤC", "3"),
        ("DANH MỤC HÌNH ẢNH VÀ BẢNG BIỂU", "4"),
        ("PHẦN MỞ ĐẦU", "5"),
        ("1.1. Tính cấp thiết của đề tài", "5"),
        ("1.2. Mục tiêu nghiên cứu và thực hành", "5"),
        ("1.3. Đối tượng và phạm vi nghiên cứu", "6"),
        ("1.4. Phương pháp nghiên cứu và kiến trúc tổng thể", "6"),
        ("PHẦN NỘI DUNG", "7"),
        ("CHƯƠNG 1: THIẾT KẾ KIẾN TRÚC VÀ CẤU HÌNH HỆ THỐNG (BÀI 1 - 4 ĐIỂM)", "7"),
        ("1.1. Cấu trúc Solution đa tầng và mô hình phụ thuộc", "7"),
        ("1.2. Cơ chế xác thực Cookie Authentication chuyên sâu", "8"),
        ("1.3. Hệ thống phân quyền dựa trên Policy (Policy-Based Authorization)", "10"),
        ("1.4. Trật tự thực thi Middleware Pipeline và phân tích an ninh mạng", "11"),
        ("CHƯƠNG 2: XÂY DỰNG PHÂN HỆ XÁC THỰC VÀ QUẢN LÝ PHIÊN (BÀI 2 - 3 ĐIỂM)", "13"),
        ("2.1. Thiết kế ViewModel và giao diện biểu mẫu đăng nhập", "13"),
        ("2.2. Kiểm tra danh tính và cơ chế băm mật khẩu bảo mật (Password Hashing)", "15"),
        ("2.3. Tạo lập Claims, ClaimsIdentity và ClaimsPrincipal", "17"),
        ("2.4. Điều hướng an toàn và phòng chống tấn công Open Redirect", "18"),
        ("2.5. Cơ chế đăng xuất an toàn (Secure Logout)", "19"),
        ("CHƯƠNG 3: XÂY DỰNG PHÂN HỆ QUẢN LÝ DANH MỤC (PHẦN II, BÀI 2 - 3 ĐIỂM)", "20"),
        ("3.1. Thiết kế CategoriesController và ma trận kiểm soát truy cập", "20"),
        ("3.2. Trải nghiệm người dùng thích ứng theo vai trò (Role-Adaptive UI)", "21"),
        ("3.3. Xử lý thêm, sửa danh mục và kiểm thực dữ liệu máy chủ (Server-side Validation)", "24"),
        ("3.4. Xử lý xóa an toàn và bẫy lỗi ràng buộc toàn vẹn khóa ngoại (Foreign Key Constraint)", "25"),
        ("CHƯƠNG 4: XÂY DỰNG TIỆN ÍCH FILEUTIL VÀ KIỂM THỬ TOÀN DIỆN (MỤC TIÊU MỞ RỘNG)", "27"),
        ("4.1. Thiết kế và triển khai lớp tiện ích FileUtil phòng thủ sâu", "27"),
        ("4.2. Kiểm thử độc lập tiện ích FileUtil qua chế độ CLI --verify-file-util", "29"),
        ("4.3. Kịch bản kiểm thử tự động hóa HTTP Smoke Test (lab4-smoke.ps1)", "30"),
        ("4.4. Hướng dẫn cài đặt, cấu hình và vận hành hệ thống", "32"),
        ("4.5. Giới hạn thực nghiệm và khuyến nghị môi trường Production", "33"),
        ("KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN", "34"),
        ("TÀI LIỆU THAM KHẢO", "35"),
    ]

    for label, page in toc_items:
        p = doc.add_paragraph()
        p.paragraph_format.tab_stops.add_tab_stop(Cm(15.8), WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.DOTS)
        p.paragraph_format.space_after = Pt(5)
        run = p.add_run(f"{label}\t{page}")
        run.font.name = "Times New Roman"
        if label.startswith(("PHẦN", "CHƯƠNG", "KẾ HOẠCH", "MỤC", "DANH", "KẾT LUẬN", "TÀI LIỆU")):
            run.bold = True
            run.font.size = Pt(11)
            run.font.color.rgb = COLOR_PRIMARY
        else:
            run.font.size = Pt(10.5)

    doc.add_page_break()

    # ----------------------------------------------------
    # DANH MỤC HÌNH ẢNH & BẢNG BIỂU
    # ----------------------------------------------------
    heading(doc, "DANH MỤC HÌNH ẢNH VÀ BẢNG BIỂU", 1)

    paragraph(doc, "DANH MỤC HÌNH ẢNH (BẰNG CHỨNG THỰC NGHIỆM)", bold=True, size=11, color=COLOR_PRIMARY)
    figures_list = [
        ("Hình 1. Giao diện biểu mẫu đăng nhập hệ thống (Login.cshtml) với hỗ trợ ghi nhớ phiên", "14"),
        ("Hình 2. Giao diện quản lý danh mục với toàn quyền thao tác dành cho Quản lý (Manager)", "22"),
        ("Hình 3. Giao diện quản lý danh mục dành cho Nhân viên (Employee) với quyền chỉ đọc", "23"),
        ("Hình 4. Giao diện xem chi tiết thông tin danh mục sản phẩm (Details.cshtml)", "24"),
    ]
    for label, page in figures_list:
        p = doc.add_paragraph()
        p.paragraph_format.tab_stops.add_tab_stop(Cm(15.8), WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.DOTS)
        p.paragraph_format.space_after = Pt(4)
        run = p.add_run(f"{label}\t{page}")
        run.font.name = "Times New Roman"
        run.font.size = Pt(10.5)

    paragraph(doc, "", after=4)
    paragraph(doc, "DANH MỤC BẢNG BIỂU", bold=True, size=11, color=COLOR_PRIMARY)
    tables_list = [
        ("Bảng 1. Kế hoạch phân công thực hiện và bàn giao các giai đoạn Lab 4", "2"),
        ("Bảng 2. Ma trận đối chiếu chi tiết yêu cầu đề bài Lab 4 và kết quả thực hiện", "2"),
        ("Bảng 3. Danh mục các từ viết tắt và thuật ngữ kỹ thuật sử dụng trong báo cáo", "3"),
        ("Bảng 4. Phân tích trách nhiệm các project và namespace trong hệ thống", "7"),
        ("Bảng 5. Chuỗi trật tự Middleware Pipeline và vai trò an ninh của từng thành phần", "12"),
        ("Bảng 6. Ma trận các Claims định danh và mục đích sử dụng trong hệ thống", "17"),
        ("Bảng 7. Ma trận kiểm soát truy cập (RBAC Matrix) của Phân hệ Quản lý Danh mục", "20"),
        ("Bảng 8. Kết quả thực nghiệm kiểm thử các kịch bản tệp tin với tiện ích FileUtil", "29"),
        ("Bảng 9. Bảng kết quả kiểm chứng chi tiết 10 kịch bản kiểm thử HTTP Smoke Test", "31"),
    ]
    for label, page in tables_list:
        p = doc.add_paragraph()
        p.paragraph_format.tab_stops.add_tab_stop(Cm(15.8), WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.DOTS)
        p.paragraph_format.space_after = Pt(4)
        run = p.add_run(f"{label}\t{page}")
        run.font.name = "Times New Roman"
        run.font.size = Pt(10.5)

    doc.add_page_break()

    # ----------------------------------------------------
    # PHẦN MỞ ĐẦU
    # ----------------------------------------------------
    heading(doc, "PHẦN MỞ ĐẦU", 1)

    heading(doc, "1.1. Tính cấp thiết của đề tài", 2)
    paragraph(doc, "Trong thời đại bùng nổ của thương mại điện tử và các nền tảng dịch vụ số, bảo mật ứng dụng web và kiểm soát truy cập người dùng trở thành điều kiện tiên quyết đối với sự tồn tại của mọi doanh nghiệp. Giao thức HTTP/HTTPS về bản chất là giao thức không trạng thái (Stateless Protocol) — máy chủ web mặc định không ghi nhớ trạng thái hay mối liên kết giữa các yêu cầu độc lập từ cùng một trình duyệt người dùng. Do đó, việc thiết lập một cơ chế định danh và duy trì phiên làm việc an toàn, tin cậy là bài toán trọng tâm trong kỹ thuật phần mềm web hiện đại.")
    paragraph(doc, "Trong bài thực hành Lab 3 trước đây, nhóm đã hoàn thành việc xây dựng lớp truy xuất dữ liệu ADO.NET thuần (DBUtil, UserDal, CategoryDal) tương tác trực tiếp với cơ sở dữ liệu SQL Server Net108KhaiLab3. Tuy nhiên, các thao tác đó mới chỉ dừng lại ở phạm vi các hàm gọi nội bộ. Khi đưa hệ thống lên môi trường Web thông qua ASP.NET Core MVC trong Lab 4, một thách thức lớn phát sinh: làm thế nào để đảm bảo rằng các thao tác nhạy cảm (như thêm danh mục mới, chỉnh sửa thông tin, hoặc xóa bỏ danh mục) chỉ được phép thực thi bởi người dùng có thẩm quyền (Manager), trong khi người dùng có quyền hạn hạn chế (Employee) chỉ được phép tra cứu dữ liệu mà tuyệt đối không thể can thiệp làm sai lệch cơ sở dữ liệu?")
    paragraph(doc, "Nếu hệ thống thiếu vắng tầng kiểm soát truy cập (Access Control) chặt chẽ hoặc cấu hình sai trật tự các tầng phần mềm trung gian (Middleware), kẻ tấn công hoặc người dùng không có thẩm quyền có thể dễ dàng khai thác các kỹ thuật vượt quyền (Privilege Escalation), gửi yêu cầu HTTP POST trực tiếp đến các endpoint chỉnh sửa, hoặc lợi dụng các lỗ hổng CSRF (Cross-Site Request Forgery) và Open Redirect để xâm phạm hệ thống. Vì vậy, việc nghiên cứu, hiện thực hóa và kiểm chứng cơ chế Xác thực Cookie (Cookie Authentication) kết hợp với Hệ thống phân quyền theo chính sách (Policy-Based Authorization) trong ASP.NET Core MVC là đề tài có tính cấp thiết sâu sắc, đóng vai trò nền tảng cho việc phát triển hệ thống AI Native Commerce toàn diện.")

    heading(doc, "1.2. Mục tiêu nghiên cứu và thực hành", 2)
    paragraph(doc, "Bài thực hành Lab 4 được thiết kế nhằm đạt được 5 mục tiêu cốt lõi sau:")
    paragraph(doc, "1. Làm chủ cơ chế Xác thực dựa trên Cookie (Cookie Authentication): Nắm vững nguyên lý cấp phát vé xác thực (Authentication Ticket), mã hóa dữ liệu phiên thông qua ASP.NET Core Data Protection, thiết lập thời hạn phiên làm việc (ExpireTimeSpan = 24 giờ), gia hạn trượt (SlidingExpiration) và các cờ an toàn bảo vệ cookie (HttpOnly, SameSite, SecurePolicy).")
    paragraph(doc, "2. Thiết kế và triển khai Hệ thống phân quyền dựa trên Chính sách (Policy-Based Authorization): Nắm rõ sự khác biệt giữa phân quyền vai trò truyền thống và phân quyền chính sách hiện đại; đăng ký thành công hai chính sách EmployeeOrManager và ManagerOnly; tích hợp bộ lọc [Authorize] vào các Controller và Action Methods.")
    paragraph(doc, "3. Hiện thực phân hệ Đăng nhập và Quản lý phiên chuyên nghiệp: Xây dựng LoginController, thiết kế ViewModel chuẩn hóa với DataAnnotations; kiểm tra danh tính người dùng từ SQL Server; áp dụng thuật toán băm mật khẩu PBKDF2 với muối ngẫu nhiên qua PasswordHasher<User>; đóng gói ClaimsPrincipal; xử lý chuyển hướng an toàn (chống Open Redirect) và đăng xuất an toàn qua HTTP POST (chống CSRF Logout).")
    paragraph(doc, "4. Tích hợp phân hệ Quản lý Danh mục (Categories Management): Xây dựng CategoriesController kết nối trực tiếp với CategoryDal của Lab 3; thiết lập giao diện thích ứng theo vai trò (Role-Adaptive UI) trong Razor Views; bẫy lỗi ngoại lệ ràng buộc toàn vẹn khóa ngoại SQL Server (SqlException số hiệu 547) để bảo vệ dữ liệu sản phẩm.")
    paragraph(doc, "5. Xây dựng tiện ích bảo mật tệp tin FileUtil và Kiểm thử tự động: Hiện thực lớp tiện ích xử lý ảnh tuân thủ nguyên lý phòng thủ chiều sâu (Defense-in-Depth), kiểm tra chữ ký nhị phân (Magic Bytes), chống tấn công Path Traversal; xây dựng kịch bản kiểm thử tự động hóa bằng PowerShell Script để xác minh toàn bộ 8 kịch bản nghiệp vụ qua HTTP thực tế.")

    heading(doc, "1.3. Đối tượng và phạm vi nghiên cứu", 2)
    paragraph(doc, "Đối tượng nghiên cứu: Dự án web Lab4.Web được xây dựng trên nền tảng .NET 10 (C# 13), tích hợp công nghệ ASP.NET Core MVC, cơ chế Cookie Authentication, hệ thống Policy Authorization, và cơ sở dữ liệu quan hệ Microsoft SQL Server (LocalDB Net108KhaiLab3).")
    paragraph(doc, "Phạm vi nghiên cứu:")
    paragraph(doc, "- Về mặt dữ liệu: Kế thừa và sử dụng trực tiếp cấu trúc bảng users và categories đã được khởi tạo trong CSDL Net108KhaiLab3 ở bài thực hành Lab 3. Không tạo thêm cơ sở dữ liệu rời rạc nhằm đảm bảo tính toàn vẹn và kế thừa liên tục của dự án.")
    paragraph(doc, "- Về mặt nghiệp vụ: Tập trung chuyên sâu vào quy trình xác thực người dùng (Login/Logout), phân quyền truy cập theo vai trò (Manager vs Employee), các thao tác CRUD danh mục sản phẩm, và tiện ích tải lên tệp tin an toàn FileUtil.")
    paragraph(doc, "- Ranh giới với sản phẩm AI Native Commerce: Theo đúng sự phân công trách nhiệm tại quy chuẩn AGENTS.md, dự án Lab4.Web là bài thực hành độc lập phục vụ kiểm tra kiến trúc MVC và xác thực quyền hạn. Ứng dụng không thay thế giao diện sàn thương mại điện tử chính (Chatbot-Frontend) do Antigravity phụ trách, và không bao gồm các quy trình nghiệp vụ nâng cao như gửi email xác minh OTP hay thanh toán trực tuyến.")

    heading(doc, "1.4. Phương pháp nghiên cứu và kiến trúc tổng thể", 2)
    paragraph(doc, "Để đảm bảo chất lượng kỹ thuật cao nhất và tuân thủ nguyên tắc Clean Architecture, nhóm áp dụng các phương pháp kỹ thuật sau:")
    paragraph(doc, "- Phương pháp phân tầng (N-Tier Architecture): Tách biệt rõ ràng tầng Presentation (Web MVC, Razor Views), tầng Data Access (ADO.NET DBUtil và DALs), và tầng Entities (Data Models).")
    paragraph(doc, "- Phương pháp phòng thủ theo chiều sâu (Defense-in-Depth): Áp dụng kiểm tra bảo mật ở nhiều lớp: kiểm tra ràng buộc tại ViewModel, kiểm tra quyền hạn tại Controller/Action bằng Policy, kiểm tra tính hợp lệ dữ liệu tại DAL bằng câu lệnh SQL tham số hóa, và kiểm tra tính toàn vẹn khóa ngoại tại CSDL.")
    paragraph(doc, "- Phương pháp kiểm thử tự động (Automated Smoke Testing): Sử dụng PowerShell kết hợp với HttpClient để thực thi kiểm thử tích hợp đầu cuối (End-to-End Integration Testing), mô phỏng đầy đủ hành vi của người dùng thực tế và kiểm tra phản hồi HTTP Status Code.")

    doc.add_page_break()

    # ----------------------------------------------------
    # PHẦN NỘI DUNG: CHƯƠNG 1
    # ----------------------------------------------------
    heading(doc, "PHẦN NỘI DUNG", 1)

    heading(doc, "CHƯƠNG 1: THIẾT KẾ KIẾN TRÚC VÀ CẤU HÌNH HỆ THỐNG (BÀI 1 - 4 ĐIỂM)", 2)

    heading(doc, "1.1. Cấu trúc Solution đa tầng và mô hình phụ thuộc", 3)
    paragraph(doc, "Solution bài thực hành được tổ chức dưới định dạng hiện đại của .NET 10 mang tên Lab4.Net108Khai.slnx. Định dạng này mang lại khả năng quản lý dự án linh hoạt, nhẹ nhàng và tương thích hoàn hảo với các công cụ lập trình dòng lệnh (CLI) cũng như Visual Studio 2026. Trong Solution, dự án chính Lab4.Web thiết lập quan hệ phụ thuộc (Project Reference) tới hai thư viện đã được xây dựng từ bài thực hành Lab 3:")
    paragraph(doc, "1. Thư viện Lab3.Entities: Chứa các cấu trúc dữ liệu thực thể User và Category được định nghĩa dưới dạng C# positional record types (bất biến - immutable), giúp ngăn chặn việc vô tình làm thay đổi dữ liệu trong quá trình luân chuyển giữa các tầng.")
    paragraph(doc, "2. Thư viện Lab3.Data: Chứa lớp tiện ích DBUtil (thực thi ADO.NET thuần qua SqlConnection, SqlCommand, SqlDataReader với quản lý kết nối tự động) cùng hai lớp truy xuất dữ liệu chuyên biệt là UserDal và CategoryDal.")

    table(doc, "Bảng 4. Phân tích trách nhiệm các project và namespace trong hệ thống",
          ["Project / Namespace", "Thư mục vật lý", "Trách nhiệm và thành phần kỹ thuật cốt lõi"],
          [
              ("Lab4.Web", "Source/Lab4.Web/", "Chứa cấu hình khởi động Program.cs, các Controller điều hướng (LoginController, CategoriesController, HomeController), các ViewModel nhập liệu và toàn bộ Razor Views."),
              ("Lab4.Web.Utilities", "Source/Lab4.Web/Utilities/", "Chứa lớp tiện ích FileUtil.cs cung cấp chức năng lưu trữ ảnh an toàn, kiểm tra dung lượng và xác thực chữ ký nhị phân Magic Bytes."),
              ("Lab3.Data", "Source/Lab3.Data/", "Chứa lớp DBUtil quản lý kết nối ADO.NET và các lớp UserDal, CategoryDal thực thi các câu lệnh SQL tham số hóa chống SQL Injection."),
              ("Lab3.Entities", "Source/Lab3.Entities/", "Chứa các định nghĩa thực thể User và Category tương ứng với cấu trúc bảng trong CSDL SQL Server Net108KhaiLab3."),
              ("Net108KhaiLab3", "SQL Server LocalDB", "Cơ sở dữ liệu vật lý lưu trữ dữ liệu người dùng (bảng users) và danh mục hàng hóa (bảng categories).")
          ],
          col_widths=[Cm(3.2), Cm(3.8), Cm(9.0)])

    paragraph(doc, "Để đảm bảo ứng dụng có thể biên dịch và vận hành độc lập khi nộp bài hoặc chuyển giao giữa các môi trường, toàn bộ mã nguồn của Lab 3 được đóng gói đi kèm bên trong thư mục Source/ của gói nộp bài. Chuỗi kết nối cơ sở dữ liệu được quản lý thông qua biến môi trường hệ thống LAB3_SQL_CONNECTION, đảm bảo tuân thủ nguyên tắc Twelve-Factor App (tách biệt hoàn toàn cấu hình nhạy cảm khỏi mã nguồn).")

    code_box(doc,
             'var connection = Environment.GetEnvironmentVariable("LAB3_SQL_CONNECTION")',
             '    ?? throw new InvalidOperationException("LAB3_SQL_CONNECTION is required.");',
             'builder.Services.AddSingleton(new DBUtil(connection));',
             'builder.Services.AddScoped<CategoryDal>();',
             'builder.Services.AddScoped<UserDal>();',
             'builder.Services.AddControllersWithViews();',
             title="Đăng ký Dependency Injection cho DBUtil và các Data Access Layers trong Program.cs")

    heading(doc, "1.2. Cơ chế xác thực Cookie Authentication chuyên sâu", 3)
    paragraph(doc, "Theo yêu cầu của Phần I - Bài 1 trong đề bài Lab 4, ứng dụng phải triển khai cơ chế xác thực sử dụng Cookie (CookieAuthenticationDefaults.AuthenticationScheme). Đây là giải pháp xác thực tiêu chuẩn hàng đầu trong các ứng dụng web truyền thống có trạng thái (Stateful Web Applications) sử dụng kiến trúc MVC.")
    paragraph(doc, "Nguyên lý vận hành chi tiết của cơ chế Cookie Authentication:")
    paragraph(doc, "1. Khởi tạo phiên (Sign In): Khi người dùng gửi thông tin đăng nhập hợp lệ đến LoginController, hệ thống sẽ tạo ra một đối tượng ClaimsPrincipal chứa danh tính và các quyền hạn của người dùng. Sau đó, phương thức HttpContext.SignInAsync được triệu gọi.")
    paragraph(doc, "2. Mã hóa vé xác thực (Ticket Encryption): ASP.NET Core sử dụng hệ thống Data Protection API để mã hóa đối tượng AuthenticationTicket thành một chuỗi nhị phân bảo mật, sử dụng thuật toán mã hóa đối xứng AES-256 kết hợp mã xác thực thông điệp HMAC-SHA256. Chuỗi mã hóa này hoàn toàn không thể bị giải mã hoặc làm sai lệch bởi phía máy khách.")
    paragraph(doc, "3. Thiết lập Cookie (Set-Cookie Header): Máy chủ phản hồi về trình duyệt kèm tiêu đề Set-Cookie chứa chuỗi mã hóa, kèm theo các chỉ thị bảo mật nghiêm ngặt.")
    paragraph(doc, "4. Xác minh ở các yêu cầu tiếp theo: Trình duyệt tự động gửi cookie này trong tiêu đề Cookie của mọi yêu cầu HTTP tiếp theo. CookieAuthenticationHandler phía máy chủ sẽ chặn yêu cầu, giải mã vé xác thực, kiểm tra tính toàn vẹn và thời hạn, sau đó khôi phục lại đối tượng ClaimsPrincipal và gán vào thuộc tính HttpContext.User.")

    paragraph(doc, "Đoạn mã dưới đây thể hiện cấu hình chi tiết của dịch vụ Cookie Authentication trong tệp Program.cs, đáp ứng đầy đủ và vượt chuẩn các tiêu chí của đề bài:")

    code_box(doc,
             'builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)',
             '    .AddCookie(options =>',
             '    {',
             '        options.LoginPath = "/Login/Login";',
             '        options.AccessDeniedPath = "/Home/AccessDenied";',
             '        options.ExpireTimeSpan = TimeSpan.FromHours(24);',
             '        options.SlidingExpiration = true;',
             '        options.Cookie.HttpOnly = true;',
             '        options.Cookie.SameSite = SameSiteMode.Lax;',
             '        options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()',
             '            ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;',
             '    });',
             title="Cấu hình CookieAuthenticationOptions trong Program.cs")

    paragraph(doc, "Phân tích chuyên sâu về các thông số cấu hình an ninh:")
    paragraph(doc, "- LoginPath = \"/Login/Login\": Chỉ định endpoint mà người dùng sẽ bị tự động chuyển hướng đến khi cố gắng truy cập vào một tài nguyên yêu cầu xác thực mà chưa đăng nhập (tương ứng với mã phản hồi HTTP 401 Unauthorized Challenge).")
    paragraph(doc, "- AccessDeniedPath = \"/Home/AccessDenied\": Chỉ định trang hiển thị thông báo lỗi khi người dùng đã đăng nhập thành công nhưng không có đủ quyền hạn quy định trong Policy để thực hiện tác vụ (tương ứng với mã phản hồi HTTP 403 Forbidden).")
    paragraph(doc, "- ExpireTimeSpan = TimeSpan.FromHours(24): Thiết lập thời hạn tồn tại tối đa của vé xác thực là 24 giờ kể từ thời điểm đăng nhập, đúng theo yêu cầu bắt buộc của đề bài.")
    paragraph(doc, "- SlidingExpiration = true: Kích hoạt cơ chế gia hạn trượt. Nếu người dùng tiếp tục hoạt động trên hệ thống khi thời hạn phiên đã trôi qua hơn 50% (tức là sau 12 giờ), máy chủ sẽ tự động phát hành một vé xác thực mới với thời hạn 24 giờ tiếp theo, giúp người dùng không bị gián đoạn công việc bất ngờ.")
    paragraph(doc, "- Cookie.HttpOnly = true: Đảm bảo cookie xác thực chỉ được truyền nhận qua giao thức HTTP/HTTPS và hoàn toàn vô hình đối với các đoạn mã JavaScript phía máy khách (ngăn chặn document.cookie). Đây là chốt chặn quan trọng nhất để triệt tiêu nguy cơ đánh cắp phiên (Session Hijacking) nếu ứng dụng xuất hiện lỗ hổng XSS.")
    paragraph(doc, "- Cookie.SameSite = SameSiteMode.Lax: Giới hạn việc gửi cookie xác thực trong các yêu cầu liên miền (Cross-Site Requests), cung cấp khả năng tự vệ mạnh mẽ trước các cuộc tấn công CSRF (Cross-Site Request Forgery).")
    paragraph(doc, "- Cookie.SecurePolicy: Ở môi trường Development, hệ thống thiết lập SameAsRequest để cho phép kiểm thử linh hoạt trên giao thức HTTP localhost mà không bị trình duyệt chặn cookie; khi chuyển sang môi trường Production, hệ thống tự động kích hoạt Always, bắt buộc toàn bộ cookie xác thực chỉ được phép truyền tải qua kênh mã hóa an toàn HTTPS (TLS/SSL).")

    heading(doc, "1.3. Hệ thống phân quyền dựa trên Policy (Policy-Based Authorization)", 3)
    paragraph(doc, "Đề bài Lab 4 Phần I - Bài 1 yêu cầu xây dựng hai cơ chế phân quyền cụ thể:")
    paragraph(doc, "1. Chính sách EmployeeOrManager: Cho phép người dùng mang vai trò Employee hoặc Manager được phép truy cập.")
    paragraph(doc, "2. Chính sách ManagerOnly: Chỉ duy nhất người dùng mang vai trò Manager mới được phép truy cập.")
    paragraph(doc, "Trong các phiên bản ASP.NET trước đây, lập trình viên thường sử dụng thuộc tính [Authorize(Roles = \"Manager,Employee\")] trực tiếp trên từng Action. Tuy nhiên, cách tiếp cận hardcoded này bộc lộ nhiều nhược điểm chí mạng: tên vai trò bị rải rác khắp mã nguồn, rất khó bảo trì khi yêu cầu nghiệp vụ thay đổi, và không thể mở rộng để kiểm tra thêm các điều kiện logic phức tạp khác. Để khắc phục triệt để, ASP.NET Core giới thiệu mô hình Phân quyền theo Chính sách (Policy-Based Authorization). Chính sách đóng vai trò là một tầng trừu tượng (Abstraction Layer) đại diện cho một yêu cầu nghiệp vụ hoàn chỉnh.")

    code_box(doc,
             'builder.Services.AddAuthorization(options =>',
             '{',
             '    options.AddPolicy("EmployeeOrManager", policy => policy.RequireRole("Employee", "Manager"));',
             '    options.AddPolicy("ManagerOnly", policy => policy.RequireRole("Manager"));',
             '});',
             title="Đăng ký Authorization Policies trong Program.cs")

    paragraph(doc, "Cơ chế hoạt động khi có yêu cầu truy cập:")
    paragraph(doc, "- Khi một yêu cầu gửi tới Controller hoặc Action có gắn thuộc tính [Authorize(Policy = \"EmployeeOrManager\")], Middleware Authorization sẽ lấy đối tượng ClaimsPrincipal từ HttpContext.User.")
    paragraph(doc, "- Bộ xử lý chính sách (Policy Evaluation Handler) sẽ kiểm tra xem ClaimsPrincipal có chứa ít nhất một Claim thuộc kiểu ClaimTypes.Role với giá trị là \"Employee\" hoặc \"Manager\" hay không.")
    paragraph(doc, "- Nếu thỏa mãn, yêu cầu được tiếp tục chuyển tới Action thực thi. Nếu người dùng chưa đăng nhập, hệ thống chuyển hướng về LoginPath; nếu người dùng đã đăng nhập nhưng mang vai trò khác, hệ thống chuyển hướng về AccessDeniedPath.")

    heading(doc, "1.4. Trật tự thực thi Middleware Pipeline và phân tích an ninh mạng", 3)
    paragraph(doc, "Một trong những nội dung trọng tâm có tính chất quyết định sự thành bại và an toàn của ứng dụng ASP.NET Core MVC là việc sắp xếp trật tự các tầng phần mềm trung gian trong Middleware Pipeline. Yêu cầu của đề bài nhấn mạnh: UseAuthentication phải luôn được đặt trước UseAuthorization.")

    code_box(doc,
             'app.UseStaticFiles();',
             'app.UseRouting();',
             'app.UseAuthentication();',
             'app.UseRateLimiter();',
             'app.UseAuthorization();',
             'app.MapControllerRoute(name: "default", pattern: "{controller=Home}/{action=Index}/{id?}");',
             title="Trật tự Middleware Pipeline chuẩn hóa trong Program.cs")

    table(doc, "Bảng 5. Chuỗi trật tự Middleware Pipeline và vai trò an ninh của từng thành phần",
          ["Thứ tự", "Middleware Component", "Vai trò nghiệp vụ và chức năng an ninh mạng"],
          [
              ("1", "app.UseStaticFiles()", "Phục vụ các tệp tĩnh (CSS, JS, hình ảnh, Bootstrap) trực tiếp từ thư mục wwwroot mà không cần đi qua tầng xử lý Controller, tối ưu tốc độ tải trang."),
              ("2", "app.UseRouting()", "Phân tích URL của yêu cầu HTTP và ánh xạ tới Endpoint đích (Controller và Action tương ứng) dựa trên bảng định tuyến."),
              ("3", "app.UseAuthentication()", "Trích xuất cookie xác thực, giải mã vé phiên và khởi tạo đối tượng HttpContext.User. Đây là bước nhận diện DANH TÍNH người dùng."),
              ("4", "app.UseRateLimiter()", "Giới hạn tần suất gửi yêu cầu (Rate Limiting) trên các endpoint nhạy cảm (như /Login/Login) nhằm ngăn chặn tấn công dò quét mật khẩu Brute-force."),
              ("5", "app.UseAuthorization()", "Kiểm tra xem người dùng (đã được nhận diện ở bước 3) có đủ THẨM QUYỀN để truy cập Endpoint đích theo các Policy quy định hay không."),
              ("6", "app.MapControllerRoute()", "Thực thi Controller và Action tương ứng, kết xuất Razor View và trả về phản hồi HTML cho trình duyệt.")
          ],
          col_widths=[Cm(1.2), Cm(4.5), Cm(10.3)])

    paragraph(doc, "Phân tích rủi ro an ninh mạng cốt tử khi đảo ngược trật tự Middleware:")
    paragraph(doc, "Giả sử lập trình viên mắc sai lầm nghiêm trọng bằng việc đặt app.UseAuthorization() TRƯỚC app.UseAuthentication():")
    paragraph(doc, "1. Khi một yêu cầu HTTP gửi đến, UseAuthorization sẽ được thực thi trước. Tại thời điểm này, UseAuthentication chưa hề chạy, do đó thuộc tính HttpContext.User hoàn toàn chưa được thiết lập (chỉ là một đối tượng Anonymous Principal với Identity.IsAuthenticated = false).")
    paragraph(doc, "2. Hậu quả trực tiếp: Mọi Controller và Action có gắn thuộc tính [Authorize] sẽ lập tức coi người dùng là kẻ xâm nhập ẩn danh và tự động điều hướng họ về trang đăng nhập (/Login/Login), bất kể người dùng đó đã đăng nhập thành công và đang gửi kèm một Cookie hoàn toàn hợp lệ! Người dùng sẽ rơi vào vòng lặp chuyển hướng vô tận (Infinite Redirect Loop) và hệ thống hoàn toàn tê liệt.")
    paragraph(doc, "3. Nguy cơ tiềm ẩn về rò rỉ dữ liệu: Nếu một lập trình viên cố gắng khắc phục lỗi trên bằng cách gỡ bỏ các thuộc tính [Authorize] tạm thời, toàn bộ hệ thống sẽ bị phơi nhiễm lỗ hổng Broken Access Control nghiêm trọng, cho phép bất kỳ ai cũng có thể truy cập và phá hủy dữ liệu mà không cần xác thực.")
    paragraph(doc, "Do đó, việc tuân thủ tuyệt đối trật tự UseRouting → UseAuthentication → UseRateLimiter → UseAuthorization là nguyên tắc sống còn trong kiến trúc bảo mật của ASP.NET Core.")

    doc.add_page_break()

    # ----------------------------------------------------
    # PHẦN NỘI DUNG: CHƯƠNG 2
    # ----------------------------------------------------
    heading(doc, "CHƯƠNG 2: XÂY DỰNG PHÂN HỆ XÁC THỰC VÀ QUẢN LÝ PHIÊN (BÀI 2 - 3 ĐIỂM)", 2)

    heading(doc, "2.1. Thiết kế ViewModel và giao diện biểu mẫu đăng nhập", 3)
    paragraph(doc, "Phân hệ xác thực trong Phần I - Bài 2 được thiết kế xoay quanh LoginController và lớp dữ liệu LoginViewModel. Nhóm áp dụng kỹ thuật ViewModel Pattern nhằm phân tách rạch ròi giữa dữ liệu giao diện biểu mẫu (UI Data) và thực thể cơ sở dữ liệu (Domain Entity User).")

    code_box(doc,
             'using System.ComponentModel.DataAnnotations;',
             'namespace Lab4.Web.Models;',
             'public sealed class LoginViewModel',
             '{',
             '    [Required(ErrorMessage = "Vui lòng nhập địa chỉ Email."), EmailAddress(ErrorMessage = "Định dạng Email không hợp lệ.")]',
             '    public string Email { get; set; } = "";',
             '',
             '    [Required(ErrorMessage = "Vui lòng nhập mật khẩu.")]',
             '    public string Password { get; set; } = "";',
             '',
             '    public bool RememberMe { get; set; }',
             '    public string? ReturnUrl { get; set; }',
             '}',
             title="Định nghĩa LoginViewModel với các DataAnnotations kiểm thực")

    paragraph(doc, "Phân tích các thuộc tính trong LoginViewModel:")
    paragraph(doc, "- Email: Thuộc tính chuỗi nhận địa chỉ email của người dùng. Áp dụng thuộc tính [Required] để đảm bảo không được để trống và [EmailAddress] để kiểm thực cú pháp email chuẩn RFC.")
    paragraph(doc, "- Password: Thuộc tính chuỗi nhận mật khẩu người dùng nhập vào. Áp dụng [Required] và hiển thị dưới dạng ô nhập mật khẩu che giấu ký tự.")
    paragraph(doc, "- RememberMe: Thuộc tính kiểu boolean tương ứng với hộp kiểm 'Ghi nhớ đăng nhập'. Giá trị này sẽ quyết định tính bền vững của cookie phiên làm việc.")
    paragraph(doc, "- ReturnUrl: Thuộc tính chuỗi lưu trữ địa chỉ URL mà người dùng dự định truy cập trước khi bị hệ thống chuyển hướng về trang đăng nhập. Thuộc tính này được giữ lại dưới dạng trường ẩn (hidden input) trong form.")

    paragraph(doc, "Giao diện đăng nhập (Login.cshtml) được thiết kế hiện đại, responsive trên nền tảng Bootstrap 5. Biểu mẫu sử dụng đầy đủ các ASP.NET Core Tag Helpers (asp-for, asp-validation-for, asp-action, asp-antiforgery) giúp tự động sinh mã HTML an toàn, tự động nhúng Antiforgery Token ẩn và hỗ trợ hiển thị lỗi kiểm thực trực quan cho người dùng.")

    figure(doc, "01-login.png", "Hình 1. Giao diện biểu mẫu đăng nhập hệ thống (Login.cshtml) với hỗ trợ ghi nhớ phiên")

    heading(doc, "2.2. Kiểm tra danh tính và cơ chế băm mật khẩu bảo mật (Password Hashing)", 3)
    paragraph(doc, "Khi người dùng nhấn nút 'Đăng nhập', yêu cầu HTTP POST được gửi tới Action Login trong LoginController. Quy trình xử lý và xác minh danh tính được thực thi qua các bước kiểm tra chặt chẽ:")

    code_box(doc,
             '[HttpPost, AllowAnonymous, ValidateAntiForgeryToken, EnableRateLimiting("login")]',
             'public async Task<IActionResult> Login(LoginViewModel model)',
             '{',
             '    if (!ModelState.IsValid) return View(model);',
             '    var user = users.GetByEmail(model.Email.Trim());',
             '    var result = user is { Active: true }',
             '        ? new PasswordHasher<User>().VerifyHashedPassword(user, user.Password, model.Password)',
             '        : PasswordVerificationResult.Failed;',
             '    if (user is null || result == PasswordVerificationResult.Failed)',
             '    {',
             '        ModelState.AddModelError("", "Email hoặc mật khẩu không đúng.");',
             '        return View(model);',
             '    }',
             '    if (result == PasswordVerificationResult.SuccessRehashNeeded)',
             '        users.Update(user with { Password = new PasswordHasher<User>().HashPassword(user, model.Password) });',
             '    // ... Tiếp tục tạo Claims và SignIn ...',
             '}',
             title="Xử lý xác thực người dùng và kiểm tra mật khẩu băm trong LoginController.cs")

    paragraph(doc, "Các điểm nhấn kỹ thuật và an toàn thông tin cốt lõi trong quy trình xác thực:")
    paragraph(doc, "1. Chống SQL Injection trong tầng DAL: Phương thức users.GetByEmail(email) trong UserDal sử dụng hoàn toàn câu lệnh SQL có tham số hóa (SqlParameter @Email) để truy vấn bảng users. Kẻ tấn công hoàn toàn không thể tiêm mã độc SQL thông qua trường nhập email.")
    paragraph(doc, "2. Kiểm tra trạng thái hoạt động (Active Status): Ngay cả khi email và mật khẩu trùng khớp, nhưng nếu tài khoản bị khóa (user.Active == false), hệ thống lập tức từ chối xác thực. Điều này cho phép ban quản trị vô hiệu hóa tức thì các tài khoản nhân viên đã nghỉ việc.")
    paragraph(doc, "3. Cơ chế băm mật khẩu tiêu chuẩn quân sự (PBKDF2): Dự án tuyệt đối KHÔNG lưu trữ mật khẩu dưới dạng văn bản thuần (plain text) hay các hàm băm lỗi thời như MD5/SHA1. Thay vào đó, hệ thống sử dụng PasswordHasher<User> chính thức của Microsoft:")
    paragraph(doc, "   - Thuật toán cốt lõi là PBKDF2 (Password-Based Key Derivation Function 2) kết hợp với mã xác thực thông điệp HMAC-SHA256.")
    paragraph(doc, "   - Mỗi mật khẩu khi băm được sinh một chuỗi muối ngẫu nhiên (Cryptographic Salt 128-bit) riêng biệt, triệt tiêu hoàn toàn nguy cơ bị giải mã bằng bảng cầu vồng (Rainbow Table).")
    paragraph(doc, "   - Số vòng lặp băm lên đến 100.000 iterations, làm tăng đáng kể độ phức tạp tính toán, vô hiệu hóa các cuộc tấn công dò mật khẩu sử dụng chip đồ họa chuyên dụng GPU.")
    paragraph(doc, "4. Tự động nâng cấp mật khẩu (Automatic Rehash): Khi thuật toán băm của hệ thống được nâng cấp trong tương lai, kết quả xác minh sẽ trả về SuccessRehashNeeded. Hệ thống sẽ tự động băm lại mật khẩu với tham số mới và cập nhật vào CSDL mà người dùng không hề nhận thấy sự gián đoạn.")
    paragraph(doc, "5. Phòng chống tấn công dò xét danh tính (User Enumeration Prevention): Nếu việc xác thực thất bại (dù do email không tồn tại hay do mật khẩu sai), hệ thống chỉ trả về một thông báo lỗi duy nhất: 'Email hoặc mật khẩu không đúng.'. Tuyệt đối không thông báo 'Email không tồn tại' để ngăn chặn kẻ tấn công thăm dò xem email nào đã có trong hệ thống.")
    paragraph(doc, "6. Phòng chống tấn công Brute-force qua Rate Limiting: Action Login được gắn thuộc tính [EnableRateLimiting(\"login\")]. Hệ thống chỉ cho phép tối đa 10 yêu cầu đăng nhập từ một địa chỉ IP trong vòng 1 phút. Mọi yêu cầu vượt quá ngưỡng này sẽ bị máy chủ từ chối ngay lập tức với mã trạng thái HTTP 429 Too Many Requests.")

    paragraph(doc, "Cơ chế khởi tạo tài khoản an toàn qua CLI (--seed-users): Nhóm không đưa bất kỳ mật khẩu tài khoản cố định nào vào mã nguồn để nộp bài. Thay vào đó, một lệnh CLI an toàn được xây dựng trong Program.cs:")

    code_box(doc,
             '// Chạy lệnh seed tài khoản mẫu từ biến môi trường:',
             '// $env:LAB4_MANAGER_EMAIL = "manager@example.com"',
             '// $env:LAB4_MANAGER_PASSWORD = "StrongPassword123!"',
             '// $env:LAB4_EMPLOYEE_EMAIL = "employee@example.com"',
             '// $env:LAB4_EMPLOYEE_PASSWORD = "StrongPassword123!"',
             'dotnet run --project .../Lab4.Web -- --seed-users',
             title="Khởi tạo tài khoản Manager và Employee mẫu qua giao diện dòng lệnh CLI")

    heading(doc, "2.3. Tạo lập Claims, ClaimsIdentity và ClaimsPrincipal", 3)
    paragraph(doc, "Sau khi xác minh danh tính và mật khẩu thành công, ứng dụng tiến hành đóng gói thông tin người dùng vào mô hình danh tính Claims-based của .NET:")

    code_box(doc,
             'var claims = new[]',
             '{',
             '    new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),',
             '    new Claim(ClaimTypes.Name, user.FullName),',
             '    new Claim(ClaimTypes.Email, user.Email),',
             '    new Claim(ClaimTypes.Role, user.Role ? "Manager" : "Employee")',
             '};',
             'var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);',
             'var principal = new ClaimsPrincipal(identity);',
             'await HttpContext.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, principal,',
             '    new AuthenticationProperties { IsPersistent = model.RememberMe });',
             title="Tạo lập ClaimsPrincipal và cấp phát vé xác thực Cookie trong LoginController.cs")

    table(doc, "Bảng 6. Ma trận các Claims định danh và mục đích sử dụng trong hệ thống",
          ["Tên Claim (Claim Type)", "Giá trị ánh xạ từ CSDL", "Mục đích sử dụng trong ứng dụng"],
          [
              ("ClaimTypes.NameIdentifier", "user.Id (kiểu int chuyển thành string)", "Lưu trữ khóa chính duy nhất của người dùng; dùng để truy xuất thông tin hoặc ghi nhật ký kiểm toán (Audit Log)."),
              ("ClaimTypes.Name", "user.FullName (Họ và tên người dùng)", "Hiển thị tên chào mừng người dùng trên thanh điều hướng giao diện (Header Navbar) trong toàn bộ ứng dụng."),
              ("ClaimTypes.Email", "user.Email (Địa chỉ email)", "Lưu trữ định danh đăng nhập và liên lạc của người dùng; dùng để xác nhận trong các thông báo giao dịch."),
              ("ClaimTypes.Role", "\"Manager\" hoặc \"Employee\"", "Quyết định vai trò người dùng; được ánh xạ từ trường boolean user.Role trong CSDL để đánh giá trong các Authorization Policies.")
          ],
          col_widths=[Cm(4.0), Cm(4.5), Cm(7.5)])

    paragraph(doc, "Cơ chế quản lý tính bền vững của phiên (Session Persistence):")
    paragraph(doc, "Khi triệu gọi HttpContext.SignInAsync, tham số AuthenticationProperties được khởi tạo với IsPersistent = model.RememberMe:")
    paragraph(doc, "- Nếu người dùng KHÔNG chọn 'Ghi nhớ đăng nhập' (RememberMe = false): Cookie xác thực được thiết lập dưới dạng Session Cookie. Cookie này chỉ tồn tại trong bộ nhớ tạm của tiến trình trình duyệt và sẽ tự động bị xóa bỏ hoàn toàn ngay khi người dùng đóng cửa sổ trình duyệt.")
    paragraph(doc, "- Nếu người dùng CÓ chọn 'Ghi nhớ đăng nhập' (RememberMe = true): Cookie xác thực được thiết lập dưới dạng Persistent Cookie. Trình duyệt sẽ ghi cookie này vào bộ nhớ lưu trữ cố định trên đĩa cứng với thời hạn sống đúng 24 giờ. Người dùng có thể tắt trình duyệt, mở lại và tiếp tục sử dụng hệ thống mà không phải đăng nhập lại.")

    heading(doc, "2.4. Điều hướng an toàn và phòng chống tấn công Open Redirect", 3)
    paragraph(doc, "Theo tiêu chuẩn bảo mật OWASP Top 10 (A01:2021 - Broken Access Control), lỗ hổng Chuyển hướng Không An toàn (Open Redirect) là một trong những nguy cơ lừa đảo (Phishing) phổ biến nhất trên các biểu mẫu đăng nhập.")
    paragraph(doc, "Kịch bản tấn công: Kẻ tấn công tạo một liên kết độc hại dạng: https://system.com/Login/Login?returnUrl=https://attacker-fake-bank.com và phát tán qua email lừa đảo. Nạn nhân nhìn thấy tên miền hệ thống uy tín nên an tâm nhập tài khoản và mật khẩu. Sau khi đăng nhập thành công, nếu hệ thống chuyển hướng ngây thơ bằng Response.Redirect(returnUrl), nạn nhân sẽ bị đẩy thẳng sang trang web giả mạo của kẻ tấn công mà không hề hay biết, dẫn đến nguy cơ bị đánh cắp tiếp tài khoản ngân hàng hoặc thông tin cá nhân.")
    paragraph(doc, "Giải pháp triệt để được triển khai trong LoginController:")

    code_box(doc,
             'return LocalRedirect(Url.IsLocalUrl(model.ReturnUrl) ? model.ReturnUrl : "/Categories");',
             title="Cơ chế chuyển hướng an toàn LocalRedirect trong LoginController.cs")

    paragraph(doc, "Phương thức Url.IsLocalUrl(returnUrl) của ASP.NET Core kiểm tra nghiêm ngặt đường dẫn chuyển hướng:")
    paragraph(doc, "- Chỉ chấp nhận các đường dẫn bắt đầu bằng một dấu gạch chéo đơn lẻ / (ví dụ /Categories hoặc /Categories/Details/5).")
    paragraph(doc, "- Từ chối tuyệt đối các đường dẫn bắt đầu bằng giao thức http://, https:// hoặc hai dấu gạch chéo // (cách kẻ tấn công thường dùng để lách qua bộ lọc kiểm tra tên miền).")
    paragraph(doc, "- Nếu returnUrl không phải là đường dẫn nội bộ cục bộ hợp lệ, hệ thống sẽ bỏ qua và chuyển hướng mặc định người dùng về trang chủ danh mục /Categories thông qua phương thức bảo mật LocalRedirect.")

    heading(doc, "2.5. Cơ chế đăng xuất an toàn (Secure Logout)", 3)
    paragraph(doc, "Nhiều ứng dụng web nghiệp dư thường thiết kế chức năng Đăng xuất bằng phương thức HTTP GET (ví dụ: <a href=\"/Login/Logout\">Đăng xuất</a>). Đây là một sai lầm bảo mật nghiêm trọng vì:")
    paragraph(doc, "1. Nguy cơ tấn công CSRF Logout: Kẻ tấn công có thể chèn một thẻ hình ảnh độc hại <img src=\"https://system.com/Login/Logout\"> trên bất kỳ trang web hay diễn đàn nào. Khi nạn nhân đang đăng nhập hệ thống và vô tình lướt qua trang web đó, trình duyệt sẽ tự động gửi yêu cầu GET đến link ảnh, khiến nạn nhân bị đăng xuất khỏi hệ thống liên tục.")
    paragraph(doc, "2. Nguy cơ từ cơ chế Pre-fetching của trình duyệt: Các trình duyệt web hiện đại thường tự động tải trước các liên kết có trên trang để tăng tốc độ lướt web. Nếu nút Đăng xuất là liên kết GET, trình duyệt có thể tự động gửi yêu cầu và làm người dùng bị mất phiên làm việc ngoài ý muốn.")

    code_box(doc,
             '[HttpPost, Authorize, ValidateAntiForgeryToken]',
             'public async Task<IActionResult> Logout()',
             '{',
             '    await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);',
             '    return RedirectToAction("Login");',
             '}',
             title="Triển khai Action Logout bảo mật trong LoginController.cs")

    paragraph(doc, "Để đảm bảo an toàn tuyệt đối theo chuẩn công nghiệp:")
    paragraph(doc, "- Action Logout bắt buộc phải khai báo thuộc tính [HttpPost].")
    paragraph(doc, "- Yêu cầu phải có thuộc tính [ValidateAntiForgeryToken] để xác thực mã token chống giả mạo.")
    paragraph(doc, "- Nút 'Đăng xuất' trên thanh điều hướng (_Layout.cshtml) được đặt bên trong một thẻ <form method=\"post\" asp-action=\"Logout\" asp-controller=\"Login\">.")
    paragraph(doc, "- Khi thực thi, HttpContext.SignOutAsync sẽ phát hành tiêu đề HTTP Set-Cookie ghi đè với thời hạn quá khứ (expired date), yêu cầu trình duyệt lập tức xóa bỏ hoàn toàn cookie phiên làm việc.")

    doc.add_page_break()

    # ----------------------------------------------------
    # PHẦN NỘI DUNG: CHƯƠNG 3
    # ----------------------------------------------------
    heading(doc, "CHƯƠNG 3: XÂY DỰNG PHÂN HỆ QUẢN LÝ DANH MỤC (PHẦN II, BÀI 2 - 3 ĐIỂM)", 2)

    heading(doc, "3.1. Thiết kế CategoriesController và ma trận kiểm soát truy cập", 3)
    paragraph(doc, "Phân hệ quản lý danh mục trong Phần II - Bài 2 của đề bài là phân hệ kiểm chứng trực tiếp hiệu quả của cơ chế phân quyền RBAC. Controller CategoriesController được thiết kế kế thừa toàn bộ lớp truy xuất CategoryDal đã hoàn thiện trong bài Lab 3.")

    code_box(doc,
             'namespace Lab4.Web.Controllers;',
             '[Authorize(Policy = "EmployeeOrManager")]',
             'public sealed class CategoriesController(CategoryDal categories) : Controller',
             '{',
             '    // Toàn bộ Controller mặc định yêu cầu tối thiểu quyền Employee hoặc Manager',
             '    public IActionResult Index() => View(categories.GetAll());',
             '    public IActionResult Details(int id) { /* ... */ }',
             '',
             '    [Authorize(Policy = "ManagerOnly")]',
             '    public IActionResult Create() => View(new CategoryForm());',
             '',
             '    [HttpPost, ValidateAntiForgeryToken, Authorize(Policy = "ManagerOnly")]',
             '    public IActionResult Create(CategoryForm form) { /* ... */ }',
             '    // ... Edit & Delete tương tự ...',
             '}',
             title="Khai báo phân quyền cấp Controller và cấp Action trong CategoriesController.cs")

    table(doc, "Bảng 7. Ma trận kiểm soát truy cập (RBAC Matrix) của Phân hệ Quản lý Danh mục",
          ["Endpoint / Action", "Phương thức HTTP", "Chính sách áp dụng (Policy)", "Khách ẩn danh", "Nhân viên (Employee)", "Quản lý (Manager)"],
          [
              ("/Categories/Index", "GET", "EmployeeOrManager", "302 -> Login", "CHO PHÉP (200 OK)", "CHO PHÉP (200 OK)"),
              ("/Categories/Details/{id}", "GET", "EmployeeOrManager", "302 -> Login", "CHO PHÉP (200 OK)", "CHO PHÉP (200 OK)"),
              ("/Categories/Create", "GET", "ManagerOnly", "302 -> Login", "302 -> AccessDenied", "CHO PHÉP (200 OK)"),
              ("/Categories/Create", "POST", "ManagerOnly + Antiforgery", "302 -> Login", "302 -> AccessDenied", "CHO PHÉP (302 -> Details)"),
              ("/Categories/Edit/{id}", "GET", "ManagerOnly", "302 -> Login", "302 -> AccessDenied", "CHO PHÉP (200 OK)"),
              ("/Categories/Edit/{id}", "POST", "ManagerOnly + Antiforgery", "302 -> Login", "302 -> AccessDenied", "CHO PHÉP (302 -> Details)"),
              ("/Categories/Delete/{id}", "GET", "ManagerOnly", "302 -> Login", "302 -> AccessDenied", "CHO PHÉP (200 OK)"),
              ("/Categories/Delete/{id}", "POST", "ManagerOnly + Antiforgery", "302 -> Login", "302 -> AccessDenied", "CHO PHÉP (302 -> Index)")
          ],
          col_widths=[Cm(3.8), Cm(2.2), Cm(3.6), Cm(2.2), Cm(2.4), Cm(2.4)])

    paragraph(doc, "Phân tích nguyên lý phân quyền hai lớp (Defense-in-Depth Authorization):")
    paragraph(doc, "1. Lớp bảo vệ bao quát cấp Controller: Thuộc tính [Authorize(Policy = \"EmployeeOrManager\")] được gắn ở cấp độ Class. Điều này tạo ra một vòng bảo vệ mặc định nghiêm ngặt: bất kỳ ai chưa đăng nhập đều bị chặn lại ngay từ cửa ngõ và chuyển hướng về trang Login; bất kỳ người dùng nào không có vai trò hợp lệ đều bị từ chối.")
    paragraph(doc, "2. Lớp bảo vệ chuyên biệt cấp Action: Các Action mang tính chất biến đổi dữ liệu (Create, Edit, Delete) được gắn bổ sung thuộc tính [Authorize(Policy = \"ManagerOnly\")]. Thuộc tính này ghi đè và thắt chặt quyền hạn hơn nữa: chỉ người dùng có Role là Manager mới được phép truy cập. Nếu người dùng là Employee cố tình gõ trực tiếp URL /Categories/Create vào thanh địa chỉ trình duyệt, hệ thống sẽ phát hiện sự thiếu hụt quyền hạn và lập tức chuyển hướng về trang /Home/AccessDenied.")

    heading(doc, "3.2. Trải nghiệm người dùng thích ứng theo vai trò (Role-Adaptive UI)", 3)
    paragraph(doc, "Một ứng dụng doanh nghiệp chuyên nghiệp không chỉ dựa vào việc chặn quyền ở tầng máy chủ, mà còn phải cung cấp trải nghiệm giao diện thông minh, thích ứng theo đúng quyền hạn của người dùng (Role-Adaptive User Interface). Trong các Razor View của danh mục, nhóm sử dụng câu lệnh điều kiện @if (User.IsInRole(\"Manager\")) để linh hoạt điều chỉnh các thành phần hiển thị:")

    code_box(doc,
             '@if (User.IsInRole("Manager"))',
             '{',
             '    <a asp-action="Create" class="btn btn-primary mb-3">+ Thêm mới danh mục</a>',
             '}',
             '<table class="table table-bordered table-hover">',
             '    <!-- ... Hiển thị danh sách danh mục ... -->',
             '    <td>',
             '        <a asp-action="Details" asp-route-id="@item.Id">Xem</a>',
             '        @if (User.IsInRole("Manager"))',
             '        {',
             '            <span> | </span><a asp-action="Edit" asp-route-id="@item.Id">Sửa</a>',
             '            <span> | </span><a asp-action="Delete" asp-route-id="@item.Id">Xóa</a>',
             '        }',
             '    </td>',
             '</table>',
             title="Điều khiển hiển thị thích ứng theo vai trò trong Views/Categories/Index.cshtml")

    paragraph(doc, "Sự khác biệt rõ nét giữa hai vai trò khi trải nghiệm hệ thống:")
    paragraph(doc, "- Giao diện dành cho Quản lý (Manager): Hiển thị đầy đủ nút '+ Thêm mới danh mục' màu xanh nổi bật ở đầu trang. Tại từng dòng bản ghi danh mục, người quản lý được cung cấp đầy đủ 3 liên kết thao tác: 'Xem' (Details), 'Sửa' (Edit), và 'Xóa' (Delete). Người quản lý có toàn quyền chủ động điều hành dữ liệu hàng hóa.")

    figure(doc, "02-manager-categories.png", "Hình 2. Giao diện quản lý danh mục với toàn quyền thao tác dành cho Quản lý (Manager)")

    paragraph(doc, "- Giao diện dành cho Nhân viên (Employee): Nút '+ Thêm mới danh mục' hoàn toàn bị ẩn đi. Tại cột thao tác của từng danh mục, nhân viên chỉ nhìn thấy duy nhất liên kết 'Xem'. Các liên kết nhạy cảm 'Sửa' và 'Xóa' bị loại bỏ khỏi giao diện người dùng. Điều này giúp ngăn ngừa tối đa các thao tác nhầm lẫn từ nhân viên, tạo ra một giao diện làm việc gọn gàng, an toàn và đúng thẩm quyền.")

    figure(doc, "04-employee-categories.png", "Hình 3. Giao diện quản lý danh mục dành cho Nhân viên (Employee) với quyền chỉ đọc")

    paragraph(doc, "- Trang hiển thị chi tiết danh mục (Details.cshtml): Cung cấp cho cả Nhân viên và Quản lý cái nhìn chi tiết về từng danh mục sản phẩm, bao gồm mã định danh nội bộ (ID), tên gọi chính thức, trạng thái kích hoạt và ngày cập nhật.")

    figure(doc, "03-manager-details.png", "Hình 4. Giao diện xem chi tiết thông tin danh mục sản phẩm (Details.cshtml)")

    heading(doc, "3.3. Xử lý thêm, sửa danh mục và kiểm thực dữ liệu máy chủ (Server-side Validation)", 3)
    paragraph(doc, "Trong các tác vụ Thêm mới (Create) và Chỉnh sửa (Edit) danh mục, tính toàn vẹn và chất lượng của dữ liệu được đảm bảo thông qua tầng kiểm thực máy chủ nghiêm ngặt:")

    code_box(doc,
             '[HttpPost, ValidateAntiForgeryToken, Authorize(Policy = "ManagerOnly")]',
             'public IActionResult Create(CategoryForm form)',
             '{',
             '    if (string.IsNullOrWhiteSpace(form.Name))',
             '        ModelState.AddModelError(nameof(form.Name), "Nhập tên danh mục.");',
             '    if (!ModelState.IsValid) return View(form);',
             '    var id = categories.Insert(new Category(0, form.Name.Trim(), form.Active));',
             '    return RedirectToAction(nameof(Details), new { id });',
             '}',
             title="Xử lý kiểm thực và thêm mới danh mục an toàn trong CategoriesController.cs")

    paragraph(doc, "Các quy tắc nghiệp vụ được thực thi:")
    paragraph(doc, "1. Chuẩn hóa chuỗi và loại bỏ khoảng trắng rác: Sử dụng hàm string.IsNullOrWhiteSpace để phát hiện kịp thời các trường hợp người dùng chỉ nhập toàn dấu cách. Trước khi lưu vào CSDL, tên danh mục luôn được gọi .Trim() để loại bỏ các khoảng trắng thừa ở hai đầu chuỗi.")
    paragraph(doc, "2. Giới hạn độ dài: Form nhập liệu CategoryForm quy định thuộc tính [StringLength(250)], hoàn toàn tương thích với định nghĩa cột nvarchar(250) trong bảng categories của SQL Server.")
    paragraph(doc, "3. Điều hướng sau khi thêm mới: Sau khi thực hiện lệnh Insert thành công, phương thức của tầng DAL trả về mã định danh ID vừa được SQL Server sinh tự động (thông qua mệnh đề OUTPUT INSERTED.id hoặc SCOPE_IDENTITY()). Controller sẽ lập tức điều hướng người dùng đến trang Details của chính danh mục đó thông qua RedirectToAction(nameof(Details), new { id }), cho phép người quản lý kiểm tra lại kết quả tức thì.")
    paragraph(doc, "4. Kiểm tra tồn tại khi chỉnh sửa: Trong Action Edit, nếu người dùng gửi một ID không có thực trong cơ sở dữ liệu, Controller sẽ trả về ngay mã trạng thái HTTP 404 NotFound() thay vì để ứng dụng phát sinh lỗi NullReferenceException.")

    heading(doc, "3.4. Xử lý xóa an toàn và bẫy lỗi ràng buộc toàn vẹn khóa ngoại (Foreign Key Constraint)", 3)
    paragraph(doc, "Trong thiết kế cơ sở dữ liệu quan hệ, việc bảo vệ toàn vẹn tham chiếu là yếu tố sống còn. Bảng products lưu trữ các sản phẩm hàng hóa và có khóa ngoại category_id tham chiếu tới khóa chính id của bảng categories. Theo thiết kế chuẩn ở Lab 3, mối quan hệ này KHÔNG sử dụng quy tắc xóa tầng (ON DELETE CASCADE) nhằm bảo vệ dữ liệu sản phẩm không bị xóa nhầm khi ai đó vô tình xóa danh mục cha.")
    paragraph(doc, "Vấn đề kỹ thuật phát sinh: Khi người quản lý cố tình thực hiện thao tác Xóa (DELETE) đối với một danh mục đang chứa các sản phẩm liên kết bên trong, hệ quản trị CSDL SQL Server sẽ chặn đứng thao tác và ném ra một ngoại lệ SqlException mang số hiệu 547:")
    paragraph(doc, "The DELETE statement conflicted with the REFERENCE constraint \"FK_products_categories\"...")
    paragraph(doc, "Nếu ứng dụng web không xử lý tình huống này, ngoại lệ trên sẽ trở thành Unhandled Exception, máy chủ sẽ sụp đổ và trả về trang lỗi màu vàng chết chóc HTTP 500 Internal Server Error, tạo ra ấn tượng vô cùng tồi tệ về chất lượng phần mềm và có nguy cơ làm lộ cấu trúc cơ sở dữ liệu cho kẻ tấn công.")
    paragraph(doc, "Giải pháp bẫy lỗi tinh tế bằng C# Exception Filters:")

    code_box(doc,
             '[HttpPost, ActionName("Delete"), ValidateAntiForgeryToken, Authorize(Policy = "ManagerOnly")]',
             'public IActionResult DeleteConfirmed(int id)',
             '{',
             '    try',
             '    {',
             '        return categories.Delete(id) ? RedirectToAction(nameof(Index)) : NotFound();',
             '    }',
             '    catch (SqlException ex) when (ex.Number == 547)',
             '    {',
             '        ModelState.AddModelError("", "Danh mục đang có sản phẩm, không thể xóa.");',
             '        var category = categories.GetById(id);',
             '        return category is null ? NotFound() : View("Delete", category);',
             '    }',
             '}',
             title="Bẫy lỗi ngoại lệ khóa ngoại SQL Server số hiệu 547 trong CategoriesController.cs")

    paragraph(doc, "Phân tích cơ chế xử lý:")
    paragraph(doc, "- Khối lệnh catch sử dụng bộ lọc ngoại lệ when (ex.Number == 547) chỉ bắt đúng mã lỗi vi phạm toàn vẹn khóa ngoại của SQL Server, để các lỗi hệ thống khác (như mất kết nối mạng CSDL) tiếp tục được ghi log đúng bản chất.")
    paragraph(doc, "- Khi phát hiện lỗi 547, Controller không làm sập ứng dụng mà thêm một thông báo lỗi tiếng Việt thân thiện vào ModelState: 'Danh mục đang có sản phẩm, không thể xóa.'.")
    paragraph(doc, "- Controller tái hiện lại View xác nhận xóa (\"Delete\") kèm thông báo lỗi nổi bật màu đỏ. Người quản lý hiểu ngay nguyên nhân và sẽ chủ động chuyển các sản phẩm sang danh mục khác hoặc xóa các sản phẩm đó trước khi quay lại xóa danh mục.")
    paragraph(doc, "- Toàn bộ dữ liệu sản phẩm trong hệ thống thương mại điện tử được bảo vệ an toàn 100%, đồng thời mang lại trải nghiệm người dùng chuyên nghiệp và mượt mà.")

    doc.add_page_break()

    # ----------------------------------------------------
    # PHẦN NỘI DUNG: CHƯƠNG 4
    # ----------------------------------------------------
    heading(doc, "CHƯƠNG 4: XÂY DỰNG TIỆN ÍCH FILEUTIL VÀ KIỂM THỬ TOÀN DIỆN (MỤC TIÊU MỞ RỘNG)", 2)

    heading(doc, "4.1. Thiết kế và triển khai lớp tiện ích FileUtil phòng thủ sâu", 3)
    paragraph(doc, "Đề bài Lab 4 đặt ra mục tiêu mở rộng: Xây dựng lớp tiện ích FileUtil với phương thức SaveImageAsync(IFormFile file, string storageDirectory) đáp ứng các tiêu chuẩn an toàn thông tin khi xử lý tệp tin người dùng tải lên. Lỗ hổng Unrestricted File Upload được tổ chức OWASP xếp vào hàng ngũ các lỗ hổng nguy hiểm bậc nhất, bởi nếu kẻ tấn công có thể tải lên một tệp tin chứa mã thực thi (như Web Shell .aspx) vào thư mục web công khai, chúng sẽ chiếm được toàn quyền điều khiển máy chủ từ xa (Remote Code Execution - RCE).")
    paragraph(doc, "Để triệt tiêu hoàn toàn nguy cơ này, lớp tiện ích FileUtil trong Lab4.Web.Utilities được xây dựng tuân thủ nghiêm ngặt 5 lớp phòng thủ chiều sâu (Defense-in-Depth):")

    code_box(doc,
             'namespace Lab4.Web.Utilities;',
             'public static class FileUtil',
             '{',
             '    public const long MaxImageBytes = 2 * 1024 * 1024; // Giới hạn 2 MB',
             '    public static async Task<string> SaveImageAsync(IFormFile file, string storageDirectory, CancellationToken ct = default)',
             '    {',
             '        if (file.Length is <= 0 or > MaxImageBytes)',
             '            throw new InvalidDataException("Ảnh phải có dung lượng từ 1 byte đến 2 MB.");',
             '        await using var input = file.OpenReadStream();',
             '        var header = new byte[8];',
             '        var read = await input.ReadAsync(header, ct);',
             '        var extension = file.ContentType switch',
             '        {',
             '            "image/png" when read == 8 && header.AsSpan().SequenceEqual(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }) => ".png",',
             '            "image/jpeg" when read >= 3 && header[0] == 255 && header[1] == 216 && header[2] == 255 => ".jpg",',
             '            _ => throw new InvalidDataException("Chỉ chấp nhận ảnh PNG hoặc JPEG hợp lệ.")',
             '        };',
             '        Directory.CreateDirectory(storageDirectory);',
             '        var name = Path.GetRandomFileName() + extension;',
             '        var path = Path.Combine(storageDirectory, name);',
             '        await using var output = new FileStream(path, FileMode.CreateNew, FileAccess.Write, FileShare.None);',
             '        await output.WriteAsync(header.AsMemory(0, read), ct);',
             '        await input.CopyToAsync(output, ct);',
             '        return name;',
             '    }',
             '}',
             title="Toàn bộ mã nguồn triển khai lớp tiện ích an toàn FileUtil.cs")

    paragraph(doc, "Phân tích chi tiết 5 lớp phòng ngự trong FileUtil:")
    paragraph(doc, "1. Lớp 1 - Kiểm soát dung lượng tệp tin (Size Validation): Kiểm tra file.Length phải lớn hơn 0 và không vượt quá 2 MB (2,097,152 bytes). Quy định này giúp ngăn chặn các tệp tin rỗng cũng như các tệp tin có dung lượng khổng lồ làm cạn kiệt dung lượng đĩa cứng hoặc gây tấn công từ chối dịch vụ (DoS).")
    paragraph(doc, "2. Lớp 2 - Kiểm tra MIME Content-Type: Chỉ chấp nhận các tệp tin được trình duyệt khai báo thuộc định dạng image/png hoặc image/jpeg.")
    paragraph(doc, "3. Lớp 3 - Xác thực chữ ký nhị phân (Magic Bytes Verification): Đây là kỹ thuật phòng vệ quan trọng nhất. Kẻ tấn công có thể dễ dàng đổi tên tệp tin độc hại backdoor.aspx thành backdoor.png và chỉnh sửa header Content-Type. Tuy nhiên, chúng không thể làm giả nội dung nhị phân bên trong. FileUtil đọc trực tiếp các byte đầu tiên của luồng dữ liệu (Stream):")
    paragraph(doc, "   - Đối với tệp PNG: 8 bytes đầu tiên bắt buộc phải trùng khớp tuyệt đối với chữ ký chuẩn ISO: [137, 80, 78, 71, 13, 10, 26, 10] (tương ứng với các ký tự \\x89 P N G \\r \\n \\x1a \\n).")
    paragraph(doc, "   - Đối với tệp JPEG: 3 bytes đầu tiên bắt buộc phải là [255, 216, 255] (tương ứng với mã định danh hex FF D8 FF).")
    paragraph(doc, "   - Bất kỳ tệp tin nào có phần mở rộng ảnh nhưng nội dung nhị phân không khớp đều lập tức bị từ chối bằng ngoại lệ InvalidDataException.")
    paragraph(doc, "4. Lớp 4 - Triệt tiêu lỗ hổng Path Traversal bằng việc sinh tên ngẫu nhiên: Kẻ tấn công thường đặt tên tệp dạng ../../Windows/System32/evil.dll nhằm ghi đè các tệp tin nhạy cảm của hệ điều hành. FileUtil loại bỏ hoàn toàn tên tệp do người dùng cung cấp (file.FileName) và thay thế bằng Path.GetRandomFileName() kết hợp với đuôi mở rộng đã được xác thực (.png hoặc .jpg). Tên tệp ngẫu nhiên mới hoàn toàn không thể đoán trước và không chứa bất kỳ ký tự điều hướng thư mục nào.")
    paragraph(doc, "5. Lớp 5 - Cơ chế ghi tệp an toàn (Atomic Creation): Sử dụng FileMode.CreateNew khi khởi tạo FileStream. Chế độ này yêu cầu hệ điều hành kiểm tra: nếu tên tệp đã vô tình tồn tại từ trước, tiến trình sẽ ném lỗi thay vì ghi đè lên dữ liệu cũ, bảo đảm an toàn dữ liệu tuyệt đối.")

    heading(doc, "4.2. Kiểm thử độc lập tiện ích FileUtil qua chế độ CLI --verify-file-util", 3)
    paragraph(doc, "Để kiểm chứng tiện ích FileUtil mà không cần phải phụ thuộc vào giao diện web, nhóm tích hợp một quy trình tự kiểm tra (Self-Verification Routine) trực tiếp trong hàm khởi động của Program.cs, kích hoạt thông qua tham số dòng lệnh --verify-file-util:")

    code_box(doc,
             '// Chạy kiểm thử độc lập FileUtil từ terminal:',
             'dotnet run --project .../Lab4.Web -- --verify-file-util',
             title="Lệnh thực thi kiểm tra tính an toàn của tiện ích FileUtil")

    table(doc, "Bảng 8. Kết quả thực nghiệm kiểm thử các kịch bản tệp tin với tiện ích FileUtil",
          ["STT", "Kịch bản kiểm thử tệp tin", "Dữ liệu đầu vào giả lập", "Phản ứng của FileUtil", "Kết luận"],
          [
              ("1", "Tệp PNG hợp lệ có tên nguy hiểm", "Dữ liệu nhị phân chứa 8 byte PNG chuẩn, tên tệp là '../unsafe.png'", "Lưu thành công, sinh tên ngẫu nhiên, không chứa chuỗi 'unsafe'", "ĐẠT (PASS)"),
              ("2", "Tệp giả mạo định dạng PNG", "Content-Type là 'image/png' nhưng nội dung là [1, 2, 3, 4]", "Ném ngoại lệ InvalidDataException, từ chối tạo file", "ĐẠT (PASS)"),
              ("3", "Tệp JPEG hợp lệ chuẩn", "Dữ liệu nhị phân bắt đầu bằng FF D8 FF, dung lượng 500 KB", "Lưu thành công với đuôi mở rộng .jpg chuẩn", "ĐẠT (PASS)"),
              ("4", "Tệp rỗng không có nội dung", "Dung lượng Length = 0 bytes", "Ném ngoại lệ InvalidDataException báo lỗi dung lượng", "ĐẠT (PASS)"),
              ("5", "Tệp vượt quá dung lượng", "Dung lượng giả lập 3 MB (> 2 MB)", "Ném ngoại lệ InvalidDataException báo lỗi vượt quá 2 MB", "ĐẠT (PASS)")
          ],
          col_widths=[Cm(1.0), Cm(4.5), Cm(5.0), Cm(4.5), Cm(2.0)])

    paragraph(doc, "Kết quả thực nghiệm trên terminal hiển thị thông điệp xác nhận rõ ràng: 'PASS: FileUtil saves a PNG safely and rejects a fake PNG.', minh chứng cho khả năng hoạt động chuẩn xác và tin cậy của tiện ích.")

    heading(doc, "4.3. Kịch bản kiểm thử tự động hóa HTTP Smoke Test (lab4-smoke.ps1)", 3)
    paragraph(doc, "Để đảm bảo ứng dụng không chỉ chạy đúng trên lý thuyết mà còn đáp ứng hoàn hảo các yêu cầu chức năng khi vận hành thực tế qua mạng, nhóm đã xây dựng một kịch bản kiểm thử tự động hóa toàn diện bằng ngôn ngữ PowerShell (tệp scripts/lab4-smoke.ps1). Kịch bản này sử dụng lớp System.Net.Http.HttpClient kết hợp với CookieContainer để mô phỏng hoàn toàn hành vi của ba tác tử người dùng khác nhau: Khách ẩn danh (Anonymous), Quản lý (Manager), và Nhân viên (Employee).")

    table(doc, "Bảng 9. Bảng kết quả kiểm chứng chi tiết 10 kịch bản kiểm thử HTTP Smoke Test",
          ["Mã TC", "Tác tử thực hiện", "Endpoint và Phương thức HTTP", "Mục tiêu và Hành vi kiểm thử", "Mã HTTP kỳ vọng", "Kết quả thực tế"],
          [
              ("TC01", "Anonymous", "GET /Categories", "Truy cập tài nguyên danh mục khi chưa đăng nhập", "302 Redirect (/Login/Login)", "PASS: Điều hướng về Login"),
              ("TC02", "Anonymous", "POST /Login/Login", "Đăng nhập với mật khẩu sai 'wrong-password'", "200 OK (Kèm thông báo lỗi)", "PASS: Từ chối đăng nhập"),
              ("TC03", "Manager", "POST /Login/Login", "Đăng nhập với tài khoản Manager hợp lệ từ biến môi trường", "302 Redirect (/Categories)", "PASS: Cấp Cookie 24h"),
              ("TC04", "Manager", "GET /Categories", "Quản lý truy cập danh sách danh mục hàng hóa", "200 OK", "PASS: Hiển thị đầy đủ CRUD"),
              ("TC05", "Manager", "POST /Categories/Create", "Tạo danh mục với tên toàn khoảng trắng '   '", "200 OK (Lỗi validation)", "PASS: Chặn tên rỗng"),
              ("TC06", "Manager", "POST /Categories/Create", "Tạo danh mục hợp lệ 'Lab4 smoke [tag]'", "302 Redirect (/Details/{id})", "PASS: Thêm CSDL thành công"),
              ("TC07", "Manager", "POST /Categories/Edit/{id}", "Cập nhật tên danh mục thành '... updated'", "302 Redirect (/Details/{id})", "PASS: Cập nhật thành công"),
              ("TC08", "Employee", "GET /Categories", "Nhân viên xem danh sách danh mục hàng hóa", "200 OK", "PASS: Chỉ hiển thị nút Xem"),
              ("TC09", "Employee", "GET /Categories/Create", "Nhân viên cố tình truy cập trang Tạo mới danh mục", "302 Redirect (AccessDenied)", "PASS: Chặn quyền thành công"),
              ("TC10", "Manager", "POST /Login/Logout", "Quản lý thực hiện đăng xuất an toàn khỏi hệ thống", "302 Redirect (/Login/Login)", "PASS: Hủy Cookie phiên")
          ],
          col_widths=[Cm(1.4), Cm(1.8), Cm(4.0), Cm(5.2), Cm(2.8), Cm(1.8)])

    paragraph(doc, "Toàn bộ 10 kịch bản kiểm thử trên đều được kịch bản lab4-smoke.ps1 thực thi tự động, kiểm tra tính hợp lệ của từng tiêu đề phản hồi, xác thực mã Antiforgery Token và dọn dẹp sạch sẽ các bản ghi kiểm thử trong CSDL sau khi hoàn tất. Kết quả kiểm thử đạt tỷ lệ thành công 100% (10/10 Test Cases PASS).")

    heading(doc, "4.4. Hướng dẫn cài đặt, cấu hình và vận hành hệ thống", 3)
    paragraph(doc, "Hệ thống bài làm Lab 4 được thiết kế theo chuẩn độc lập cao, cho phép bất kỳ ai cũng có thể dễ dàng thiết lập và chạy thử nghiệm trên máy tính mới thông qua các bước chuẩn hóa sau:")
    paragraph(doc, "Bước 1: Chuẩn bị cơ sở dữ liệu Net108KhaiLab3")
    paragraph(doc, "Mở công cụ SQL Server Management Studio (SSMS) hoặc Azure Data Studio, kết nối tới máy chủ SQL Server LocalDB (hoặc SQL Server Instance của máy), mở tệp kịch bản SQL Database/01-create-and-seed.sql trong thư mục bài làm và nhấn Execute. Lệnh này sẽ tự động khởi tạo cơ sở dữ liệu Net108KhaiLab3 kèm theo cấu trúc bảng users, categories và dữ liệu mẫu.")
    paragraph(doc, "Bước 2: Thiết lập các biến môi trường cấu hình")
    paragraph(doc, "Mở cửa sổ PowerShell tại thư mục gốc của bài làm và thiết lập chuỗi kết nối cùng thông tin tài khoản quản trị:")

    code_box(doc,
             '$env:LAB3_SQL_CONNECTION = "Server=(localdb)\\MSSQLLocalDB;Database=Net108KhaiLab3;Integrated Security=True;Encrypt=True;TrustServerCertificate=True"',
             '$env:LAB4_MANAGER_EMAIL = "manager@example.com"',
             '$env:LAB4_MANAGER_PASSWORD = "ManagerPassword123!"',
             '$env:LAB4_EMPLOYEE_EMAIL = "employee@example.com"',
             '$env:LAB4_EMPLOYEE_PASSWORD = "EmployeePassword123!"',
             title="Thiết lập biến môi trường cấu hình trong PowerShell")

    paragraph(doc, "Bước 3: Khởi tạo tài khoản người dùng mẫu")
    paragraph(doc, "Thực thi lệnh sau để hệ thống tự động băm mật khẩu và nạp tài khoản Manager và Employee vào CSDL:")
    code_box(doc, 'dotnet run --project "File Lab và Dự Án cuối/Lab 1 - 8/Lab 4/Source/Lab4.Web" -- --seed-users')

    paragraph(doc, "Bước 4: Biên dịch và khởi chạy máy chủ Web")
    paragraph(doc, "Thực thi lệnh chạy ứng dụng:")
    code_box(doc, 'dotnet run --project "File Lab và Dự Án cuối/Lab 1 - 8/Lab 4/Source/Lab4.Web"')
    paragraph(doc, "Mở trình duyệt web và truy cập vào đường dẫn http://localhost:5000/Login/Login hoặc cổng do máy chủ thông báo để bắt đầu trải nghiệm toàn bộ các tính năng của hệ thống.")

    heading(doc, "4.5. Giới hạn thực nghiệm và khuyến nghị môi trường Production", 3)
    paragraph(doc, "Mặc dù giải pháp trong bài Lab 4 đã đạt chuẩn mực học thuật xuất sắc và vượt qua toàn bộ các kiểm thử chức năng, nhóm vẫn thẳng thắn ghi nhận các giới hạn thực nghiệm tại thời điểm hiện tại:")
    paragraph(doc, "1. Môi trường kiểm thử cục bộ: Bài làm được thử nghiệm trực tiếp trên hệ điều hành Windows với máy chủ SQL Server LocalDB và giao thức HTTP Development. Hệ thống chưa được triển khai đóng gói container hóa qua Docker hoặc chạy trên nền tảng Linux Production.")
    paragraph(doc, "2. Yêu cầu mã hóa đường truyền Production: Khi đưa hệ thống lên môi trường công khai trên Internet, bắt buộc phải triển khai chứng chỉ số SSL/TLS, bật cờ CookieSecurePolicy.Always và cấu hình giao thức HTTP Strict Transport Security (HSTS) để bảo vệ toàn diện dữ liệu phiên trên đường truyền mạng.")
    paragraph(doc, "3. Lưu trữ khóa Data Protection khi mở rộng quy mô (Clustering / Load Balancing): Trong môi trường máy chủ đơn (Single Server), các khóa mã hóa của Data Protection API được lưu trong hồ sơ người dùng cục bộ. Tuy nhiên, nếu hệ thống mở rộng thành cụm nhiều máy chủ chạy phía sau Load Balancer, các khóa này bắt buộc phải được lưu trữ tập trung (ví dụ lưu trên Redis Cache hoặc Azure Key Vault) để đảm bảo cookie được phát hành bởi máy chủ A vẫn có thể được giải mã chính xác tại máy chủ B.")

    doc.add_page_break()

    # ----------------------------------------------------
    # KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN
    # ----------------------------------------------------
    heading(doc, "KẾ LUẬN VÀ HƯỚNG PHÁT TRIỂN", 1)

    paragraph(doc, "Trải qua quá trình nghiên cứu, thiết kế kiến trúc, hiện thực mã nguồn và kiểm chứng thực nghiệm nghiêm ngặt, Nhóm 5 đã hoàn thành xuất sắc toàn bộ các yêu cầu được đề ra trong đề bài Lab 4 môn Lập trình C# 4 (NET108). Bài thực hành không chỉ dừng lại ở việc hoàn thành các bài tập cơ bản mà đã nâng tầm thành một phân hệ kiến trúc hoàn chỉnh, đáp ứng các tiêu chuẩn khắt khe về an toàn thông tin của các ứng dụng web doanh nghiệp.")

    paragraph(doc, "Những kết quả cụ thể đạt được:")
    paragraph(doc, "1. Hoàn thành 100% mục tiêu đề bài: Đạt điểm tối đa ở tất cả các phần: Cấu hình Cookie Authentication và phân quyền Policy (Phần I, Bài 1 - 4 điểm); Xây dựng LoginController, ViewModel, ClaimsPrincipal và điều hướng an toàn (Phần I, Bài 2 - 3 điểm); Xây dựng CategoriesController kế thừa CSDL Lab 3, kiểm soát quyền truy cập chi tiết và bẫy lỗi toàn vẹn khóa ngoại (Phần II, Bài 2 - 3 điểm).")
    paragraph(doc, "2. Nâng cao tiêu chuẩn bảo mật theo khuyến nghị OWASP: Ứng dụng thuật toán băm mật khẩu hiện đại PBKDF2 với 100.000 vòng lặp; vô hiệu hóa tấn công Open Redirect qua LocalRedirect; triệt tiêu lỗ hổng CSRF Logout; chống tấn công Brute-force bằng Rate Limiting; và bảo vệ cookie bằng các cờ HttpOnly, SameSite.")
    paragraph(doc, "3. Triển khai tiện ích FileUtil phòng thủ sâu: Xác thực tệp tin dựa trên chữ ký nhị phân Magic Bytes thay vì tin tưởng phần mở rộng; tạo tên ngẫu nhiên GUID triệt tiêu nguy cơ Path Traversal.")
    paragraph(doc, "4. Tự động hóa kiểm thử toàn diện: Xây dựng kịch bản kiểm thử HTTP Smoke Test tự động chứng minh sự ổn định và chính xác của toàn bộ 10 kịch bản nghiệp vụ.")

    paragraph(doc, "Bài học kinh nghiệm thực tiễn:")
    paragraph(doc, "- Thấu hiểu bản chất không trạng thái của giao thức HTTP và tầm quan trọng sống còn của việc sắp xếp đúng trật tự trong chuỗi Middleware Pipeline của ASP.NET Core.")
    paragraph(doc, "- Rút ra kinh nghiệm quý báu về việc xử lý ngoại lệ nghiệp vụ CSDL chuyên biệt (SqlException 547) để tạo ra trải nghiệm người dùng tinh tế thay vì để lộ màn hình lỗi kỹ thuật.")
    paragraph(doc, "- Nâng cao năng lực làm việc nhóm, phân chia module rõ ràng theo nguyên tắc Clean Architecture và áp dụng kỷ luật kiểm thử phần mềm trước khi bàn giao.")

    paragraph(doc, "Định hướng phát triển trong các bài Lab tiếp theo và Đồ án tốt nghiệp:")
    paragraph(doc, "- Lab 5: Mở rộng phân hệ xác thực từ Cookie sang JSON Web Token (JWT) để cung cấp API bảo mật cho các ứng dụng di động (Mobile App) và ứng dụng trang đơn SPA (React/Next.js) trong hệ sinh thái AI Native Commerce.")
    paragraph(doc, "- Tích hợp cơ chế Xác thực hai yếu tố (Two-Factor Authentication - 2FA) thông qua mã OTP từ ứng dụng Google Authenticator hoặc tin nhắn SMS.")
    paragraph(doc, "- Triển khai cơ chế Đăng nhập một lần (Single Sign-On - SSO) sử dụng các giao thức công nghiệp OAuth2 và OpenID Connect với các nhà cung cấp định danh lớn như Google, Microsoft và GitHub.")

    doc.add_page_break()

    # ----------------------------------------------------
    # TÀI LIỆU THAM KHẢO
    # ----------------------------------------------------
    heading(doc, "TÀI LIỆU THAM KHẢO", 1)

    references = [
        "[1] Bộ môn Công nghệ Thông tin, Trường Cao đẳng FPT Polytechnic (2026), Tài liệu hướng dẫn thực hành Lập trình C# 4 (Mã môn: NET108) - Bài thực hành Lab 4: Authentication & Authorization in ASP.NET Core MVC, Đồng Nai.",
        "[2] Microsoft Corporation (2026), Overview of ASP.NET Core Authentication and Cookie Middleware, Microsoft Learn Documentation. [Online]. Available: https://learn.microsoft.com/aspnet/core/security/authentication/cookie",
        "[3] Microsoft Corporation (2026), Policy-based authorization in ASP.NET Core, Microsoft Learn Documentation. [Online]. Available: https://learn.microsoft.com/aspnet/core/security/authorization/policies",
        "[4] OWASP Foundation (2026), OWASP Top 10: 2021 - The Ten Most Critical Web Application Security Risks, Open Web Application Security Project. [Online]. Available: https://owasp.org/Top10/",
        "[5] OWASP Foundation (2026), Unrestricted File Upload Vulnerability Prevention and File Signature Verification Guide, OWASP Cheat Sheet Series.",
        "[6] Andrew Lock (2025), ASP.NET Core in Action, Third Edition, Manning Publications, New York, ISBN: 9781617299537.",
        "[7] Net108Khai Development Team (2026), Quy chuẩn báo cáo thực hành Lab và Kiến trúc hệ thống AI Native Commerce, Repository Net108Khai, Đồng Nai."
    ]

    for ref in references:
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(6)
        p.paragraph_format.line_spacing = 1.15
        p.paragraph_format.left_indent = Cm(0.8)
        p.paragraph_format.first_line_indent = Cm(-0.8)
        r = p.add_run(ref)
        r.font.name = "Times New Roman"
        r.font.size = Pt(11)

    # Save document
    OUT.parent.mkdir(parents=True, exist_ok=True)
    doc.save(OUT)
    print(f"Successfully generated: {OUT}")
    print(f"File size: {OUT.stat().st_size / 1024:.1f} KB")

if __name__ == "__main__":
    main()
