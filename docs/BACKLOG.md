# BACKLOG — việc còn lại của Mini Drills

> Lập 24/12/2026 từ code, CHANGELOG, DATA.md và các nhánh git. Cỡ: S < 30 dòng · M vài hàm · L nhiều file / dữ liệu / quyền (cần duyệt spec).
> Xong việc nào thì xóa dòng đó và ghi vào CHANGELOG. Chạy: `/team <mã việc>`, ví dụ `/team A1`.

## A. Làm được ngay
| Mã | Việc | Hiện trạng (bằng chứng) | Cỡ |
|---|---|---|---|
| A4 | README lỗi thời | Mục Giới hạn vẫn viết danh sách tên hiện công khai; từ MD-6 (CHANGELOG 114) phải có mã lớp | S |
| A5 | Popup từ vựng chưa đóng bằng Esc | Popup tra từ chưa đóng được bằng phím Esc; cần thêm xử lý phím Esc cho popup này | S |

## B. Cần chủ dự án quyết trước
| Mã | Việc | Câu hỏi | Cỡ |
|---|---|---|---|
| B1 | Personal Goal (mục tiêu 70–95%) | Nhánh `feature/phase-c-personal-goal` đã code + có test, chậm 28 commit; merge thử bị xung đột 4 file: `index.html`, `[[path]].js`, `CLAUDE.md`, `tests/server-purge.test.js`. Có đưa lên không? (kèm rules mới) | L |
| B2 | Mở Learning Materials cho học sinh | Chỉ có Writing Task 1 Unit 0 và Unit 2, cả hai `unpublished`, học sinh thường bị khóa cả 4 kỹ năng (`lmSkillLocked`). Nội dung đã duyệt chưa? | M |
| B3 | Learning Materials: thêm bài | Task 2, Listening, Reading, Speaking chưa có bài nào. Cần nội dung từ giáo viên | L |
| B4 | Gửi email nhắc 20:00 | Dùng dịch vụ gửi email nào? Cần lịch chạy riêng ngoài Pages Functions | L |
| B5 | Create › Speaking | Tab đang ẩn vì chưa có form (CHANGELOG 113). Form cần những ô nào? | M–L |
| B6 | Lưu tiến độ Learning Materials theo tài khoản | Hiện chỉ lưu trên từng máy; cần collection `lmprogress` + rules. Nên xong trước B2 | L |
| B7 | Vocab Lab | Nhánh `integration/vocab-lab-candidate-2026-11-07`: 300 file, ~45.000 dòng, chậm 60 commit. Giữ, tách phần nhỏ, hay bỏ? | L |
| B8 | Chấm bài viết trong Learning Materials | Giáo viên chấm hay rubric? (CHANGELOG 303) | L |
| B9 | Đổi email tài khoản | `migrateEmail` chưa có; phải chuyển đủ bài làm, flashcard, `errors`, XP | L |
| B10 | Tô màu Reading theo tài khoản | Hiện lưu trên từng máy; cần collection + rules | L |

## C. An toàn
| Mã | Việc | Hiện trạng | Cỡ |
|---|---|---|---|
| C1 | `roster` lộ tên + email | Mọi người đã đăng nhập đọc được cả bảng (`firestore.rules`, `allow read: if signedIn()`) | L |
| C2 | Điểm tự chấm và XP | Trình duyệt học sinh tính rồi ghi; người biết viết script cộng được XP | L |

## D. Kiểm và dọn
| Mã | Việc | Hiện trạng | Cỡ |
|---|---|---|---|
| D1 | Test tay | TESTING.md còn hơn 560 ô chưa đánh dấu. Nên rút thành một danh sách ngắn theo vai trò | M |
| D2 | Việc trên Console | Repo không cho biết đã làm chưa: dán `firestore.rules` bản mới nhất, chạy Voucher check (CHANGELOG 89). Chủ dự án xác nhận | – |
| D3 | Nhánh git cũ | Đã nằm hết trong `main`: `feat/create-student-preview`, `feature/dictation-lab`, `feature/extra-tab`, `phase-b`, `sec/md-5-6`, `static-output` | S |
| D4 | `ai-worker.js` | DEPRECATED, chờ đồng ý xóa | S |
