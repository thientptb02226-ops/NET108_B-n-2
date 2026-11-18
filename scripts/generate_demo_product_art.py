"""Create sharp, clearly labelled SVG illustrations for Development seed products."""

from html import escape
from pathlib import Path
import re
import textwrap


ROOT = Path(__file__).resolve().parents[1]
SOURCE = (ROOT / "src/Net108Khai.Api/Data/DemoData.cs").read_text(encoding="utf-8")
OUTPUT = ROOT / "Chatbot-Frontend/public/assets/products"
OUTPUT.mkdir(parents=True, exist_ok=True)

PRODUCTS = re.findall(
    r'Sample\("([^"]+)",\s*"[^"]+",\s*"(books|fashion|stationery|tools|gifts)",\s*"(DEMO-[A-Z]+-\d+)"',
    SOURCE,
)
assert len(PRODUCTS) == 42, f"Expected 42 new illustrations, found {len(PRODUCTS)}"

STYLES = {
    "books": ("SÁCH", "#e9e3d3", "#2c5948", "#b68d54", '<rect x="205" y="110" width="205" height="275" rx="9" fill="{main}"/><path d="M228 110v275" stroke="{accent}" stroke-width="12"/><path d="M260 180h115M260 210h90M260 306h115" stroke="#f7f2e7" stroke-width="7" stroke-linecap="round"/><path d="M205 385h205" stroke="{accent}" stroke-width="14"/>'),
    "fashion": ("THỜI TRANG", "#efe5dc", "#744d52", "#c29b77", '<path d="M295 112c-25 0-40 12-40 28 0 15 16 21 30 26l15 10 15-10c14-5 30-11 30-26 0-16-15-28-40-28" fill="none" stroke="{accent}" stroke-width="10"/><path d="M300 177l-115 54 22 45 44-18v123h98V258l44 18 22-45-115-54z" fill="{main}"/><path d="M253 209c24 24 70 24 94 0" fill="none" stroke="{accent}" stroke-width="9"/>'),
    "stationery": ("VĂN PHÒNG PHẨM", "#e5ebdc", "#4d684b", "#b39865", '<rect x="180" y="154" width="220" height="215" rx="10" fill="#fffaf0" stroke="{main}" stroke-width="13"/><path d="M218 220h145M218 254h132M218 288h150" stroke="{accent}" stroke-width="7" stroke-linecap="round"/><path d="M376 126l36 11-75 208-35-11z" fill="{main}"/><path d="M302 334l14 35 21-24" fill="{accent}"/>'),
    "tools": ("ĐỒ DÙNG HỌC TẬP", "#e4e8e4", "#3b5e62", "#ba9a65", '<path d="M195 363h215" stroke="{main}" stroke-width="15" stroke-linecap="round"/><path d="M305 360V220l-65-70" fill="none" stroke="{main}" stroke-width="16" stroke-linecap="round"/><path d="M210 150l42-61 82 60-44 59z" fill="{main}"/><circle cx="305" cy="221" r="15" fill="{accent}"/><rect x="355" y="268" width="56" height="91" rx="7" fill="{accent}"/><path d="M369 280v65M385 280v65" stroke="#fffaf0" stroke-width="5"/>'),
    "gifts": ("QUÀ TẶNG", "#efe6d8", "#885d49", "#b98962", '<rect x="182" y="210" width="236" height="169" rx="9" fill="{main}"/><rect x="165" y="185" width="270" height="43" rx="6" fill="{accent}"/><path d="M288 186v193M164 298h270" stroke="#f7eee0" stroke-width="16"/><path d="M288 184c-75-3-89-53-52-61 26-5 52 30 52 61zm0 0c75-3 89-53 52-61-26-5-52 30-52 61z" fill="none" stroke="{main}" stroke-width="14"/>'),
}

for name, category, sku in PRODUCTS:
    label, background, main, accent, drawing = STYLES[category]
    lines = textwrap.wrap(name, width=25, break_long_words=False)[:3]
    name_svg = "".join(
        f'<text x="300" y="{441 + index * 37}" text-anchor="middle" font-size="28" font-weight="700" fill="#223329">{escape(line)}</text>'
        for index, line in enumerate(lines)
    )
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600" role="img" aria-label="Minh họa {escape(name)}">
<title>Minh họa {escape(name)}</title>
<rect width="600" height="600" fill="{background}"/>
<rect x="30" y="30" width="540" height="540" rx="18" fill="none" stroke="{main}" stroke-opacity=".35" stroke-width="2"/>
<text x="300" y="72" text-anchor="middle" font-size="19" font-weight="700" letter-spacing="3" fill="{main}">{label}</text>
{drawing.format(main=main, accent=accent)}
{name_svg}
<text x="300" y="560" text-anchor="middle" font-size="15" letter-spacing="2" fill="{main}">HÌNH MINH HỌA · DỮ LIỆU MẪU</text>
</svg>'''
    (OUTPUT / f"{sku.lower()}.svg").write_text(svg, encoding="utf-8")

print(f"Created {len(PRODUCTS)} SVG illustrations in {OUTPUT}")
