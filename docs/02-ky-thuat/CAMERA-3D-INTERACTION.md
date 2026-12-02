# Camera 3D: thử áo và điều khiển bằng tay

## Phạm vi hiện tại

Ngày 01/12/2026, chủ dự án yêu cầu thử quần áo trực tiếp bằng camera và điều khiển vật thể 3D bằng cử chỉ. Chưa có tệp 3D của SKU thật; chủ dự án chọn làm với mẫu thử trước.

Từ trang chi tiết sản phẩm, người dùng mở chế độ camera và chủ động nhấn **Bật camera**. Video được xử lý trong trình duyệt bằng MediaPipe; ứng dụng không gửi khung hình lên API. Đóng cửa sổ sẽ dừng camera và bộ nhận diện. `getUserMedia` cần `localhost` hoặc HTTPS và quyền của người dùng.

### Đồ dùng 3D

- Mẫu bút GLB do dự án tự dựng, được ghi rõ là minh họa. Khi SKU có `model3dUrl` hợp lệ trong `/assets/models/`, chế độ này dùng mô hình của SKU.
- Hand Landmarker nhận 21 điểm bàn tay. Logic theo thời gian nhận nắm → mở để phóng to, mở → nắm để thu nhỏ, ngón trỏ vuốt phải → trái để chuyển mẫu, vẽ vòng để xoay 360°. Có ngưỡng và thời gian chờ để giảm nhận nhầm.
- Nút điều khiển vẫn sử dụng được khi camera không khả dụng.

### Thử áo

- Pose Landmarker nhận vai và hông; mô hình áo GLB được đặt lên video theo vị trí, kích thước và góc vai. Đây là **vật thể 3D**, không phải ảnh 2D.
- Mẫu áo hiện tại chưa rig/skinning theo cơ thể. Chưa xử lý vải biến dạng, che khuất bởi tay, đo kích cỡ hoặc xác nhận độ vừa. Vì vậy không dùng bản này để tư vấn size hay mô tả chính xác SKU.
- Muốn thử áo thật cần tệp GLB đúng SKU, rig theo thân/tay và kiểm tra trên camera, thiết bị, vóc dáng thực tế. Sau đó mới bổ sung segmentation/occlusion và hiệu chỉnh.

## Tệp và kiểm tra

- UI: `Chatbot-Frontend/src/components/catalog/Camera3DExperience.tsx` và `ProductDetailPage.tsx`.
- Cử chỉ: `cameraGestures.ts`, kiểm thử `tests/camera-gestures.test.mjs`.
- MediaPipe runtime/model: `Chatbot-Frontend/public/assets/vision/` để không phụ thuộc CDN khi trình diễn. Model bút: `public/assets/models/camera-demo-pen-*.glb`.
- Chạy `cd Chatbot-Frontend`, `npm test`, `npm run build`, `npm run dev`; thử bằng camera thật tại `http://localhost:3000`.

Chưa đánh dấu nghiệm thu camera cho đến khi thử trên webcam thật, gồm ánh sáng yếu, một tay trong/ngoài khung, chuyển mẫu, xoay vòng, đứng đủ vai/hông và đóng cửa sổ có ngắt camera.
