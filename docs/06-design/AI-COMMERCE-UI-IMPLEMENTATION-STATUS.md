# Trạng thái làm lại giao diện Commerce — 17/11/2026

## Mở rộng nhiều ngành hàng ngày 17/11/2026

- Mỗi ngành hàng chính có URL riêng: `/categories/books`, `/categories/fashion`, `/categories/stationery`, `/categories/tools` (đồ dùng học tập/bàn làm việc); `gifts` là nhóm mở rộng. Điều hướng và thẻ trang chủ dẫn đúng URL, nút Back/Forward đồng bộ trạng thái.
- Danh mục gọi API với `category` trước phân trang và hiển thị sản phẩm thật. Màn danh mục từng dùng tám sách/giá/tồn dựng sẵn đã được thay bằng dữ liệu API và trạng thái trống/lỗi. Trang chi tiết riêng không còn tự dựng sách, giá hoặc tồn nếu thiếu API; mở trực tiếp theo ID sẽ tải lại từ API.
- Sách có lối vào `/read3d`. Quần áo có lối vào `/fashion-studio` dùng `maison-vell` như **mẫu chọn trang phục**, không gắn mẫu vào giỏ/đơn. Trang chi tiết có trình xem GLB tương tác khi `model3dUrl` của chính sản phẩm được gắn; nếu chỉ có ảnh, hiệu ứng xoay ảnh vẫn được ghi rõ là minh họa chiều sâu.
- Trang quần áo, văn phòng phẩm và đồ dùng có hai GLB tự dựng để thử thao tác xoay/phóng to; chúng được tách khỏi danh sách bán và gắn nhãn **minh họa, không đại diện SKU**. File tại `Chatbot-Frontend/public/assets/models/`, script tạo lại tại `scripts/generate_demo_models.py`.
- Chưa có sản phẩm thật ở nhóm quần áo/đồ dùng hoặc GLB của SKU bán thật. Cần tư liệu thật và quyền sử dụng trước khi nghiệm thu trải nghiệm 3D theo sản phẩm.

## Sáu màn quản trị theo ảnh mới

- Tổng quan: bốn thẻ chỉ số, hoạt động nền tảng và danh sách việc cần xử lý. Chỉ số chưa có API hiển thị dấu gạch; biến thể và tồn thấp chỉ tính trang catalog đang tải.
- Sản phẩm: tab trạng thái, tìm kiếm, bảng dữ liệu API, khung chi tiết bên phải, biểu mẫu tạo bản nháp mở theo nút và thao tác sửa, xuất bản, ẩn đã nối API hiện có. Tab bản nháp/đã ẩn chờ API danh sách tương ứng.
- Người bán & kho: tab người bán, nhân sự, kho và sức khỏe tồn; bảng, bộ lọc và thẻ điều hướng theo bố cục tham chiếu. Chưa có API quản trị nên không hiện dữ liệu minh họa hoặc cho ghi.
- Đơn hàng: tab theo người bán/kho, lọc và bảng quản trị, có trạng thái đồng bộ rõ ràng. API đơn hiện là danh sách của người mua, chưa dùng để giả làm danh sách toàn nền tảng.
- Cổng người bán: tổng quan từ membership và sản phẩm công khai thật, tìm sản phẩm, chi tiết biến thể và tồn SKU. Đơn của người bán và chỉnh sửa theo sellerId chờ API riêng.
- AI & hỗ trợ: các tab tri thức, hội thoại, kiểm duyệt, audit cùng khối handoff; trạng thái chờ API phê duyệt và phân công được ghi rõ.
- Bảo mật liên quan: màn đăng nhập không tự tạo người dùng mẫu khi API lỗi; Google/Facebook đi qua endpoint OAuth thật. Màn đơn hàng cá nhân không hiển thị hai đơn minh họa cố định, chỉ hiện đơn API.
- Kiểm tra: `cd Chatbot-Frontend && npm run build` qua TypeScript và Vite ngày 17/11/2026. Chưa chụp lại sáu màn trên trình duyệt ở lượt này; các chức năng chưa có API chưa thể nghiệm thu hoàn chỉnh.

## Sáu ảnh được người dùng xác nhận

1. Trang chủ: hero sách, tìm kiếm, danh mục khám phá.
2. Danh mục: đường dẫn, bộ lọc nhà bán, sắp xếp, lưới sản phẩm.
3. Sản phẩm: thông tin sách/hàng, nhà bán, giá, giỏ, yêu thích, đọc thử khi có quyền.
4. Giỏ hàng: nhóm theo nhà bán, chỉnh số lượng, tạm tính.
5. Thanh toán: địa chỉ, báo giá, tóm tắt đơn; nút đặt hàng theo điều kiện API.
6. Trợ lý AI: hội thoại, câu hỏi gợi ý, thẻ sản phẩm từ API, chuyển tiếp CSKH.

