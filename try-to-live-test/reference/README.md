# TRY TO LIVE — Mẫu gốc chính thức

Theo yêu cầu ngày 06/12/2026, mẫu thân chuẩn cho các bản vẽ Knight tiếp theo là Knight Sừng hiện có trong game (giáp đỏ, mũ hai sừng, áo choàng vàng), không phải Knight Bạch Ngân, Great Helm hoặc Knight đời đầu.

- `knight-body-original.svg`: cả trước và sau 3/4, chỉ có thân và trang bị; không có tay/cánh tay rời hoặc vũ khí. Dùng nguyên pixel từ knight-horned.webp, không vẽ lại. Khung nhìn cắt phần hai tay rời bên phải. Tọa độ ảnh gốc: front [142,43,630,892], rear [720,43,1183,892].
- `knight-hands-original.svg`: hai bàn tay tròn từ knight-sheet.js đời đầu; không dùng tay nhiều ngón trong atlas Knight Sừng. Giữ nguyên màu và hình dạng nguồn; hai vùng crop gốc [1177,648,1292,759], [1337,648,1454,759].

Khi tạo biến thể mới: giữ tỷ lệ, cấu trúc và góc nhìn của mẫu thân; không vẽ thêm tay, bàn tay hoặc kiếm vào thân. Bàn tay là asset độc lập, chỉ đổi màu theo giáp khi cần. Hai SVG chứa ảnh WebP gốc và giới hạn khung nhìn, không resample hay chỉnh pixel. Các asset đang chạy trong game vẫn giữ nguyên.
