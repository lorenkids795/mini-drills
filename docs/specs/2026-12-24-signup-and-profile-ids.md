# Spec: khóa id `hwdone`/`profiles` (C4) và chặn đăng ký thay người khác (C5)

Trạng thái: **chờ chủ dự án duyệt**. Viết bằng cách đọc code, chưa chạy test, emulator hay truy vấn dữ liệu thật. `API` = `functions/api/[[path]].js`.

## 1. Mục tiêu và phạm vi
- C4: học sinh chỉ tạo được `hwdone`/`profiles` ở đúng id của email mình.
- C5: biết email của bạn khác không còn đủ để đặt mật khẩu cho tài khoản đó.
- **Không làm**: C1 (`roster` ai đăng nhập cũng đọc), C2, C3, xác minh email, đổi claims/tên collection/route, sửa hay xóa dữ liệu cũ.

## 2. Hiện trạng (bằng chứng)

### 2.1 Id đang dùng
| Nơi ghi | Id | Bằng chứng |
|---|---|---|
| App, nộp ảnh | `hwdone/{slug(U.email)}_{asgId}` | index.html:2368, 2376 |
| App, "I'm done!" | như trên | index.html:2429, 2436 |
| App, lưu XP | `profiles/{slug(email)}` (transaction) | index.html:6880 |
| Server, tạo/đổi tester | `profiles/{slug(email)}` | API:1171-1172 |
| Server, vòng quay | chỉ cập nhật `profiles/{slug(email)}` đã có | API:1525-1555 |
| Server, migration/season/extlegacy | cập nhật doc theo id sẵn có, không tạo id mới | API:1346, 1439, 2933 |

- Server không tạo `hwdone` (chỉ đọc API:760, xóa theo email API:1260). Server đi qua service account, **không bị rules chặn**.
- Không thấy chỗ nào trong code hiện tại tạo id ngẫu nhiên cho hai collection này; CHANGELOG:27 ghi cùng công thức. Id như `hwdone/h1`, `profiles/s` chỉ có trong test (rules.emu.js:27-28). Chưa kiểm được dữ liệu thật: xem câu hỏi 3.
- Lỗ hổng: rules `hwdone` create (firestore.rules:108) và `profiles` create (:172-174) không kiểm `id`. Chiếm `hwdone` cần cùng lớp với bài giao (`asgOpen` → `inAsgClass`); chiếm `profiles` thì học sinh nào cũng làm được. Chủ thật ghi sau thành *update*, bị `ownsOld()` từ chối; với XP, app bỏ qua lỗi im lặng (index.html:6887).

### 2.2 `slug()` (JS) so với `mySlug()` (rules)
- JS (index.html:2234, API:1696): chữ thường → mỗi cụm ký tự ngoài `a-z0-9` thành một `-` → bỏ `-` ở hai đầu (cờ `g`).
- Rules (firestore.rules:47-49): cùng regex. `replace` của Firestore Rules thay **mọi** chỗ khớp. Bằng chứng trong repo: `s@x.com` cần thay hai chỗ mới ra `s-x-com`, và test pass với id đó được chấp nhận (rules.emu.js:118; lần chạy gần nhất ghi ở CHANGELOG:524).

| Email | Slug (cả hai bên) |
|---|---|
| `an.le+ielts_1@x.com` | `an-le-ielts-1-x-com` |
| `_an@x.com`, `an-@x.com` | `an-x-com` |

- Trường hợp ký tự đặc biệt ở **đầu/cuối** chưa có test emulator: phải thêm (mục 7) trước khi dán production.
- **Hai email trùng slug** (`a.b@`, `a_b@`, `a-b@` cùng tên miền; hoặc `_an@` và `an@`): hôm nay người ghi trước giữ chỗ, người sau không lưu được XP/bài nộp/pass. C4 không tạo ra và không sửa lỗi này. Kèm theo: Kick một người xóa `profiles/{slug}` mà không kiểm email (API:1262-1263), tức **có thể xóa XP của người kia**.