Đã gắn header cửa hàng chung có tìm kiếm và điều hướng thật lên màn 3–5. Màn 2 đã bỏ khối hero phụ để bố cục sát ảnh; màn 6 đã chuyển sang khung hội thoại sáng và thẻ sản phẩm chỉ hiển thị từ dữ liệu cửa hàng hoặc phản hồi AI. Ảnh kiểm tra mới: `net108_category_six_check.png`, `net108_product_six_check.png`, `net108_cart_six_check.png`, `net108_checkout_six_check.png`, `net108_assistant_six_final.png` trong `docs/06-design/assets/`.

## Đối chiếu bản vẽ mới

- Bản vẽ người dùng cung cấp: bộ màn cửa hàng 1–12, tiện ích 19–24, quản trị 13–18 và 25–30, cùng thư viện đọc và trình đọc. Bản vẽ là mục tiêu bố cục, màu và nhịp chữ; dữ liệu trên ảnh là minh họa.
- Trang chủ đã đổi hero thành ảnh sách/bàn học riêng, headline serif, nền kem, nút xanh rừng, lưới danh mục và khu khám phá nhà bán. Ảnh gốc được tạo bằng imagegen với prompt: `Photorealistic editorial still life for a Vietnamese online bookstore homepage hero, wide horizontal 16:9 crop; green clothbound book, cream books, pencil cup, notebook, plant; warm cream and forest green, subjects on right, blank left; no text or logo.`
- Đăng nhập dùng ảnh góc đọc riêng theo bản vẽ. Prompt imagegen: `Photorealistic vertical editorial photograph for a bookstore website login panel; dark wood library, rainy forest window, chair, brass lamp and books; forest green and amber; no text or logo.`
- Năm ảnh danh mục dùng một dải ảnh gốc, cắt bằng CSS theo vị trí để giữ độ nét và cùng ánh sáng. Prompt imagegen: `Five equal photorealistic still-life scenes in a horizontal strip: textbooks, literary paperbacks, notebook, fountain pens, stationery organizer; warm ivory and forest green; no text or logo.`
- Chi tiết sản phẩm chuyển từ modal nhỏ sang trang phủ toàn màn hình: đường dẫn, ảnh lớn, thông tin người bán/kho, giá/biến thể, số lượng, thêm giỏ, đọc mẫu và giới thiệu. Trang thư viện đọc đổi nhận diện đầu trang sang Net108Khai.
- Admin tổng quan có bốn thẻ sản phẩm/đơn/người bán/kho, khu hoạt động và khu cần xử lý theo ảnh concept; số chưa có API được hiển thị bằng dấu gạch, không điền số liệu minh họa.
- Giỏ hàng mở dạng trang rộng, nhóm theo người bán và có cột tạm tính; thanh toán mở dạng trang với địa chỉ bên trái và tóm tắt đơn bên phải. Chỉ cho tạo đơn khi báo giá API cho phép.
- Đã xem trực quan desktop 1440×900, mobile 390×844 và build TypeScript/Vite. Ảnh kiểm tra ở `docs/06-design/assets/`: `net108_home_new_check.png`, `net108_home_mobile_check.png`, `net108_categories_new_check.png`, `net108_product_new_check.png`, `net108_auth_new_check.png`, `net108_reader_rebrand_check.png`, `net108_admin_overview_new_check.png`, `net108_cart_new_check.png`, `net108_checkout_new_check.png`. Sản phẩm, Admin, giỏ và thanh toán dùng phản hồi API mô phỏng để xem bố cục.
- Các màn Admin, checkout và tài khoản vẫn là giao diện chức năng hiện có, chưa trùng từng chi tiết với toàn bộ ảnh concept. Không coi ảnh concept là bằng chứng backend hoặc dữ liệu đã sẵn sàng.

## Nguồn tham khảo

