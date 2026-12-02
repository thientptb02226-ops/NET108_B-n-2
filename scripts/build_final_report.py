import os
import io
import zipfile
import docx
from docx import Document
from docx.shared import Inches, Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn, nsdecls

ROOT = r"c:\Net108Khai"
TEMPLATE_PATH = os.path.join(
    ROOT,
    r"File Lab và Dự Án cuối\File đề lab và mẫu báo cáo và slide bài giảng\Mẫu Báo Cáo.docx",
)
LAB1_DOCX = os.path.join(
    ROOT,
    r"docs\labs\reference\Lab1_NET108_AI_Native_Commerce.docx",
)
LAB2_DIR = os.path.join(ROOT, r"File Lab và Dự Án cuối\Lab 1 - 8\Lab 2")
OUT_DOCX = os.path.join(
    ROOT,
    r"File Lab và Dự Án cuối\Lab 1 - 8\BaoCaoCuoi.docx",
)
OUT_DOCX_MIRROR = os.path.join(
    ROOT,
    r"File Lab và Dự Án cuối\Dự án\BaoCao_DuAn_NET108_AI_Native_Commerce_Nhom5.docx",
)


def extract_lab1_images():
    """Extract embedded images from Lab 1 docx in order."""
    images = {}
    if not os.path.exists(LAB1_DOCX):
        return images
    with zipfile.ZipFile(LAB1_DOCX, "r") as z:
        media = sorted(
            [f for f in z.namelist() if f.startswith("word/media/")],
            key=lambda x: int("".join(filter(str.isdigit, os.path.basename(x))) or 0),
        )
        for idx, name in enumerate(media, start=1):
            images[idx] = z.read(name)
    return images


def clear_document_body(doc):
    """Remove all body elements while preserving sectPr and styles from Mẫu Báo Cáo.docx."""
    body = doc.element.body
    for child in list(body):
        if child.tag.endswith("sectPr"):
            continue
        body.remove(child)


def configure_styles(doc):
    """Normalize styles to match Mẫu Báo Cáo.docx (Times New Roman, Heading 1-4)."""
    # Page setup: A4, margins from Mẫu Báo Cáo (T=2cm, B=2cm, L=3cm, R=2cm)
    for sec in doc.sections:
        sec.page_width = Cm(21.0)
        sec.page_height = Cm(29.7)
        sec.top_margin = Cm(2.0)
        sec.bottom_margin = Cm(2.0)
        sec.left_margin = Cm(3.0)
        sec.right_margin = Cm(2.0)

    def set_style(name, font_name="Times New Roman", size=13, bold=False, italic=False, color=None, space_before=0, space_after=6, line_spacing=1.3):
        if name not in doc.styles:
            return
        st = doc.styles[name]
        st.font.name = font_name
        st.font.size = Pt(size)
        st.font.bold = bold
        st.font.italic = italic
        if color:
            st.font.color.rgb = RGBColor(*color)
        else:
            st.font.color.rgb = RGBColor(0, 0, 0)
        rPr = st.element.get_or_add_rPr()
        rFonts = rPr.find(qn("w:rFonts"))
        if rFonts is None:
            rFonts = OxmlElement("w:rFonts")
            rPr.insert(0, rFonts)
        for attr in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
            rFonts.set(qn(attr), font_name)
        pf = st.paragraph_format
        pf.space_before = Pt(space_before)
        pf.space_after = Pt(space_after)
        pf.line_spacing = line_spacing

    set_style("Normal", "Times New Roman", 13, False, False, (0, 0, 0), 0, 6, 1.3)
    set_style("Heading 1", "Times New Roman", 16, True, False, (0, 0, 0), 12, 8, 1.2)
    set_style("Heading 2", "Times New Roman", 13, True, False, (47, 84, 150), 10, 6, 1.2)
    set_style("Heading 3", "Times New Roman", 13, True, False, (31, 55, 99), 8, 4, 1.2)
    set_style("Heading 4", "Times New Roman", 13, True, True, (47, 84, 150), 6, 4, 1.2)


def add_toc_field(doc):
    """Insert a native Word Table of Contents field (updates automatically in Word)."""
    p = doc.add_paragraph()
    run = p.add_run()
    fldChar1 = parse_xml(r'<w:fldChar %s w:fldCharType="begin"/>' % nsdecls("w"))
    instrText = parse_xml(
        r'<w:instrText %s xml:space="preserve"> TOC \o "1-3" \h \z \u </w:instrText>' % nsdecls("w")
    )
    fldChar2 = parse_xml(r'<w:fldChar %s w:fldCharType="separate"/>' % nsdecls("w"))
    fldChar3 = parse_xml(r'<w:fldChar %s w:fldCharType="end"/>' % nsdecls("w"))
    run._r.append(fldChar1)
    run._r.append(instrText)
    run._r.append(fldChar2)
    r_hint = p.add_run(
        "(Nhấn chuột phải vào mục lục -> chọn Update Field -> Update entire table để cập nhật số trang tự động trong Word)"
    )
    r_hint.font.name = "Times New Roman"
    r_hint.font.size = Pt(11)
    r_hint.font.italic = True
    r_hint.font.color.rgb = RGBColor(100, 100, 100)
    run2 = p.add_run()
    run2._r.append(fldChar3)


def add_h1(doc, text, center=False):
    p = doc.add_paragraph(text, style="Heading 1")
    if center:
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    return p


def add_h2(doc, text):
    return doc.add_paragraph(text, style="Heading 2")


def add_h3(doc, text):
    return doc.add_paragraph(text, style="Heading 3")


def add_h4(doc, text):
    return doc.add_paragraph(text, style="Heading 4")


def add_p(doc, text, bold_prefix=None, italic=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY):
    p = doc.add_paragraph(style="Normal")
    p.alignment = align
    if bold_prefix:
        r0 = p.add_run(bold_prefix)
        r0.bold = True
        r0.font.name = "Times New Roman"
        r0.font.size = Pt(13)
    r = p.add_run(text)
    r.italic = italic
    r.font.name = "Times New Roman"
    r.font.size = Pt(13)
    return p


def add_bullet(doc, text, bold_prefix=None):
    p = doc.add_paragraph(style="Normal")
    p.paragraph_format.left_indent = Cm(0.75)
    p.paragraph_format.first_line_indent = Cm(-0.35)
    p.paragraph_format.space_after = Pt(4)
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    r_dot = p.add_run("• ")
    r_dot.font.name = "Times New Roman"
    r_dot.font.size = Pt(13)
    if bold_prefix:
        r0 = p.add_run(bold_prefix)
        r0.bold = True
        r0.font.name = "Times New Roman"
        r0.font.size = Pt(13)
    r = p.add_run(text)
    r.font.name = "Times New Roman"
    r.font.size = Pt(13)
    return p


def set_cell_shading(cell, fill_hex):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tcPr.append(shd)


def set_table_borders(table, color="BFBFBF"):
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


def add_table(doc, headers, rows, caption=None):
    if caption:
        pc = doc.add_paragraph(style="Normal")
        pc.alignment = WD_ALIGN_PARAGRAPH.CENTER
        pc.paragraph_format.space_before = Pt(6)
        pc.paragraph_format.space_after = Pt(4)
        rc = pc.add_run(caption)
        rc.bold = True
        rc.italic = True
        rc.font.name = "Times New Roman"
        rc.font.size = Pt(12)

    t = doc.add_table(rows=1 + len(rows), cols=len(headers))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(t)

    # Header
    hdr_cells = t.rows[0].cells
    for j, h in enumerate(headers):
        hdr_cells[j].text = ""
        set_cell_shading(hdr_cells[j], "1F3763")
        hdr_cells[j].vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        p = hdr_cells[j].paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(3)
        p.paragraph_format.space_after = Pt(3)
        r = p.add_run(h)
        r.bold = True
        r.font.name = "Times New Roman"
        r.font.size = Pt(11.5)
        r.font.color.rgb = RGBColor(255, 255, 255)

    # Rows
    for i, row in enumerate(rows):
        cells = t.rows[i + 1].cells
        bg = "F2F5FA" if i % 2 == 1 else "FFFFFF"
        for j, val in enumerate(row):
            cells[j].text = ""
            set_cell_shading(cells[j], bg)
            cells[j].vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p = cells[j].paragraphs[0]
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.line_spacing = 1.15
            r = p.add_run(str(val))
            r.font.name = "Times New Roman"
            r.font.size = Pt(11.5)
    p_sp = doc.add_paragraph()
    p_sp.paragraph_format.space_after = Pt(4)
    return t


def add_image_bytes(doc, img_bytes, caption, width_inches=5.8):
    if not img_bytes:
        return
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(2)
    run = p.add_run()
    run.add_picture(io.BytesIO(img_bytes), width=Inches(width_inches))

    pc = doc.add_paragraph(style="Normal")
    pc.alignment = WD_ALIGN_PARAGRAPH.CENTER
    pc.paragraph_format.space_after = Pt(8)
    rc = pc.add_run(caption)
    rc.italic = True
    rc.font.name = "Times New Roman"
    rc.font.size = Pt(12)


def add_image_file(doc, filepath, caption, width_inches=5.8):
    if not os.path.exists(filepath):
        return
    with open(filepath, "rb") as f:
        add_image_bytes(doc, f.read(), caption, width_inches)