### 2.3 Đăng ký
- **C5 đúng**: `nameId` rỗng → chỉ cần email có dòng `roster` và chưa có mật khẩu là đặt được mật khẩu và nhận token (API:948-955). Nút "My teacher already added my email" gửi đúng yêu cầu này (md-backend.js:132, 234). `roster` đọc được bởi mọi người đăng nhập (firestore.rules:212).
- Nạn nhân: học sinh có dòng `roster` nhưng **chưa có mật khẩu**. Đã có mật khẩu thì bị từ chối (API:911).
- Đăng ký bằng tên cũng không kiểm mã lớp ở server (API:921-947; DATA.md:122), mà id tên tính được từ lớp + họ tên (API:401; index.html:5169).
- Câu trả lời hiện nay **làm lộ** email: 409 đã có mật khẩu (:911), 403 admin/giáo viên/paused/moved (:910, :913, :918), 409 đã có trong lớp (:928, :941), 404 không có (:950).

### 2.4 Mã lớp KHÔNG đủ để chặn C5
`code` nằm trong `classes/{id}` (index.html:4644), rules cho mọi người đăng nhập đọc (firestore.rules:218), app tải cả bảng về máy học sinh (index.html:9568). Vậy người đọc được `roster` cũng đọc được **mã của mọi lớp**, không chỉ bạn cùng lớp. Mã lớp chỉ chặn người ngoài chưa có tài khoản.

## 3. Thiết kế

### 3.1 Rules (`firestore.rules`)
```
// after mySlug()
function ownId(id, rest) { return id == mySlug() + rest; }

match /hwdone/{id}
  allow create: if ownsNew() && request.resource.data.asgId is string
    && ownId(id, '_' + request.resource.data.asgId) && asgOpen(request.resource.data.asgId);
match /profiles/{id}
  allow create: if ownsNew() && ownId(id, '') && numIn(...)   // the rest unchanged
```
`read`, `update`, `delete` giữ nguyên.

### 3.2 Server: `register(env, body, ip)` (API:904-956), thứ tự mới
```
1. email/password format, bump reg:<ip>                       (as now)
2. no nameId  -> 403 SIGNUP_BYMAIL        // before any look-up: same answer for every email
3. class = classOfCode(env, body.code)    -> 400 / 404 / 410 when bad
4. find the name (Sheet row or names/<id>); its cls must equal class.cls; not taken
                                          -> existing 409 name messages
5. any email problem -> 409 SIGNUP_NO     // one message: admin, staff, assistant, paused, moved,
                                          // has a password, already in roster, slug used by another roster email
6. claim the name, write roster, save password, clear off:kicked, return token   (as now)
```
- `SIGNUP_BYMAIL`: "Ask your teacher for your first password, then use Sign in. New here? Enter your class code and choose your name."
- `SIGNUP_NO`: "We could not create this account. If you already have a password, use Sign in. If not, ask your teacher."
- `classOfCode(env, raw, noCodeMsg)`: tách phần kiểm dạng + tìm lớp khỏi `classByCode` (API:2644). `classByCode` vẫn đếm `jn:<ip>` rồi gọi hàm này. `register` **không** tăng `jn:<ip>`: giới hạn 60/giờ/mạng đã sát mức khi 30 em dùng link mời trên cùng Wi-Fi (join + names); đăng ký đã có `reg:<ip>` 30/giờ.
- Trùng slug (bước 5): đọc `roster`, từ chối nếu có email khác mà `slug()` bằng nhau.

### 3.3 Server: mật khẩu đầu tiên do giáo viên/admin đặt
- `/api/reset` (API:959) và `admin/password` (API:1004) **đã** đặt được mật khẩu cho học sinh chưa có. Không cần route mới.
- Phải sửa một ngõ cụt: học sinh bị Kick rồi được thêm lại bằng CSV vẫn còn `off:<email>='kicked'`, nên có mật khẩu vẫn không đăng nhập được (API:890-891). Cả hai hàm: sau `savePassword`, nếu `offState` là `kicked` và `roleOf` là `student` thì xóa `off:`. Không đụng `paused`/`moved`. An toàn vì chỉ admin thêm lại được dòng `roster` (firestore.rules:213).
- `purgeStudent` (API:1257): chỉ xóa `profiles/{slug}` khi `email` trong doc trùng email bị xóa, hoặc doc không có `email`.
- `stagingRules` (API:2865): thêm `ownId: /function ownId/.test(src)` để xem rules mới đã lên staging chưa.

