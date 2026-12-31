# Edit class: chuyển lớp an toàn (31/12/2026)

Số dòng theo cây làm việc hiện tại (index.html md5 `e5b72745…`, chưa commit). Định vị lại bằng tên hàm trước khi sửa.

## 1. Mục tiêu và phạm vi
1. Bài lớp mới có hạn **trước lúc chuyển** không tính thiếu, không khóa, không vào danh sách nợ. Bài còn hạn lúc chuyển: làm bình thường.
2. Hộp Edit class đổi được **giáo viên**, để giáo viên cũ không thấy cả lớp mới.
3. Học sinh đang mở app được chuyển lớp ngay, bài đang làm dở không mất.

**Không làm**: đổi rules, route, claims; bộ nhắc tự động; sửa hồi tố học sinh đã chuyển trước bản này; học sinh mới đăng ký vẫn thấy bài cũ như hiện nay; chuyển bài làm của lớp cũ sang bài giao trùng ở lớp mới.

## 2. Dữ liệu
Thêm một trường vào `roster/{id}`, chỉ server ghi: `moves: [{from: '17h', to: '15h', at: <ms giờ server>}]`, cũ trước mới sau, giữ 20 mục cuối.

- Dùng lịch sử thay vì một mốc: với một mốc, chuyển nhầm rồi chuyển lại (A→B→A) sẽ xóa hết bài thiếu thật ở lớp A.
- **Quy tắc**: lớp của học sinh lúc hạn `t` = `from` của lần chuyển đầu tiên có `at > t`; không có lần nào thì là lớp hiện tại. Lớp đó khác `assignment.cls` thì bài được **miễn**.
- Không có `moves`: hành vi y như cũ. Không cần migration.
- `teacher` đã có sẵn, là **tên dạng chữ** lấy từ cột "Giáo viên" của Sheet (server 402, 974–979), không phải email. App và Dictation so bằng `tNorm` (index.html 2455–2460; dictation-server.js 34, 313–321).

**Rules: KHÔNG đổi.** `firestore.rules` 216–220: chỉ admin tạo/xóa/sửa roster, giáo viên chỉ sửa được `level`. Học sinh không tự ghi được `moves`, `teacher`, `cls`. Mọi người đã đăng nhập đọc được `moves` (giống `cls` hiện nay).

### Các trường hợp
| Trường hợp | Kết quả |
|---|---|
| Chuyển hai lần A→B→C | Bài lớp C có hạn trước lần chuyển thứ hai: miễn |
| Về lại lớp cũ A→B→A | Chỉ miễn bài lớp A có hạn trong lúc ở B; bài thiếu trước đó vẫn thiếu |
| Chỉ đổi course/teacher, hoặc "15H" → "15h" | Không ghi `moves` (so bằng `classLabel`) |
| Bài miễn nhưng đã làm đủ | Vẫn `done`/`late` |
| Late pass còn hiệu lực | Chưa quá hạn nên không miễn, làm bình thường |
| XP, streak, season | Không đổi: XP bài về nhà chỉ cộng khi đủ bài (`onHwDone` 8041) |
| Google Sheet; đổi id dòng roster | Sheet chỉ được đọc, không ghi đè roster; đổi id chép cả dòng (server 3025) |
| Kick rồi đăng ký lại | Dòng roster mới (server 978, 985), không có `moves`, như học sinh mới |
| Import CSV (khi không nối Sheet) | Đang ghi đè cả dòng (index.html 5941), làm mất `teacher` và `moves`: sửa ở mục 3B |
| Client cũ + server mới | `{email, cls, course}` vẫn chạy: ghi `moves`, giữ nguyên `teacher`. Trợ lý bản cũ thấy `st:'none'`, đã được xử lý sẵn |
| Client mới + server cũ | Không có `moves`: như hiện nay; `teacher` bị bỏ qua. Hai phần deploy cùng một lần push |

