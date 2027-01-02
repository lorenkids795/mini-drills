# BACKLOG — việc còn lại của Mini Drills

> Lập 24/12/2026 từ code, CHANGELOG, DATA.md và các nhánh git. Cập nhật 25/12/2026 (đợt UI, CHANGELOG 126). Cỡ: S < 30 dòng · M vài hàm · L nhiều file / dữ liệu / quyền (cần duyệt spec).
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
| B4 | Gửi email nhắc 20:00 | Dùng dịch vụ gửi email nào? Cần lịch chạy riêng ngoài Pages Functions. Chuông thông báo trong web đã có (CHANGELOG 170); email nhắc khi đóng web chờ chủ dự án quyết | L |
| B5 | Create › Speaking | Tab đang ẩn vì chưa có form (CHANGELOG 113). Form cần những ô nào? | M–L |
| B6 | Lưu tiến độ Learning Materials theo tài khoản | Hiện chỉ lưu trên từng máy; cần collection `lmprogress` + rules. Nên xong trước B2 | L |
| B7 | Vocab Lab | Nhánh `integration/vocab-lab-candidate-2026-11-07`: 300 file, ~45.000 dòng, chậm 60 commit. Giữ, tách phần nhỏ, hay bỏ? | L |
| B8 | Chấm bài viết trong Learning Materials | Giáo viên chấm hay rubric? (CHANGELOG 303) | L |
| B9 | Đổi email tài khoản | `migrateEmail` chưa có; phải chuyển đủ bài làm, flashcard, `errors`, XP | L |
| B10 | Tô màu Reading theo tài khoản | Hiện lưu trên từng máy; cần collection + rules | L |
| B11 | Giáo viên xóa được bài giao | Hiện chỉ Assistant có nút xóa bài giao | M |
| B12 | Giới hạn subrequest Cloudflare gói Free | Gói Free tối đa 50 subrequest; `hwaData` cần ≥ 3 lệnh/HS, có thể lỗi từ khoảng 15 HS trở lên. Cần biết gói đang dùng và gom truy vấn | M |
| B13 | Chế độ luyện từng thẻ Error Notebook (`en-open`) | Không còn nút vào. Khôi phục hay bỏ? | S |
| B14 | Giao một bài cho nhiều lớp (ô "Also assign to") | Không đổi schema (mỗi lớp một bản ghi), nhưng sửa/xóa về sau phải xử lý nhiều bản ghi. Làm không? | M |
| B15 | Writing: rời trang 3 lần thì xóa bài | Cuộc gọi hoặc kéo thông báo trên điện thoại cũng tính. Giữ, nới, hay chỉ ghi nhận cho giáo viên? (S10 chỉ đổi chữ cảnh báo) | S |
| B16 | Writing khóa: thêm "Back to Home" | Khi khóa, breadcrumb ẩn; điện thoại chỉ quay ra qua ☰. Có thêm nút không? | S |
| B17 | Tab Inventory khi Lucky Wheel tắt | Giữ tab (chỉ hiện chữ trống, S15) hay ẩn hẳn? | S |

## C. An toàn
| Mã | Việc | Hiện trạng | Cỡ |
|---|---|---|---|
| C1 | `roster` lộ tên + email | Mọi người đã đăng nhập đọc được cả bảng (`firestore.rules`, `allow read: if signedIn()`) | L |
| C2 | Điểm tự chấm và XP | Trình duyệt học sinh tính rồi ghi; người biết viết script cộng được XP | L |
| C3 | Thu hồi phiên giáo viên bị remove/kick | Phiên cũ vẫn đọc, ghi được Firestore vì rules chỉ xét claims. Cần thu hồi token (identitytoolkit `validSince`, cần quyền service account). Chủ dự án quyết | L |
| C6 | `classes.code` đọc được bởi mọi người đăng nhập | Ai đăng nhập đọc được mã lớp, nên không còn là bí mật của lớp. Liên quan C1 | M |
| C7 | `cards` create không ràng buộc id | Không ràng buộc id theo slug như `hwdone`/`profiles` (đã làm ở C4 cũ). Cần đổi rules, dán Console (staging trước) | M |
| C8 | Hai email trùng slug vẫn dùng chung chỗ lưu | Đăng ký đồng thời có thể lọt dù đã có kiểm tra trùng slug. Cần ràng buộc ở server | M |
| C9 | Đăng ký không xác minh email | Ai có mã lớp nhận được tên chưa đăng ký của bạn khác. Cần xác minh email hoặc duyệt tay | L |
| C10 | Đổi mật khẩu không đăng xuất thiết bị khác | `/api/changepw` (CHANGELOG 125) không thu hồi phiên cũ; học sinh nghi bị chiếm vẫn dùng được đến khi admin Pause (tối đa 10 phút) rồi Resume. Cần thu hồi token như C3 hoặc đặt lại "validSince" | L |