### 3.4 Giao diện
- `md-backend.js` `ui()` (110-241): bỏ nút `rMode`, `byEmail`, `setByEmail`; thay bằng dòng chữ "Did your teacher add your email already? Ask them for your first password, then sign in." Gửi `register {nameId, code: normCode(rCode.value), email, password}`.
- `resetUi()` (244-267): tiêu đề "Set a student password", câu hướng dẫn nói rõ dùng cho cả học sinh mới lẫn quên mật khẩu.
- `index.html`: chữ ở khung CSV (1867) và `importCSV` (5172): học sinh có email thì cần đặt mật khẩu đầu tiên. Tăng `?v=` của md-backend.js (1907), `APP_VERSION`, `API_VERSION`.

## 4. Từng luồng sau thay đổi
| Luồng | Kết quả |
|---|---|
| Học sinh mới, nhập mã lớp hoặc link mời | Chạy như cũ, app tự gửi mã |
| Học sinh trong Google Sheet | Như trên (Sheet không có email); lớp phải có mã, vốn đã cần từ trước |
| Đã có email trong `roster`, chưa có mật khẩu | **Đổi**: không tự đặt nữa, giáo viên/admin đặt mật khẩu đầu tiên |
| Đã có mật khẩu | Đăng nhập như cũ |
| Bị Kick rồi đăng ký lại | Như cũ: Kick xóa `roster` và trả tên về danh sách (API:1197-1214), chọn tên bằng mã lớp |
| Bị Kick rồi thêm lại bằng CSV có email | Mật khẩu do giáo viên đặt; cần sửa ở 3.3 |
| Giáo viên, assistant | Không đăng ký ở đây (như cũ), chỉ đổi câu báo lỗi thành câu chung |
| Tester, tài khoản staging | Không ảnh hưởng: mật khẩu tạo cùng tài khoản (API:1133, 2994) |
| Tab cũ còn mở lúc deploy | Báo "Enter your class code…" → tải lại trang là được |

## 5. Dữ liệu cũ và rủi ro còn lại
- **Không cần migration.** Doc cũ có id lệch vẫn đọc và update được vì rule update không đổi. App đọc theo trường `email` (index.html:2249, 6866). Với `hwdone` id lệch, lần nộp sau tạo doc đúng id, app lấy bản mới nhất, bản cũ còn nguyên. Với `profiles` id lệch, app luôn ghi vào id đúng, nên học sinh trên 1000 XP đã bị rule `numIn('xp',0,1000)` chặn từ trước; C4 không làm tệ hơn.
- C4 không gỡ các id **đã** bị chiếm trước đó. Kick kẻ chiếm cũng không xóa doc `profiles` ở id của nạn nhân.
- App không gửi email xác minh, nên người có mã lớp vẫn có thể nhận **tên chưa đăng ký** của bạn khác, hoặc đăng ký trước bằng email người khác chưa có trong lớp (README:96). Họ không vào được tài khoản đã có. Xử lý: admin Kick, học sinh thật đăng ký lại.
- Có mã đúng và một tên còn trống thì vẫn đoán được "email này không dùng được", nhưng không biết lý do; tối đa 30 lần/giờ/mạng.
- Giáo viên biết mật khẩu đầu tiên, và học sinh hiện không có chỗ tự đổi (giống việc reset hôm nay).
- Đổi mật khẩu không đẩy thiết bị đang đăng nhập ra (README:98). Nghi tài khoản đã bị chiếm: Pause ít nhất 10 phút, đặt mật khẩu mới rồi Resume.
- Ghi vào BACKLOG, không làm ở đây: `classes.code` đọc được bởi mọi người đăng nhập; `cards` create cũng không ràng buộc id (firestore.rules:156; app ghi `cards/` ở index.html:6483, 6609).

## 6. Triển khai và lùi lại
Rules và app/server độc lập: app hiện tại đã ghi đúng id, nên thứ tự nào cũng không làm hỏng bài nộp.
1. Admin › Users production: đếm học sinh có nhãn "No password yet" và đặt mật khẩu cho các em này trước.
2. Nhánh riêng → staging: dán rules vào Firebase staging, chạy checklist mục 8.
3. Production: lưu bản rules đang chạy → dán rules mới → thử nộp một bài và nhận XP bằng tester → merge `main` (app + server lên cùng lúc).

