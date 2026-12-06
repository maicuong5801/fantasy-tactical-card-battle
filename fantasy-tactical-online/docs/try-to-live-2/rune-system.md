# Try to Live 2 — Hệ thống Ngọc Cổ Ngữ (Rune System)

Trạng thái: đặc tả thiết kế đã thống nhất trong cuộc thảo luận; chưa triển khai vào gameplay. Phạm vi: ngọc, chuỗi kích hoạt và các quy tắc chỉ số cần thiết để tính hiệu quả của ngọc.

## 1. Tổng quan

Try to Live 2 thay hệ thống trang bị truyền thống của nhân vật bằng Ngọc Cổ Ngữ (Rune). Nhân vật có ma trận gồm 5 ô khảm nối thành một vòng ngũ giác. Có thể khảm nhiều viên cùng hệ; không cố định nguyên tố theo ô. Hai ô ở hai đầu vòng cũng liền kề.

Bảy hệ: Kim (Metal), Mộc (Wood), Thủy (Water), Hỏa (Fire), Thổ (Earth), Ánh sáng (Light), Bóng tối (Dark).

| Hệ | Thuộc tính riêng của viên ngọc |
|---|---|
| Kim | Chỉ số ngẫu nhiên |
| Mộc | Chỉ số ngẫu nhiên |
| Thủy | Chỉ số ngẫu nhiên |
| Hỏa | Chỉ số ngẫu nhiên |
| Thổ | Chỉ số ngẫu nhiên |
| Light | Buff, không cộng chỉ số nền trực tiếp |
| Dark | Debuff, không cộng chỉ số nền trực tiếp |

Năm hệ Ngũ hành có chung tập chỉ số có thể xuất hiện ngẫu nhiên: HP, SPD, ATK, SATK, DEF, SDEF. Không khóa loại chỉ số theo nguyên tố; ví dụ ngọc Kim có thể tăng HP, ngọc Hỏa có thể tăng DEF. Thiên hướng cố định của từng nguyên tố chỉ xuất hiện ở phần thưởng chuỗi.

Light cung cấp hiệu ứng Buff; Dark cung cấp hiệu ứng Debuff. Chúng chiếm ô khảm như các ngọc khác nhưng không có phần cộng chỉ số nền trực tiếp. Cả hai sử dụng chung nguyên tắc khuếch đại đối xứng, không áp dụng cơ chế Dark phải hiến tế chỉ số.

## 2. Chuỗi kích hoạt (Elemental Chain)

Chuỗi đồng hệ yêu cầu ít nhất 3 viên cùng hệ nối liên tục trên vòng ngũ giác. Chuỗi 4 viên sử dụng thưởng mốc 3; chuỗi 5 thay thế mốc 3, không cộng dồn hai mốc.

| Hệ | Chuỗi 3 viên | Chuỗi 5 viên |
|---|---|---|
| Kim | +1 ATK | +3 ATK |
| Mộc | +1 HP | +3 HP |
| Thủy | +1 SPD | +3 SPD |
| Hỏa | +1 SATK | +3 SATK |
| Thổ | +1 DEF và +1 SDEF | +3 DEF và +3 SDEF |
| Light | +50% hiệu quả Buff (×1,5) | +100% hiệu quả Buff (×2) |
| Dark | +50% hiệu quả Debuff (×1,5) | +100% hiệu quả Debuff (×2) |

Không bắt buộc phần thưởng đồng hệ có giá trị quy đổi tương đương giữa các chỉ số. Chênh lệch này được chấp nhận để đa dạng hóa lối chơi.

Phần thưởng chỉ số của chuỗi Ngũ hành/đồng hệ độc lập với chỉ số ngẫu nhiên của từng viên. Ví dụ 5 viên Kim có thuộc tính HP vẫn nhận +3 ATK từ chuỗi.

### Chuỗi Ngũ hành (Five Elements)