## D. Kiểm và dọn
| Mã | Việc | Hiện trạng | Cỡ |
|---|---|---|---|
| D1 | Test tay | TESTING.md còn hơn 560 ô chưa đánh dấu. Nên rút thành một danh sách ngắn theo vai trò | M |
| D2 | Việc trên Console | Repo không cho biết đã làm chưa: dán `firestore.rules` bản mới nhất (bản có `ownId`, chưa dán; staging trước), đặt mật khẩu cho học sinh "No password yet", chạy Voucher check (CHANGELOG 89). `tests/rules.emu.js` chưa chạy trên emulator. Chủ dự án xác nhận | – |
| D3 | Nhánh git cũ | Đã nằm hết trong `main`: `feat/create-student-preview`, `feature/dictation-lab`, `feature/extra-tab`, `phase-b`, `sec/md-5-6`, `static-output` | S |
| D4 | `ai-worker.js` | DEPRECATED, chờ đồng ý xóa | S |
| D7 | Bài Dictation cũ có `dlSubs` nhưng thiếu `attempts` | Có thể còn sót từ trước mục 122 (giáo viên không thấy bài). Cần op admin xem trước rồi tạo bù từ `dlSubs.record` | M |
| D8 | Font-size và style inline viết cứng | Gom về token `--fs-*` (CLAUDE.md mục 5). Còn 27 chỗ `style="…font-size…"` trong `index.html` (đếm 25/12/2026) | S |
| D9 | Kiểm trình duyệt thật và khoảng trống test | Đợt 25/12 thêm `tests/ui-staff.test.js`, `tests/ui-student.test.js` (đọc code, DOM giả) nhưng chưa xem trình duyệt. Đợt 31/12 (CHANGELOG 145, 10 chuyển động và giữ để xác nhận) cũng chưa xem trình duyệt, cần kiểm ở 390px và sáng/tối, có reduced motion. Vẫn không có test nào nhắc `rateCard`, `errRate`, `markDaily`, `rollStreak`, Daily (đã grep `tests/`) | M |
| D12 | Bài trắc nghiệm chưa gửi vẫn mất khi tải lại hoặc đóng tab (gộp: lưu nháp Reading/Listening qua tải lại) | Đã có hỏi khi rời bài (S2, `workDraft`), nhưng chưa lưu tạm. Cần lưu trên máy như bản ghi âm Speaking (IndexedDB), hoặc theo tài khoản (collection + rules, chủ dự án quyết) | M |
| D13 | XP lưu lỗi chỉ giữ trong bộ nhớ (`putProf`) | Khi ghi profile lỗi, bản cục bộ chỉ giữ trong bộ nhớ (`_dirty`); nếu tải lại trang trước lần lưu sau thì mất phần XP đó. Có từ trước đợt 25/12. Cần lưu tạm trên máy hoặc thử lại khi khởi động | M |
| D14 | Thiết kế lại: ĐÃ XONG cả 7 đợt (CHANGELOG 146–154) | Spec `docs/specs/2026-12-31-redesign-*.md` (5 file, đã kiểm). Đợt 1 (CHANGELOG 146), đợt 2 (CHANGELOG 147) và đợt 3 Home/Library (CHANGELOG 148), đợt 4 (CHANGELOG 149) và đợt 5a khung làm bài (CHANGELOG 150) xong. Đã chốt: Library tách khỏi Home; ẩn Learning Materials với học sinh khi chỉ có "Coming soon"; Autopsy đổi thành Traps; Kick đổi thành Delete account; bỏ nền màu đầu bài, giữ icon màu; nhận xét từng câu Writing giữ riêng cho giáo viên; giữ màu icon menu bên; chữ flashcard và Daily giữ cỡ lớn | L |
| D16 | Nút Back của trình duyệt rời khỏi app | Ứng dụng không dùng history nên Back thoát khỏi trang (có từ trước đợt thiết kế lại). Cần đưa các màn vào lịch sử, S/M | M |
| D19 | Giao bài cho một học sinh (không cả lớp) | Chưa có. Chờ chủ dự án quyết | M |
| D20 | Giao bài Learning Materials | Chưa có trong form giao bài. Chờ chủ dự án quyết | M |
| D21 | Giáo viên thường TẠO BÀI TẬP trong Create | Hiện chỉ admin thấy Create. Chờ chủ dự án quyết | L |
| D22 | Dictation: `save` tạo được version nhưng ghi `dlLessons` lỗi thì bài bị kẹt, lần lưu sau luôn trả 409 `busy` | Cần sửa ở server (dictation-server.js) | S |
| D23 | Admin: sau Save class, focus về nút ⋮ rồi mất khi `adLoad(true)` vẽ lại danh sách; đóng Change password và Delete account cũng vậy | Cách sửa: nhớ `data-act` và `data-email` của nút đang focus trước khi vẽ, rồi focus lại sau khi vẽ | S |
| D25 | Nhận xét Writing chỉ có chú thích chưa báo được cho học sinh | Chuông thông báo (CHANGELOG 170) báo "bài đã chấm" theo giờ chấm, nhưng nhận xét chỉ có chú thích không lưu giờ chấm nên không báo được. Cần lưu giờ khi GV lưu nhận xét (đổi dữ liệu, chủ dự án quyết) | S |
| D26 | Đầu trang giáo viên ở khoảng 700px với tên rất dài + "Not sent yet" cao 3 hàng | Đổi mốc ẩn chữ "Dark mode" từ 699 lên 719px | S |
| D27 | Retire old extensions: mọi hồ sơ trong `failed` đều ghi "changed meanwhile, run it again" | Đổi câu thành "could not be updated" và nêu cách xem | S |
