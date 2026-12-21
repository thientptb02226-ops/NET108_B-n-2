# Tải ảnh và GLB cho sản phẩm

Form thêm/sửa sản phẩm ở `PlatformAdminPage` dùng chung `ProductMediaFields`: chọn file, upload, xem trước, sau đó lưu sản phẩm. Ảnh nhận PNG/JPG/JPEG/WebP tối đa 5 MB; model nhận GLB 2.0 tối đa 20 MB, nhúng buffer/texture và không tham chiếu file ngoài. Chọn file thành công chưa gắn vào sản phẩm cho đến khi bấm lưu. Trong lúc tải, khóa nút lưu và chặn submit bằng bàn phím. Hủy form hủy request đang chạy; file đã tải xong có thể còn trên đĩa nhưng không gắn vào sản phẩm.

## API

- `POST /api/v1/admin/product-assets`: bearer token có role `Admin` hoặc `CatalogManager`; multipart/form-data có đúng một trường file tên `file`. Client để trình duyệt tự đặt Content-Type và boundary.
- Thành công: `{ "url": "/api/v1/product-assets/<sha256>.glb", "kind": "model", "size": 122716 }`. Ảnh trả `kind: image`. Tên file do server sinh từ hash; tên do client gửi không dùng làm đường dẫn lưu.
- `GET /api/v1/product-assets/{name}`: công khai cho ảnh/model gian hàng; tên chỉ chấp nhận hash 64 ký tự và phần mở rộng cho phép. Trả đúng MIME, `nosniff`, hỗ trợ Range và cache immutable. Các file không thay nội dung tại cùng URL.
- Sai loại/chữ ký file, JSON GLB hoặc tài nguyên ngoài: 400. Rỗng/quá giới hạn: 413. Thiếu đăng nhập: 401; sai role: 403.
- Kết quả upload được điền vào `imageUrl` hoặc `model3dUrl`, rồi gửi cùng request tạo/sửa sản phẩm hiện có. Chuỗi rỗng khi sửa nghĩa là bỏ liên kết; null nghĩa là giữ giá trị trước đó. Không thay schema hay tự sửa variant, giá/tồn.

## Lưu trữ và chạy

Mặc định lưu trong `src/Net108Khai.Api/App_Data/product-assets/` khi chạy từ project. Thư mục được ignore Git. Có thể đặt `ProductAssets:RootPath` hoặc biến `ProductAssets__RootPath` để đổi nơi lưu; tài khoản chạy API phải có quyền ghi.

Docker Compose gắn named volume `product_assets` vào `/app/App_Data/product-assets`; Dockerfile tạo thư mục và cấp quyền cho user chạy ứng dụng. Cần backup volume cùng dữ liệu sản phẩm; backup SQL đơn lẻ không chứa file ảnh/model. Docker runtime chưa được kiểm tra trong đợt này.

API đang chạy cần khởi động lại sau khi nhận endpoint mới. Trong terminal API, nhấn Ctrl+C rồi tại `C:\Net108Khai` chạy:

```powershell
dotnet run --project .\src\Net108Khai.Api --launch-profile http
```

Frontend dùng `/api` qua Vite proxy nên không cần sửa cổng tải file. `ProductDetailModal` nhận đường dẫn upload mới; trang chi tiết sản phẩm dùng `model3dUrl` đã lưu. Mẫu gian hàng như `sb-02` là fixture riêng và không tự trở thành sản phẩm API có thể sửa qua Admin; không lấy việc upload sản phẩm API làm bằng chứng rằng mọi fixture đã được đồng bộ.

## Kiểm tra

```powershell
dotnet run --project scripts/verification/ProductAssetChecks -c Release
```

Test host gọi đúng endpoint bằng HTTP: 401/403; Admin/CatalogManager; lưu/đọc đúng byte; MIME, Range, nosniff; upload trùng; file giả/không hỗ trợ/rỗng/quá cỡ; GLB tham chiếu ngoài; URL được validator của request lưu sản phẩm chấp nhận. Test dùng kho file riêng trong `.artifacts`, dọn sau khi kiểm tra.

Frontend: `npm run build` và `npm test` tại `Chatbot-Frontend`. Test component kiểm tra chọn file, lỗi, cập nhật URL, giải phóng khóa lưu; test API kiểm tra FormData và bearer header. Chưa có nghiệm thu thao tác trực tiếp trong trình duyệt hoặc round-trip lưu sản phẩm qua DB trong bộ test upload này.