def add_cover_page(doc):
    def cp(text, size=14, bold=True, space_after=6, color=(0, 0, 0)):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(space_after)
        r = p.add_run(text)
        r.font.name = "Times New Roman"
        r.font.size = Pt(size)
        r.font.bold = bold
        r.font.color.rgb = RGBColor(*color)
        return p

    cp("TRƯỜNG CAO ĐẲNG FPT POLYTECHNIC ĐỒNG NAI", 15, True, 4, (31, 55, 99))
    cp("BỘ MÔN CÔNG NGHỆ THÔNG TIN", 14, True, 4)
    cp("--- *** ---", 13, False, 36)

    cp("BÁO CÁO DỰ ÁN CUỐI MÔN HỌC", 22, True, 10, (31, 55, 99))
    cp("MÔN HỌC: DỰ ÁN MẪU / LẬP TRÌNH .NET 1 (NET108) - LỚP: SD22302", 14, True, 24)

    cp("ĐỀ TÀI:", 14, True, 6)
    cp("XÂY DỰNG HỆ THỐNG THƯƠNG MẠI ĐIỆN TỬ", 18, True, 4, (47, 84, 150))
    cp("AI-NATIVE (AI-NATIVE COMMERCE)", 18, True, 36, (47, 84, 150))

    # Info block
    rows = [
        ["Giảng viên hướng dẫn:", "ThS. Phan Hoàng Khải"],
        ["Nhóm thực hiện:", "Nhóm 5 — Lớp SD22302"],
        ["1. Nhóm trưởng:", "Trần Phúc Thiên (MSSV: TB02226)"],
        ["2. Thành viên:", "Trần Phạm Hoàng Minh (MSSV: TB02231)"],
        ["3. Thành viên:", "Cho Hoàng Hiếu Trung (MSSV: TB02324)"],
        ["4. Thành viên:", "Nguyễn Hoàng Quốc Anh (MSSV: TB02232)"],
        ["5. Thành viên:", "Nguyễn Châu Văn Phát (MSSV: TB02274)"],
    ]
    t = doc.add_table(rows=len(rows), cols=2)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, (k, v) in enumerate(rows):
        c0, c1 = t.rows[i].cells
        p0 = c0.paragraphs[0]
        p0.paragraph_format.space_after = Pt(4)
        r0 = p0.add_run(k)
        r0.bold = True
        r0.font.name = "Times New Roman"
        r0.font.size = Pt(13)
        p1 = c1.paragraphs[0]
        p1.paragraph_format.space_after = Pt(4)
        r1 = p1.add_run(v)
        r1.font.name = "Times New Roman"
        r1.font.size = Pt(13)

    for _ in range(4):
        doc.add_paragraph()
    cp("Đồng Nai, Khóa K20 — Năm 2026", 13, True, 0)
    doc.add_page_break()


