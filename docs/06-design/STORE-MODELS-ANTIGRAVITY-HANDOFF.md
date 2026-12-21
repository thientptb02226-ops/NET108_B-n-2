# Bàn giao model toàn cửa hàng cho Antigravity

Yêu cầu người dùng ngày 04/12/2026: tạo model cho mọi sản phẩm đang có và giao Antigravity gắn vào trang chi tiết. Phạm vi lần này là tài nguyên và mapping; không thay đổi frontend, SQL, giá hoặc tồn kho. Nghiệm thu UI thuộc Antigravity, chưa được chứng minh bằng bộ tài nguyên này.

## Gói nhận

- `assets/commerce-models/`: 186 GLB, 186 PNG thu nhỏ, `manifest.json`, `preview.html`, `overview.png`.
- `assets/commerce-models-antigravity.zip`: bản nén của gói, kèm adapter và tài liệu này.
- `data/model-handoff/catalog.json`: snapshot 106 sản phẩm, gồm 49 sản phẩm API và các sản phẩm riêng trong trang danh mục. Phân bố: fashion 24, books 25, tools 16, stationery 24, gifts 17.
- `scripts/handoff/resolve-store-models.mjs`: adapter thuần, ưu tiên ID rồi SKU duy nhất; không đoán theo tên.
- `scripts/verification/store-model-pack-checks.mjs`: kiểm tra coverage, variant, GLB nhúng, hash, ảnh, hồi quy `sb-02` và fallback SKU.

183 variant hiện có được gán model, cộng 3 file bút pastel gốc được giữ nguyên byte. Ba file gốc xuất hiện dưới dạng mẫu xem ở ba sản phẩm bút, nên manifest có 192 tham chiếu mẫu nhưng chỉ 186 GLB riêng. Mẫu có `variantId: null` không phải SKU bán hàng mới.

## Lệnh dành cho Antigravity

Thực hiện tích hợp gói model này vào tất cả trang chi tiết Commerce đang dùng, theo AGENTS.md. Giữ nguyên các thay đổi đang có của agent khác. Không thay giá, stock, ID/SKU hoặc tạo variant giả để khớp màu model.

1. Đọc `assets/commerce-models/manifest.json` và adapter `scripts/handoff/resolve-store-models.mjs`. Copy `models/`, `thumbnails/` và `manifest.json` sang `Chatbot-Frontend/public/assets/store-models/`. Không copy preview vào route mua hàng.
2. Tìm toàn bộ nơi tạo Product để mở trang chi tiết, gồm:
   - `StationerySectionView.tsx`: `makeRef`, các ID `sb-01`–`sb-08`.
   - `GiftsSectionView.tsx`: `makeRef`, các ID `bb-01`–`bb-08`.
   - `FashionSectionView.tsx`: `findProductRef`, các ID `mimosa-01`–`mimosa-08`.
   - `BooksSectionView.tsx`: `openBook360`, các ID `bk-*`, SKU hậu tố `HC`/`PB`.
   - `storeCatalogData.ts`, catalog API, tìm kiếm, yêu thích và liên kết trực tiếp `/product/:id`.
   Dùng adapter hoặc logic tương đương để tìm manifest entry. Kết quả không khớp phải giữ ảnh thật và báo thiếu mapping trong kiểm tra, không gán cảnh sổ+bút chung cho mọi sản phẩm.
3. `ProductDetailPage.tsx`: khung lớn dùng `sample.src`; dãy bên dưới dùng `sample.image`, nhãn `sample.name`, `aria-pressed`. Bấm mẫu phải đổi model, không chỉ chuyển `viewMode`. Nút “Ảnh” hiển thị đúng ảnh mẫu đã chọn. Khi đổi sản phẩm phải reset lựa chọn mẫu và ảnh.
4. Phần **“Phân loại sản phẩm” phải hiện đúng các loại của chính sản phẩm để khách chọn**, theo yêu cầu bổ sung của người dùng. Không dùng mặc định “Phiên bản Biển Xanh / Phiên bản Cát Ấm” cho mọi sản phẩm. Bút chọn màu/ngòi; sổ chọn loại bìa/khổ; sách chọn bìa cứng/bìa mềm; quần áo chọn màu/size; quà chọn gói hoặc hình thức cá nhân hóa theo catalog thật. Với bút pastel, các lựa chọn màu mong muốn là **Xanh pastel / Kem ngà / Hồng đào**; chỉ đưa cả ba thành phân loại mua hàng khi catalog có đủ ba variant thật tương ứng. Nếu thiếu, báo Codex bổ sung dữ liệu variant trước, không gán cả ba nút vào cùng một SKU hoặc tự tạo ID frontend.
   Khi người dùng chọn một loại hợp lệ, nút phải có trạng thái đang chọn, đồng thời khung lớn đổi đúng model/ảnh, giá và tồn kho đổi theo variant. Reset mẫu xem khi đổi variant; tìm model theo `variantId` hoặc SKU. Thêm vào giỏ/mua ngay phải gửi chính variant đang chọn. Dãy ảnh nhỏ phía dưới khung lớn dùng để xem các góc/mẫu của sản phẩm, không thay thế phần chọn loại này. Mẫu xem với `variantId: null` chỉ đổi hình, không thay variant mua, giá hoặc tồn kho. Hiển thị nhãn “Mẫu 3D minh họa” và phân biệt mẫu xem với phiên bản mua hàng.
