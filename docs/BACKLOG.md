# BACKLOG — việc còn lại của Mini Drills

> Lập 24/12/2026 từ code, CHANGELOG, DATA.md và các nhánh git. Cỡ: S < 30 dòng · M vài hàm · L nhiều file / dữ liệu / quyền (cần duyệt spec).
> Xong việc nào thì xóa dòng đó và ghi vào CHANGELOG. Chạy: `/team <mã việc>`, ví dụ `/team A1`.

## A. Làm được ngay
| Mã | Việc | Hiện trạng (bằng chứng) | Cỡ |
|---|---|---|---|
| – | (trống: A1–A5 đã xong) | CHANGELOG 120, 121 | – |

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
| B11 | Giáo viên xóa được bài giao | Hiện chỉ Assistant có nút xóa bài giao | M |
| B12 | Giới hạn subrequest Cloudflare gói Free | Gói Free tối đa 50 subrequest; `hwaData` cần ≥ 3 lệnh/HS, có thể lỗi từ khoảng 15 HS trở lên. Cần biết gói đang dùng và gom truy vấn | M |
| B13 | Chế độ luyện từng thẻ Error Notebook (`en-open`) | Không còn nút vào. Khôi phục hay bỏ? | S |

## C. An toàn
| Mã | Việc | Hiện trạng | Cỡ |
|---|---|---|---|
| C1 | `roster` lộ tên + email | Mọi người đã đăng nhập đọc được cả bảng (`firestore.rules`, `allow read: if signedIn()`) | L |
| C2 | Điểm tự chấm và XP | Trình duyệt học sinh tính rồi ghi; người biết viết script cộng được XP | L |
| C3 | Thu hồi phiên giáo viên bị remove/kick | Phiên cũ vẫn đọc, ghi được Firestore vì rules chỉ xét claims. Cần thu hồi token (identitytoolkit `validSince`, cần quyền service account). Chủ dự án quyết | L |
| C4 | Rules `hwdone`/`profiles` create không ràng buộc id theo slug | Người khác có thể chiếm id trước. Cần đổi rules và dán lên Console (staging trước) | M |
| C5 | Đăng ký không cần mã lớp khi email đã có trong roster | Liên quan C1; cần chặn để roster là nguồn duy nhất | M |

## D. Kiểm và dọn
| Mã | Việc | Hiện trạng | Cỡ |
|---|---|---|---|
| D1 | Test tay | TESTING.md còn hơn 560 ô chưa đánh dấu. Nên rút thành một danh sách ngắn theo vai trò | M |
| D2 | Việc trên Console | Repo không cho biết đã làm chưa: dán `firestore.rules` bản mới nhất, chạy Voucher check (CHANGELOG 89). Chủ dự án xác nhận | – |
| D3 | Nhánh git cũ | Đã nằm hết trong `main`: `feat/create-student-preview`, `feature/dictation-lab`, `feature/extra-tab`, `phase-b`, `sec/md-5-6`, `static-output` | S |
| D4 | `ai-worker.js` | DEPRECATED, chờ đồng ý xóa | S |
| D5 | Home tạm tính bài đang chờ gửi là đã làm | Sai với học sinh khi bài chưa được server nhận | S |
| D6 | Bản ghi âm gửi lỗi chỉ giữ trong bộ nhớ tab | Đóng tab là mất. Cần lưu tạm bền hơn hoặc báo rõ | M |
| D7 | Bài Dictation cũ có `dlSubs` nhưng thiếu `attempts` | Có thể còn sót từ trước mục 122 (giáo viên không thấy bài). Cần op admin xem trước rồi tạo bù từ `dlSubs.record` | M |
| D8 | Font-size và style inline viết cứng | Gom về token `--fs-*` (CLAUDE.md mục 5) | S |
| D10 | Mất mạng ngay từ đầu: khung Loading đứng mãi | Hiện nút Reload sau 10–15 giây khi `LIVE` vẫn chờ | S |
| D11 | Nhãn trạng thái có thể ghi "saved" khi dữ liệu bài làm đến từ cache | `setStatus('saved')` gọi cả khi snapshot từ cache; cần phân biệt với server | S |
| D9 | Kiểm trình duyệt thật và khoảng trống test | Xem mục mới trong TESTING.md. Chưa có test cho `rateCard`, `errRate`, `markDaily`, `rollStreak`, Daily | M |
| D10 | Loading đứng mãi khi mất mạng ngay lúc mở trang | SDK không báo lỗi; nên hiện nút Reload sau 10–15 giây | S |
| D11 | Nhãn trạng thái có thể ghi "saved" khi bài làm đọc từ cache | Callback `attempts` ở Boot gọi `setStatus('saved')` | S |