Điều kiện: 5 ô chứa đủ Kim, Mộc, Thủy, Hỏa, Thổ, mỗi hệ một viên; không yêu cầu thứ tự tương sinh. Light/Dark không thay thế được một trong năm hệ.

Thưởng: +1 HP, +1 SPD, +1 ATK, +1 SATK, +1 DEF, +1 SDEF. Đây là chỉ số nền cộng trực tiếp, không phải Buff tạm thời; không chiếm hạn mức Buff 50% và không được Light khuếch đại. Không áp dụng đề xuất cũ về +10% DMG quái hầm ngục.

## 3. Chỉ số nền và giới hạn tuyệt đối (Hard Cap)

Chỉ số nền = chỉ số gốc nhân vật + chỉ số từ ngọc + chỉ số thưởng chuỗi hệ.

| Chỉ số | Ý nghĩa | Hard Cap |
|---|---|---:|
| HP | Máu tối đa | 100 |
| SPD | Tốc độ | 15 |
| ATK | Tấn công vật lý | 20 |
| SATK | Tấn công đặc biệt | 20 |
| DEF | Phòng thủ vật lý | 10 |
| SDEF | Phòng thủ đặc biệt | 10 |

Hard Cap là giới hạn tuyệt đối từ mọi nguồn, kể cả chỉ số gốc, ngọc, thưởng chuỗi và Buff. Không phải giới hạn riêng của chỉ số gốc hoặc chỉ số nền. Ví dụ HP nền 80 và Buff HP 30% cho kết quả tối đa 100 HP, không phải 104; ATK nền 14 và Buff ATK 50% cho kết quả tối đa 20 ATK, không phải 21.

## 4. Buff, Debuff và Effect Cap

- Tổng lượng tăng từ Buff trên từng chỉ số không vượt quá 50% chỉ số nền tương ứng.
- Tổng lượng giảm từ Debuff trên từng chỉ số không vượt quá 50% chỉ số nền tương ứng.
- Chỉ số nền làm mốc cố định, không tính lại dựa trên chỉ số đã được Buff/Debuff trong chiến đấu.
- Tất cả hiệu ứng được cộng dồn, ngoại trừ Hóa đá (Petrify). Cộng dồn không cho phép vượt Effect Cap hoặc Hard Cap.
- Chuỗi Light/Dark không nâng giới hạn 50%.

Ví dụ với 10 ATK nền: tổng Buff +20% và +40% cộng thành +60%, nhưng thực nhận tối đa +5 ATK, đạt 15 ATK. Tổng Debuff -20% và -40% cộng thành -60%, nhưng thực giảm tối đa 5 ATK, còn 5 ATK.

### Khuếch đại Light/Dark

Khuếch đại tính theo tỷ lệ trên hiệu quả gốc, không cộng trực tiếp điểm phần trăm vào hiệu ứng. Áp dụng cho Buff/Debuff phù hợp mà nhân vật tạo ra, bao gồm hiệu ứng kỹ năng (ví dụ kỹ năng tự Buff ATK).

| Hiệu ứng gốc | Không chuỗi | Chuỗi 3 (×1,5) | Chuỗi 5 (×2) |
|---|---:|---:|---:|
| Buff ATK +10% | +10% | +15% | +20% |
| Buff ATK +20% | +20% | +30% | +40% |
| Buff ATK +30% | +30% | +45% | +50% (chạm Effect Cap) |
| Debuff ATK -20% | -20% | -30% | -40% |
| Debuff ATK -30% | -30% | -45% | -50% (chạm Effect Cap) |

Hệ số khuếch đại: không chuỗi = 1; mốc 3/4 = 1,5; mốc 5 = 2.

