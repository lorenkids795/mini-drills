# REQUIREMENTS — yêu cầu chức năng và phi chức năng

> Trạng thái theo code ngày 24/12/2026: **Có** / **Một phần** / **Chưa**. "Test tay" = chỉ kiểm bằng [TESTING.md](../TESTING.md). Kiến trúc: [DATA.md](DATA.md); việc còn lại: [BACKLOG.md](BACKLOG.md).

## 1. Chức năng (FR)

### 1.1 Đăng nhập và vai trò
| Mã | Yêu cầu | Vai trò | Trạng thái | Test phủ |
|---|---|---|---|---|
| FR-A1 | Đăng nhập email + mật khẩu; server cấp custom token có claims `{em, role, nm, adm?}` | Tất cả | Có | `sign-in.test.js` |
| FR-A2 | Vai trò xác định ở server: `ADMIN_EMAIL` → staff (KV) → `TEACHERS` → roster | Tất cả | Có | `auth-hardening.test.js` |
| FR-A3 | Token ký thật đi qua được route cần đăng nhập (`/api/whoami`, `ai/*`, `hwa/*`, `dictation/*`) | Tất cả | Có | `auth-hardening.test.js` (sau lỗi mục 119) |
| FR-A4 | Học sinh bị kick không đăng nhập được; app kiểm `/api/status` lúc khởi động và 10 phút/lần | Học sinh | Có | `admin-kick.test.js`, `auth-hardening.test.js` |
| FR-A5 | Giáo viên bị Remove/kick mất quyền đọc, ghi dữ liệu ngay | Giáo viên | Chưa: phiên cũ vẫn dùng được Firestore (BACKLOG C3) | Không |
| FR-A6 | Đăng ký học sinh bằng mã lớp; danh sách tên chỉ hiện khi nhập đúng mã | Học sinh | Một phần (roster lộ tên, BACKLOG C1; email không xác minh nên ai có mã lớp vẫn nhận tên người khác, BACKLOG C9) | `dash-join-mark.test.js`, `auth-hardening.test.js` (`/api/names`), `register.test.js` |
| FR-A7 | Giáo viên không tự đăng ký; mật khẩu do admin đặt | Giáo viên | Có | `auth-hardening.test.js` |
| FR-A8 | Học sinh tự đổi mật khẩu (`/api/changepw`, Settings); mật khẩu do giáo viên/admin đặt thì app nhắc đổi ở Home (`tmpPw`). Chưa xem trên trình duyệt; đổi mật khẩu không đăng xuất thiết bị khác (BACKLOG C10) | Học sinh | Có (server + giao diện tĩnh; chưa kiểm tay) | `change-password.test.js`, `change-password-ui.test.js` |

### 1.2 Bài về nhà
| Mã | Yêu cầu | Vai trò | Trạng thái | Test phủ |
|---|---|---|---|---|
| FR-H1 | Hạn mặc định Chủ nhật 22:00 giờ địa phương; tuần từ Thứ Hai 00:00 | Giáo viên | Có | Test tay (`index.html` `dueOf`, `nextSunday`) |
| FR-H2 | Bài nộp sau hạn không được tính, hiện "Submitted late" (có late pass) hoặc "After deadline · not counted" | Học sinh, GV | Có | `hw-rules.test.js` |
| FR-H3 | Late pass chỉ cấp một lần cho mỗi bài; lần thứ hai trả 409 `haspass` | Học sinh | Có | `late-pass.test.js` |
| FR-H4 | Bài ngoài (link + ảnh chụp): ảnh tối đa 5 MB; ảnh là dấu "đã nộp", không phải dấu đúng | Học sinh | Có | `hw-external.test.js` |
| FR-H5 | Học sinh bấm "I'm done!" thì bài hiện Submitted; GV thấy cột Submitted trong bảng lớp | Học sinh, GV | Có | `hw-submission.test.js` |
| FR-H6 | Homework Assistant chỉ giao bài, theo dõi, báo cáo qua `/api/hwa/*` | Assistant | Có | `hw-assistant.test.js` |
| FR-H7 | Giáo viên xóa được bài đã giao | Giáo viên | Chưa (chỉ Assistant có nút, BACKLOG B) | Không |
| FR-H8 | Bảng lớp không vượt 50 subrequest của Cloudflare gói Free | Giáo viên | Chưa đo (BACKLOG B) | Không |

