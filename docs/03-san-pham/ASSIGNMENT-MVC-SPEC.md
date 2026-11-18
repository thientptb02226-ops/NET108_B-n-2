# Đặc tả Assignment MVC NET108

## Phạm vi

Ứng dụng quản lý bán hàng đơn giản để trình diễn các yêu cầu NET108 bằng ASP.NET Core MVC/Razor, SQL Server và ADO.NET ba lớp. Đây là ứng dụng bài tập độc lập với API/React AI native Commerce. Tên sản phẩm mẫu trong CSDL là đồ dùng học tập, nhưng bảng `drinks` và `bills` giữ tên của đề Lab 3 để dùng lại DAL.

## Tác nhân và quyền

| Chức năng | Employee | Manager |
|---|---:|---:|
| Đăng nhập, đăng xuất; xem danh mục và sản phẩm | Có | Có |
| Tạo và xem hóa đơn | Có | Có |
| Thêm, sửa, xóa danh mục và sản phẩm | Không | Có |
| Đổi trạng thái, xóa hóa đơn mới, xem thống kê | Không | Có |

Khách chưa đăng nhập được chuyển tới trang Login. Mật khẩu được băm bằng `PasswordHasher<User>`. Form POST có antiforgery token. Endpoint Login bị giới hạn tần suất theo IP.

## Dữ liệu và quy tắc

`categories` 1—n `drinks`; `users` 1—n `bills`; `bills` 1—n `bill_details`; `drinks` 1—n `bill_details`. SQL script nguồn là `File Lab và Dự Án cuối/Lab 1 - 8/Lab 3/Database/01-create-and-seed.sql`. Cột giá/tổng là số nguyên VNĐ. Một hóa đơn tạo từ giao diện hiện có đúng một dòng sản phẩm; có thể tạo nhiều hóa đơn. Hóa đơn mới nhận giá từ bảng sản phẩm trong cùng giao dịch SQL, tính `total = price × quantity`, lưu cả header và detail hoặc rollback toàn bộ. Số lượng từ 1 đến 1000, giá không âm, tên danh mục/sản phẩm bắt buộc. Sản phẩm đã nằm trong hóa đơn không thể xóa; có thể chuyển sang ẩn. Hóa đơn chỉ được đổi trạng thái từ `new` sang `paid` hoặc `cancelled`; chỉ `new` được xóa. Không xử lý thanh toán thực, thuế, vận chuyển hay tồn kho trong Assignment này.

## Màn hình và kiểm chứng

| Route | Chức năng | Kiểm chứng |
|---|---|---|
| `/Login/Login` | Đăng nhập | Sai mật khẩu không cấp cookie; đăng xuất xóa phiên |
| `/Categories` | CRUD danh mục | Employee chỉ xem; Manager ghi được |
| `/Drinks` | CRUD sản phẩm | Validate danh mục, giá và khóa ngoại |
| `/Bills` | Tạo, xem, đổi trạng thái, xóa hóa đơn mới | Giá không lấy từ client; header/detail ghi cùng giao dịch |
| `/Bills/Statistics` | Số lượng và tổng giá trị hóa đơn theo trạng thái | Chỉ Manager xem |

Form có ràng buộc HTML (`required`, `min`, `max`, `maxlength`) và server dùng DataAnnotations cùng kiểm tra nghiệp vụ. Giao diện tải Bootstrap từ file tĩnh trong dự án, nên có thể chạy khi máy chấm không có Internet. Kiểm thử tự động dùng `scripts/lab4-smoke.ps1`; xem hướng dẫn chạy tại `docs/04-van-hanh/ASSIGNMENT-RUN.md`.

## Ranh giới nghiệm thu

Solution trên máy và LocalDB đã được build, chạy smoke test. Phần `G8` triển khai VPS cần địa chỉ máy chủ/quyền truy cập và chỉ được đánh dấu hoàn thành sau khi chạy smoke trên VPS. AI hỗ trợ quá trình xây dựng và rà soát; ứng dụng MVC bài tập không có tính năng AI thời gian chạy. Không trình bày tính năng chưa có như đã hoàn thành.