5. Nối tương tự cho `ProductDetailModal.tsx`, `ProductDetailView.tsx` và mọi khung 3D phụ dùng trong luồng mở sản phẩm. Regex cũ trong modal chỉ nhận `/assets/models/*.glb`; sửa để nhận đúng đường dẫn local `/assets/store-models/models/[A-Za-z0-9_-]+.glb`, không mở nhận URL tùy ý. Không ghi đè model custom do admin đã chủ động gán mà không có quyết định rõ ràng; ghi các trường hợp đó vào báo cáo tích hợp.
6. Thay logic gán model cũ trong `stationeryModels.ts` / `productModelGallery.ts` bằng nguồn mapping thống nhất hoặc tích hợp có precedence rõ; tránh model cũ ghi đè manifest. Giữ trạng thái tải, lỗi có đường quay về ảnh, khả năng xoay/zoom và remount model theo `src`.
7. Kiểm tra responsive 1440, 1024, 768, 390, 320; thumb tối thiểu vùng chạm 44px, cuộn ngang trên mobile, thao tác bàn phím và focus rõ. Không thay chủ đề màu hiện có.
8. Chạy kiểm tra dưới đây và báo lại route, ID sản phẩm, mẫu đã kiểm tra, ảnh chụp, kết quả build/test và trường hợp chưa khớp. Chỉ cập nhật tick tích hợp trong task board khi có bằng chứng UI.

### Hồi quy bắt buộc: lỗi người dùng vừa báo

Mở `/categories/stationery` → **Bút gel mực êm Sailor 0.5mm**, ID `sb-02`, SKU `SB-02-01` / `SB-02-02`. Khung trước đây hiện sổ + bút và dãy ảnh sách. Sau tích hợp phải hiện bút, đổi được ba mẫu gốc xanh/kem/đào và không có ảnh sách trong dãy mẫu bút. Không chỉ thử `DEMO-STAT-02`: đó là sản phẩm khác ở API, không phải thẻ người dùng vừa bấm.

### Lệnh kiểm tra

Tại `C:\Net108Khai`:

```powershell
node scripts/verification/store-model-pack-checks.mjs
python -m http.server 8090 --bind 127.0.0.1 --directory assets/commerce-models
```

Trang xem thử: `http://localhost:8090/preview.html`. `preview.html` cần HTTP để fetch manifest, và cần Internet để tải thư viện model-viewer từ Google; GLB và texture đã nhúng, không phụ thuộc file texture ngoài. Frontend thực tế dùng package `@google/model-viewer` đã cài trong repo.

Sau khi tích hợp, tại `Chatbot-Frontend` chạy `npm run build`, `npm test`, rồi kiểm trực tiếp các route và thao tác giỏ hàng. Test gói hiện tại không thay thế kiểm tra trình duyệt của frontend tích hợp.

## Giới hạn cần giữ đúng khi trình bày

- Model dựng bằng hình học theo loại sản phẩm, 42 dạng, có chiều dày và vật liệu PBR. Sách dùng ảnh bìa đang có nếu là ảnh raster; nguồn SVG demo dùng bìa nhãn minh họa.
- Đây là tài nguyên minh họa, không phải scan nhà sản xuất. Form quần áo là mô hình đơn giản, không dùng để xác nhận số đo hoặc virtual try-on; màu/chất liệu/kích thước cần đối chiếu sản phẩm thật.
- Một số lựa chọn hiện có là size, gói quà hoặc bộ màu: có thể dùng cùng kiểu hình học. Không suy diễn tên variant thành thay đổi nghiệp vụ.
- Snapshot có cả fixture và API. Mapping fixture không làm fixture trở thành sản phẩm mua được qua backend. Luồng mua hàng tiếp tục phải kiểm tra API thật.
- Sản phẩm thêm sau snapshot phải có mapping mới. Chạy lại `node scripts/collect-model-catalog.mjs` khi API localhost:5274 đang hoạt động, rồi `python scripts/build-store-model-pack.py` và kiểm tra lại gói; không tự coi coverage cũ là coverage tương lai.

## Bằng chứng tài nguyên

Kiểm tra kỹ thuật qua `store-model-pack-checks.mjs` và nạp lại từng GLB bằng trimesh. Ảnh tổng quan `assets/commerce-models/overview.png` dùng để xem 42 dạng hình học; ảnh thu nhỏ được render trực tiếp từ mesh và texture của GLB. Chưa có bằng chứng UI sau tích hợp; Antigravity cần bổ sung theo các bước trên.
