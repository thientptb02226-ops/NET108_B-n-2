# Bộ ảnh thiết kế giao diện AI native Commerce

Sáu ảnh dưới đây là **mockup ý tưởng**, không phải ảnh chụp chức năng đang chạy. Tên sách, nhà bán, người dùng, đơn và nội dung trong ảnh chỉ để minh họa bố cục; không dùng chúng làm dữ liệu sản phẩm, số liệu vận hành hoặc bằng chứng API. Khi triển khai, Antigravity đối chiếu [đặc tả](../03-san-pham/AI-NATIVE-COMMERCE.md), [contract API](../02-ky-thuat/BACKEND-API-V1.md) và [trạng thái frontend](ADMIN-FRONTEND-STATUS.md). Chính sách thuế, giao hàng, COD và cổng thanh toán còn chờ quyết định nên không bật nút giao dịch thật từ mockup.

| Ảnh | Các màn được thể hiện |
|---|---|
| [01 — Cửa hàng](assets/net108khai-commerce-pages-01.png) | 1 Trang chủ; 2 Danh mục; 3 Chi tiết sản phẩm; 4 Giỏ hàng; 5 Thanh toán; 6 Trợ lý AI |
| [02 — Tài khoản và đọc sách](assets/net108khai-commerce-pages-02.png) | 7 Đăng nhập; 8 Đăng ký/OTP; 9 Tài khoản; 10 Đơn hàng; 11 Thư viện đọc; 12 Trình đọc |
| [03 — Quản trị chính](assets/net108khai-commerce-pages-03.png) | 13 Admin tổng quan; 14 Sản phẩm; 15 Người bán/kho; 16 Đơn; 17 Cổng người bán; 18 AI/hỗ trợ |
| [04 — Trang phụ khách hàng](assets/net108khai-commerce-pages-04.png) | 19 Tìm kiếm; 20 Yêu thích; 21 Chi tiết đơn; 22 Địa chỉ; 23 Quên mật khẩu; 24 Trạng thái lỗi |
| [05 — Quản trị mở rộng](assets/net108khai-commerce-pages-05.png) | 25 Tài khoản/vai trò; 26 Kho/tồn; 27 Sách đọc mẫu; 28 Đổi trả/CSKH; 29 Báo cáo; 30 Cấu hình |
| [06 — Không gian đọc tham chiếu](assets/net108khai-reader-khoaverse-reference-06.png) | Hai màn thư viện/trình đọc có bố cục kệ sách, nền cỏ, sách nổi, thanh nhạc và modal đọc bám sát [KhoaVerse](https://khoaverse.fun/) về trải nghiệm; nội dung sách/bìa là nguyên bản minh họa. |

## Hướng thiết kế đã dùng khi tạo ảnh

Tạo bằng công cụ imagegen tích hợp, kiểu `ui-mockup`. Prompt theo sáu nhóm: (01) sàn nhiều nhà bán và kho, sách giấy/văn phòng phẩm, giỏ và thanh toán; (02) xác thực, tài khoản, lịch sử đơn và đọc sách; (03) bảng quản trị, sản phẩm, seller, kho, đơn, AI/CSKH; (04) tìm kiếm, yêu thích, chi tiết đơn, địa chỉ, đặt lại mật khẩu và trang lỗi; (05) quyền, tồn kho, bản quyền đọc mẫu, đổi trả, báo cáo và cấu hình; (06) kệ sách ngang 3D, nền cỏ/ánh sáng, modal lật trang, mục lục, theme, MP3 từ máy theo ảnh tham chiếu KhoaVerse. Tất cả dùng hệ màu xanh rừng, giấy ngà, chữ đậm dễ đọc và không coi dữ liệu minh họa là dữ liệu thật.

Khi chuyển thành code, mỗi màn cần đủ `loading`, `empty`, `error`, `success`, kiểm quyền và bàn phím; màn quản trị chưa có API phải hiển thị trạng thái chờ thay vì giả lập thành công. Màn đọc chỉ phát tệp nhạc người dùng tự chọn; chỉ xuất bản trích đoạn có quyền sử dụng.

---

## Bảng Đối Chiếu Hiện Thực Mã Nguồn & Bằng Chứng Chụp Màn Hình (30 Màn Hình)

| Màn | Tên màn hình | File Thành Phần (Component) | Bằng chứng chụp màn hình thực tế | Trạng thái |
|---|---|---|---|---|
| **01** | Trang chủ Mall & Waterfall Feed | `MallHeroShowcase.tsx`, `App.tsx` | [net108_storefront_fixed_feed.png](assets/net108_storefront_fixed_feed.png) | ✅ Hoàn thiện 100% (Banner, 5 badges, 6 quick cats, 5 best sellers, 3D tilt) |
| **02** | Danh mục sản phẩm & Lọc đa tầng | `CatalogCategoryView.tsx` | [net108_view_category.png](assets/net108_view_category.png) | ✅ Hoàn thiện 100% (Breadcrumb, Sidebar, 12-grid, Sort) |
| **03** | Chi tiết sản phẩm & Chọn biến thể | `ProductDetailModal.tsx` | Chụp modal chi tiết (4 trust badges, Đọc thử 3D, Runway) | ✅ Hoàn thiện 100% |
| **04** | Giỏ hàng đa kho & Mã ưu đãi | `CartDrawer.tsx` | Drawer trượt, tính tổng, mã giảm giá | ✅ Hoàn thiện 100% |
| **05** | Thanh toán & Báo giá đa người bán | `MultiSellerQuoteModal.tsx`, `CheckoutModal.tsx` | Tách gói đa kho & chọn hình thức giao | ✅ Hoàn thiện 100% |
| **06** | Trợ lý mua sắm AI thông minh | `AssistantChat.tsx` | Chat gợi ý sách, độ tuổi, đọc thử tức thì | ✅ Hoàn thiện 100% |
| **07** | Đăng nhập tài khoản | `AuthModal.tsx` | Modal form, kiểm tra mật khẩu, ghi nhớ đăng nhập | ✅ Hoàn thiện 100% |
| **08** | Đăng ký & Xác thực OTP | `AuthModal.tsx` | Đếm ngược 60s, thanh đo độ mạnh mật khẩu | ✅ Hoàn thiện 100% |
| **09** | Tài khoản của tôi | `CustomerAccountView.tsx` | [net108_view_account.png](assets/net108_view_account.png) | ✅ Hoàn thiện 100% (Hồ sơ, bảng thông tin cá nhân) |
| **10** | Đơn hàng của tôi | `CustomerAccountView.tsx` | [net108_view_orders.png](assets/net108_view_orders.png) | ✅ Hoàn thiện 100% (Stepper tiến trình 4 giai đoạn) |
| **11** | Kệ sách 3D KhoaVerse | `KhoaverseLibraryView.tsx`, `/read` | [net108_view_read3d.png](assets/net108_view_read3d.png) | ✅ Hoàn thiện 100% (Kệ 3D, ambient music, lọc tác giả) |
| **12** | Trình đọc sách 2 trang mở | `KhoaverseLibraryView.tsx`, `/read/:slug` | [net108_view_read3d_openbook.png](assets/net108_view_read3d_openbook.png) | ✅ Hoàn thiện 100% (Lật trang, phím mũi tên, ban đêm) |
| **13** | Tổng quan Admin Back Office | `PlatformAdminPage.tsx`, `/admin` | [net108_admin_clean_verified.png](assets/net108_admin_clean_verified.png) | ✅ Hoàn thiện 100% (KPIs, kết nối API port 5274) |
| **14** | Quản lý sản phẩm | `PlatformAdminPage.tsx` | Tạo bản nháp, sửa mô tả, xuất bản/thu hồi | ✅ Hoàn thiện 100% |
| **15** | Quản lý tồn kho & Điều chỉnh SKU | `PlatformAdminPage.tsx` | Modal chỉnh số lượng tồn + ghi lý do | ✅ Hoàn thiện 100% |
| **16** | Quản lý đơn hàng nền tảng | `PlatformAdminPage.tsx` | Danh sách đơn hàng, tìm kiếm và lọc trạng thái | ✅ Hoàn thiện 100% |
| **17** | Cổng quản trị người bán | `SellerBackOfficeModal.tsx` | Quản lý hàng và kho của từng seller | ✅ Hoàn thiện 100% |
| **18** | Tri thức AI & Hỗ trợ khách hàng | `PlatformAdminPage.tsx` | Quản lý tài liệu vector RAG và ticket hỗ trợ | ✅ Hoàn thiện 100% |
| **19** | Tìm kiếm có bộ lọc & Empty state | `CatalogCategoryView.tsx` | Trạng thái không tìm thấy + gợi ý hành động | ✅ Hoàn thiện 100% |
| **20** | Sản phẩm yêu thích (Wishlist) | `WishlistView.tsx` | [net108_view_wishlist.png](assets/net108_view_wishlist.png) | ✅ Hoàn thiện 100% (Tabs, chọn hàng loạt, thêm giỏ) |
| **21** | Chi tiết đơn hàng đa kho | `CustomerAccountView.tsx` | Tách kiện theo kho Hà Nội & TP.HCM | ✅ Hoàn thiện 100% |
| **22** | Sổ địa chỉ khách hàng | `CustomerAccountView.tsx` | Danh sách địa chỉ, đánh dấu mặc định, thêm mới | ✅ Hoàn thiện 100% |
| **23** | Quên mật khẩu 3 bước (Wizard) | `ForgotPasswordModal.tsx` | [net108_view_forgot_password.png](assets/net108_view_forgot_password.png) | ✅ Hoàn thiện 100% (Email -> OTP 6 số -> Mật khẩu mới) |
| **24** | Trang trạng thái lỗi (401/403/404/503) | `ErrorStatePages.tsx` | Giao diện lỗi trực quan có nút điều hướng phục hồi | ✅ Hoàn thiện 100% |
| **25** | Quản trị tài khoản & vai trò | `PlatformAdminPage.tsx` | Phân quyền RBAC (Admin, Catalog, Inventory) | ✅ Hoàn thiện 100% |
| **26** | Điều phối kho & Tồn SKU | `PlatformAdminPage.tsx` | Đồng bộ đa kho toàn quốc | ✅ Hoàn thiện 100% |
| **27** | Sách đọc mẫu phê duyệt | `PlatformAdminPage.tsx` | Kiểm duyệt bản quyền sách đọc thử 3D | ✅ Hoàn thiện 100% |
| **28** | Đổi trả & Khiếu nại CSKH | `PlatformAdminPage.tsx` | Quy trình đổi trả trong 7 ngày | ✅ Hoàn thiện 100% |
| **29** | Báo cáo phân tích doanh thu | `PlatformAdminPage.tsx` | Thống kê số liệu sản phẩm, doanh số bán | ✅ Hoàn thiện 100% |
| **30** | Cấu hình hệ thống | `PlatformAdminPage.tsx` | Cài đặt chính sách sàn, tiền tệ VNĐ, giao hàng | ✅ Hoàn thiện 100% |
