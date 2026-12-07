# Try to Live 2 — Runestone visual reference

**Dark Runestone là mẫu thiết kế gốc đã được duyệt.** Các Runestone khác phải dựa trên mẫu này, không tự thay đổi phong cách chung.

![Dark Runestone — reference preview](dark-runestone-base.png)

## Chuẩn hình ảnh

- Pixel art fantasy, khối đá góc cạnh nổi giữa nền đen/tối, bố cục trung tâm.
- Giữ tỷ lệ, hình khối tổng thể, góc nhìn, kích thước tương đối của pixel, cách chia mặt đá và bố cục cổ ngữ của mẫu Dark.
- Rune phát sáng trên mặt trước; giữ cách tạo viền sáng, vết nứt phát quang và quầng sáng tương tự mẫu.
- Các hệ khác chỉ thay đổi màu chủ đạo, biểu tượng cổ ngữ tương ứng và tinh chỉnh nhẹ chi tiết nếu cần. Không tự đổi hình dáng tổng thể hay phong cách render.

| Hệ | Tên | Màu chủ đạo |
|---|---|---|
| Kim | Metal Runestone | Xám/bạc |
| Mộc | Wood Runestone | Xanh lá |
| Thủy | Water Runestone | Xanh lam |
| Hỏa | Fire Runestone | Đỏ |
| Thổ | Earth Runestone | Nâu |
| Ánh sáng | Light Runestone | Vàng |
| Bóng tối | Dark Runestone | Tím đậm, tím hồng phát quang |

Bộ hình sáu hệ còn lại đã được người thiết kế chọn và yêu cầu lưu vào repository. Các biểu tượng tương ứng: Kim — tinh thể nhọn bốn cánh; Mộc — mầm ba lá; Thủy — sóng; Hỏa — ngọn lửa; Thổ — núi; Light — mặt trời.

## Nguồn và trạng thái tệp

- Ảnh gốc được duyệt trong cuộc thảo luận: PNG 1536 × 1024, 1.141.159 byte, SHA-256 `6f253a0d8db1f93ab51baf1d07d1964ab81f00aac75297511cbc60ce7410188b`.
- `dark-runestone-base.png`: bản tham chiếu 144 × 96, 32 màu, được thu nhỏ trực tiếp từ ảnh gốc, không vẽ lại. Git blob `7136685eb90d30d119f628fd3b4291c45e4226fb`.
- File độ phân giải đầy đủ chưa được chuyển vào repository do giới hạn truyền tệp nhị phân của công cụ. Bản tham chiếu thu nhỏ được dùng để giữ chuẩn tạo hình; thay bằng file gốc đúng checksum khi có đường chuyển tệp phù hợp.

## Danh mục hình ảnh bảy hệ

| Hệ | Hình tham chiếu | Tệp |
|---|---|---|
| Kim | ![metal](metal-runestone.png) | [metal-runestone.png](metal-runestone.png) |
| Mộc | ![wood](wood-runestone.png) | [wood-runestone.png](wood-runestone.png) |
| Thủy | ![water](water-runestone.png) | [water-runestone.png](water-runestone.png) |
| Hỏa | ![fire](fire-runestone.png) | [fire-runestone.png](fire-runestone.png) |
| Thổ | ![earth](earth-runestone.png) | [earth-runestone.png](earth-runestone.png) |
| Ánh sáng | ![light](light-runestone.png) | [light-runestone.png](light-runestone.png) |
| Bóng tối | ![Dark](dark-runestone-base.png) | [dark-runestone-base.png](dark-runestone-base.png) |

Sáu ảnh mới được cắt riêng từ bản sprite sheet nền trong suốt do người dùng chọn (1536 × 1024). Mỗi tệp trên GitHub là PNG 96 × 96, tối đa 32 màu, có kênh trong suốt, thu nhỏ từ ô ảnh tương ứng 512 × 512 để chuyển qua công cụ GitHub. Đây là ảnh tham chiếu, không phải tệp gốc độ phân giải đầy đủ. Không vẽ lại các viên ngọc trong bước lưu này. Dark vẫn là mẫu gốc chính thức và chưa bị sửa đổi.