Cộng dồn các hiệu ứng cùng chiều tác động lên một chỉ số, sau khuếch đại phù hợp của từng nguồn, rồi giới hạn tổng lượng tăng hoặc giảm ở 50% chỉ số nền của nhân vật chịu hiệu ứng. Ví dụ kỹ năng Buff +20% ATK của nhân vật có chuỗi 3 Light trở thành +30% ATK. Với Debuff, giới hạn tính theo chỉ số nền của mục tiêu.

Hard Cap vẫn áp dụng sau hiệu ứng. Ví dụ ATK nền 16, Buff gốc 20% qua chuỗi 5 Light thành 40%; giá trị trước Hard Cap là 22,4, giá trị tối đa thực tế là 20.

## 5. Các cấu hình ma trận minh họa

| Cấu hình | Định hướng |
|---|---|
| Kim – Mộc – Thủy – Hỏa – Thổ | +1 toàn bộ 6 chỉ số và chỉ số ngẫu nhiên của 5 viên |
| Kim – Kim – Kim – Light – Dark | +1 ATK, chỉ số ngẫu nhiên của 3 Kim, thêm Buff và Debuff |
| Light – Light – Light – Kim – Mộc | Khuếch đại Buff ×1,5, 2 viên cộng chỉ số |
| Dark – Dark – Dark – Hỏa – Thổ | Khuếch đại Debuff ×1,5, 2 viên cộng chỉ số |
| 5 Light | Khuếch đại Buff ×2, không có chỉ số trực tiếp từ ngọc |
| 5 Dark | Khuếch đại Debuff ×2, không có chỉ số trực tiếp từ ngọc |

## 6. Quy ước đề xuất cần xác nhận khi triển khai

- Làm tròn: ưu tiên giữ chỉ số nguyên, chỉ làm tròn xuống độ lớn thay đổi sau khi cộng dồn và áp giới hạn, không làm tròn từng hiệu ứng. Ví dụ chỉ số nền 7, mức thay đổi tối đa nguyên là 3 (không vượt 3,5). Đây là đề xuất kỹ thuật, chưa phải quy tắc đã chốt riêng.
- Buff và Debuff đồng thời: đề xuất giới hạn riêng từng tổng rồi cộng/trừ trên cùng một chỉ số nền, áp Hard Cap cuối cùng; cần chốt thứ tự và cách xử lý tương tác trước triển khai.
- Không tự suy rộng giới hạn 50% chỉ số nền sang hiệu ứng không trực tiếp thay đổi sáu chỉ số, như choáng, Hóa đá, thiêu đốt, hồi phục, lá chắn, thời lượng hiệu ứng hoặc hệ số sát thương. Cần đặc tả riêng nếu có.
- Cơ chế tái áp dụng Hóa đá (làm mới thời lượng, bỏ qua hay thay thế) chưa chốt.
- Chưa chốt số dòng chỉ số mỗi viên, phân phối ngẫu nhiên, mức chỉ số của ngọc, độ hiếm, nâng cấp, cách nhận ngọc, danh sách Buff/Debuff, điều kiện kích hoạt, thời lượng, mục tiêu và các quy tắc hiệu ứng phi chỉ số.
- Công thức sát thương, hệ số kỹ năng, thứ tự lượt theo SPD và thiết kế nhân vật/quái/Boss chưa chốt. Công thức ATK - DEF và SATK - SDEF đã dùng để minh họa khi thảo luận Hard Cap, không phải công thức gameplay chính thức.
- Quy ước chuỗi 4 dùng mốc 3, chuỗi 5 không cộng mốc 3 và chuỗi Ngũ hành không yêu cầu thứ tự được ghi theo phương án đang sử dụng trong thảo luận.

## 7. Phạm vi triển khai

Tài liệu này là nguồn tham chiếu cho thiết kế Rune của Try to Live 2. Chưa sửa mã nguồn phiên bản hiện tại tại `src/game.js` hoặc `src/pve.js`, chưa thay trang bị trong game và chưa thay đổi giao diện. Các phần gameplay khác sẽ tiếp tục được thống nhất riêng.