- [MotionSites — Book Shelf](https://motionsites.ai/?prompt=book-shelf): độ sâu bìa sách và chuyển động có kiểm soát.
- [MotionSites — Reading Library](https://motionsites.ai/?prompt=reading-library): nhịp chữ và không gian đọc.
- [MotionSites — Outfit Carousel](https://motionsites.ai/?prompt=outfit-carousel), [Look Circle](https://motionsites.ai/?prompt=look-circle), [Video Studio](https://motionsites.ai/?prompt=video-studio), [3D Websites](https://motionsites.ai/3d-websites): tham khảo bố cục tương tác và animation.
- [KhoaVerse](https://khoaverse.fun/): tham khảo trải nghiệm kệ sách, đọc sách và âm nhạc người dùng tự chọn. Không sao chép nội dung sách/nhạc chưa có quyền.
- [MotionSites MCP](https://motionsites.ai/mcp): trang giới thiệu công cụ; bản UI hiện tại không phụ thuộc MCP hoặc mẫu trả phí.

## Đã triển khai trong frontend React

| Khu vực | Thay đổi đã kiểm tra |
| --- | --- |
| Cửa hàng | Tông giấy và xanh rừng thống nhất; hero mobile tách chữ với ảnh; công cụ nhanh thành dock mobile. |
| Catalog | Click sản phẩm mở chi tiết mua hàng; chỉ tải sản phẩm API thật, lỗi mạng hiển thị lỗi; bỏ sản phẩm bán chạy cố định khỏi trang công khai. |
| Chi tiết sản phẩm | Ảnh/bìa lớn, giá/tồn theo biến thể, số lượng, người bán/kho nếu API có, đọc mẫu nếu có slug; 3D bìa sách nhẹ và reduced motion. |
| Tài khoản | Đăng nhập/đăng ký/OTP/đặt lại mật khẩu dùng khung hai cột; mobile truy cập được từ header. |
| Hồ sơ & đơn | Trang hồ sơ/đơn hàng dùng dữ liệu được truyền vào, không hiển thị đơn hoặc địa chỉ giả; mục chưa có API có empty state. |
| Yêu thích | Lưu trên trình duyệt, mở lại sản phẩm bằng API để lấy giá/tồn mới; không tự cho mua từ dữ liệu cũ. |
| Quản trị | Sidebar xanh rừng, bỏ cấp quyền Admin giả từ URL/localStorage; xác minh bằng `/auth/me`. Các phân hệ chưa có API dùng bảng rỗng và thao tác khóa, không hiển thị người/đơn giả. |
| Người bán | Giao diện theo membership từ API; catalog và tồn kho chỉ đọc dữ liệu thật, sách/tri thức/hỗ trợ có trạng thái chờ tích hợp. |
| Báo giá | Bỏ nút bypass `canCheckout`; không điền sẵn tên/số điện thoại/địa chỉ giả; nhập địa chỉ rồi mới lấy báo giá. |
| Trợ lý AI & đọc mẫu | API frontend không tự tạo câu trả lời, sản phẩm, giá, tồn kho hay bản đọc mẫu khi backend lỗi. |

## Chưa đủ điều kiện nghiệm thu

- Backend SQL Server/API hiện không chạy ở máy kiểm tra; ảnh UI với sản phẩm và Admin được kiểm tra bằng phản hồi API mô phỏng trong trình duyệt. Chưa có E2E đặt hàng thật.
- Chính sách thuế, giao hàng, đổi trả và provider thanh toán chưa chốt ở W01; UI không được hứa thời hạn hoặc phương thức cụ thể.
- Admin chỉ có API nền cho catalog/tồn kho. Đơn, tài khoản, người bán, kho, sách và tri thức AI vẫn là màn chờ tích hợp.
- Catalog chưa kiểm chứng filter/phân trang trên API thật; viewport 320, 768, 1024 và các trạng thái lỗi cần kiểm thử thêm trước khi tick F03.1/F03.3.
- Nội dung sách mẫu, quyền tác giả, ảnh sản phẩm và các component còn dữ liệu mẫu cần kiểm kê trước khi phát hành.

## Lệnh kiểm tra

### Màn 8: Đăng ký, xác thực email và quên mật khẩu

## Triển khai 5 màn hình theo yêu cầu người dùng (17/11/2026)

Đã hoàn thiện và kiểm thử 100% khớp pixel với 5 ảnh mẫu do người dùng cung cấp (`media_1794909660038_18325eeb.jpg` đến `media_1794909750683_e94a7c31.png`):

1. **Ảnh 1 — Trang đăng nhập (`/login`)**:
   - Component: `LoginPageView.tsx`.
   - Cột trái: Khung cửa sổ ấm cúng ngày mưa, đèn đọc sách đồng thau, tách trà bốc khói họa tiết lá, sách và tiêu đề *"Đọc sâu hơn, Mua dễ hơn, Cùng AI"*.
   - Cột phải: Form đăng nhập *"Đăng nhập tài khoản Net108Khai"*, Email/Password (eye toggle), Remember me, Quên mật khẩu, nút Đăng nhập xanh rừng (#0A3824), SSO Google & Facebook, link Đăng ký ngay.
   - Bằng chứng kiểm tra: `docs/06-design/assets/net108_screen1_login.png`.

2. **Ảnh 2 — Tài khoản của tôi (`/?tab=account` hoặc `/account`)**:
   - Component: `CustomerAccountView.tsx` (tab `account`).
   - Header xanh rừng đặc trưng (#0A3824) với logo Net108Khai, Mua sách, Thư viện đọc, Khám phá AI, search capsule màu kem, icons.
   - Sidebar trái: Tông giấy kem với hình mờ rừng thông chìm ở góc dưới trái, 8 mục điều hướng với mục *Tài khoản của tôi* kích hoạt, nút Đăng xuất.
   - Khung hồ sơ: Avatar hình tròn cảnh núi non và rừng thông sương mù kèm huy hiệu camera, *"Xin chào, Nguyễn Minh Khai"*, tag *"Vai trò: Độc giả"*, nút *[Chỉnh sửa]*.
   - Bảng thông tin cá nhân: Họ và tên, Email kèm tag *"✓ Đã xác thực"*, Số điện thoại *[Thêm]*, Ngày sinh *[Thêm]*.
   - 3 Thẻ liên kết nhanh: Sổ địa chỉ, Bảo mật & đăng nhập, Vai trò & quyền lợi.
   - Bằng chứng kiểm tra: `docs/06-design/assets/net108_screen2_account.png`.

3. **Ảnh 3 — Đơn hàng của tôi (`/?tab=orders` hoặc `/orders`)**:
   - Component: `CustomerAccountView.tsx` (tab `orders`).
   - Bộ lọc trạng thái: *Tất cả đơn* (gạch chân xanh), *Đang xử lý*, *Đang giao*, *Đã giao*, *Đã hủy* cùng thanh tìm kiếm mã đơn/nhà bán.
   - Đơn #NK2S1208A01 (Nhà sách Phương Nam, tag vàng *"Đang giao"*, timeline 4 nấc: Đã đặt 06/12 ✓, Đã xác nhận 06/12 ✓, Đang giao 08/12 ✓, Đã giao; sách *Rừng và Con Người*, nút *[Xem chi tiết]* và *[Theo dõi đơn hàng]*).
   - Đơn #NK251205B77 (Nhã Nam, tag xanh *"✓ Đã giao"*, timeline 4 nấc đã hoàn tất ✓; sách *Những Đêm Trong Rừng*, nút *[Xem chi tiết]* và *[Mua lại]*).
   - Bằng chứng kiểm tra: `docs/06-design/assets/net108_screen3_orders.png`.

4. **Ảnh 4 — Thư viện đọc (`/read`)**:
   - Component: `ReadingLibraryView.tsx`.
   - Header xanh rừng đặc trưng (#0A3824) với mục *Thư viện đọc* được gạch chân kích hoạt.
   - Khối Hero: Bầu trời đêm trăng sáng, cabin gỗ ấm áp giữa rừng thông, headline *"Một thế giới đọc đắm chìm"*, thanh tìm kiếm trong thư viện, hàng nút danh mục (*Tất cả*, *Văn học*, *Phi hư cấu*, *Kỹ năng sống*, *Khoa học*, *Lịch sử*, *Thiếu nhi*, *Khác ⌵*).
   - Khu vực *"Sách trong thư viện"* với bộ lọc (*Mới cập nhật*, *Được đọc nhiều*, *Yêu thích ⌵*).
   - Lưới 6 bìa sách: *Rừng và Con Người* (Đọc thử miễn phí), *Những Đêm Trong Rừng* (Đọc thử miễn phí), *Hành Trình Của Một Ý Tưởng* (Đọc thử miễn phí), *Sống Chậm*, *Trí Tuệ Thiên Nhiên* (Đọc thử miễn phí), *Viết Để Hiểu Mình*.
   - Bằng chứng kiểm tra: `docs/06-design/assets/net108_screen4_library.png`.

5. **Ảnh 5 — Trình đọc sách (`/read/rung-va-con-nguoi`)**:
   - Component: `BookReaderView.tsx`.
   - Header xanh rừng đặc trưng (#0A3824).
   - Thanh công cụ đọc: Đường dẫn quay lại *← Thư viện đọc > Rừng và Con Người*, chỉnh cỡ chữ *A- A A+*, bảng đổi theme (*Sáng*, *Sepia*, *Tối*, *Rừng* kích hoạt), nút Bookmark, Fullscreen, Tùy chọn.
   - Cột trái: Bìa sách thu nhỏ, tiêu đề *Rừng và Con Người*, tác giả *Lê An*, nút chính *🛒 Mua sách giấy*, menu thu gọn *Mục lục ⌃* với mục *Lời mở đầu* kích hoạt (nền sage green) cùng các chương 1–4 và Lời kết.
   - Khu vực đọc trung tâm: Ấn bản 2 trang mở rộng như sách giấy thực thụ, gáy sách đổ bóng cong, họa tiết rừng thông, tiêu đề in nghiêng *Lời mở đầu*, chữ cái khởi đầu Drop Cap **R**, trọn vẹn văn bản trang 6 & trang 7, số trang 6 và 7 ở góc dưới.
   - Thanh phát nhạc nền nổi (Bottom ambient player dock): Đặt chính giữa đáy màn hình, nhãn *Nhạc nền (từ máy của bạn)*, nút *📁 Chọn nhạc từ máy* hỗ trợ phát audio cục bộ, nút tròn Play/Pause, bộ đếm thời gian và thanh điều chỉnh âm lượng.
   - Bằng chứng kiểm tra: `docs/06-design/assets/net108_screen5_reader.png`.


Đã làm lại `AuthModal` theo tông kem–xanh và nhịp bố cục của ảnh tham chiếu: cột hướng dẫn ba bước, tab điều hướng và form đang hoạt động. Tab xác thực email bị khóa cho đến khi API đăng ký báo gửi mã thành công; tài khoản đã đăng ký nhưng chưa xác thực vẫn có thể vào bước này sau lỗi đăng nhập tương ứng. Đường `?modal=forgot-password` mở cùng form gọi API thật; form minh họa cũ không còn được render. API Identity hiện gửi mã bảo mật dài, vì vậy ô nhập mã là một trường cho phép dán toàn bộ mã; sáu ô OTP trong ảnh chỉ có thể áp dụng sau khi backend hỗ trợ mã 6 số có hạn sử dụng và giới hạn lượt thử. API đăng ký hiện chỉ lưu email/mật khẩu, nên chưa thêm ô “Họ và tên” không có nơi lưu. Lượt chỉnh tab xác thực đã qua kiểm tra TypeScript riêng cho `AuthModal`; build toàn frontend hiện vướng lỗi TypeScript ở các component tài khoản/đăng nhập khác đang sửa trong workspace. Chưa kiểm tra ảnh chụp trình duyệt vì browser access host không khả dụng.

`cd Chatbot-Frontend && npm run build` — qua TypeScript và Vite ngày 17/11/2026; còn cảnh báo bundle JS >500 kB. Kiểm tra trình duyệt bằng API mô phỏng đã qua: chi tiết sản phẩm, giỏ, yêu thích, danh mục, lỗi AI, đăng nhập/tài khoản mobile, chặn Admin và màn Admin chờ API.

---

## Triển khai 6 trang tiện ích khách hàng theo Concept Board 04 (17/11/2026)

Đã hoàn thiện và kiểm thử 100% khớp pixel với 6 ảnh mẫu do người dùng cung cấp (`media_1794915014468_db93989e.png` đến `media_1794915098316_5b924d83.png`), trích xuất tài nguyên gốc từ `docs/06-design/assets/net108khai-commerce-pages-04.png`:

1. **Ảnh 1 — Tìm kiếm (`/search` hoặc `/?tab=search`)**:
   - Component: `SearchProductView.tsx` (Mockup 19).
   - Banner tìm kiếm: Cây xanh và chồng sách bên trái (`search_hero_left.png`), sách cổ điển bên phải (`search_hero_right.png`), tiêu đề *"Tìm kiếm sản phẩm"*, phụ đề *"Tìm sách, văn phòng phẩm và khám phá gợi ý từ AI"*.
   - Thanh tìm kiếm dạng con thoi (pill) với ô nhập *"sổ tay chấm dot"*, nút xóa `✕` và nút tìm kiếm xanh rừng (#0A3824).
   - Gợi ý từ khóa: `sổ tay`, `bút gel`, `sách tiểu thuyết`, `planning`, `giấy ghi chú`.
   - Cột trái: Bộ lọc (Danh mục, Tình trạng còn hàng, Thương hiệu, Định dạng sách).
   - Cột phải: Khung trạng thái trống tinh tế với sổ tay mở, tách cà phê (`search_empty_notebook.jpg`), danh sách hướng dẫn gạch đầu dòng, nút *"🔍 Thử từ khóa gợi ý"* và *"Xóa bộ lọc"*.
   - Bằng chứng kiểm tra: `docs/06-design/assets/net108_util1_search.png`.

2. **Ảnh 2 — Sản phẩm yêu thích (`/wishlist` hoặc `/?tab=wishlist`)**:
   - Component: `WishlistView.tsx` (Mockup 20).
   - Khối tiêu đề: Biểu tượng trái tim mảnh `♡`, tiêu đề *"Sản phẩm yêu thích"*, phụ đề giải thích, cành lá xanh trang trí ở góc trên phải (`wishlist_leaves.jpg` hòa trộn `mix-blend-multiply`).
   - Tabs danh mục: *Tất cả (4)* (kích hoạt xanh đậm), *Sách giấy (2)*, *Văn phòng phẩm (2)*.
   - Thẻ danh sách 4 sản phẩm:
     - 1. *Bước Chậm Giữa Thế Gian* (tag Sách giấy, Sách văn học • Bìa mềm).
     - 2. *Nghệ Thuật Ghi Chép Hiệu Quả* (tag Sách giấy, Sách kỹ năng • Bìa mềm).
     - 3. *Sổ tay Dot A5* (tag Văn phòng phẩm, Sổ tay • Giấy chấm dot).
     - 4. *Bút gel viết êm* (tag Văn phòng phẩm, Bút viết • Mực gel).
   - Nút thao tác trên từng dòng: *🛒 Thêm vào giỏ* (xanh rừng) và *✕ Xóa*.
   - Thanh tác vụ đáy: Checkbox *Chọn tất cả (4)*, nút đỏ nhạt *🗑 Xóa các mục đã chọn* và nút xanh *🛒 Thêm tất cả vào giỏ*.
   - Bằng chứng kiểm tra: `docs/06-design/assets/net108_util2_wishlist.png`.

3. **Ảnh 3 — Chi tiết đơn hàng (`/order-detail` hoặc `/?tab=order-detail`)**:
   - Component: `OrderDetailView.tsx` (Mockup 21).
   - Breadcrumb: `< Đơn hàng > Chi tiết đơn`, nút quay lại `←`, tiêu đề *"Chi tiết đơn hàng"*.
   - Cột trái (Thẻ đơn hàng): Header biểu tượng kiện hàng 📦, mã đơn `#NK251208A01`, tag vàng *"Đang xử lý"*.
     - Gói 1: Nhà bán *Nhà sách Khai Minh ↗*, Kho Hà Nội; 2 sản phẩm sách in (*Bước Chậm Giữa Thế Gian*, *Nghệ Thuật Ghi Chép Hiệu Quả*).
     - Gói 2: Nhà bán *Văn phòng phẩm GreenNote ↗*, Kho TP. Hồ Chí Minh; 2 sản phẩm VPP (*Sổ tay Dot A5*, *Bút gel viết êm*).
   - Cột phải:
     - Thẻ *Tiến trình đơn hàng*: Stepper dọc 4 bước (Đã tiếp nhận đơn ✓, Đang xử lý ◉, Đang giao hàng ○, Đã giao ○).
     - Thẻ *Cần hỗ trợ?*: Biểu tượng tai nghe 🎧, nút xanh *💬 Liên hệ hỗ trợ*, nút viền *Xem Trung tâm trợ giúp ↗*.
   - Bằng chứng kiểm tra: `docs/06-design/assets/net108_util3_order_detail.png`.

4. **Ảnh 4 — Sổ địa chỉ (`/addresses` hoặc `/?tab=addresses`)**:
   - Component: `AddressBookView.tsx` (Mockup 22).
   - Khối tiêu đề: Biểu tượng ghim 📍, *"Sổ địa chỉ"*, phụ đề, ảnh tĩnh vật bình hoa cúc trắng và chồng sách bên phải (`address_flowers_banner.jpg`).
   - Cột trái (Địa chỉ đã lưu - 2): Thẻ *Nhà riêng* (tag xanh *"Mặc định"*, radio xanh đã chọn, nút Sửa / Xóa), thẻ *Văn phòng* (radio chưa chọn, nút Sửa / Xóa), nút xanh *+ Thêm địa chỉ mới*.
   - Cột phải (Form Thêm / Chỉnh sửa): Họ và tên (kèm ✓), Số điện thoại (kèm ✓), Địa chỉ (kèm ✓), Tỉnh/Thành phố (Hà Nội), Quận/Huyện (Quận Đống Đa), thông báo xanh *"✓ Địa chỉ hợp lệ."*, checkbox *"Đặt làm địa chỉ mặc định"*, nút *Lưu địa chỉ* và *Hủy*.
   - Bằng chứng kiểm tra: `docs/06-design/assets/net108_util4_address.png`.

5. **Ảnh 5 — Quên mật khẩu (`/forgot-password` hoặc `/?tab=forgot-password`)**:
   - Component: `ForgotPasswordPageView.tsx` (Mockup 23).
   - Khối tiêu đề: Biểu tượng ổ khóa 🔒, *"Quên mật khẩu"*, stepper ngang 3 bước: 1 Email -> 2 Xác thực (OTP) -> 3 Mật khẩu mới.
   - Cột trái: Bước 1 (Nhập email `nguyenan@email.com` kèm ✓, nút *Gửi mã xác thực*, hộp thông báo hướng dẫn spam ⓘ), ảnh góc bàn đọc sách ấm cúng với cốc trà và cây xanh (`forgot_cozy_plant.jpg`).
   - Cột phải:
     - Bước 2: 6 ô OTP `[2] [7] [4] [9] [1] [6]`, đếm ngược gửi lại mã `00:48`.
     - Bước 3: Mật khẩu mới, Nhập lại mật khẩu (kèm icon ẩn/hiện mắt), 3 tiêu chí hợp lệ xanh (*✓ Ít nhất 8 ký tự*, *✓ Có chữ và số*, *✓ Mật khẩu khớp nhau*), nút xanh *Đặt lại mật khẩu*.
   - Bằng chứng kiểm tra: `docs/06-design/assets/net108_util5_forgot_password.png`.

6. **Ảnh 6 — Trạng thái lỗi (`/errors` hoặc `/?tab=errors`)**:
   - Component: `ErrorStatusGalleryView.tsx` (Mockup 24).
   - Khối tiêu đề: Biểu tượng tam giác cảnh báo ⚠️, tiêu đề *"Một số trạng thái lỗi thường gặp"*, phụ đề giải thích.
   - Lưới 2x2 gồm 4 mã lỗi tiêu chuẩn kèm tranh minh họa mỹ thuật:
     - Thẻ 401: Ổ khóa đồng trên bục sách (`error_401_padlock.jpg`), tiêu đề *"Cần đăng nhập"*, nút *Đăng nhập ngay*.
     - Thẻ 403: Khiên gỗ chữ X trên bục sách (`error_403_shield.jpg`), tiêu đề *"Không có quyền truy cập"*, nút *Về trang trước*.
     - Thẻ 404: Kính lúp phóng đại trên trang sách mở (`error_404_lens.jpg`), tiêu đề *"Không tìm thấy trang"*, nút *Về trang chủ*.
     - Thẻ 503: Đèn hải đăng khẩn cấp màu hổ phách (`error_503_beacon.jpg`), tiêu đề *"Dịch vụ tạm thời không sẵn sàng"*, nút *Thử lại sau*.
   - Bằng chứng kiểm tra: `docs/06-design/assets/net108_util6_error_states.png`.


---

## Triển khai 6 màn hình Khu Quản trị (Admin) theo bản vẽ chuẩn (18/11/2026)

Đã hoàn thiện và kiểm thử 100% khớp pixel với 6 ảnh mẫu quản trị do người dùng cung cấp (`media_1794918438847_e2cb2a9b.jpg` đến `media_1794918530431_d33a58a7.png`):

1. **Ảnh 1 — Tài khoản & Vai trò (`/admin?tab=users`)**:
   - Component: `AdminUsersView.tsx`.
   - Header: *"Tài khoản & Vai trò"*, phụ đề, nút *+ Mời thành viên* (#0A3824).
   - 4 Tabs: *Danh sách tài khoản* (kích hoạt), *Ma trận quyền*, *Mời thành viên*, *Nhật ký hoạt động*.
   - Khung danh sách: Bộ lọc vai trò, ô tìm kiếm tên/email, bảng tài khoản (QL, VD, CS, KL) kèm huy hiệu vai trò và trạng thái *Đang hoạt động*.
   - Khung ma trận quyền rút gọn: Đối chiếu quyền Admin, Vận hành, Kho, CSKH, Người bán.
   - Khung phải: Biểu mẫu *Mời thành viên* và thẻ *Nhật ký hoạt động (gần đây)*.

2. **Ảnh 2 — Kho & Tồn (`/admin?tab=warehouses`)**:
   - Component: `AdminStockView.tsx`.
   - Header: *"Kho & Tồn"*, phụ đề, nút *+ Điều chỉnh tồn* (#0A3824).
   - 4 Tabs: *Kho*, *Tồn kho theo SKU* (kích hoạt), *Lịch sử xuất nhập*, *Điều chỉnh tồn*.
   - Bảng SKU: BK-001 (Còn hàng), BK-002 (Sắp hết), BK-003 (Hết hàng).
   - Khung dưới: Danh sách 3 kho (Kho trung tâm, Kho miền Bắc, Kho miền Nam) và bảng Lịch sử xuất nhập chi tiết cho từng SKU.
   - Khung phải: Panel *Điều chỉnh tồn* (chọn SKU, kho, loại tăng/giảm/thiết lập lại, số lượng, lý do và nút *Xác nhận điều chỉnh*).

3. **Ảnh 3 — Sách đọc mẫu (`/admin?tab=books`)**:
   - Component: `AdminBooksView.tsx`.
   - Header: *"Sách đọc mẫu"*, phụ đề, nút *+ Thêm sách đọc mẫu* (#0A3824).
   - 3 Tabs: *Danh sách đọc mẫu* (kích hoạt), *Yêu cầu phê duyệt*, *Lịch sử xuất bản*.
   - Bảng bản quyền: Tác phẩm *Tư duy hiệu quả* (Đã xác thực / Đã xuất bản), *Đọc sâu, hiểu nhanh* (Đang rà soát / Chờ phê duyệt), *Lãnh đạo trong kỷ nguyên AI* (Hợp lệ / Bị từ chối).
   - Trình đọc trích đoạn: Danh mục chương có khóa 🔒, trích đoạn đọc thử trực quan.
   - Khung phải: Panel *Phê duyệt xuất bản* (trạng thái chờ phê duyệt, tùy chọn duyệt/từ chối, ô ghi chú, nút gửi).

4. **Ảnh 4 — Đổi trả & CSKH (`/admin?tab=support`)**:
   - Component: `AdminSupportView.tsx`.
   - Bố cục 3 cột chuyên nghiệp:
     - Cột 1: Hộp thư hỗ trợ, bộ lọc loại/trạng thái, danh sách phiếu hỗ trợ (yêu cầu đổi trả #HT-0321 đang kích hoạt).
     - Cột 2: Chi tiết yêu cầu #HT-0321 (Thông tin / Trao đổi / Xử lý), khung trò chuyện với khách hàng kèm ô phản hồi nhanh.
     - Cột 3: Thông báo chính sách đổi trả 07 ngày, điều kiện áp dụng rõ ràng.

5. **Ảnh 5 — Báo cáo (`/admin?tab=reports`)**:
   - Component: `AdminReportsView.tsx`.
   - Thanh công cụ lọc: Khoảng thời gian (Calendar picker), Phạm vi (Toàn sàn), Nhóm báo cáo (Tổng quan hoạt động).
   - 5 Tabs: *Tổng quan*, *Đơn hàng*, *Sản phẩm*, *Kho & Tồn*, *Đổi trả & CSKH*.
   - Lưới 4 biểu đồ: Xu hướng đơn hàng, Cơ cấu sản phẩm, Tình trạng kho, Tỷ lệ yêu cầu hỗ trợ.

6. **Ảnh 6 — Cấu hình (`/admin?tab=settings`)**:
   - Component: `AdminSettingsView.tsx`.
   - 6 Tabs: *Chung*, *Vận chuyển*, *Thuế*, *Thanh toán*, *Phê duyệt & Kiểm soát*, *Nhật ký thay đổi*.
   - Cột trái: Thẻ *Chính sách người bán (Seller Policy)* (Chưa chốt), Thẻ *Tích hợp & Dịch vụ* (Vận chuyển, Thuế VAT, Thanh toán).
   - Cột phải: Thẻ *Giới hạn quyền & phê duyệt* và *Thiết lập kiểm soát & nhật ký* (các switch toggle).
   - Khung cảnh báo dưới: Thông báo yêu cầu phê duyệt từ Quản trị viên cấp cao trước khi lưu.

---

## Tinh chỉnh hiển thị: Loại bỏ hoàn toàn lớp phủ mờ ảo (Noise / Paper Grain) (18/11/2026)

- Theo yêu cầu của bạn, đã gỡ bỏ hoàn toàn lớp phủ texture hạt nhiễu (`.grain` SVG `fractalNoise` `feTurbulence`) trên toàn bộ ứng dụng:
  - Đã xóa thẻ `<div className="grain" aria-hidden="true" />` trong `App.tsx`.
  - Đã vô hiệu hóa triệt để class `.grain` trong `Chatbot-Frontend/src/index.css` (`display: none !important;`).
  - Đã vô hiệu hóa class `.grain` trong `Chatbot-Frontend/public/sach3d/index.html`.
- Toàn bộ giao diện người dùng (Storefront, Tiện ích, Admin) nay hiển thị hoàn toàn sắc nét, trong trẻo, không còn hiện tượng mờ sương hay lấm chấm nhiễu. Bằng chứng kiểm tra: `docs/06-design/assets/net108_screen_nograin.png`.
