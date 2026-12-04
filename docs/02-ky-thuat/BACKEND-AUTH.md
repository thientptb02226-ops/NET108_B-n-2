# Hợp đồng xác thực Commerce v1

Backend dùng ASP.NET Core Identity, SQL Server schema `commerce`, bearer token. Frontend do Antigravity thực hiện; tài liệu này là hợp đồng tích hợp. Ngày 2026-11-16 đã cấu hình Google client cục bộ ngoài Git và kiểm tra route bắt đầu trả `302` tới Google với `redirect_uri=http://localhost:8080/signin-google`. Chưa kiểm thử end to end với tài khoản Google và email xác nhận; Docker Engine trên máy hiện chưa chạy.

## Vai trò và quyền

| Vai trò | Quyền hiện có | Cách cấp |
| --- | --- | --- |
| Khách chưa đăng nhập | Xem catalog đã xuất bản | Không cần tài khoản |
| Người mua (đã đăng nhập) | Giỏ, đơn của chính mình, trợ lý đề xuất | Đăng ký hoặc OAuth; không có role nâng quyền |
| `CatalogManager` | Tạo/sửa/xuất bản/ẩn sản phẩm | CLI `--grant-role` |
| `InventoryManager` | Điều chỉnh tồn kho có ghi lịch sử | CLI `--grant-role` |
| `SupportAgent` | Dự phòng cho chức năng hỗ trợ khách hàng; hiện chưa có API đặc quyền | CLI `--grant-role` |
| `Admin` | Quyền catalog và tồn kho hiện có | CLI `--bootstrap-admin` |

API công khai không có thao tác tự cấp role. `GET /api/v1/auth/me` trả `{ id, email, emailConfirmed, roles }`. Route quản trị trả `403` nếu token hợp lệ nhưng thiếu role. Giỏ và đơn kiểm tra `UserId` trong CSDL; tài nguyên của người khác trả `404`.

## Đăng ký, mã email và quên mật khẩu

1. `POST /api/v1/auth/register` với `{ "email": "user@example.com", "password": "Strong!Password123" }`. Mật khẩu tối thiểu 12 ký tự, chữ hoa/thường, số, ký tự đặc biệt. Backend gửi email có mã xác nhận. SMTP là bắt buộc cả khi phát triển; Compose dùng Mailpit tại `http://localhost:8025` để kiểm tra email, không gửi ra Internet.
2. `POST /api/v1/auth/confirm-email-code` với `{ "email": "user@example.com", "code": "012345" }`. Mã gồm đúng 6 chữ số, có hiệu lực 15 phút, dùng một lần. `POST /api/v1/auth/resendConfirmationEmail` với `{ "email": "..." }` gửi mã mới và vô hiệu mã trước. Thử sai 5 lần làm mã hiện tại không dùng được nữa; cần gửi lại mã. Chưa xác nhận email thì không đăng nhập được.
3. `POST /api/v1/auth/login` với email và password trả `{ accessToken, expiresIn, refreshToken }`. Access token hết hạn sau 15 phút; refresh token sau 7 ngày. `POST /api/v1/auth/refresh` nhận `{ "refreshToken": "..." }`; kiểm tài khoản còn tồn tại, email đã xác nhận và không bị khóa, kể cả khóa sau 5 lần sai mật khẩu. Route có dấu `/` cuối áp dụng cùng kiểm tra; tài khoản không đạt trả 401. Identity tiếp tục kiểm hạn refresh và security stamp. `POST /api/v1/auth/logout` cần bearer token và đổi security stamp. API đối chiếu stamp, trạng thái xác thực email và khóa tài khoản trong SQL Server trên mỗi request có token; token cũ trả `401` sau logout, thu hồi role hoặc khóa tài khoản. Frontend xóa cả hai token khỏi phiên khi logout, không ghi URL/log.
4. `POST /api/v1/auth/forgotPassword` với `{ "email": "..." }` gửi mã đặt lại 6 chữ số. `POST /api/v1/auth/resetPassword` với `{ "email": "...", "resetCode": "012345", "newPassword": "New!Password123" }`. Mã có hiệu lực 15 phút, tối đa 5 lần thử sai và dùng một lần. Mật khẩu mới không đạt quy tắc trả 400 và chưa tiêu thụ mã đúng. Đổi mật khẩu thành công thu hồi token cũ, không tự gỡ khóa đăng nhập do thử sai mật khẩu. Phản hồi forgotPassword vẫn 200 cho email không tồn tại. Identity còn có `GET /confirmEmail` từ framework nhưng UI dùng luồng nhập mã ở trên.