### 1.3 Làm bài và chấm (Reading, Listening, Dictation)
| Mã | Yêu cầu | Vai trò | Trạng thái | Test phủ |
|---|---|---|---|---|
| FR-R1 | Reading chấm tự động; đạt từ 70% | Học sinh | Có | `reading.test.js` |
| FR-R2 | Ô trống chưa điền: hỏi xác nhận trước khi nộp; ghi là "Submitted · Incomplete", không "Completed" | Học sinh | Có | Test tay (`reading-workspace.test.js` chưa xác nhận) |
| FR-R3 | Reading, Listening còn câu trả lời chưa nộp: bấm Home, breadcrumb, Next hoặc đóng tab thì hỏi "Leave this exercise?"; không hỏi khi chưa trả lời hoặc đã nộp (25/12, S1–S2) | Học sinh | Có (theo code) | `ui-student.test.js`; chưa kiểm tay |
| FR-L1 | Listening: lời thoại ẩn với học sinh trước khi làm khi bài có audio; bài không có audio vẫn hiện để làm được | Học sinh | Có | Test tay |
| FR-L2 | Learning Materials mở cho học sinh chỉ khi bài `published` | Học sinh | Có | `lm-access.test.js` |
| FR-D1 | Dictation: học sinh nộp một lần; bài làm ghi nguyên tử (`dlSubs` + `attempts`, `fsCommitNew`); lỗi ghi trả 503, không lưu nửa vời | Học sinh | Có | `dictation-server.test.js` |
| FR-D2 | Admin xóa mềm bài Dictation (gõ DELETE); không xóa bài làm | Admin | Có | `dictation-retention.test.js` |
| FR-D3 | Bài làm Dictation cũ thiếu `attempts` vẫn đọc được | Giáo viên | Một phần (BACKLOG D) | Không |

### 1.4 Writing và Speaking
| Mã | Yêu cầu | Vai trò | Trạng thái | Test phủ |
|---|---|---|---|---|
| FR-W1 | Bài chỉ hiện "Submitted" khi cơ sở dữ liệu đã nhận; lỗi thì giữ bản nháp trên máy và có nút Try again | Học sinh | Có (bản ghi âm Speaking giữ trên máy trong IndexedDB) | `save-safety.test.js` |
| FR-W2 | Bấm Submit hai lần hoặc gửi lại không tạo hai bài; đăng xuất/đổi tài khoản khi đang gửi không cộng XP cho người khác | Học sinh | Có | `save-safety.test.js` |
| FR-W3 | Ghi âm Speaking tối đa 8 MB; giới hạn lượt theo IP và email | Học sinh | Có (theo code) | Test tay |

### 1.5 Giao bài và lớp
| Mã | Yêu cầu | Vai trò | Trạng thái | Test phủ |
|---|---|---|---|---|
| FR-C1 | Giao bài: lưu lỗi thì giữ form và báo lỗi; bấm Save hai lần chỉ tạo một bài (`saveAsg`) | Giáo viên | Có | `save-safety.test.js`, `asg-scope.test.js` |
| FR-C2 | Mỗi lớp có mã tham gia 8 ký tự; mã sai 404, lớp Archived 410 | Giáo viên, HS | Có | `dash-join-mark.test.js`, `auth-hardening.test.js` |
| FR-C3 | Đang tải thì hiện Loading, lỗi thì có Try again; chỉ báo "trống" khi server xác nhận là trống | Học sinh, GV | Có | `ui-polish.test.js` |
| FR-C4 | Giáo viên: lưu lớp, quà, bài tập, bài giao, Import CSV chỉ báo xong khi đã ghi được; lỗi giữ nội dung. Import CSV hỏi trước khi bỏ học sinh không có trong CSV; đóng form giao bài chưa lưu thì hỏi (25/12, T2, T4, T9, T17–T18) | Giáo viên | Có (theo code) | `ui-staff.test.js`; chưa kiểm tay |

### 1.6 Marking
| Mã | Yêu cầu | Vai trò | Trạng thái | Test phủ |
|---|---|---|---|---|
| FR-M1 | GV chấm Writing/Speaking; lưu lỗi thì báo lỗi và giữ nội dung đang chấm (`saveGrade`) | Giáo viên | Có | `save-safety.test.js` |
| FR-M2 | "I'm done" (`imDone`) chỉ báo xong và cộng thưởng sau khi lưu được | Học sinh | Có | `save-safety.test.js` |
| FR-M3 | Bài đã chấm hiện "Band" hoặc "Submitted" đúng loại | Học sinh | Có | Test tay |