## 3. Việc theo file
### A. backend-dev
**md-hw.js**
- Thêm `clsWas(moves, t)` và `notMine(moves, a)`, export trong `H` (123).
- `asgEval` (97–114): nhận `o.out`. Nếu `o.out`, đã quá hạn (tính cả pass) và chưa đủ bài thì trả `st:'none', n:0, done:0, out:true`; giữ `parts`, `over`, `due`. Các trường hợp khác không đổi. Cập nhật chú thích đầu file.

**functions/api/[[path]].js**
- `hwaStudents` (697): thêm `moves: r.moves`. Không gửi `moves` ra client (777 giữ nguyên).
- `hwaStatus` (725): thêm tham số `out`, truyền vào `asgEval`; kết quả có `out:1` khi được miễn. `hwaData` (766) truyền `MDHW.notMine(s.moves, a)`.
- `rosterRow` (1225): trả thêm `updateTime` khi đọc trực tiếp.
- `adminClass` (1654): theo pseudocode mục 4. Trả `{ok, cls, teacher, moved}`.
- `API_VERSION` (1233): tăng.

`/api/pass`, Dictation submit và `/api/ai/*` không tính bài thiếu: không sửa.

### B. frontend-dev (index.html)
| Hàm (dòng) | Sửa để hiện đúng bài được miễn |
|---|---|
| `movesOf(email)` (mới, cạnh `allRoster` 2393) | Bảng email → `moves`, dựng lại khi `rosterDocs`/`localRoster` đổi (không quét roster cho từng ô Dashboard) |
| `asgState` (2624) | Truyền `out: MDHW.notMine(movesOf(email), a)`; trả thêm `out: E.out` |
| `homeworkHTML` (2672), `hwStatus` (2660) | Không sửa: `n = 0` đã tự ẩn và không vào % |
| `exCtx` (4098) | Bỏ khỏi `as` những bài có `asgState(a, U.email).out`. Không còn bài nào thì là luyện tự do, không khóa |
| `hwRows` (5198), `MKI` (5208) | Thêm `out`; ô chưa làm của dòng miễn = mã 5: dấu "–", nhãn "Joined later, not counted" |
| `extSubsHTML` (5214), `hwSubCell`, `hwCompCell` (5217–5222) | Dòng miễn ghi "Joined later", không ghi Missing / Not submitted |
| `asgOwe` (5270) | Bỏ qua dòng miễn trước `o.m++` (cả tử và mẫu) |
| `dashSt` (4988) | Trả 5 cho dòng miễn, xét ngay sau `r.all` |
| `dashDraw` (5062, 5083, chú giải 5076) | Mã 5 không vào mẫu số, thanh màu hay `tot`; thêm một mục chú giải |
| `hwaCnt` (10417), `hwaStuHTML` (10485) | Bỏ qua `r.out` trước `c.n++`; bảng chi tiết ghi "Joined later" |

`asgOweText`, `hwaReport`, `hwaOwe`, `hwaWatch`, `hwaMissingHTML` tự đúng vì đã bỏ qua `none`.

**Hộp Edit class** (`ad-cls` 10730)
- Thêm `<select id="adTchIn">` nhãn "Teacher". Danh sách `tchList()`: tên trong `AD.users` có role `teacher` + mọi `teacher` khác rỗng trong roster, gộp theo `tNorm`, bỏ tên "Teacher" chung chung. Lựa chọn đầu: "No teacher set" (`''`), được phép lưu.
- Giá trị ban đầu: `teacher` hiện tại, đọc từ `allRoster()` (admin đã có snapshot; `admin/users` không cần đổi).
- Khi ô Class đổi và admin chưa tự chọn giáo viên: chọn `tchOf(cls)` = tên nhiều nhất trong học sinh khác của lớp đó. Lớp chưa có ai: để `''`. Gõ lại lớp cũ: trả về giáo viên hiện tại.
- Gửi `{email, cls, course, teacher}`. "Nothing to change." khi cả ba đều không đổi. Toast: "… moved to 15h." nếu lớp đổi, còn lại "Saved.".
- Lời trong hộp: "Move X (email) to another class. Their work, XP and flashcards stay. Homework of the new class that was already past its deadline does not count as missing; homework still open is theirs to do. Their app changes by itself. Also change the class and teacher in the Google Sheet so both match."
- `demoAdminRun` (10030): ghi `teacher` và `moves` như server. Guide (9970–9971): thêm bước chọn giáo viên; sửa câu bài quá hạn và câu "tải lại app".