Từ migration `20261202014548_EmailCodeChallenges`, SQL Server lưu HMAC mã cùng secret và token Identity đã được Data Protection bảo vệ; không lưu mã 6 số hoặc secret dạng rõ. Xác minh mã, thay đổi tài khoản và tiêu thụ challenge nằm trong một transaction có khóa theo tài khoản để chặn dùng đồng thời. Cần giữ đúng key volume/certificate qua restart; mất key khiến mã đang chờ không giải được và người dùng phải gửi mã mới. Code đang gửi từ bản cũ dạng token dài cần gửi lại để dùng luồng 6 số; tên route/request không đổi. `scripts/auth-email-code-smoke.ps1` dùng SMTP capture tại máy và SQL Server tạm để kiểm toàn bộ luồng; chưa phải kiểm chứng SMTP nhà cung cấp thật.

## Đăng nhập Google/Facebook

**SMTP local trên Windows:** nếu OAuth trả `email_delivery_failed`, kiểm SMTP `localhost:1025`. Chạy `./scripts/start-mailpit.ps1` để khởi động hộp thư bắt email tại `http://localhost:8025` mà không cần Docker. Helper tải Mailpit Windows x64 v1.34.1 từ release chính thức, kiểm SHA-256 trước khi chạy, chỉ bind loopback và tái sử dụng instance đã sẵn sàng. Binary/log nằm trong `.artifacts/tools/mailpit/` được ignore; đây là capture Development, không gửi thư ra Gmail và không dùng cho Production. `start-commerce.ps1` gọi helper trước API. Sau khi SMTP sẵn sàng, khởi động lại luồng OAuth để phát mã mới; không cần bỏ bước xác thực email hoặc sửa cờ EmailConfirmed trong DB. Kiểm chứng 2026-12-04: SMTP .NET gửi fixture tới địa chỉ `.example.test`, thư xuất hiện trong API hộp thư; chạy helper lần hai không tạo thêm tiến trình.