### 1.7 Flashcard, Error Notebook, Daily practice
| Mã | Yêu cầu | Vai trò | Trạng thái | Test phủ |
|---|---|---|---|---|
| FR-F1 | Flashcard ôn theo thẻ | Học sinh | Có | Test tay |
| FR-F2 | Error Notebook lưu lỗi; tạo bài luyện bằng AI, 50/ngày | Học sinh | Một phần (chế độ luyện từng thẻ không còn nút vào, BACKLOG B) | Test tay |
| FR-F3 | Daily practice tính chuỗi ngày (`rollStreak`, `markDaily`) | Học sinh | Chưa có test tự động (BACKLOG D) | Test tay |
| FR-F4 | Home chỉ tính là đã làm khi server đã nhận bài | Học sinh | Một phần: tạm tính trong lúc chờ gửi (BACKLOG D5) | Không |

### 1.8 XP, rank, season, quà
| Mã | Yêu cầu | Vai trò | Trạng thái | Test phủ |
|---|---|---|---|---|
| FR-X1 | XP không thể tự cộng bằng script | Học sinh | Chưa: tính trên trình duyệt, rules chỉ chặn mức tăng mỗi lần ghi (BACKLOG C2) | Không |
| FR-X2 | Bảng xếp hạng và season hiển thị đúng thứ hạng | Học sinh | Có | Test tay |
| FR-X3 | Voucher dùng được một lần | Học sinh | Có | `vouchers.test.js` |

### 1.9 Create và AI
| Mã | Yêu cầu | Vai trò | Trạng thái | Test phủ |
|---|---|---|---|---|
| FR-AI1 | Create: nút Preview và Add cùng hàng; Preview khóa khi chưa tạo | Giáo viên | Có | `create-preview.test.js` |
| FR-AI2 | Create › Speaking có form | Giáo viên | Chưa (tab ẩn, BACKLOG B5) | Không |
| FR-AI3 | Tra từ AI: 30 lượt/email/ngày; cache dùng chung 30 ngày | Học sinh | Có | `ai-lookup.test.js`, `vocab-lookup.test.js` |
| FR-AI5 | Gửi email nhắc 20:00 | Học sinh | Chưa (BACKLOG B4) | Không |

### 1.10 Admin và Homework Assistant
| Mã | Yêu cầu | Vai trò | Trạng thái | Test phủ |
|---|---|---|---|---|
| FR-AD1 | Thao tác admin (kick, xóa lớp, xóa Dictation) cần mật khẩu admin; hết hạn thì hỏi ngay và thử lại một lần | Admin | Có | `admin-kick.test.js`, `extra-practice.test.js` (DELETE) |
| FR-AD2 | Admin xóa tài khoản học sinh (nút Delete account, trước là Kick), xóa lớp; dữ liệu Dictation bị xóa cùng | Admin | Có | `admin-kick.test.js`, `dictation-retention.test.js` |
| FR-AD3 | Dữ liệu thử QA được xóa mà không đụng dữ liệu học sinh thật | Admin | Test tay | Test tay |
| FR-AD4 | Assistant chỉ gọi được `/api/hwa/*` | Assistant | Có | `hw-assistant.test.js` |

## 2. Phi chức năng (NFR)

Cột "Hiện trạng" chỉ ghi điều đã kiểm. Mục chưa đo ghi "chưa đo".

### 2.1 An toàn dữ liệu
| Mã | Mục tiêu đo được | Hiện trạng | Cách kiểm |
|---|---|---|---|
| NFR-1 | Không xóa dữ liệu học sinh; đổi schema đọc được dữ liệu cũ | Xóa mềm Dictation (`deleted`) | `dictation-retention.test.js`, `data-cleanup.test.js` |
| NFR-2 | Ghi nhiều document là một lần commit nguyên tử | Có: `fsCommitNew` cho Dictation | `dictation-server.test.js` |
| NFR-3 | Mất mạng không làm mất bài viết; học sinh thấy rõ là chưa lưu | Có: giữ bản nháp, thanh báo Offline có nút Reload, chữ "Not synced" | `save-safety.test.js`, `ui-polish.test.js`; chưa thử mạng thật |