Lùi lại: rules thì dán bản cũ; app/server thì chọn lại bản deploy trước trên Cloudflare. Không có dữ liệu nào phải khôi phục. Lùi server là mở lại lỗ hổng C5.

## 7. Test
- `tests/rules.emu.js` (chạy tay, cần emulator): tạo `profiles`/`hwdone` đúng id được; id người khác, id ngẫu nhiên, `asgId` trong id khác trong dữ liệu bị từ chối; doc cũ `profiles/s` update được, `hwdone` id lệch của bài còn mở update được; email `an.le+ielts_1@x.com`, `_an@x.com`, `an-@x.com` tạo được ở đúng id của `slug()`.
- Mới `tests/register.test.js` (Firestore/KV giả như `server-purge.test.js`): không `nameId` → cùng status và chữ cho email lạ, có trong roster, có mật khẩu, admin, giáo viên, paused; thiếu mã, mã sai, tên thuộc lớp khác bị từ chối và **không ghi gì**; mọi lỗi email ở bước 5 cùng một câu và tên không bị nhận; trùng slug bị từ chối; luồng Sheet và không Sheet thành công; bị Kick đăng ký lại được; `jn:<ip>` không tăng.
- `tests/auth-hardening.test.js`: đặt mật khẩu xóa `off:kicked` của học sinh có roster, giữ `paused`/`moved`. `tests/server-purge.test.js`: Kick không xóa `profiles` của email khác trùng slug.
- `tests/sign-in.test.js`: sửa dòng 112-123 (gửi `code`, bỏ luồng email) và 130-134 (câu báo mới; vẫn kiểm email giáo viên bị từ chối).

## 8. Tiêu chí xong
- [ ] `node tests/check.js --all` PASS; `rules.emu.js` PASS toàn bộ trên emulator.
- [ ] Staging: học sinh cũ nộp ảnh, bấm "I'm done!", nhận XP bình thường; học sinh mới có hồ sơ XP mới.
- [ ] Staging: link mời và mã lớp đăng ký được; trang đăng ký 390px, sáng/tối không vỡ, không còn nút "My teacher already added my email".
- [ ] Gửi thẳng `/api/register` chỉ với email có trong lớp: bị từ chối, câu trả lời giống hệt email lạ.
- [ ] Giáo viên đặt mật khẩu đầu tiên cho học sinh có email sẵn, em đó đăng nhập được, kể cả em từng bị Kick rồi thêm lại.
- [ ] README (90, 96), DATA.md (đăng ký, 122), TESTING.md (32, 761), BACKLOG C4/C5, CHANGELOG đã cập nhật.

## 9. Chia việc
1. `backend-dev`: 3.1, 3.2, 3.3 và test server/rules. Làm trước, chốt trường `code` và hai câu báo.
2. `frontend-dev`: 3.4 và `sign-in.test.js`. Có thể song song với 1 vì khác file; deploy cùng nhau.
3. `qa-reviewer` → `docs-writer`. Không cần `ai-prompt-engineer`; `ui-designer` chỉ xem lại chữ nếu lead muốn.

## 10. Câu hỏi cho chủ dự án
1. **Học sinh đã có email trong danh sách nhưng chưa có mật khẩu thì vào bằng cách nào?** Đề xuất **A**: giáo viên/admin đặt mật khẩu đầu tiên (dùng form có sẵn, chặn được cả bạn cùng lớp). B: mã riêng dùng một lần cho từng em, cũng an toàn nhưng phải làm thêm màn hình tạo và phát mã. C: chỉ hỏi mã lớp, **không nên** vì học sinh nào đăng nhập cũng xem được mã (2.4).
2. **Bắt buộc mã lớp cả khi chọn tên?** Đề xuất có: học sinh không phải làm thêm gì, chặn được người ngoài đoán tên.
3. **Thêm nút chỉ đọc trong Diagnostics** đếm `profiles`/`hwdone` có id không khớp email và các email trùng slug? Đề xuất có: là cách biết đã có ai bị chiếm chỗ hay chưa. Nút không sửa, không xóa; nếu có kết quả sẽ hỏi lại cách xử lý.
