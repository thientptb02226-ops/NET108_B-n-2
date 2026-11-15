# Net108Khai Commerce

Các khái niệm nghiệp vụ dùng chung giữa kênh bán hàng, vận hành và trợ lý AI.

## Bán hàng

**Người bán (Seller)**: Đơn vị sở hữu hàng chào bán và chịu trách nhiệm với đơn của mình trên nền tảng. Một người dùng có thể được cấp quyền làm việc cho nhiều người bán.

**Tư cách thành viên người bán (Seller membership)**: Quan hệ giữa người dùng và người bán, xác định vai trò quản trị trong phạm vi người bán đó.

**Kho (Warehouse)**: Nơi giữ tồn vật lý thuộc một người bán. Một người bán có thể có nhiều kho; hàng của người bán khác không được ghi vào kho này.

**Sản phẩm (Product)**: Mặt hàng được giới thiệu và bán; có mã SKU, mô tả và trạng thái hiển thị.

**Biến thể (Variant)**: Phiên bản có thể mua của sản phẩm, khác nhau bởi thuộc tính như kích cỡ hoặc màu. Mỗi biến thể có SKU riêng.

**Giá chào bán (Offer)**: Giá và điều kiện bán có hiệu lực cho một biến thể, kênh và khoảng thời gian.

**Tồn khả dụng (Available to sell)**: Số lượng có thể nhận thêm đơn sau khi trừ các phần đã giữ và các giới hạn bán.

**Giỏ hàng (Cart)**: Ý định mua chưa được xác nhận của khách, chứa các dòng hàng và số lượng.

**Lượt checkout (Checkout batch)**: Một lần khách xác nhận giỏ và tổng tiền. Khi giỏ có hàng của nhiều người bán, lượt này có thể tạo nhiều đơn, mỗi đơn thuộc một người bán.

**Đơn hàng (Order)**: Cam kết mua đã được xác nhận với giá, thuế, phí và địa chỉ được chốt tại thời điểm đặt hàng.

**Dòng đơn (Order line)**: Bản chụp biến thể, số lượng và giá tại lúc đơn được xác nhận.

**Giữ hàng (Reservation)**: Cam kết tạm thời dành số lượng tồn cho một đơn hoặc phiên thanh toán trong thời hạn xác định.

**Bản đọc mẫu (Book preview)**: Phần nội dung của một sách giấy được phép công bố miễn phí, gồm các chương/đoạn đã duyệt; không đồng nghĩa với quyền bán hoặc đọc toàn bộ ebook.

**Thanh toán (Payment)**: Việc thu hoặc hoàn tiền cho đơn; có vòng đời riêng với đơn.

**Hoàn tất đơn (Fulfillment)**: Quá trình chuẩn bị, giao và xác nhận hàng đã tới khách.

## AI Commerce

**Hội thoại mua sắm (Shopping conversation)**: Phiên tương tác giúp khách khám phá, so sánh và chọn hàng trong một kênh.

**Hành động trợ lý (Assistant action)**: Thao tác được đề xuất hoặc thực hiện qua công cụ nghiệp vụ đã cấp quyền, có thể kiểm tra và truy vết.

**Xác nhận của khách (Customer confirmation)**: Chấp thuận rõ ràng của khách cho một hành động có tác động như đặt hàng hoặc thanh toán.

**Nguồn tri thức (Knowledge source)**: Nội dung đã được duyệt dùng làm bằng chứng cho câu trả lời, ví dụ chính sách đổi trả hoặc mô tả sản phẩm.

**Bàn giao (Handoff)**: Chuyển một hội thoại hoặc yêu cầu từ trợ lý sang nhân viên, giữ nguyên ngữ cảnh cần thiết.