def build():
    imgs = extract_lab1_images()
    doc = Document(TEMPLATE_PATH)
    clear_document_body(doc)
    configure_styles(doc)

    # 1. COVER PAGE
    add_cover_page(doc)

    # 2. MỤC LỤC
    add_h1(doc, "MỤC LỤC", center=True)
    add_toc_field(doc)
    doc.add_page_break()

    # 3. DANH MỤC BẢNG & HÌNH
    add_h1(doc, "DANH MỤC BẢNG", center=True)
    tables_list = [
        "Bảng 1. Kế hoạch thực hiện và theo dõi tiến độ dự án NET108 theo cổng Waterfall W01–W06",
        "Bảng 2. Nhật ký Prompting khảo sát và đối chiếu kỹ thuật bằng công cụ AI",
        "Bảng 3. Phân loại các tác nhân (Actors) tương tác với hệ thống AI-Native Commerce",
        "Bảng 4. Danh mục 16 module chức năng và trạng thái triển khai thực tế",
        "Bảng 5. Danh sách chức năng theo tác nhân Khách vãng lai (Guest)",
        "Bảng 6. Danh sách chức năng theo tác nhân Khách hàng (Customer / User)",
        "Bảng 7. Danh sách chức năng theo nhóm vai trò Quản trị nội bộ",
        "Bảng 8. Danh sách chức năng tích hợp AI & Tác tử AI bên ngoài (dự kiến)",
        "Bảng 9 – Bảng 22. Đặc tả chi tiết 14 Use Case hệ thống (UC01 – UC14)",
        "Bảng 23. Danh mục thực thể dữ liệu cốt lõi EF Core Code First trên SQL Server",
        "Bảng 24. Thiết kế API / Controller các chức năng dùng chung",
        "Bảng 25. Thiết kế API / Controller phân hệ Khách hàng & Mua sắm AI",
        "Bảng 26. Thiết kế API / Controller phân hệ Quản trị, Kho & Vận hành",
        "Bảng 27. Bảng kịch bản kiểm thử hệ thống (System & Integration Test Cases)",
        "Bảng 28. Ma trận đối chiếu mức độ đáp ứng yêu cầu Assignment (G1–G8, Y1–Y4, N1–N4)",
    ]
    for item in tables_list:
        add_p(doc, item, align=WD_ALIGN_PARAGRAPH.LEFT)

    add_h1(doc, "DANH MỤC HÌNH", center=True)
    figs_list = [
        "Hình 1. Quy trình Waterfall với 6 cổng nghiệm thu W01–W06 của dự án Net108Khai",
        "Hình 2. Sơ đồ Use Case tổng quát hệ thống AI-Native Commerce",
        "Hình 3. Sơ đồ Use Case phân hệ Khách hàng (Guest & Customer)",
        "Hình 4. Sơ đồ Use Case phân hệ Quản trị nội bộ",
        "Hình 5. Sơ đồ Use Case tích hợp tác tử AI bên ngoài (dự kiến)",
        "Hình 6 – Hình 19. Sơ đồ Use Case chi tiết từ UC01 đến UC14",
        "Hình 20. Mô hình thực thể dữ liệu EF Core Code First cốt lõi",
        "Hình 21. Sơ đồ triển khai hệ thống (Deployment Diagram)",
        "Hình 22. Sơ đồ tổ chức ứng dụng (Appmap / Sitemap Navigation Flow)",
        "Hình 23. Mô hình kiến trúc công nghệ (Tech Stack Architecture)",
        "Hình 24 – Hình 25. Sơ đồ ERD và Sơ đồ tuần tự luồng nghiệp vụ chính",
        "Hình 26 – Hình 28. Thiết kế giao diện (UI Wireframe) các phân hệ",
    ]
    for item in figs_list:
        add_p(doc, item, align=WD_ALIGN_PARAGRAPH.LEFT)
    doc.add_page_break()

    # =========================================================================
    # PHẦN MỞ ĐẦU
    # =========================================================================
    add_h1(doc, "PHẦN MỞ ĐẦU")

    add_h2(doc, "1.1. Tính cấp thiết của đề tài")
    add_p(
        doc,
        "Thương mại điện tử hiện đại đòi hỏi độ chính xác tuyệt đối về danh mục sản phẩm, giá bán, tồn kho, trạng thái đơn hàng và phân quyền truy cập. Trong khi đó, người mua ngày càng mong muốn được tư vấn tự nhiên theo ngữ cảnh, thử sản phẩm trực quan trước khi đặt mua và nhận hỗ trợ nhanh chóng. AI tạo sinh (Generative AI) kết hợp thị giác máy tính (Computer Vision / 3D AR) giúp rút ngắn khoảng cách này, nhưng mọi kết quả gợi ý từ AI bắt buộc phải được backend kiểm chứng lại trên nguồn dữ liệu giao dịch chuẩn (Single Source of Truth).",
    )
    add_p(
        doc,
        "Xuất phát từ nhu cầu thực tế đó, Nhóm 5 lựa chọn đề tài \"Xây dựng hệ thống Thương mại Điện tử AI-Native (AI-Native Commerce)\" cho môn học NET108. Dự án tập trung xây dựng nền tảng thương mại điện tử hoàn chỉnh với Backend ASP.NET Core .NET 10 + SQL Server (EF Core Code First), Frontend React 19 + TypeScript + TailwindCSS, tích hợp Trợ lý mua sắm AI, Thử đồ 3D AR trực tiếp qua camera và Bảng điều khiển quản trị đa vai trò.",
    )

    add_h2(doc, "1.2. Mục tiêu của đề tài")
    add_bullet(
        doc,
        "Đặc tả và triển khai hoàn chỉnh nền tảng thương mại điện tử AI-Native, trong đó dữ liệu sản phẩm, giá bán, tồn kho và đơn hàng do Backend .NET 10 + SQL Server kiểm chứng chặt chẽ.",
        "Mục tiêu tổng quát: ",
    )
    add_bullet(
        doc,
        "Hỗ trợ trọn vẹn 5 nhóm chức năng cốt lõi của sàn thương mại điện tử: Sản phẩm (danh mục, biến thể, chi tiết), Tìm kiếm, Giỏ hàng, Đặt hàng (checkout idempotency, giữ tồn 30 phút, theo dõi/hủy đơn) và Liên hệ hỗ trợ (/contact), kết hợp Trợ lý mua sắm AI và Thử áo 3D AR qua webcam.",
        "Mục tiêu nghiệp vụ: ",
    )
    add_bullet(
        doc,
        "Mô hình hóa hệ thống đầy đủ bằng UML 2.5 (Use Case, ERD, Sequence, Deployment) và 14 bảng đặc tả SRS chi tiết, đối chiếu trực tiếp với mã nguồn thực tế.",
        "Mục tiêu phân tích & thiết kế: ",
    )
    add_bullet(
        doc,
        "Xây dựng kiến trúc mở, hỗ trợ phân quyền RBAC (Admin, CatalogManager, InventoryManager, SupportAgent), quản lý kho vận, outbox thông báo và sẵn sàng mở rộng kết nối tác tử AI bên ngoài theo cơ chế ủy quyền và kiểm toán.",
        "Mục tiêu kiến trúc & bảo mật: ",
    )

    add_h2(doc, "1.3. Đối tượng và phạm vi nghiên cứu")
    add_bullet(
        doc,
        "Kiến trúc thương mại điện tử tích hợp AI; luồng mua hàng khép kín; xác thực Identity Bearer Token & phân quyền RBAC; quản trị danh mục, biến thể, tồn kho đa kho và đơn hàng trên SQL Server.",
        "Đối tượng nghiên cứu: ",
    )
    add_bullet(
        doc,
        "Toàn bộ chu trình phát triển phần mềm của dự án Net108Khai từ khảo sát yêu cầu, thiết kế hệ thống, cài đặt Backend (src/Net108Khai.Api) và Frontend (Chatbot-Frontend), đến kiểm thử tích hợp và đóng gói triển khai Docker.",
        "Phạm vi báo cáo dự án: ",
    )

    add_h2(doc, "1.4. Phương pháp nghiên cứu và Mô hình phát triển dự án")
    add_p(
        doc,
        "Nhóm áp dụng kết hợp phương pháp nghiên cứu tài liệu chuẩn (Microsoft Learn, EF Core, React 19, MediaPipe), mô hình hóa UML 2.5 và quy trình phát triển Waterfall gồm 6 cổng nghiệm thu W01–W06. Mỗi cổng yêu cầu bằng chứng kiểm chứng cụ thể trước khi chuyển sang giai đoạn tiếp theo:",
    )
    add_bullet(doc, "Chốt phạm vi phát hành, loại sản phẩm, vai trò người dùng, chính sách giá/tồn/đơn và tiêu chí chấp nhận.", "W01 - Yêu cầu: ")
    add_bullet(doc, "Chốt mô hình miền, state machine đơn hàng, schema EF Core Code First trên SQL Server, hợp đồng API (/api/v1) và sơ đồ UML.", "W02 - Phân tích và thiết kế: ")
    add_bullet(doc, "Triển khai song song Backend (.NET 10, SQL Server, Docker) và Frontend (React 19, Vite, TailwindCSS, 3D AR Try-On, Admin Dashboard) theo hợp đồng API.", "W03 - Triển khai: ")
    add_bullet(doc, "Kiểm thử migration trên cơ sở dữ liệu sạch, smoke test API, phân quyền RBAC, xử lý tồn kho/đơn hàng đồng thời và kiểm thử giao diện Light/Dark Mode.", "W04 - Kiểm thử hệ thống: ")
    add_bullet(doc, "Nghiệm thu các kịch bản người dùng cuối (mua hàng, AI gợi ý, thử đồ 3D, liên hệ, quản trị) và đóng gói tài liệu vận hành, phương án rollback.", "W05 & W06 - Nghiệm thu và vận hành: ")

    add_image_bytes(doc, imgs.get(1), "Hình 1. Quy trình Waterfall với 6 cổng nghiệm thu W01–W06 của dự án Net108Khai")

    add_table(
        doc,
        ["Mã Jira", "Hạng mục triển khai đồ án NET108", "Giai đoạn", "Người phụ trách (MSSV)", "Trạng thái"],
        [
            ["NET-2", "[EPIC 1] Khảo sát, Đặc tả SRS (14 UCs) & Sơ đồ UML", "W01–W02", "Trần Phúc Thiên (TB02226)", "Hoàn thành"],
            ["NET-3", "Thiết kế CSDL SQL Server, EF Core Code First & Migrations", "W02–W03", "Cho Hoàng Hiếu Trung (TB02324)", "Hoàn thành"],
            ["NET-4", "Xây dựng Backend API (.NET 10): Auth, Catalog, Cart, Order, Warehouse", "W03", "Nguyễn Hoàng Quốc Anh (TB02232)", "Hoàn thành"],
            ["NET-5", "Xây dựng Frontend React 19: Storefront, AI Assistant, 3D AR, Contact", "W03", "Trần Phạm Hoàng Minh (TB02231)", "Hoàn thành"],
            ["NET-6", "Xây dựng Phân hệ Quản trị Admin, Kiểm thử tích hợp & Báo cáo cuối môn", "W04–W05", "Nguyễn Châu Văn Phát (TB02274) & Nhóm 5", "Hoàn thành"],
        ],
        caption="Bảng 1. Kế hoạch thực hiện và theo dõi tiến độ dự án NET108 theo cổng Waterfall W01–W06",
    )

    doc.add_page_break()

    # =========================================================================
    # PHẦN NỘI DUNG - CHƯƠNG 1
    # =========================================================================
    add_h1(doc, "PHẦN NỘI DUNG")
    add_h2(doc, "CHƯƠNG 1: GIỚI THIỆU DỰ ÁN VÀ CƠ SỞ LÝ THUYẾT")

    add_h3(doc, "1.1. Giới thiệu về Technical Stack")
    add_h4(doc, "1.1.1. Technical Stack là gì?")
    add_p(
        doc,
        "Technical Stack (Ngăn xếp công nghệ) là tập hợp các ngôn ngữ lập trình, framework, thư viện, hệ quản trị cơ sở dữ liệu và công cụ hạ tầng phối hợp chặt chẽ để xây dựng và vận hành một hệ thống phần mềm hoàn chỉnh. Một Technical Stack tiêu chuẩn bao gồm 4 tầng chính: Frontend (giao diện người dùng), Backend (xử lý nghiệp vụ và API), Database (lưu trữ và toàn vẹn dữ liệu) và DevOps/Infrastructure (đóng gói, triển khai, giám sát).",
    )
    add_h4(doc, "1.1.2. Một số Stack thông dụng và lựa chọn của dự án")
    add_bullet(doc, "MongoDB, ExpressJS, ReactJS, NodeJS — linh hoạt cho ứng dụng web JavaScript thời gian thực.", "MERN Stack: ")
    add_bullet(doc, "Linux, Apache, MySQL, PHP — ngăn xếp mã nguồn mở truyền thống cho các website vừa và nhỏ.", "LAMP Stack: ")
    add_bullet(
        doc,
        "C#, ASP.NET Core (.NET 10), Microsoft SQL Server, Entity Framework Core kết hợp React 19 + TypeScript — lựa chọn chính thức của dự án Net108Khai nhờ hiệu năng cao, tính chặt chẽ về kiểu dữ liệu (type safety), giao dịch ACID tin cậy và khả năng bảo mật doanh nghiệp.",
        ".NET Enterprise + React Modern Stack (Lựa chọn của dự án): ",
    )

    add_h3(doc, "1.2. Giới thiệu về AI-Native Commerce Stack")
    add_h4(doc, "1.2.1. Định nghĩa AI-Native Commerce Stack của Net108Khai")
    add_p(
        doc,
        "AI-Native Commerce Stack của Net108Khai được xây dựng theo kiến trúc tách biệt Frontend – Backend và chuyển đổi hoàn chỉnh sang hệ quản trị cơ sở dữ liệu SQL Server từ giai đoạn Lab 3 (thay thế baseline PostgreSQL 17 ở giai đoạn khảo sát đầu kỳ):",
    )
    add_bullet(doc, "ASP.NET Core trên .NET 10 (Minimal API), ASP.NET Core Identity (Bearer Token + RBAC), Entity Framework Core Code First.", "Backend API: ")
    add_bullet(doc, "Microsoft SQL Server với hệ thống EF Core Migrations quản lý chặt chẽ schema sản phẩm, biến thể, tồn kho đa kho, giỏ hàng, đơn hàng, vận chuyển, đổi trả và thông báo.", "Cơ sở dữ liệu: ")
    add_bullet(doc, "React 19, TypeScript (strict mode), Vite, TailwindCSS, Motion, hỗ trợ Light/Dark Mode và responsive trên 5 mốc màn hình.", "Frontend Web: ")
    add_bullet(doc, "Endpoint AI gợi ý sản phẩm theo SKU (đối chiếu giá/tồn thực tế từ DB) và tính năng Thử áo 3D AR trực tiếp qua webcam sử dụng MediaPipe PoseLandmarker + @google/model-viewer.", "Tầng AI & 3D AR: ")
    add_bullet(doc, "Docker Compose (API, SQL Server, Mailpit SMTP thử nghiệm) và bộ kịch bản smoke test tự động bằng PowerShell.", "Hạ tầng & Kiểm thử: ")

    add_h4(doc, "1.2.2. Cách thức hoạt động của hệ thống")
    add_p(
        doc,
        "Người dùng truy cập cửa hàng trên React 19 để duyệt danh mục, tìm kiếm sản phẩm, xem chi tiết biến thể, thử áo 3D AR qua camera hoặc hỏi Trợ lý AI. Khi người dùng đăng ký, xác nhận email qua mã OTP (Mailpit/SMTP) và đăng nhập, hệ thống cấp Identity Bearer Token. Mọi thao tác thêm giỏ, đặt hàng (kèm Idempotency-Key), giữ tồn kho 30 phút và hủy đơn đều được Backend kiểm tra lại giá và tồn kho trực tiếp trên SQL Server trong transaction.",
    )

    add_h4(doc, "1.2.3. Vai trò của AI và nguyên tắc kiểm chứng dữ liệu")
    add_p(
        doc,
        "AI đóng vai trò hỗ trợ khám phá sản phẩm và tư vấn ngữ cảnh, nhưng tuyệt đối không tự quyết định giá bán, tồn kho hay thanh toán. Mọi SKU do AI đề xuất đều được Backend đối chiếu lại trong bảng ProductVariants trước khi trả về giao diện người dùng, giúp loại bỏ hoàn toàn rủi ro ảo giác giá (Price Hallucination).",
    )

    add_h3(doc, "1.3. Ứng dụng AI trong tìm kiếm thông tin và khảo sát kỹ thuật")
    add_p(
        doc,
        "Trong quá trình thực hiện đồ án, nhóm sử dụng có kiểm soát các công cụ AI để tham khảo cấu trúc SRS, đối chiếu mẫu thiết kế RBAC và kiểm tra kịch bản ngoại lệ. Mọi kết quả từ AI đều được kiểm chứng lại với tài liệu chính thức của Microsoft Learn và mã nguồn thực tế trong repository.",
    )
    add_table(
        doc,
        ["STT", "Công cụ AI", "Mục đích & Nội dung Prompt tham khảo", "Kết quả tiếp thu & Kiểm chứng"],
        [
            ["1", "Perplexity AI", "Tra cứu chuẩn cấu trúc bảng đặc tả SRS 10 trường cho bài tập lớn FPT Polytechnic.", "Chuẩn hóa khuôn bảng đặc tả 14 Use Cases trong Chương 2."],
            ["2", "ChatGPT", "Phân tích kiến trúc AI-Native Commerce, tách biệt nguồn sự thật giao dịch và tầng gợi ý AI.", "Áp dụng nguyên tắc Backend kiểm chứng SKU/giá/tồn từ SQL Server."],
            ["3", "Google Gemini", "Thiết kế ma trận phân quyền RBAC (Admin, CatalogManager, InventoryManager, SupportAgent) và kịch bản ngoại lệ.", "Triển khai chính sách phân quyền thực tế trong ASP.NET Core Identity."],
        ],
        caption="Bảng 2. Nhật ký Prompting khảo sát và đối chiếu kỹ thuật bằng công cụ AI",
    )

    add_h3(doc, "1.4. Giới thiệu tổng quan hệ thống AI-Native Commerce")
    add_h4(doc, "1.4.1. Tác nhân tương tác với hệ thống (Actors)")
    add_table(
        doc,
        ["Tác nhân (Actor)", "Phân loại vai trò", "Mô tả trách nhiệm & Quyền hạn thực tế"],
        [
            ["Khách vãng lai (Guest)", "Người dùng chưa đăng nhập", "Xem danh mục, tìm kiếm sản phẩm, xem chi tiết, thử áo 3D AR, gửi yêu cầu liên hệ (/contact), đăng ký và xác nhận email."],
            ["Khách hàng (Customer)", "Người dùng đã đăng nhập", "Quản lý giỏ hàng, đặt hàng (Checkout Idempotency), xem/hủy đơn hàng, yêu cầu đổi trả, nhận thông báo và nhận gợi ý từ Trợ lý AI."],
            ["Quản trị nội bộ", "Admin, CatalogManager, InventoryManager, SupportAgent", "Quản lý sản phẩm/biến thể, điều chỉnh tồn kho & phiếu kho đa kho, duyệt đơn bán hàng, xem báo cáo thống kê và quản trị người dùng/phân quyền."],
            ["Dịch vụ ngoài & Tác tử AI", "SMTP/Mailpit, OAuth, AI Provider, Tác tử ngoài (dự kiến)", "Gửi email xác nhận/khôi phục mật khẩu, cung cấp gợi ý AI theo SKU; cổng thanh toán và tác tử đặt hàng tự động là hạng mục mở rộng."],
        ],
        caption="Bảng 3. Phân loại các tác nhân (Actors) tương tác với hệ thống AI-Native Commerce",
    )

    add_h4(doc, "1.4.2. Danh mục 16 module chức năng và trạng thái triển khai")
    add_table(
        doc,
        ["Phân hệ", "Mã", "Tên Module", "Phạm vi nghiệp vụ & Trạng thái hiện tại"],
        [
            ["Khách hàng", "M01", "Identity & Auth", "Đăng ký, xác nhận email OTP, đăng nhập Bearer Token, quên mật khẩu, RBAC. [Đã triển khai]"],
            ["Khách hàng", "M02", "Product & Catalog", "Danh mục, sản phẩm, biến thể SKU, thuộc tính, giá VND, tồn kho. [Đã triển khai]"],
            ["Khách hàng", "M03", "Search & 3D AR Try-On", "Tìm kiếm sản phẩm theo từ khóa/bộ lọc và thử áo 3D AR trực tiếp qua webcam. [Đã triển khai]"],
            ["Khách hàng", "M04", "AI Shopping Assistant", "Trợ lý mua sắm gợi ý SKU đối chiếu DB, giao diện chat trực quan. [Đã triển khai]"],
            ["Giao dịch", "M05", "Pricing & Checkout Quote", "Chốt giá biến thể, snapshot báo giá checkout và khuyến mãi hiển thị. [Đã triển khai]"],
            ["Giao dịch", "M06", "Cart & Checkout", "Giỏ hàng, đặt hàng kèm Idempotency-Key, tạo đơn pending_payment giữ tồn 30 phút. [Đã triển khai]"],
            ["Giao dịch", "M07", "Order Management", "Xem danh sách/chi tiết đơn hàng, hủy đơn hoàn tồn, xử lý hết hạn tự động. [Đã triển khai]"],
            ["Giao dịch", "M08", "Payment & Settlement", "Tích hợp cổng thanh toán trực tuyến (VNPay/MoMo/VietQR). [Hướng mở rộng]"],
            ["Vận hành", "M09", "Warehouse & Inventory", "Tồn kho đa kho, nhà cung cấp, phiếu nhập/xuất kho, đối soát tồn kho. [Đã triển khai]"],
            ["Vận hành", "M10", "Support, Contact & Returns", "Trang Liên hệ (/contact) lưu mã phiếu #LH-..., quản lý yêu cầu đổi trả (ReturnCases). [Đã triển khai]"],
            ["Vận hành", "M11", "Seller Applications", "Đăng ký gian hàng nhà bán (SellerApplications) và SKU theo seller. [Đã triển khai API]"],
            ["AI & Dữ liệu", "M12", "Notifications & Outbox", "Hàng đợi CommerceOutbox và thông báo người dùng (CommerceNotifications). [Đã triển khai]"],
            ["AI & Dữ liệu", "M13", "Knowledge Base & AI Logs", "Quản lý tài liệu tri thức (KnowledgeDocuments) và nhật ký gọi AI (AiInvocations). [Đã triển khai API]"],
            ["AI & Dữ liệu", "M14", "Admin Dashboard & Reports", "Thống kê tổng quan doanh thu, đơn hàng, người dùng trên giao diện Admin. [Đã triển khai]"],
            ["AI & Dữ liệu", "M15", "Agentic Commerce (ACP)", "Giao thức kết nối tác tử AI bên ngoài theo ủy quyền giới hạn. [Hướng mở rộng]"],
            ["AI & Dữ liệu", "M16", "Admin & Governance", "Quản lý tài khoản, phân quyền RBAC và cấu hình hệ thống. [Đã triển khai]"],
        ],
        caption="Bảng 4. Danh mục 16 module chức năng và trạng thái triển khai thực tế",
    )

    doc.add_page_break()

    # =========================================================================
    # CHƯƠNG 2: KHẢO SÁT VÀ PHÂN TÍCH YÊU CẦU
    # =========================================================================
    add_h2(doc, "CHƯƠNG 2: KHẢO SÁT VÀ PHÂN TÍCH YÊU CẦU")

    add_h3(doc, "2.1. Sơ đồ Use Cases")
    add_p(
        doc,
        "Nhóm 5 tuân thủ chuẩn UML 2.5 (Actor, Use Case, System Boundary, Association) để mô hình hóa toàn bộ tương tác giữa người dùng, quản trị viên và các dịch vụ ngoài với hệ thống Net108Khai.",
    )
    add_image_bytes(doc, imgs.get(2), "Hình 2. Sơ đồ Use Case tổng quát hệ thống AI-Native Commerce")
    add_image_bytes(doc, imgs.get(3), "Hình 3. Sơ đồ Use Case phân hệ Khách hàng (Guest & Customer)")
    add_image_bytes(doc, imgs.get(4), "Hình 4. Sơ đồ Use Case phân hệ Quản trị nội bộ")
    add_image_bytes(doc, imgs.get(5), "Hình 5. Sơ đồ Use Case tích hợp tác tử AI bên ngoài (dự kiến)")

    add_h4(doc, "2.1.1. Phân loại danh sách chức năng theo từng Actor")
    add_table(
        doc,
        ["STT", "Tên chức năng (Guest)", "Mô tả nghiệp vụ"],
        [
            ["1", "Xem danh sách & chi tiết sản phẩm", "Duyệt sản phẩm theo danh mục, xem biến thể màu sắc/kích cỡ và tồn kho thực."],
            ["2", "Tìm kiếm sản phẩm", "Tìm kiếm nhanh theo tên, từ khóa, bộ lọc danh mục và khoảng giá."],
            ["3", "Thử áo 3D AR qua webcam", "Trải nghiệm thử trang phục 3D theo khung vai bằng MediaPipe & model-viewer."],
            ["4", "Gửi yêu cầu Liên hệ (/contact)", "Gửi biểu mẫu hỗ trợ có kiểm tra hợp lệ tiếng Việt và tra cứu lịch sử mã phiếu #LH-..."],
            ["5", "Đăng ký & Xác nhận email", "Tạo tài khoản mới và xác thực bằng mã OTP hiệu lực 15 phút."],
        ],
        caption="Bảng 5. Danh sách chức năng theo tác nhân Khách vãng lai (Guest)",
    )
    add_table(
        doc,
        ["STT", "Tên chức năng (Customer)", "Mô tả nghiệp vụ"],
        [
            ["1", "Đăng nhập / Đăng xuất / Quên mật khẩu", "Xác thực bằng Identity Bearer Token, hỗ trợ cấp lại mật khẩu qua mã email."],
            ["2", "Tương tác Trợ lý mua sắm AI", "Hỏi đáp nhu cầu mua sắm và nhận danh sách SKU gợi ý đã kiểm chứng giá/tồn."],
            ["3", "Quản lý giỏ hàng", "Thêm/cập nhật số lượng/xóa biến thể sản phẩm, tự động tính tổng tạm tính."],
            ["4", "Đặt hàng (Checkout)", "Tạo đơn hàng pending_payment kèm Idempotency-Key, giữ tồn kho tối đa 30 phút."],
            ["5", "Theo dõi đơn hàng & Đổi trả", "Xem lịch sử đơn hàng, hủy đơn chờ thanh toán và gửi yêu cầu đổi trả."],
        ],
        caption="Bảng 6. Danh sách chức năng theo tác nhân Khách hàng (Customer / User)",
    )
    add_table(
        doc,
        ["STT", "Tên chức năng (Quản trị nội bộ)", "Mô tả nghiệp vụ"],
        [
            ["1", "Quản lý danh mục & sản phẩm", "Tạo, sửa, xuất bản, ngừng bán sản phẩm và thuộc tính biến thể (Admin/CatalogManager)."],
            ["2", "Quản lý kho & tồn kho đa kho", "Điều chỉnh tồn kho, lập phiếu nhập/xuất kho, đối soát và quản lý nhà cung cấp (InventoryManager)."],
            ["3", "Quản lý đơn hàng & Vận chuyển", "Theo dõi đơn hàng, cập nhật thông tin giao vận và xử lý yêu cầu đổi trả (Admin/SupportAgent)."],
            ["4", "Quản lý tài khoản & Phân quyền RBAC", "Xem danh sách người dùng, gán/thu hồi vai trò và cấu hình hệ thống (Admin)."],
            ["5", "Báo cáo thống kê", "Xem tổng quan doanh thu, số lượng đơn hàng và hiệu quả vận hành trên Admin Dashboard."],
        ],
        caption="Bảng 7. Danh sách chức năng theo nhóm vai trò Quản trị nội bộ",
    )
    add_table(
        doc,
        ["STT", "Tên chức năng (AI & Tác tử ngoài)", "Mô tả nghiệp vụ"],
        [
            ["1", "Gợi ý SKU chuẩn hóa", "AI Provider phân tích nhu cầu và chọn SKU; Backend đối chiếu DB trước khi phản hồi."],
            ["2", "Nhật ký gọi AI (AiInvocations)", "Ghi nhận lịch sử truy vấn và phản hồi AI phục vụ giám sát chi phí và chất lượng."],
            ["3", "Giao dịch qua tác tử ngoài (ACP)", "Phạm vi mở rộng: cho phép tác tử bên ngoài lập giỏ hàng dưới ủy quyền giới hạn của khách."],
        ],
        caption="Bảng 8. Danh sách chức năng tích hợp AI & Tác tử AI bên ngoài (dự kiến)",
    )

    # 2.2 SRS 14 Use Cases
    add_h3(doc, "2.2. Đặc tả yêu cầu hệ thống (SRS — 14 Use Cases)")
    use_cases = [
        ("UC01", "Đăng ký và xác nhận email", "Đã triển khai", "Khách vãng lai; Dịch vụ Email (Mailpit/SMTP)", "Khách chọn Đăng ký tài khoản.", "Email chưa tồn tại trong hệ thống.", "Tài khoản được tạo ở trạng thái chờ xác nhận email; chỉ đăng nhập sau khi xác thực OTP.", "Nhập email/mật khẩu -> Backend tạo user, phát mã xác nhận 15 phút -> Người dùng nhập mã -> Kích hoạt tài khoản.", "Email trùng: báo lỗi 409; Mã hết hạn: yêu cầu gửi lại mã.", "Giới hạn tần suất gửi mã, không ghi mật khẩu/OTP vào log.", 6),
        ("UC02", "Đăng nhập hệ thống", "Đã triển khai", "Người dùng; OAuth Provider (tùy cấu hình)", "Người dùng chọn Đăng nhập.", "Tài khoản đã xác nhận email.", "Cấp Identity Bearer access/refresh token kèm claims vai trò.", "Nhập email/mật khẩu -> Backend xác minh Identity -> Trả token phiên làm việc.", "Sai mật khẩu: trả 401 và gợi ý khôi phục mật khẩu.", "Khóa tạm thời khi nhập sai nhiều lần; không lưu secret ở client.", 7),
        ("UC03", "Khôi phục mật khẩu", "Đã triển khai", "Người dùng; Dịch vụ Email", "Người dùng chọn Quên mật khẩu.", "Có email đã đăng ký.", "Mật khẩu mới được cập nhật sau khi xác thực mã OTP.", "Gửi email yêu cầu -> Nhận mã hiệu lực 15 phút -> Nhập mã và mật khẩu mới -> Backend cập nhật.", "Mã hết hạn hoặc sai: yêu cầu phát mã mới.", "Phản hồi trung lập không tiết lộ email có tồn tại hay không.", 8),
        ("UC04", "Tìm kiếm sản phẩm", "Đã triển khai tìm kiếm văn bản/lọc; Semantic AI mở rộng", "Khách vãng lai; Khách hàng", "Người dùng nhập từ khóa hoặc chọn bộ lọc.", "Có sản phẩm đang xuất bản trong SQL Server.", "Hiển thị danh sách sản phẩm khớp điều kiện.", "Nhập từ khóa q -> Gọi GET /api/v1/products?q= -> Hiển thị kết quả kèm giá VND và tồn kho.", "Không có kết quả: hiển thị trạng thái rỗng và gợi ý sản phẩm nổi bật.", "Luôn lấy giá và tồn kho trực tiếp từ SQL Server.", 9),
        ("UC05", "Tương tác Trợ lý mua sắm AI", "Đã triển khai API gợi ý SKU & UI Chat", "Khách hàng; AI Provider", "Khách hàng gửi câu hỏi tư vấn.", "Đã đăng nhập; AI Provider được cấu hình (hoặc fallback).", "Trả danh sách sản phẩm gợi ý kèm lý do và nút thêm giỏ.", "Gửi nhu cầu -> POST /api/v1/assistant/recommend -> AI chọn SKU -> Backend kiểm chứng giá/tồn trong DB -> Trả kết quả.", "AI Provider lỗi/chưa cấu hình: trả mã 503/502 rõ ràng trên UI.", "Cấm AI tự bịa giá, tồn kho hoặc tự ý tạo đơn hàng.", 10),
        ("UC06", "Quản lý giỏ hàng", "Đã triển khai", "Khách hàng", "Khách thêm sản phẩm hoặc mở giỏ hàng.", "Đã đăng nhập; biến thể sản phẩm đang active.", "Giỏ hàng cập nhật số lượng và tổng tiền tạm tính.", "Tạo/xem giỏ -> Thêm/đổi số lượng (1–99) hoặc xóa (0) -> Hiển thị tổng tạm tính.", "Giá/tồn thay đổi sau khi thêm giỏ: kiểm tra lại tại bước Checkout.", "Chỉ chủ sở hữu giỏ hàng mới có quyền truy cập; không khóa tồn tại bước giỏ.", 11),
        ("UC07", "Đặt hàng (Checkout)", "Đã triển khai", "Khách hàng", "Khách nhấn Đặt hàng từ giỏ hàng.", "Giỏ hàng hợp lệ; có header Idempotency-Key.", "Tạo đơn hàng trạng thái pending_payment, chốt giá và trừ tồn trong transaction (hạn 30 phút).", "Gửi POST /api/v1/carts/{id}/checkout -> Backend kiểm tra tồn & chốt giá -> Tạo Order & OrderItems -> Trả mã đơn.", "Gửi trùng Idempotency-Key: trả lại đúng đơn đã tạo; Thiếu hàng: trả 409 Conflict.", "OrderExpiryWorker tự động hủy và hoàn tồn cho đơn quá hạn 30 phút.", 12),
        ("UC08", "Thanh toán trực tuyến", "Hướng mở rộng (tích hợp giai đoạn cuối)", "Khách hàng; Cổng thanh toán", "Khách chọn thanh toán cho đơn pending_payment.", "Đơn hàng chưa hết hạn 30 phút.", "Chỉ cập nhật trạng thái đã thanh toán sau khi xác minh webhook hợp lệ.", "Chọn phương thức -> Chuyển cổng thanh toán -> Nhận webhook -> Xác minh chữ ký & số tiền -> Cập nhật đơn.", "Khách hủy hoặc lỗi giao dịch: giữ trạng thái chờ thanh toán cho phép thử lại.", "Không tin tưởng tham số redirect từ trình duyệt.", 13),
        ("UC09", "Tra cứu đơn hàng & Theo dõi vận chuyển", "Đã triển khai xem/hủy đơn & Shipment API", "Khách hàng; Đơn vị vận chuyển", "Khách mở mục Đơn hàng của tôi.", "Đã đăng nhập.", "Hiển thị danh sách và chi tiết đơn hàng thuộc người dùng.", "Gọi GET /api/v1/orders và GET /api/v1/orders/{id} -> Hiển thị trạng thái, sản phẩm, tổng tiền và nút hủy (nếu pending_payment).", "Truy cập đơn của người khác: trả 404 Not Found.", "Đảm bảo cách ly dữ liệu theo UserId ở tầng truy vấn.", 14),
        ("UC10", "Quản lý danh mục, sản phẩm & kho", "Đã triển khai", "Admin; CatalogManager; InventoryManager", "Quản trị viên mở trang quản lý sản phẩm/kho.", "Tài khoản có vai trò phù hợp.", "Sản phẩm, biến thể hoặc biến động tồn kho được lưu vào SQL Server.", "Tạo/sửa/xuất bản sản phẩm; điều chỉnh tồn kho hoặc lập phiếu kho -> Ghi nhận InventoryMovement.", "Dữ liệu SKU trùng hoặc giá âm: từ chối với mã 400.", "Kiểm tra phân quyền RBAC trên từng endpoint quản trị.", 15),
        ("UC11", "Quản lý xử lý đơn hàng & Đổi trả", "Đã triển khai API Shipment & ReturnCases", "Admin; SupportAgent", "Nhân viên mở danh sách đơn hàng/đổi trả.", "Có vai trò Admin hoặc SupportAgent.", "Trạng thái đơn hàng/vận đơn/đổi trả được cập nhật hợp lệ.", "Xem đơn -> Cập nhật trạng thái xử lý, mã vận đơn hoặc phê duyệt yêu cầu đổi trả.", "Chuyển trạng thái sai quy trình: hệ thống từ chối.", "Lưu vết người thao tác và thời điểm cập nhật.", 16),
        ("UC12", "Quản lý tài khoản và phân quyền RBAC", "Đã triển khai", "Admin", "Admin mở màn hình Quản lý người dùng.", "Đã xác thực với vai trò Admin.", "Vai trò người dùng được gán/thu hồi chính xác.", "Xem danh sách người dùng -> Gán/thu hồi vai trò (Admin, CatalogManager, InventoryManager, SupportAgent).", "Vai trò không hợp lệ hoặc tự thu hồi quyền Admin cuối cùng: từ chối.", "Mọi thay đổi quyền có hiệu lực theo chính sách token.", 17),
        ("UC13", "Báo cáo thống kê & Tổng quan", "Đã triển khai Admin Overview & Reports", "Admin", "Admin mở màn hình Báo cáo/Tổng quan.", "Có vai trò Admin.", "Hiển thị chỉ số tổng quan doanh thu, đơn hàng, tồn kho và người dùng.", "Chọn kỳ thống kê -> Gọi API tổng hợp -> Hiển thị biểu đồ và số liệu.", "Chưa có dữ liệu phát sinh: hiển thị trạng thái rỗng rõ ràng.", "Tách biệt đơn pending_payment khỏi doanh thu thực nhận.", 18),
        ("UC14", "Giao dịch qua tác tử AI bên ngoài (ACP)", "Hướng mở rộng", "Khách hàng; Tác tử AI bên ngoài", "Tác tử ngoài gửi yêu cầu theo ủy quyền.", "Có mã ủy quyền giới hạn ngân sách và thời hạn.", "Chỉ tạo đơn sau khi người dùng xác nhận trực tiếp.", "Tác tử tra cứu sản phẩm -> Đề xuất giỏ hàng -> Backend kiểm tra quyền/giá/tồn -> Người dùng xác nhận.", "Vượt hạn mức ngân sách hoặc thiếu xác nhận: dừng giao dịch.", "Không cho phép tác tử bên ngoài tự động thanh toán.", 19),
    ]
    for idx_uc, (uc_id, name, status, actors, trigger, pre, post, main_f, alt_f, exc_f, img_idx) in enumerate(use_cases, start=1):
        add_h4(doc, f"2.2.{idx_uc}. Use Case {idx_uc}: {name} ({uc_id})")
        add_image_bytes(doc, imgs.get(img_idx), f"Hình {img_idx}. Sơ đồ Use Case {uc_id}: {name}", width_inches=5.2)
        add_table(
            doc,
            ["Thuộc tính", "Nội dung đặc tả"],
            [
                ["Use Case ID", uc_id],
                ["Tên Use Case", name],
                ["Trạng thái", status],
                ["Actors", actors],
                ["Trigger", trigger],
                ["Pre-conditions", pre],
                ["Post-conditions", post],
                ["Main Flow", main_f],
                ["Alternative Flow", alt_f],
                ["Exception / Security", exc_f],
            ],
            caption=f"Bảng {8 + idx_uc}. Đặc tả chi tiết {uc_id} — {name}",
        )

    # 2.3 Entities
    add_h3(doc, "2.3. Xác định các thực thể dữ liệu cốt lõi (EF Core Code First — SQL Server)")
    add_p(
        doc,
        "Từ giai đoạn Lab 3 đến hoàn thiện dự án, toàn bộ mô hình dữ liệu Commerce đã được chuẩn hóa trên Microsoft SQL Server bằng EF Core Code First với đầy đủ các bảng nghiệp vụ cốt lõi và mở rộng:",
    )
    add_table(
        doc,
        ["STT", "Nhóm nghiệp vụ", "Tên thực thể (Entity)", "Mô tả nghiệp vụ", "Thuộc tính chính"],
        [
            ["1", "Identity", "CommerceUser / IdentityRole", "Tài khoản người dùng và vai trò RBAC", "Id, Email, PasswordHash, PhoneNumber, RoleName"],
            ["2", "Identity", "EmailCodeChallenge / ExternalLoginTicket", "Mã xác thực OTP 15 phút & vé đăng nhập ngoài", "Id, CodeHash, UserId, ExpiresAt, RedeemedAt"],
            ["3", "Catalog", "Product / ProductVariant", "Sản phẩm và biến thể SKU, giá VND, tồn kho", "Id, Name, IsPublished, Sku, PriceVnd, Stock, Attributes"],
            ["4", "Catalog", "ReadingSample", "Dữ liệu đọc thử cho danh mục sách", "Id, ProductId, Title, ContentPreview"],
            ["5", "Shopping", "Cart / CartItem", "Giỏ hàng và chi tiết dòng giỏ hàng", "CartId, UserId, VariantId, Quantity"],
            ["6", "Order", "Order / OrderItem / CheckoutBatch", "Đơn hàng pending_payment, chốt giá & lô checkout", "Id, UserId, IdempotencyKey, TotalVnd, Status, ExpiresAt"],
            ["7", "Order", "CheckoutQuoteSnapshot", "Bản chụp báo giá tại thời điểm đặt hàng", "Id, CartId, SubtotalVnd, CreatedAt"],
            ["8", "Warehouse", "WarehouseBalance / WarehouseSupplier", "Tồn kho theo từng kho và nhà cung cấp", "WarehouseId, VariantId, QuantityOnHand, SupplierId"],
            ["9", "Warehouse", "StockDocument / InventoryMovement", "Phiếu nhập xuất kho và lịch sử biến động tồn", "Id, DocumentType, VariantId, Delta, Reason, OrderId"],
            ["10", "Fulfillment", "OrderShipment / ReturnCase", "Thông tin giao vận đơn hàng và yêu cầu đổi trả", "Id, OrderId, TrackingCode, Status, Reason"],
            ["11", "Seller & AI", "SellerApplication / KnowledgeDocument / AiInvocation", "Đăng ký nhà bán, tri thức AI và nhật ký gọi AI", "Id, UserId, Status, Prompt, Model, CreatedAt"],
            ["12", "Messaging", "CommerceOutbox / CommerceNotification", "Hàng đợi sự kiện outbox và thông báo người dùng", "Id, EventType, Payload, ProcessedAt, IsRead"],
        ],
        caption="Bảng 23. Danh mục thực thể dữ liệu cốt lõi EF Core Code First trên SQL Server",
    )
    add_image_bytes(doc, imgs.get(20), "Hình 20. Mô hình thực thể dữ liệu EF Core Code First cốt lõi")

    doc.add_page_break()

    # =========================================================================
    # CHƯƠNG 3: THIẾT KẾ HỆ THỐNG
    # =========================================================================
    add_h2(doc, "CHƯƠNG 3: THIẾT KẾ HỆ THỐNG")

    add_h3(doc, "3.1. Thiết kế tổng thể")
    add_h4(doc, "3.1.1. Sơ đồ triển khai (Deployment Diagram)")
    add_p(
        doc,
        "Hệ thống triển khai theo mô hình tách biệt Frontend (React 19 / Vite) gọi RESTful API (/api/v1) tới Backend ASP.NET Core .NET 10. Backend kết nối trực tiếp tới Microsoft SQL Server (qua EF Core Code First), Mailpit SMTP để kiểm thử email và AI Provider (khi cấu hình khóa API).",
    )
    add_image_bytes(doc, imgs.get(21), "Hình 21. Sơ đồ triển khai hệ thống (Deployment Diagram)")

    add_h4(doc, "3.1.2. Sơ đồ tổ chức ứng dụng (Appmap / Sitemap)")
    add_p(
        doc,
        "Cấu trúc điều hướng ứng dụng bao gồm 4 nhánh chính: Phân hệ Dùng chung (Trang chủ, Đăng nhập/Đăng ký, Tìm kiếm, Liên hệ /contact), Phân hệ Khách hàng & Mua sắm (Chi tiết sản phẩm, Thử áo 3D AR, Trợ lý AI, Giỏ hàng, Checkout, Đơn hàng), Phân hệ Kho/Nhà bán và Phân hệ Quản trị (Admin Dashboard, Users, Reports, Settings).",
    )
    add_image_bytes(doc, imgs.get(22), "Hình 22. Sơ đồ tổ chức ứng dụng (Appmap / Sitemap Navigation Flow)")

    add_h4(doc, "3.1.3. Mô hình công nghệ (Tech Stack Architecture)")
    add_image_bytes(doc, imgs.get(23), "Hình 23. Mô hình kiến trúc công nghệ (Tech Stack Architecture)")

    add_h3(doc, "3.2. Thiết kế Cơ sở dữ liệu (ERD) và Sơ đồ tuần tự (Sequence Diagram)")
    add_p(
        doc,
        "Các sơ đồ ERD và Sequence dưới đây minh họa mối quan hệ giữa các bảng trên SQL Server và luồng tương tác tuần tự khi khách hàng thực hiện tìm kiếm, thêm giỏ hàng và đặt hàng an toàn với Idempotency-Key.",
    )
    add_image_file(doc, os.path.join(LAB2_DIR, "Lab2_Hinh_01.png"), "Hình 24. Sơ đồ thực thể liên kết (ERD) hệ thống AI-Native Commerce", 5.6)
    add_image_file(doc, os.path.join(LAB2_DIR, "Lab2_Hinh_04.png"), "Hình 25. Sơ đồ tuần tự (Sequence Diagram) luồng nghiệp vụ chính", 5.6)

    add_h3(doc, "3.3. Thiết kế UI (Giao diện) và API / Controller (Tương tác)")
    add_h4(doc, "3.3.1. Các chức năng dùng chung")
    add_table(
        doc,
        ["Mã CTL", "Tên chức năng", "Phương thức & Endpoint", "Handler / Module", "Luồng dữ liệu & Phản hồi"],
        [
            ["CTL-01", "Đăng ký", "POST /api/v1/auth/register", "AuthEndpoints", "Tạo tài khoản, gửi mã xác nhận OTP hiệu lực 15 phút."],
            ["CTL-02", "Đăng nhập", "POST /api/v1/auth/login", "AuthEndpoints", "Cấp Identity Bearer access/refresh token kèm claims vai trò."],
            ["CTL-03", "Quên mật khẩu", "POST /api/v1/auth/forgotPassword", "AuthEndpoints", "Gửi mã khôi phục qua email SMTP/Mailpit."],
            ["CTL-04", "Tìm kiếm sản phẩm", "GET /api/v1/products?q=", "CommerceEndpoints", "Truy vấn sản phẩm đã xuất bản kèm biến thể và tồn kho."],
            ["CTL-05", "Liên hệ hỗ trợ", "Route /contact (Client + Ticket)", "ContactPageView.tsx", "Validate biểu mẫu tiếng Việt, lưu lịch sử mã phiếu #LH-..."],
        ],
        caption="Bảng 24. Thiết kế API / Controller các chức năng dùng chung",
    )
    add_image_bytes(doc, imgs.get(24), "Hình 26. Thiết kế giao diện (UI Wireframe) các chức năng dùng chung")

    add_h4(doc, "3.3.2. Phân hệ Khách hàng & Mua sắm AI")
    add_table(
        doc,
        ["Mã CTL", "Tên chức năng", "Phương thức & Endpoint", "Handler / Module", "Luồng dữ liệu & Phản hồi"],
        [
            ["CTL-06", "AI gợi ý sản phẩm", "POST /api/v1/assistant/recommend", "AiInvocationEndpoints", "AI chọn SKU, Backend đối chiếu giá/tồn từ SQL Server."],
            ["CTL-07", "Quản lý giỏ hàng", "PUT /api/v1/carts/{id}/items/{variantId}", "CommerceEndpoints", "Cập nhật số lượng 1–99 hoặc xóa; tính tổng tạm tính."],
            ["CTL-08", "Đặt hàng", "POST /api/v1/carts/{id}/checkout", "CheckoutBatchEndpoints", "Bắt buộc Idempotency-Key; tạo đơn pending_payment giữ tồn 30 phút."],
            ["CTL-09", "Xem & Hủy đơn", "GET /api/v1/orders/{id}", "CommerceEndpoints", "Lọc theo UserId; cho phép hủy đơn chờ thanh toán và hoàn tồn."],
            ["CTL-10", "Thử áo 3D AR", "Modal LiveCameraTryOn", "LiveCameraTryOn.tsx", "Webcam + MediaPipe PoseLandmarker + model-viewer (.glb) + xuất ảnh PNG."],
        ],
        caption="Bảng 25. Thiết kế API / Controller phân hệ Khách hàng & Mua sắm AI",
    )
    add_image_bytes(doc, imgs.get(25), "Hình 27. Thiết kế giao diện phân hệ Khách hàng và Mua sắm AI")

    add_h4(doc, "3.3.3. Phân hệ Quản trị, Kho & Vận hành")
    add_table(
        doc,
        ["Mã CTL", "Tên chức năng", "Phương thức & Endpoint", "Handler / Module", "Luồng dữ liệu & Phản hồi"],
        [
            ["CTL-11", "Tổng quan Admin", "GET /api/v1/admin/overview", "AdminOverviewEndpoints", "Tổng hợp số liệu đơn hàng, doanh thu, sản phẩm và tồn kho."],
            ["CTL-12", "Quản lý sản phẩm", "POST /api/v1/admin/products", "CommerceEndpoints", "Tạo/sửa/xuất bản/ngừng bán sản phẩm (CatalogManager/Admin)."],
            ["CTL-13", "Quản lý kho & Phiếu kho", "POST /api/v1/admin/warehouses/...", "WarehouseEndpoints / StockDocumentEndpoints", "Nhập/xuất kho, điều chỉnh tồn và đối soát tồn kho đa kho."],
            ["CTL-14", "Quản lý nhân sự & Quyền", "GET/POST /api/v1/admin/staff", "AdminStaffEndpoints", "Quản trị tài khoản và phân quyền RBAC (Admin)."],
            ["CTL-15", "Vận chuyển & Đổi trả", "/api/v1/shipments & /api/v1/returns", "ShipmentEndpoints / ReturnEndpoints", "Cập nhật trạng thái giao vận và xử lý yêu cầu đổi trả."],
        ],
        caption="Bảng 26. Thiết kế API / Controller phân hệ Quản trị, Kho & Vận hành",
    )
    add_image_bytes(doc, imgs.get(26), "Hình 28. Thiết kế giao diện phân hệ Quản trị")

    doc.add_page_break()

    # =========================================================================
    # CHƯƠNG 4: CÀI ĐẶT VÀ KIỂM THỬ
    # =========================================================================
    add_h2(doc, "CHƯƠNG 4: CÀI ĐẶT VÀ KIỂM THỬ")

    add_h3(doc, "4.1. Các công cụ phát triển")
    add_bullet(doc, "Visual Studio 2022 / VS Code / Antigravity IDE dùng để lập trình C# .NET 10 và React TypeScript.", "Môi trường lập trình (IDE): ")
    add_bullet(doc, "SQL Server Management Studio (SSMS) và EF Core CLI (dotnet ef) để quản lý migrations và truy vấn dữ liệu.", "Quản trị Cơ sở dữ liệu: ")
    add_bullet(doc, "Git & GitHub (nhánh phát triển feat/lab4-mvc) để quản lý mã nguồn và lịch sử commit theo từng tác vụ nguyên tử.", "Quản lý phiên bản: ")
    add_bullet(doc, "Docker Desktop, Mailpit (kiểm thử email cục bộ) và PowerShell Smoke Test Scripts.", "Hạ tầng & Kiểm thử: ")

    add_h3(doc, "4.2. Các công nghệ áp dụng")
    add_bullet(doc, "ASP.NET Core .NET 10 Minimal API, Entity Framework Core 10 (Code First), Microsoft.Data.SqlClient, ASP.NET Core Identity.", "Backend: ")
    add_bullet(doc, "React 19, TypeScript 5 (strict mode), Vite, TailwindCSS, Framer Motion / Animate UI.", "Frontend: ")
    add_bullet(doc, "@mediapipe/tasks-vision (PoseLandmarker nhận diện khung vai theo thời gian thực) và @google/model-viewer (render mô hình 3D .glb và tùy chỉnh màu vải PBR).", "Thị giác máy tính & 3D AR: ")

    add_h3(doc, "4.3. Triển khai cài đặt hệ thống")
    add_h4(doc, "4.3.1. Cài đặt Backend & Cơ sở dữ liệu SQL Server (src/Net108Khai.Api)")
    add_p(
        doc,
        "Backend được tổ chức rõ ràng theo các thư mục Domain/ (thực thể miền CommerceEntities.cs, WarehouseEntities.cs), Data/ (CommerceDbContext.cs, DemoData.cs và hơn 18 file EF Core Migrations), Features/ (các nhóm Minimal API Endpoints cho Auth, Commerce, CheckoutBatch, Warehouse, StockDocument, Shipment, Return, Knowledge, Notification, AiInvocation, AdminOverview, AdminStaff) và Infrastructure/ (OrderExpiryWorker tự động hoàn tồn sau 30 phút, CommerceOutboxWorker, EmailCodeService, AiSelectionGateway).",
    )
    add_p(
        doc,
        "Để khởi chạy Backend cục bộ, hệ thống áp dụng lệnh cập nhật migration EF Core lên SQL Server (dotnet ef database update) và chạy API (dotnet run --project src/Net108Khai.Api).",
    )

    add_h4(doc, "4.3.2. Cài đặt Frontend Web & Trải nghiệm AI / 3D AR (Chatbot-Frontend)")
    add_p(
        doc,
        "Ứng dụng Frontend đáp ứng trọn vẹn 5 chức năng thương mại điện tử cốt lõi và các tính năng nâng cao:",
    )
    add_bullet(doc, "Trang chủ, danh mục sản phẩm, tìm kiếm nhanh, trang chi tiết sản phẩm (ProductDetailPage.tsx) chọn biến thể màu/size và số lượng.", "Sản phẩm & Tìm kiếm: ")
    add_bullet(doc, "Giỏ hàng đồng bộ trạng thái, quy trình đặt hàng kiểm tra địa chỉ và theo dõi trạng thái đơn hàng.", "Giỏ hàng & Đặt hàng: ")
    add_bullet(doc, "Trang /contact (ContactPageView.tsx) tích hợp biểu mẫu gửi yêu cầu hỗ trợ có kiểm tra hợp lệ tiếng Việt, tự sinh mã phiếu #LH-... lưu localStorage, thông tin kênh liên hệ trực tiếp và mục Câu hỏi thường gặp (FAQ).", "Trang Liên hệ (/contact): ")
    add_bullet(doc, "Component LiveCameraTryOn.tsx mở webcam trực tiếp, dùng MediaPipe PoseLandmarker bám tọa độ vai theo thời gian thực để đặt mô hình áo 3D (cream_blouse.glb) qua @google/model-viewer, cho phép xoay góc nhìn, đổi màu vải PBR theo 6 mẫu thời trang và chụp ảnh PNG lưu về máy.", "Thử áo 3D AR qua Camera: ")
    add_bullet(doc, "PlatformAdminPage.tsx cùng các màn hình AdminUsersView, AdminReportsView, AdminSettingsView phục vụ quản trị viên theo dõi số liệu và phân quyền, đồng bộ giao diện Sáng/Tối (Light/Dark Mode) rõ nét.", "Bảng điều khiển Quản trị & Light/Dark Mode: ")

    add_h3(doc, "4.4. Kiểm thử hệ thống")
    add_p(
        doc,
        "Nhóm tiến hành kiểm thử biên dịch (dotnet build và npm --prefix Chatbot-Frontend run build gồm tsc && vite build — đều đạt exit code 0), chạy các kịch bản smoke test API (scripts/ai-smoke.ps1, scripts/warehouse-integration-smoke.ps1) và kiểm thử chức năng đầu-cuối trên trình duyệt.",
    )
    add_table(
        doc,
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

    add_h3(doc, "4.5. Đóng gói sản phẩm, Hướng dẫn triển khai và Đối chiếu Assignment")
    add_p(
        doc,
        "Nhằm đáp ứng đầy đủ 4 sản phẩm phải nộp (N1–N4) và các tiêu chí đánh giá (G1–G8, Y1–Y4) trong đề bài Assignment môn Dự án .NET 1 (NET108), Nhóm 5 đã đóng gói toàn bộ sản phẩm bàn giao tại thư mục Dự án:",
    )
    add_bullet(doc, "Giải pháp Assignment.Net108Khai.slnx kèm mã nguồn Backend (src/Net108Khai.Api) và Frontend (Chatbot-Frontend), tổ chức phân lớp khoa học (Domain, Data, Features, Infrastructure, Components).", "N1 — Mã nguồn dự án: ")
    add_bullet(doc, "Script khởi tạo đầy đủ bảng, khóa ngoại, chỉ mục và dữ liệu mẫu cho Microsoft SQL Server (scripts/sql/commerce-through-*.sql) cùng bộ 18+ EF Core Code First Migrations.", "N2 — CSDL dạng script có dữ liệu: ")
    add_bullet(doc, "Bản biên dịch Release sẵn sàng triển khai (Net108Khai_Publish.zip) và gói tổng hợp nộp LMS (Net108Khai_Assignment.zip).", "N3 — File nén thư mục Publish: ")
    add_bullet(doc, "Bước 1: Chạy script SQL Server hoặc lệnh 'dotnet ef database update' để tạo CSDL; Bước 2: Cấu hình chuỗi kết nối trong appsettings.json; Bước 3: Khởi chạy API ('dotnet run --project src/Net108Khai.Api' hoặc chạy bản Publish); Bước 4: Khởi chạy Frontend ('npm --prefix Chatbot-Frontend install && npm --prefix Chatbot-Frontend run dev').", "N4 — Hướng dẫn cài đặt và triển khai: ")

    add_table(
        doc,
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

    doc.add_page_break()

    # =========================================================================
    # PHẦN KẾT LUẬN
    # =========================================================================
    add_h1(doc, "PHẦN KẾT LUẬN")

    add_h2(doc, "1.1. Kết quả đạt được")
    add_p(
        doc,
        "Sau quá trình phân tích, thiết kế, cài đặt và kiểm thử theo mô hình Waterfall W01–W06, Nhóm 5 đã hoàn thành hệ thống Thương mại Điện tử AI-Native (Net108Khai) với các kết quả nổi bật:",
    )
    add_bullet(doc, "Hoàn thiện trọn vẹn 5 nhóm chức năng cốt lõi của sàn thương mại điện tử: Sản phẩm, Tìm kiếm, Giỏ hàng, Đặt hàng và Liên hệ (/contact).")
    add_bullet(doc, "Xây dựng thành công Backend ASP.NET Core .NET 10 kết nối SQL Server qua EF Core Code First với hệ thống phân quyền RBAC, giao dịch an toàn (Idempotency-Key, tự động hoàn tồn sau 30 phút), quản lý kho đa kho và outbox thông báo.")
    add_bullet(doc, "Tích hợp thành công trải nghiệm AI-Native khác biệt: Trợ lý mua sắm AI đối chiếu dữ liệu thực từ DB và tính năng Thử áo 3D AR trực tiếp qua camera bằng MediaPipe + model-viewer.")
    add_bullet(doc, "Xây dựng giao diện React 19 hiện đại, hỗ trợ đầy đủ Light/Dark Mode và bảng điều khiển quản trị Admin.")

    add_h2(doc, "1.2. Ưu điểm và nhược điểm")
    add_bullet(doc, "Kiến trúc tách biệt rõ ràng, type-safe ở cả Backend (C# .NET 10) và Frontend (TypeScript); kiểm soát tốt toàn vẹn dữ liệu tồn kho và chống ảo giác giá AI; giao diện trực quan, trải nghiệm thử đồ 3D AR sáng tạo.", "Ưu điểm: ")
    add_bullet(doc, "Cổng thanh toán trực tuyến thật (VNPay/MoMo/VietQR) và tìm kiếm ngữ nghĩa bằng Vector Database mới dừng ở mức thiết kế mở rộng; tính năng thử áo 3D AR phụ thuộc vào chất lượng ánh sáng và hiệu năng GPU của thiết bị người dùng.", "Nhược điểm: ")

    add_h2(doc, "1.3. Hướng phát triển")
    add_bullet(doc, "Tích hợp hoàn chỉnh cổng thanh toán trực tuyến (VNPay / VietQR) với cơ chế xác minh chữ ký Webhook và đối soát tự động.")
    add_bullet(doc, "Mở rộng tìm kiếm ngữ nghĩa (Semantic Hybrid Search) kết hợp Vector Database và lịch sử hội thoại đa lượt có cá nhân hóa.")
    add_bullet(doc, "Hoàn thiện giao thức Agentic Commerce Protocol (ACP) cho phép các tác tử AI bên ngoài tương tác mua sắm an toàn dưới sự ủy quyền và kiểm toán của người dùng.")

    doc.add_page_break()

    # =========================================================================
    # TÀI LIỆU THAM KHẢO
    # =========================================================================
    add_h1(doc, "TÀI LIỆU THAM KHẢO")
    refs = [
        "[1] Net108Khai, docs/03-san-pham/AI-NATIVE-COMMERCE.md và docs/01-tong-quan/AI-COMMERCE-WATERFALL.md, Đặc tả nội bộ dự án, 2026.",
        "[2] Net108Khai, docs/02-ky-thuat/BACKEND-API-V1.md, BACKEND-AUTH.md và SQLSERVER-TRANSITION-LAB3.md, Hợp đồng API và thiết kế CSDL SQL Server, 2026.",
        "[3] Microsoft Learn, ASP.NET Core Documentation (.NET 10), https://learn.microsoft.com/aspnet/core/.",
        "[4] Microsoft Learn, Entity Framework Core & SQL Server Provider, https://learn.microsoft.com/ef/core/.",
        "[5] React Team, React 19 & TypeScript Documentation, https://react.dev/.",
        "[6] Google AI Edge, MediaPipe Pose Landmarker for Web, https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker.",
        "[7] Google, <model-viewer> Web Component Documentation, https://modelviewer.dev/.",
        "[8] StarUML Documentation, Use Case Diagram & UML 2.5 Modeling, https://docs.staruml.io/.",
    ]
    for r in refs:
        add_p(doc, r, align=WD_ALIGN_PARAGRAPH.LEFT)

    os.makedirs(os.path.dirname(OUT_DOCX), exist_ok=True)
    doc.save(OUT_DOCX)
    print(f"SUCCESS: Saved complete report to {OUT_DOCX} ({os.path.getsize(OUT_DOCX):,} bytes)")

    os.makedirs(os.path.dirname(OUT_DOCX_MIRROR), exist_ok=True)
    doc.save(OUT_DOCX_MIRROR)
    print(f"SUCCESS: Mirrored complete report to {OUT_DOCX_MIRROR} ({os.path.getsize(OUT_DOCX_MIRROR):,} bytes)")


if __name__ == "__main__":
    build()