Chỉ bật provider khi đã cấu hình cả client ID và secret. Frontend mở trình duyệt tới `GET /api/v1/auth/external/google/start` hoặc `/facebook/start`. Backend chuyển tới provider; callback phía backend là `/signin-google` hoặc `/signin-facebook`. Cần khai báo chính xác URI công khai này trong Google Console và Facebook Developers. [Hướng dẫn OAuth của Microsoft](https://learn.microsoft.com/en-us/aspnet/core/security/authentication/social/?view=aspnetcore-10.0) mô tả cấu hình provider.

Backend chuyển về `Frontend:AuthCallbackUrl` cố định:

- `?status=verify_email`: email từ provider chưa đủ điều kiện được tin cậy tự động, cần nhập mã xác nhận gửi qua email rồi khởi động đăng nhập OAuth lại.
- `?code=...`: mã trao đổi một lần, hết hạn sau 2 phút. Frontend gửi `POST /api/v1/auth/external/exchange` với `{ "code": "..." }` để nhận token JSON. Mã được lưu dạng SHA-256 trong CSDL, khóa hàng khi đổi và đánh dấu đã dùng. Không đưa access token hay refresh token vào URL.
- `?error=account_exists_use_password`: email đã có tài khoản nhưng chưa liên kết provider. Người dùng đăng nhập bằng mật khẩu; backend không tự ghép theo email để tránh chiếm tài khoản. Tính năng liên kết tài khoản có xác nhận sẽ được thiết kế riêng.

Frontend có route `/auth/callback`: xóa tham số `code` khỏi URL ngay khi nhận, đổi mã một lần và gọi `/auth/me`; lỗi hoặc yêu cầu xác nhận email hiển thị hướng dẫn thử lại. Theo yêu cầu chủ dự án ngày 04/12/2026, Google đã xác minh Gmail/Workspace thì đăng nhập trực tiếp, không gửi OTP bổ sung; đăng ký email/mật khẩu vẫn cần mã email. `GoogleEmailTrust` chỉ nhận `email_verified` và `hd` từ userinfo v3 mà middleware lấy trực tiếp từ Google qua backchannel, cùng ExternalCookie hợp lệ. Gmail phải có `email_verified=true`; địa chỉ khác phải có thêm `hd` của Google Workspace. Google không có verified claim hoặc email bên thứ ba không có `hd` vẫn cần OTP, theo [hướng dẫn xác định email do Google quản lý](https://developers.google.com/identity/sign-in/ios/backend-auth). Tài khoản Google đã liên kết nhưng còn chờ mã từ luồng cũ được xác nhận ở lần đăng nhập hợp lệ tiếp theo. Không tự ghép tài khoản mật khẩu trùng email; tài khoản khóa bị chặn trước khi xác nhận, email provider khác email đã lưu trả `provider_email_mismatch`.

Với môi trường local, đăng ký URI đúng backend đang chạy: `http://localhost:5274/signin-google` cho profile http, `https://localhost:7266/signin-google` cho profile https hoặc `http://localhost:8080/signin-google` cho Compose. Chỉ thêm `http://localhost:3000` vào **Authorized JavaScript origins** nếu ứng dụng Google yêu cầu; frontend bắt đầu luồng OAuth qua backend, không dùng client secret trong browser.

Kiểm chứng 04/12/2026: `dotnet run --project scripts/verification/GoogleLoginChecks -c Release` PASS mapping claim Google, callback/cookie Identity và SQL Server thật với provider ticket giả lập; Gmail/Workspace không gọi email sender, exchange dùng một lần, pending account, trùng/đổi email và lockout. `auth-email-code-smoke.ps1` PASS đăng ký/reset qua SMTP, mã 6 số/sai/hết hạn/replay/cạnh tranh và thu hồi token. Đây chưa phải lần đăng nhập Google thật sau thay đổi; backend đang chạy cần restart để nạp code mới.

Facebook có thể không cung cấp email; backend trả `provider_email_required`, người dùng dùng phương thức khác hoặc cấp quyền email. Lỗi cấu hình trả `provider_not_configured`. Frontend hiển thị lỗi, không coi OAuth thành công khi chưa đổi được token. Callback Production và ứng dụng phải dùng HTTPS.

## Cấu hình và bảo mật vận hành

Compose Development: SQL Server, Mailpit SMTP `mailpit:1025`, API. `.env` có `MSSQL_SA_PASSWORD`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `AUTH_CALLBACK_URL`; secret không commit. Khi chạy `dotnet run` trực tiếp ở Development, Google client ID và secret được đọc từ .NET User Secrets của project API. Nếu thay client, cập nhật cả User Secrets và `.env`. Google/Facebook thực tế chỉ kiểm được sau khi chủ dự án tạo ứng dụng, cấp credential và đăng ký URI callback.

Production yêu cầu SMTP Host/Port/From/User/Password, `Smtp__EnableSsl=true`, HTTPS, `Frontend__AuthCallbackUrl` HTTPS, đường dẫn khóa Data Protection bền vững (`DataProtection__KeyPath`) và chứng chỉ PKCS#12 (`DataProtection__CertificatePath`, `DataProtection__CertificatePassword`) để mã hóa khóa khi lưu. Cần mount key volume riêng, giới hạn quyền file, quản lý chứng chỉ và backup. Không dùng Mailpit hay cấu hình Development khi triển khai công khai.

Nếu API nằm sau reverse proxy, đặt `ReverseProxy__KnownProxies__0` bằng IP proxy tin cậy để xử lý `X-Forwarded-Proto`/`X-Forwarded-For`; proxy cần chuyển tiếp Host công khai. Không tin forwarded headers từ mọi IP. Khi dùng Compose cục bộ, SMTP ở `localhost:1025` cho .NET chạy trực tiếp và `mailpit:1025` cho API container.

Các thao tác đăng nhập/đăng ký/xác thực nhạy cảm bị giới hạn 10 request/phút/IP. Kiểm tra phiên `/auth/me` và đăng xuất dùng hạn mức `account` riêng 60 request/phút theo người dùng/IP, để việc mở lại trang không làm cạn lượt đăng nhập. Identity khóa tài khoản 15 phút sau 5 lần đăng nhập sai. `scripts/auth-rate-limit-smoke.ps1` xác nhận 10 lần kiểm tra phiên không chặn lần đăng nhập đầu, còn lần đăng nhập sai thứ 11 vẫn trả 429. `scripts/warehouse-integration-smoke.ps1` xác nhận token cũ trả `401` sau thu hồi role và khóa tài khoản. Kiểm tra stamp thêm một truy vấn SQL Server cho mỗi request có token; cần đo tải trước khi triển khai rộng. Refresh token và email token phụ thuộc khóa Data Protection, nên phải giữ khóa qua các lần deploy. Chưa có tích hợp OAuth provider chạy thật, kiểm thử SMTP production hay bắt buộc MFA cho nhân viên; đây là điều kiện cần làm trước khi công bố mức bảo mật production hoàn chỉnh.
