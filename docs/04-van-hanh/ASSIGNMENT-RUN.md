# Chạy Assignment NET108 trên máy chấm

Assignment dùng web **ASP.NET Core MVC/Razor** trong solution `File Lab và Dự Án cuối/Dự án/Assignment.Net108Khai.slnx`. Web dùng lại các dự án Entities/DAL của Lab 3 và web Lab 4, nên phải mang **toàn bộ repository** khi trình diễn. CSDL là SQL Server, khác CSDL EF Code First của Commerce API.

## Chuẩn bị

Máy cần .NET 10 SDK, SQL Server LocalDB hoặc SQL Server, và `sqlcmd`. Tại PowerShell trong thư mục gốc repo:

```powershell
sqllocaldb start MSSQLLocalDB
$pipe = ((sqllocaldb info MSSQLLocalDB | Select-String 'Instance pipe name').ToString() -replace '^.*?:\s*', '').Trim()
sqlcmd -S $pipe -E -b -i 'File Lab và Dự Án cuối/Lab 1 - 8/Lab 3/Database/01-create-and-seed.sql'
sqlcmd -S $pipe -E -b -i 'File Lab và Dự Án cuối/Lab 1 - 8/Lab 5/Database/01-password-reset.sql'
$env:LAB3_SQL_CONNECTION = 'Server=(localdb)\MSSQLLocalDB;Database=Net108KhaiLab3;Integrated Security=True;Encrypt=True;TrustServerCertificate=True'
dotnet build 'File Lab và Dự Án cuối/Dự án/Assignment.Net108Khai.slnx'
```

Lệnh lấy `Instance pipe name` vì trên máy kiểm thử, `sqlcmd -S '(localdb)\MSSQLLocalDB'` không kết nối được dù LocalDB đang chạy. Script Lab 3 tạo 5 bảng có khóa chính/ngoại và dữ liệu mẫu; script Lab 5 thêm bảng `password_reset_codes`. Có thể chạy lại các script mà không tạo trùng bảng hoặc dữ liệu mẫu.

## Tạo tài khoản Manager và Employee

Chọn email của nhóm và **hai mật khẩu mạnh khác nhau**. Không ghi mật khẩu thật vào source, báo cáo hay commit.

```powershell
$env:LAB4_MANAGER_EMAIL = 'manager-demo@example.test'
$env:LAB4_MANAGER_PASSWORD = '<mat-khau-manh-12-ky-tu>'
$env:LAB4_EMPLOYEE_EMAIL = 'employee-demo@example.test'
$env:LAB4_EMPLOYEE_PASSWORD = '<mat-khau-manh-khac-12-ky-tu>'
dotnet run --project 'File Lab và Dự Án cuối/Lab 1 - 8/Lab 4/Source/Lab4.Web' -- --seed-users
```

Mật khẩu cần ít nhất 12 ký tự, có chữ hoa, chữ thường và số. Nếu email đã tồn tại, lệnh seed không đổi mật khẩu; hãy dùng email khác hoặc đăng nhập bằng mật khẩu đã tạo. Tài khoản mẫu `lab3-demo@example.invalid` bị vô hiệu và không dùng đăng nhập.

## Chạy và trình diễn

```powershell
$env:ASPNETCORE_ENVIRONMENT = 'Development'
dotnet run --project 'File Lab và Dự Án cuối/Lab 1 - 8/Lab 4/Source/Lab4.Web' -- --urls http://localhost:5084
```

Mở `http://localhost:5084/Login/Login`. Nên trình diễn theo thứ tự: đăng nhập Manager → thêm/sửa/xóa danh mục → thêm/sửa/xóa sản phẩm → lọc theo danh mục và tên → quản lý nhân viên → tạo hóa đơn → xem chi tiết/tổng tiền và tên người tạo → đổi trạng thái hóa đơn → xem Top 5, doanh thu theo ngày và biểu đồ → đăng xuất → đăng nhập Employee và kiểm tra quyền xem/không được sửa. Hóa đơn đã thanh toán/hủy không được xóa để giữ lịch sử; hóa đơn `new` có thể xóa. Đơn giá và tổng tiền được tính trong SQL Server, không tin giá gửi từ form.

## Quên mật khẩu qua mã xác thực

Đặt `LAB5_OTP_PEPPER` là chuỗi bí mật tối thiểu 32 ký tự. Cấu hình `LAB5_SMTP_HOST`, `LAB5_SMTP_PORT`, `LAB5_SMTP_FROM`, và nếu máy chủ yêu cầu, `LAB5_SMTP_USER`, `LAB5_SMTP_PASSWORD`, `LAB5_SMTP_TLS=true`. Không ghi giá trị thật vào Git. Trang `/PasswordReset/Forgot` gửi mã 6 số, `/PasswordReset/Reset` nhận mã và mật khẩu mới. Mã có hiệu lực 10 phút, tối đa 5 lần thử, chỉ dùng một lần. Khi chưa có SMTP, màn gửi mã sẽ báo dịch vụ chưa sẵn sàng; các phần MVC còn lại vẫn chạy.

`FileUtil` có kiểm tra riêng bằng `dotnet run --project 'File Lab và Dự Án cuối/Lab 1 - 8/Lab 4/Source/Lab4.Web' -- --verify-file-util`.

## Kiểm thử trước buổi chấm

```powershell
dotnet run --project 'File Lab và Dự Án cuối/Lab 1 - 8/Lab 3/Source/Lab3.Console' -- --verify
./scripts/lab4-smoke.ps1
python ./scripts/lab5-password-reset-smoke.py
```

Smoke test thứ nhất kiểm đăng nhập/đăng xuất, quyền, CSRF, CRUD danh mục và sản phẩm, lọc sản phẩm, quyền màn nhân viên, trang OTP, tạo/xóa hóa đơn, thống kê và file Chart.js cục bộ. Test thứ hai chạy một SMTP nội bộ, kiểm mã sai, mã đúng, mã dùng lại và đăng nhập bằng mật khẩu mới. Đây là kiểm thử email cục bộ; nhà cung cấp email thật cần kiểm riêng khi có cấu hình. Các tài khoản thử của test thứ hai được dọn sau khi kiểm.

## Triển khai ngoài máy cá nhân

Chạy `dotnet publish 'File Lab và Dự Án cuối/Lab 1 - 8/Lab 4/Source/Lab4.Web/Lab4.Web.csproj' -c Release -o '<thu-muc-publish>'` trên máy build. Trên máy chủ cần .NET 10 runtime, SQL Server và biến môi trường `LAB3_SQL_CONNECTION`; cấu hình reverse proxy HTTPS/TLS trước khi mở công khai vì cookie Production chỉ gửi qua HTTPS. Sao lưu CSDL trước khi thay script/schema. Chưa có bằng chứng triển khai VPS trong repo; chỉ ghi mục G8 hoàn thành khi web đã chạy và kiểm tra được trên VPS thật.