**Import CSV** (5941): `set(…, {merge:true})` để không mất `teacher`, `moves`, `level`, `tester`. Đổi lớp bằng CSV vẫn không ghi `moves`; Guide đã hướng dẫn dùng Edit class.

**App tự đổi lớp**
- `clsSync()` (mới), gọi trong callback snapshot `roster` (10824), sau `rosterDocs=toDocs(s)`, trước `refreshLive()`. Học sinh đã nghe sẵn collection này: **không thêm lượt đọc**.
- `saveAttempt` (4381): khi bị từ chối, thử lại một lần theo mục 4.
- `netDraw` (2524): thêm thông báo đổi lớp, ưu tiên thấp hơn Offline/lỗi, `role="status"`, nút "OK" (`data-act="cls-ok"`), không giành focus.
- `APP_VERSION` (8725) và `?v=` của md-hw.js (2201): tăng.

**Khác với yêu cầu ban đầu**: không bắt tải lại trang. Câu trả lời tự chấm chỉ nằm trên màn hình nên tải lại sẽ làm mất. App đổi lớp tại chỗ, bài đang làm vẫn nộp được.

## 4. Pseudocode
```js
// md-hw.js
function clsWas(moves,t){var b=null;(Array.isArray(moves)?moves:[]).forEach(function(m){
  if(m&&num(m.at)>t&&(!b||num(m.at)<num(b.at)))b=m});return b?String(b.from||''):null}
function notMine(moves,a){var c=clsWas(moves,num(a.due));return c!==null&&c!==String(a.cls||'')}

// adminClass
row = rosterRow(email); upd = {cls, course}; old = String(row.data.cls || '')
if (classLabel(old) !== cls) upd.moves = (mảng cũ hoặc []).concat({from: old, to: cls, at: Date.now()}).slice(-20)
if (typeof body.teacher === 'string'):          // không gửi = giữ nguyên
  t = gọn khoảng trắng, tối đa 80 ký tự
  hợp lệ: '' | tNorm(t) trùng tên trong staffMap | trùng teacher đang có trong roster (chỉ fsList khi staffMap không khớp)
  sai -> fail('Choose a teacher from the list.'); đúng -> upd.teacher = t
fsUpdate(roster, row.id, upd, row.updateTime)   // hai lần lưu cùng lúc: một lần báo thử lại

// clsSync (chỉ học sinh, không demo, LIVE.roster === 1, có dòng của mình)
if cls và course không đổi: return
old = U.cls; U = bản sao của U với cls, course mới
if (!old || old === U.cls) return               // lần nạp đầu, hoặc chỉ đổi course: im lặng
hiện thông báo "You are now in 15h. Home shows its homework."
if (NAV.ex && !PV):
  C = exCtx(NAV.ex, null); PCTX = C.ctx ? C.ctx.id : ''; NAV.asg = PCTX || null
  đang làm dở / ghi âm / gửi / có chữ trong ô Writing hoặc Dictation:
    không vẽ lại, chỉ thay .ctxbar và .ctxseg, không khóa giữa chừng
  ngược lại: renderPlayer()

// saveAttempt bị từ chối: permission-denied và rec.asg khác ''
đọc roster/<email của mình> một lần từ server
nếu cls khác rec.cls: ghi lại một lần với cls mới, asg ''; còn lại: local() như cũ
```
Dictation là bài của lớp cũ: server trả 404 `noasg`, chữ vẫn được giữ trên máy. Nếu lớp mới cũng giao bài đó thì chép nháp sang khóa mới (`dlKey` 4144) rồi vẽ lại.