### 2.2 Bảo mật và quyền
| Mã | Mục tiêu đo được | Hiện trạng | Cách kiểm |
|---|---|---|---|
| NFR-4 | Route `/api` ghi dữ liệu đều xác thực | Có theo test route; `roster` đọc được bởi mọi người đăng nhập (BACKLOG C1) | `auth-hardening.test.js`, `rules.emu.js` (ngoài bộ chính) |
| NFR-5 | Ảnh và audio trả về có `X-Content-Type-Options: nosniff` | Có | `hw-external.test.js` (ảnh); audio: đọc code |
| NFR-6 | Firestore rules đúng với claims | Chưa kiểm lại sau đợt này; `hwdone`/`profiles` create chưa ràng buộc id (BACKLOG C) | `rules.emu.js` (chạy tay với emulator) |

### 2.3 Độ tin cậy
| Mã | Mục tiêu đo được | Hiện trạng | Cách kiểm |
|---|---|---|---|
| NFR-7 | Trần lượt AI theo ngày; số lần thử cũng có trần, lỗi AI không trừ lượt của học sinh | Có: tra từ 30; chữa Writing theo `AI_DAILY_LIMIT` (mặc định 10, tối đa 3 lần số đó lượt thử); bài luyện 50 (tối đa 150 lượt thử) | `ai-lookup.test.js`, `server-reliability.test.js` |
| NFR-8 | Lệnh gọi tới Firestore dừng sau 30 s; Gemini 5 phút | Có theo code (`netSignal` 30000 ms, `AI_TIMEOUT` 300000 ms) | Test tay |
| NFR-9 | Cấu hình sai hoặc staging chưa an toàn trả 503 và không chạy | Có theo code (`code:'env'`, 503) | `staging.test.js` |
| NFR-10 | Sau khi bấm Sign in luôn có chữ trên màn hình; lỗi thì mở lại nút | Có | `sign-in.test.js` |

### 2.4 Hiệu năng
| Mã | Mục tiêu đo được | Hiện trạng | Cách kiểm |
|---|---|---|---|
| NFR-11 | Thời gian tải trang lần đầu trên 4G | Chưa đo | Chưa có cách kiểm |
| NFR-12 | Chạy toàn bộ test dưới 30 giây | Khoảng 13 giây (24/12/2026, 4 luồng) | `node tests/check.js --all` |
| NFR-13 | Bảng lớp không vượt 50 subrequest (gói Free) | Chưa đo ở lớp 15+ HS (BACKLOG B) | Chưa có cách kiểm |

### 2.5 Accessibility
| Mã | Mục tiêu đo được | Hiện trạng | Cách kiểm |
|---|---|---|---|
| NFR-14 | Tương phản chữ ≥ 4.5:1 cả sáng và tối | Có theo bảng màu | `contrast-rules.js`, `contrast.js` |
| NFR-15 | Vùng bấm ≥ 44 px | Có ở nút chính; chưa kiểm hết icon | Test tay (`ui-audit.test.js` chưa xác nhận) |
| NFR-16 | Bàn phím: hộp xác nhận giữ focus, Esc đóng, trả focus về nút đã bấm | Có theo code (`dlgSync`, Esc) | `ui-polish.test.js` (phần CSS/JS tĩnh), Test tay |
| NFR-17 | Giảm chuyển động: không trượt, lớn dần, xoay; nội dung vẫn đủ | Có (CSS trong `prefers-reduced-motion`) | Test tay |

### 2.6 Responsive
| Mã | Mục tiêu đo được | Hiện trạng | Cách kiểm |
|---|---|---|---|
| NFR-18 | Không tràn ngang ở 390 px; đủ chức năng ở ≥ 1280 px | Chưa xem trên trình duyệt thật sau đợt UI polish và đợt 25/12 | Test tay (TESTING.md) |

### 2.7 Tương thích dữ liệu cũ
| Mã | Mục tiêu đo được | Hiện trạng | Cách kiểm |
|---|---|---|---|
| NFR-19 | Bài làm và bài giao cũ vẫn hiển thị sau khi đổi code | Có theo test; Dictation cũ thiếu `attempts` (BACKLOG D) | `attempts-scope.test.js`, `hw-rules.test.js` |

### 2.8 Bảo trì
| Mã | Mục tiêu đo được | Hiện trạng | Cách kiểm |
|---|---|---|---|
| NFR-20 | Mã giao diện và `md-*.js`, `lm-*.js` là ES5 | Có (kiểm tĩnh) | `node tests/check.js` |
| NFR-21 | Không có `onclick` inline | Có | `node tests/check.js` |
| NFR-23 | Hàm tính điểm và streak có test tự động | Chưa: `rateCard`, `errRate`, `markDaily`, `rollStreak` (BACKLOG D) | Chưa đạt |