## 5. Rủi ro
- **App và server tính khác nhau**: chỉ một quy tắc trong md-hw.js; test chạy cùng dữ liệu qua hai phía.
- **Miễn nhầm bài thiếu thật**: chỉ miễn khi lớp lúc hạn khác lớp của bài; có test A→B→A.
- **Giáo viên cũ thấy mọi lớp** nếu đó là học sinh cuối cùng mang tên họ (`myCls` trả `null`): hành vi có sẵn, không đổi; ghi vào TESTING.md.
- **Đổi `PCTX` khi đang gửi**: bản ghi đang gửi đã có `asg` riêng; Writing/Speaking bấm Try again sẽ lấy `PCTX` mới.
- **Bản ghi âm chưa nộp của lớp cũ**: nộp được nếu chưa rời bài; sau đó vẫn nghe và xóa được qua `keptShow`.

## 6. Nghiệm thu
**Tự động** (`node tests/check.js` và các file dưới đều PASS)
- `hw-rules`: không `moves` = kết quả cũ; hạn trước/sau/đúng lúc chuyển; hai lần chuyển; A→B→A; đã làm đủ vẫn `done`; late pass còn hiệu lực = `pending`.
- `hw-assistant`: học sinh được miễn có `st:'none', out:1`, không vào báo cáo thiếu; payload không có `moves`.
- `admin-class` (mới, server): tham số cũ giữ `teacher`; đổi lớp ghi đúng một mục; chỉ đổi course/teacher hoặc "15H" → "15h" không ghi; giáo viên lạ bị từ chối; `''` được lưu; tối đa 20 mục; ghi trùng lúc báo lỗi.
- `edit-class`: sửa kiểm tra cũ (body gửi đi, lời trong hộp); thêm gợi ý giáo viên, không ghi đè lựa chọn của admin, chỉ đổi giáo viên vẫn lưu được.
- `class-move` (mới, app): Home, Library (không khóa), Dashboard, ma trận, danh sách thiếu; đổi lớp khi đang làm dở giữ câu trả lời và nộp với `asg` mới hoặc `''`; lần nạp roster đầu không hiện thông báo; bị từ chối thì ghi lại đúng một lần.
- Chạy lại: `asg-scope`, `hw-mixed`, `hw-external`, `hw-submission`, `late-pass`, `dash-join-mark`, `misc`, `admin-users-groups`, `redesign-6b`.

**Thử tay trên staging** (thay mục "Edit class" trong TESTING.md 977–981)
- [ ] Bài quá hạn của lớp mới không ghi Missing ở Home, Dashboard, trợ lý; bài tập mở được trong Library. Bài còn hạn hiện ở Home và nộp được.
- [ ] Giáo viên cũ không còn thấy lớp mới; giáo viên mới thấy học sinh.
- [ ] Học sinh đang làm Reading dở lúc bị chuyển: thấy thông báo, câu trả lời còn nguyên, nộp được.

## 7. Chia việc
1. **backend-dev**: md-hw.js, server, `API_VERSION`, test phần server. Xong thì báo frontend-dev tên hàm và trường.
2. **frontend-dev** (sau bước 1, là người duy nhất sửa index.html): mục 3B, `APP_VERSION`, test phần app.
3. **qa-reviewer**: `node tests/check.js --all`, TESTING.md. **pentester**: rà nhanh `adminClass` và việc ghi lại trong `saveAttempt`.
4. **docs-writer**: DATA.md (dòng 40 và `roster`), CHANGELOG. Không cần ai-prompt-engineer hay ui-designer.
