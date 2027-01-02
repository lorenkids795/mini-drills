# DATA — kiến trúc, API, KV, Firestore, mô hình dữ liệu

> Chuyển nguyên văn từ CLAUDE.md mục 4 (12/2026).


1. **Adapter `window.claude.use('db')`**: app ban đầu được viết như một Claude Artifact. `md-backend.js` giả lập đúng API đó, trả về Promise resolve ra `firebase.firestore()` sau khi đăng nhập. Khi `MD_CONFIG.demo !== false`, adapter không chạy và app dùng **dữ liệu mẫu cục bộ** (tài khoản demo `teacher@demo.vn`, `minhanh@demo.vn`).
2. **Đăng nhập**: POST `/api/login` hoặc `/api/register` → Worker kiểm tra mật khẩu trong KV → trả custom token → `signInWithCustomToken` → `window.MD_USER = {name, email, role, adm}` (lấy từ claims), đồng thời lưu `localStorage['md-email']`.
   - **Vai trò ở server** (`roleOf`): `ADMIN_EMAIL` → KV `staff` hoặc biến `TEACHERS` → `roster/{email}` (student). Claims `{em, role, nm, adm?}`; admin có `role:'teacher'` + `adm:true`.
   - **Vai trò ở client**: ở site thật luôn lấy từ `window.MD_USER` (`meFromToken()` trong `findUser()`, `isT` ở Boot). Boot **chờ** `MD_USER` rồi mới `signIn` (khung đăng nhập hiện "Signing you in…" qua `#v-login[data-wait]`). `CFG.teachers` chỉ còn dùng cho demo.
   - **Admin**: lần đăng nhập đầu tạo `acct:` từ `ADMIN_PASSWORD` (`seedAdmin`). Login trả thêm `adminKey` (KV `adm:<key>`, 12 giờ), lưu ở `localStorage['md-akey']` = `{k, x}` (chung mọi tab, xóa khi Sign out; CHANGELOG 135), gửi bằng header `X-Admin-Key`. Hết hạn → tab Admin hiện ô "Enter your admin password to continue" (`/api/admin/unlock`).
   - **Tạm khóa / đổi email / kick**: KV `off:<email>` = `'1'`, `'moved:<email mới>'` hoặc `'kicked'`. Trong Users, học sinh có nút **Delete account** (trước là Kick; không còn nút Pause). Login từ chối; `md-backend.js` gọi `GET /api/status?em=` lúc khởi động và 10 phút/lần, bị khóa thì `signOut()` và hiện lý do (`sessionStorage['md-ended']`).
   - Học sinh đăng ký lần đầu: chọn lớp, chọn tên (từ collection `names` chưa có ai nhận), nhập mã lớp, email và mật khẩu. `/api/register` bắt buộc `nameId` và mã lớp; thiếu thì từ chối trước khi tra cứu, nên mọi email trả như nhau. Mọi lỗi liên quan email (không có trong roster, đã có mật khẩu, là giáo viên/admin, bị khóa tạm) trả cùng một câu. Email trùng slug với người khác bị từ chối. Server đặt `names/{id}.claimed=true` (có precondition `updateTime`), tạo `roster/{email}`, đặt mật khẩu, và xóa `off:<email>='kicked'` nếu có (học sinh bị Kick rồi thêm lại). Không còn nút "My teacher already added my email": học sinh có email trong roster nhưng chưa có mật khẩu thì giáo viên/admin đặt mật khẩu đầu tiên.
   - Giáo viên: email trong biến `TEACHERS` hoặc do admin thêm (KV `staff`). **Mật khẩu chỉ do admin đặt** (Admin › Teachers / Users › Change password); `/api/register` từ chối mọi email giáo viên (403), không còn đường `ADMIN_SETUP_KEY` (mục 7.70).
   - Giới hạn thử: sai 10 lần thì khóa 15 phút; tối đa 30 lần đăng ký mỗi IP mỗi giờ.
   - Học sinh đổi mật khẩu: `POST /api/changepw` (xem bảng endpoint), giao diện ở Settings (dòng Password, `#pwModal`) và lời nhắc `.pwnote` ở Home khi `tmpPw`; `md-backend.js` `MD_CHANGEPW`. Đổi mật khẩu không đẩy thiết bị khác ra (BACKLOG C10).
3. **Realtime**: ở phần Boot, app mở `onSnapshot` cho các collection. Teacher đọc tất cả; student đọc `where('email','==',myEm)` qua helper `own(col)`. Mỗi snapshot cập nhật một mảng `xxxDocs` rồi gọi `refreshLive()`, hàm này vẽ lại tab đang mở. Không vẽ lại khi người dùng đang gõ trong input.
4. **Dự phòng**: khi ghi Firestore lỗi, dữ liệu được giữ trong mảng `local*` và một số cấu hình lưu localStorage. Ghi dữ liệu theo mẫu: `if(dbh)dbh.collection('x').add(rec).then(ok,fallback);else fallback();`
5. **Lưu trên máy (IndexedDB)**: bản ghi âm Speaking gửi lỗi được giữ trong IndexedDB (`keepOpen`, `keepAll`, `keepPurge`, `KEEP_DAYS=30`), khóa theo email, mã bản ghi và bài giao. Chỉ khôi phục khi khớp đúng cả ba; khi bài được server nhận thì xóa. Demo không lưu. Trình duyệt không có IndexedDB thì không ghi được. Bài trắc nghiệm chưa gửi chưa có lưu tạm (BACKLOG D12).
6. **Nháp chỉ trong bộ nhớ tab (25/12/2026)**: ghi chú Assistant `HWA.draft`, form giao bài `AG.form` (so với `sig` khi hỏi bỏ, `agDrop`), cờ chưa lưu `MK.dirty`, vị trí cuộn `HOMEY`. Mất khi tải lại trang; không ghi vào Firestore hay KV.

### Endpoint `/api` và KV

| Method | Path | Mục đích |
|---|---|---|
| GET | `/api/names?code=` | cần mã lớp 8 ký tự (join code, chung giới hạn `jn:<ip>` 60/giờ) → `{cls,title,names:[{id,name}]}` tên chưa có người nhận của lớp đó; thiếu/sai mã → 400/404/410 (MD-6) |
| GET | `/api/status` | cần `Authorization: Bearer <ID token>`, chỉ trả trạng thái của chính email trong token (`verifyIdToken`, bỏ qua `?em=`); không token → `{ok}`. `{ok}` / `{off}` / `{moved}` / `{kicked}` (MD-6) |
| GET | `/api/join?code=` | (11/2026) mã tham gia lớp 8 ký tự → `{cls, title}` (`joinLookup`, đọc `classes` có `code` bằng `fsQueryDocs`; sai dạng 400, không có 404, lớp Archived 410, 60 lần/IP/giờ KV `jn:<ip>`). **Chỉ đọc**, không ghi thành viên |
| POST | `/api/whoami` | (11/2026) `Authorization: Bearer <ID token>` → `{role, adm}` = vai trò server cho email này **lúc này** (`roleOf`; không có → `role:''`, `code:'norole'`). `md-backend.js` so với claims của token trước khi mở app (mục 84). (12/2026) Học sinh có cờ `tmp` → thêm `tmpPw:true` (xem CHANGELOG 125) |
| POST | `/api/changepw` | (12/2026, CHANGELOG 125) `{oldPassword, newPassword}` + `Authorization: Bearer <ID token>` (học sinh tự đổi mật khẩu của mình; email lấy từ token, bỏ qua email trong body). `newPassword` < 6 ký tự hoặc trùng cũ → 400; sai mật khẩu hiện tại → 403 `code:'oldpw'`; thử quá nhiều → 429 (`checkPassword`); hết phiên/bị khóa → 401; không phải học sinh → 403. Thành công xóa cờ `tmp` (`changePassword`) |
| POST | `/api/login`, `/api/register` | đăng nhập, đăng ký (`/api/register`: `{nameId, code, email, password}`, thiếu `nameId` → 403; admin nhận thêm `adminKey`) |
| POST | `/api/reset` | form cũ của giáo viên (xác thực bằng mật khẩu giáo viên); **chỉ đổi được mật khẩu học sinh** (giáo viên/admin → 403). (12/2026) Đặt cờ `tmp` để học sinh được nhắc đổi |
| POST | `/api/admin/unlock` | `{password}` → `adminKey` mới |
| POST | `/api/admin/users` | mọi tài khoản + `status` (`active`/`paused`/`moved`) + `hasPassword` |
| POST | `/api/admin/password` | `{email, newPassword}`; với chính admin cần thêm `oldPassword`. (12/2026) Đặt mật khẩu cho **học sinh** thì đặt cờ `tmp` (CHANGELOG 125) |
| POST | `/api/admin/active` | `{email, active}` → đặt/xóa `off:` (chỉ còn dùng cho Resume giáo viên bị Remove) |
| POST | `/api/admin/kick` | `{email}`: xóa tài khoản **học sinh hoặc giáo viên** (GV: xóa khỏi KV `staff`; GV trong biến `TEACHERS` thì hiện "Removed" trong Users, có Resume). HS: xóa (`acct:`, `roster/{email}` tìm bằng `rosterRow`, trả tên: xóa `names/{id}` có `sid` hoặc đặt `claimed:false`), đặt `off:<email>='kicked'`. **(10/2026) Học sinh: xóa vĩnh viễn mọi dữ liệu học tập** (`purgeStudent`: `attempts errors cards hwdone passes redeems` theo trường `email` + `profiles/{slug}`; giữ `codes` đã phát và `wins`), trả `purged`; giáo viên: giữ bài chấm/bài giao. `register` cho phép email `kicked` và xóa cờ này (bắt đầu từ 0) |
| POST | `/api/admin/orphans` | `{op:'preview'}` = chạy thử: email có bài làm mà không còn dòng `roster`, không phải staff/admin (`orphanScan`: `roster` + `attempts`, đọc tối đa 3000 bài) → `{scanned, truncated, orphans[{email, attempts, names, classes}]}`, **không xóa gì**; `{op:'purge', email}` = **một email mỗi lần**, kiểm lại ngay trên server, `purgeStudent` cho mọi cách viết email đó + ghi `audit/orphans_<slug>_<ts>`; không còn là bài mồ côi → 409 |
| POST | `/api/admin/classdel` | `{cls}`: sau khi app đã Kick từng học sinh (không phải tester) của lớp, xóa `assignments` + `names` có `cls` đó và `classes/{slug(cls)}` → `{assignments, names, settings, remaining}` |
| POST | `/api/admin/sheet` | `{op}`: `get`, `check` + `url`, `save` + `url`, `refresh`, `unlink` → cột nhận được, 5 dòng đầu, tên chưa đăng ký theo lớp |
| POST | `/api/admin/class` | `{email, cls, course, teacher?}`: đổi lớp của học sinh đã đăng ký (`roster`). Nếu `cls` đổi (so bằng `classLabel`) thì ghi thêm `roster.moves`. `teacher` (tùy chọn, không gửi = giữ nguyên) phải là `''` hoặc tên giáo viên có thật; sai thì 400 `Choose a teacher from the list.` → `{ok, cls, teacher, moved}` |
| POST | `/api/admin/aitest` | `{text, task}`: admin thử một bài bất kỳ với Gemini thật (cùng `AI_PROMPT`, `AI_SCHEMA`, `cleanAi`), **không ghi gì**, không tốn lượt HS; trả `{ai, ms, model, raw, dropped}`. KV `aitest:<ngày>`, 200/ngày. Frontend: Admin → AI test (`AT`, `adAiTestHTML`, `adAiTestRun`; demo dùng `demoCorrections`) |
| POST | `/api/admin/tester` | `{op:'create', email, name, cls, password}` = tạo tài khoản học sinh thử nghiệm (`roster/{email}` có `tester:true`, không cần dòng trong Sheet, mật khẩu do admin gõ); `{op:'set', email, on}` = bật/tắt cờ `tester` (tìm bằng `rosterRow`) |
| POST | `/api/admin/teachers` | `{op, name, email, password}`, `op` = `'add'` hoặc `'remove'` |
| POST | `/api/admin/idcheck` | `{}` + `X-Admin-Key`, **chỉ đọc** (`adminIdCheck`): tìm `profiles` và bài về nhà có id không khớp email chủ. Không ghi, không xóa. Nút "Check record IDs" ở Admin › My account › Diagnostics |
| POST | `/api/audio?kind=speaking\|feedback\|lesson` | body = file nhị phân, `Content-Type` = loại audio (`audio/webm`, `ogg`, `mp4`, `mpeg`, `wav`, `x-m4a`), tối đa 8 MB → `{id, url:'/api/audio/<id>', size}`. `speaking`: cần `Authorization: Bearer <ID token>` (đã đăng nhập), 20 lần/IP/giờ (KV `aup:<ip>`) và 20 lần/email/giờ (KV `aue:<email>`), lưu 365 ngày. `feedback`/`lesson`: cần `X-Staff-Key`, không hết hạn |
| GET/HEAD | `/api/audio/<id>` | trả file đúng `Content-Type`, `Accept-Ranges: bytes`, **hỗ trợ `Range` (206/416)** cho Safari/iPhone; `Cache-Control: private, max-age=31536000, immutable`; không có → 404 |
| POST | `/api/ai/lesson` | `{title, transcript, questions?, prompt, tzo}` + `X-Staff-Key`: Gemini viết bài Listening 5 giai đoạn. `prompt` do app gửi (= preset `l5`: `LPROMPT` hoặc template admin đã lưu) để **chỉ có một bản prompt**. Server kiểm sơ bộ đủ 5 khóa `stage_*` (`LESSON_KEYS`), thiếu `material` thì lấy transcript; kiểm đầy đủ do client (`parseLesson`). KV `ail:<email>:<ngày>`, 30/ngày |
| POST | `/api/ai/transcribe` | `{audioId, tzo}` + `X-Staff-Key`: đọc file bằng `audioGet`, gửi Gemini dạng `inline_data` (base64, `GEMINI_AUDIO` đổi `audio/mpeg`→`audio/mp3`, m4a→`audio/mp4`), schema `{transcript}` → `{transcript, model}`. Chung giới hạn `ail:` (30/ngày) với `/api/ai/lesson` |
| POST | `/api/ai/reading` | **(10/2026) app gửi từng phần** `{title, passage, level, part:'deep'\|'vocab'\|'output', run, words?, tzo}` (`aiReadingPart`, `R_PARTS`, `partProblems`; giới hạn ngày tính 1 lần mỗi bản của một `run`, tối đa 8 lần gọi mỗi bản, khóa trùng `ailk:`), không có `part` = cả bài một lần như cũ. `{title, passage, tzo}` + `X-Staff-Key`: Gemini viết bài Reading 4 giai đoạn (Deep reading · Pronouns · Vocabulary · Output; `RPROMPT`, `RSCHEMA` có khối `deep`, đoạn đánh số `[P1]…`, `deepProblems` từ chối khi Matching headings sai; ở server, giới hạn 5 phút `AI_TIMEOUT` như AI chấm Writing; app báo "Still writing…" sau 40 s), kiểm sơ bộ đủ khóa (`READING_KEYS`); kiểm đầy đủ do client (`parseReading` + `rdSame`: bài đọc không bị viết lại). `{op:'prompt'}` trả `RPROMPT` cho nút Copy prompt. Chung giới hạn `ail:` (30/ngày) |
| POST | `/api/ai/reading` `{op:'revise', part, current, feedback?, issues?[], passage}` | (10/2026) Review Medium: sửa **một phần** theo góp ý giáo viên / lỗi kiểm tra (`aiReadingRevise`, cùng schema phần, `partProblems`), **không lưu gì**; KV `ailv:<email>:<ngày>` 60/ngày (riêng với 30 lượt tạo bài), khóa trùng `ailk:<email>:rev:<part>`. Phần Easy/Hard gửi thêm `base` = phần Medium đã duyệt |
| POST | `/api/admin/season` | `{op:'preview'\|'start', id, name}` + `X-Admin-Key`: preview = `{cur, total, todo, done, legacy, rows[{email, xp, from, to, toXp}]}`; start = cập nhật `profiles` theo lô (`:batchWrite`, chỉ các trường `xp xpLife season seasons peakXp peakIdx`, precondition `updateTime`), bỏ qua profile đã có `season === id` (chạy lại an toàn), ghi `config/season` + `audit/season_<id>_<ts>` → `{ok, reset, failed, skipped}` |
| POST | `/api/spin` | `{useXP, rid}` + `Authorization: Bearer <ID token>` (học sinh): **server quay Lucky Wheel** (`spinWheel`): đọc `profiles/{slug(email)}`, trừ 1 spin hoặc 300 XP, chọn tier theo pity (`spinRates`), quà theo weight (`pickPrize`), cấp quà (inv / freezes / XP, mã voucher lấy từ `codes` có precondition), cập nhật `pity`/`spinTs`/`spinUsed` — một lần ghi có precondition `updateTime` (thử lại 3 lần), ghi `wins` khi tier ≥ 3. `rid` = idempotency (KV `spin:<email>:<rid>`, 10 phút) → `{ok, prize_id, tier, item, spins, xp, freezes, inv, pity, spinTs, spinUsed}` |
| POST | `/api/pass` | (11/2026) `{asgId, itemId}` + `Authorization: Bearer <ID token>` (học sinh): đổi vật phẩm Lucky Wheel **1-day Extension** thành late pass (`passItem`): vật phẩm phải có trong `extitems/{itemId}` (server ghi lúc quay trúng) của chính học sinh và chưa dùng; bài giao cùng lớp, đã gửi, hạn + 1 ngày còn ở tương lai; một pass mỗi bài giao. Đánh dấu dùng có precondition `updateTime`, rồi `fsCreate` pass (lỗi thì trả lại vật phẩm). Gửi lại cùng vật phẩm + bài giao = trả pass cũ. Mã lỗi `noitem` `used` `haspass` `noasg` `early` `late` `busy` |
| POST | `/api/staff/unlock` | `{email, password}` (giáo viên/admin) → `staffKey` mới |
| POST | `/api/ai/lookup` | (12/2026) `{word}` + `Authorization: Bearer <ID token>` (đã đăng nhập): tra từ bằng Gemini (`aiLookup`; từ lọc bằng regex) → `{ok, entry:{ipa,pos,en,vi,ex,syn,ant}, left}`; lỗi 400/401/429/502. 30 lượt/email/ngày, KV `ailu:<email>:<ngày theo giờ server>`; mỗi lần gọi Gemini tính lượt kể cả lỗi. Cache dùng chung KV `ailuw:<word>` 30 ngày, đọc cache không tính lượt |
| POST | `/api/ai/practice` | `{errorId, tzo}` + `Authorization: Bearer <ID token>` (chỉ chủ lỗi hoặc giáo viên): đọc `errors/{id}`; có `practice` rồi thì trả luôn; chưa có thì Gemini tạo (`PRACTICE_PROMPT`), lọc bằng `cleanPractice`, lưu vào doc. KV `aipq:<email>:<ngày>`, 50/ngày |
| POST | `/api/ai/correct` | `{attemptId, task, exTitle, tzo}` + header `Authorization: Bearer <Firebase ID token>` (`idUser`; chỉ chủ bài hoặc giáo viên, sai thì 404, thiếu/hết hạn thì 401 `auth`); server đọc `attempts/{id}` (phải là `kind:'submission'`, có `text` 8–6000 ký tự, `ts` < 2 giờ). Gọi Gemini (`responseSchema`, timeout 25 s), lọc lỗi tìm thấy nguyên văn trong bài, ghi `attempts.ai` + `attempts.fixes` (dạng cũ) + collection `errors`. Trả `{ai, added}`. Đã chấm rồi thì trả kết quả cũ, không tốn lượt |

Mọi `/api/admin/*` (trừ `unlock`) cần header `X-Admin-Key`. Ở frontend, mọi lời gọi admin đi qua **`adminApi(path, body)`** (demo: `demoAdminRun()` trên dữ liệu giả `DEMO_ADM`).

KV: `stf:<key>` (staffKey → email, 12 giờ), `aud:<id>` (file audio, metadata `{type,size,by,kind,ts}`; có binding R2 `MD_AUDIO` thì lưu R2 key `aud/<id>`), `aup:<ip>` (đếm upload của HS/giờ), `acct:<email>` (`{salt, hash, ts, tmp?}`; `tmp:true` = giáo viên/admin vừa đặt, học sinh được nhắc đổi, mất khi tự đổi; CHANGELOG 125), `rl:<email>` (đếm sai), `reg:<ip>`, `setup:<ip>`, `staff` (`{email:{name,ts}}`), `off:<email>`, `adm:<key>`, `sheet` (`{url, csv, ts}`), `sheetcache` (lần đọc gần nhất, dùng 5 phút), `ai:<attemptId>` (`pending`/`done`, 2 ngày: mỗi bài chấm AI 1 lần), `aiq:<email>:<YYYY-MM-DD>` (số lần AI trong ngày, giới hạn `AI_DAILY_LIMIT`), `aipq:<email>:<YYYY-MM-DD>` (số bài Practice AI tạo trong ngày, 50).

**Google Sheet (danh sách lớp)**: server đọc CSV qua link `export?format=csv&gid=` (Sheet chia sẻ "Anyone with the link"), không dùng Google API.
- Tự tìm dòng tiêu đề trong 20 dòng đầu (`SHEET_COLS`, tên cột Việt/Anh, so khớp đã bỏ dấu).
- Lớp chuẩn hóa theo giờ bằng `classLabel()`: `7H30`→`7h30`, `17PM`→`17h`. Sắp theo giờ (`byClassThenName`). Cột "Hiện tại" (dự phòng "Khối") → `course: 'Grade N'`.
- Mã dòng = `'s'+sha256(lớp|HỌ TÊN giữ dấu)` (hoặc cột `id`). **Không dùng `slug()`** vì tên chỉ khác dấu sẽ trùng.
- Khi có Sheet: `/api/names` trả dòng chưa ai nhận (`takenSet`: `names/{id}.claimed`, `roster.sid`, hoặc trùng lớp + tên trong roster). `/api/register` đọc lại Sheet, tạo `names/{id}` bằng `fsCreate` (`currentDocument.exists=false`), rồi tạo `roster/{email}` có `sid`, `teacher`. Không có Sheet thì dùng luồng `names` cũ.
- Server ghi `config/sheet = {linked}` để tab Students của giáo viên ẩn khung CSV (`renderRoster`).
Biến môi trường thêm: `ADMIN_EMAIL` (Text), `ADMIN_PASSWORD` (Secret), `GEMINI_PROXY_URL` (Text) + `GEMINI_PROXY_SECRET` (Secret) = trạm trung chuyển Apps Script (khi có thì `geminiOnce` gọi qua relay, key nằm trong Script Properties; `aiReady(env)` = có key hoặc relay), `GEMINI_KEY` (Secret), `GEMINI_MODELS` (Text, tùy chọn, danh sách model miễn phí theo thứ tự; mặc định xem mục 7.17), `GEMINI_MODEL` (cũ, tùy chọn), `AI_DAILY_LIMIT` (Text, mặc định 10).
Prompt AI (`AI_PROMPT`) và schema (`AI_SCHEMA`) nằm ở server, không ở client. `toFields`/`fromFields` dùng `toValue`/`fromValue` đệ quy (mapValue/arrayValue); giá trị phẳng ghi như cũ.

### Collection Firestore và quyền (xem `firestore.rules`)

| Collection | Nội dung | Quyền |
|---|---|---|
| `attempts` | bài làm `{email, student, cls, ex, score, total, items, kind?, text?, link?, ts, grade?, fixes?, ai?}` (`ai` = `{corrections, vocabulary_upgrades, model, ts}`, do server ghi; bài cũ có thể còn `summary`/`improved_essay`, không hiển thị) | HS đọc/tạo bài của mình, **không được ghi `grade`**, chỉ sửa được `fixes`; GV toàn quyền |
| `hwdone`, `passes`, `cards`, `redeems` | dữ liệu riêng của HS (có trường `email`) | chỉ chủ sở hữu; GV đọc |
| `cards` kind `ntf` (doc `{slug}_ntf`) | (170) dấu đã xem của chuông: `{email, kind:'ntf', from, seen:{id:ts}, off:{nhóm:1}, ts, word:'', data:{}, box:0, rev:0, due}`. Ghi bởi `ntfSave` (md-ntf.js / index.html ~7596) khi mở chuông hoặc bật/tắt nhóm; HS, GV, Admin ghi (không Assistant, chỉ localStorage). `cardList` và flashcard bỏ qua kind này | chủ sở hữu; không phải từ vựng |
| `redeems.doneTs` | (170) mốc ms khi GV đánh dấu quà đã giao, cạnh `done`. Chuông HS đọc để báo "Prize delivered" | GV ghi cùng `done` như trước |
| `profiles` | XP, streak, inv, title, avatar… | mọi người đã đăng nhập đọc được; chỉ chủ ghi |
| `errors` | sổ lỗi, **mỗi lần mắc lỗi một doc** (không gộp), id `{slug(email)}_{attemptId}_{i}` (`i` = thứ tự lỗi trong bài): `{email, student, cls, original, corrected, category, explanation, type, context, practice[], attemptId, ex, exTitle, box, due, reviews, lapses, mastered, createdAt, lastPractice}`. `practice` = tối đa 2 bài `{sentence (một ___ + (gợi ý)), answers[], clue_type, own}`: [0] câu của HS, [1] câu mới. Doc cũ (id `{slug(email)}_{hash}`, có `count`/`lastSeen`) vẫn hiện bình thường | chỉ server tạo; HS đọc, xóa lỗi của mình và chỉ sửa `box/due/reviews/lapses/mastered/lastPractice`; GV đọc/xóa |
| `passq` | (11/2026) dấu đã dùng late pass tháng: id `{slug(email)}_{YYYY-MM giờ VN}_{day\|week}` `{email, asgId, kind, month, ts}` | học sinh chỉ **tạo** cùng pass trong một batch (rules), đọc của mình; GV đọc; sửa/xóa = admin |
| `extitems` | (11/2026) sổ vật phẩm 1-day Extension do server ghi `{email, used, asgId?, usedTs?, ts}` | chỉ server (không có rule) |
| `wins` | marquee "vừa quay trúng" | đã đăng nhập: đọc; **chỉ server tạo** (`/api/spin`), mục 91 |
| `codes` | voucher `{code, kind, to}` | (11/2026, D1a) chỉ admin đọc/ghi; HS chỉ đọc mã có `to` = email của mình; **chỉ server** cấp mã (`/api/spin`) |
| `names` | tên chờ HS nhận | chỉ GV và server |
| `roster` trường `moves` | `[{from, to, at}]`, cũ trước mới sau, giữ 20 mục cuối; chỉ server ghi. Không có thì hành vi như cũ (không cần migration). Học sinh không ghi được `moves`, `teacher`, `cls` |
| `assignments.by` | `'assistant'` khi bài do Homework Assistant giao |
| `roster`, `exercises`, `assignments`, `classes`, `config` | dữ liệu do GV quản lý | đọc: đã đăng nhập; ghi: `exercises`/`assignments`/`classes` = GV; `roster` = admin (GV chỉ sửa `level`); `config` = admin (GV chỉ `config/goals_*`) — mục 89 |

**Thêm collection mới thì phải làm cả 3 việc**: (1) thêm rule vào `firestore.rules` và nhắc người dùng dán lại vào Firebase Console, (2) thêm `onSnapshot` ở phần Boot, (3) có phương án dự phòng cục bộ.

### Mô hình dữ liệu cần biết

- Bài tập (`EXS[id]` / `exOf(id)`): `{id, title, skill:'listening'|'reading'|'writing'|'speaking', material, questions[], kind?('readaloud'|lesson...), audio_url?}`
- Câu hỏi: `gap {q, ans:[...]}` · `mcq {q, opts, ans:index}` · `tfng {q, ans:'True'|'False'|'Not Given'}` · `match {q, opts, ans}` · có thể kèm `tag`
- Bài Writing/Speaking là attempt có `kind:'submission'`, `score:0, total:0`; điểm nằm ở `gradeOf(a) → {overall, max(=9), crit{}, feedback, sticker, marks, link}`
- `CRIT`: 4 tiêu chí band cho writing và speaking; 3 tiêu chí cho `readaloud`
- XP: `xpv('key')` đọc `config/xp` và dùng `XPD` làm mặc định (có `errFix`=5). Bài tự chấm đạt khi `score/total >= .7`. Từ GĐ 9 phần D: XP bài tập qua `xpForExercise(group, passed)`, rank 18 bậc `lvOf`, mùa `config/season` (xem mục 7.35)
- Error Notebook (Leitner): `ERR_DAYS=[0,1,3,7,14]` cho box 1–5. Đúng: box+1, `due` = đầu ngày + `ERR_DAYS[box mới-1]`; đúng ở box 5 thì `mastered`. Sai: box 1, ôn lại ngày mai. "Due" = `!mastered && due <= cuối ngày hôm nay`. XP `errFix` tối đa 1 lần/lỗi/ngày. Lỗi lặp lại là thẻ riêng, mỗi thẻ có box riêng.
- Practice: box 1–2 dùng `practice[0]` (câu của HS), box 3–5 dùng `practice[1]` (câu mới); chỉ có 1 bài thì dùng bài đó. Chưa có `practice` → `/api/ai/practice`; AI lỗi/demo thiếu → `enFallback` (câu `context`, chỗ sai thành `___`, gợi ý = gốc của từ sửa, từ bất quy tắc thì lấy từ của HS). Sai lần 1 chưa tính (gợi ý + thử lại), sai lần 2 hoặc "Show answer" = sai. So khớp `errNorm` (chữ thường, gộp khoảng trắng, bỏ dấu câu hai đầu, `’`→`'`). Server lọc bài Practice bằng `cleanPractice` (đúng 1 `___` có ngoặc ngay sau, gợi ý không chứa đáp án trừ khi đáp án là chính từ gốc đã có trong lỗi, `practice[0]` điền xong không còn `original_text`)

---


## Giới hạn đã biết / chưa làm

- AI chữa lỗi Writing chạy qua `/api/ai/correct` (cần `GEMINI_KEY`). `aiLookup` (tra từ bằng AI) vẫn gọi `window.claude` nên chưa chạy trên site thật.
- AI chỉ chấm được trong 2 giờ sau khi nộp, mỗi bài 1 lần. AI không cho band (đã bỏ `summary`/`improved_essay` ở GĐ 5).
- `/api/ai/correct` và `/api/ai/practice` kiểm tra Firebase ID token từ 10/2026 (mục 7.37). Gamification (XP, spin, voucher, điểm tự chấm) vẫn tin trình duyệt, xem mục 7.37 "Còn lại".
- Từ 10/2026 `admin/kick` (học sinh) **xóa** mọi dữ liệu học tập, không khôi phục được; đổi email (`migrateEmail`, chưa làm) phải chuyển cả `errors`.
- Chưa gửi email nhắc lúc 20:00: ô này đã bỏ khỏi Inventory (CHANGELOG 120); trường `notify` trong profile vẫn giữ. Gửi thật xem BACKLOG B4.
- Collection `roster` đọc được bởi mọi người đã đăng nhập. Ai biết tên và lớp có thể nhận tên của học sinh khác trước.
- Học sinh hiện không có nút mở file Materials (do mục 7.6).
- Reading: tô màu lưu trên **từng máy** (localStorage), không theo tài khoản giữa các máy (cần collection mới + rules, chưa được duyệt). Bài Reading hỏng đã lưu chỉ sửa tay qua Admin › Reading check / Create › Review.
- Homework Assistant: bài làm lấy theo `attempts.cls` (học sinh đổi lớp thì bài ghi lớp cũ không được tính); link ảnh `/api/image/<id>` là link khó đoán, bỏ quyền không thu hồi được link đã thấy; trợ lý (như mọi người đăng nhập) đọc được `roster`/`assignments`/`classes`/`profiles` qua Firestore (giới hạn cũ).

---


## Giao bài (157)
- `/api/hwa/data` trả thêm `library` (danh mục bài). Mỗi bài giao trả `extNext` (`MDHW.extNext`): số thứ tự tiếp theo cho external task mới, để không nhận ảnh của task đã xóa.
- Dictation (`dictation-server.js` 117, 162): `op` unpublish/delete nhận `dry:true` = xem trước, không ghi; trả `{live:[{id,cls,name,due}]}`, delete có thêm `liveHw`.
- 409 `in_use`: Dictation approve/publish bản practice khi bài homework đó còn được giao. 409 khi `hwaAsg` gửi cùng id cho lớp khác.
- Bài giao có `by:'assistant'` khi do Homework Assistant giao.

## Bổ sung (scout 12/2026)

**Collection chỉ server (không có rule = client bị chặn)**: `audit`, `hwnotes`, `extitems`, `dlLessons`, `dlVersions`, `dlSits`, `dlSubs`, `dlRaw`. Có rule (firestore.rules ~80–223): attempts, hwdone, passes, passq, cards, redeems, profiles, wins, codes, errors, names, roster, exercises, assignments, classes, config.

**Biến môi trường Cloudflare** — Secret: `FIREBASE_PRIVATE_KEY`, `FIREBASE_CLIENT_EMAIL`, `GEMINI_KEY`, `GEMINI_PROXY_SECRET`, `ADMIN_PASSWORD`. Text: `FIREBASE_PROJECT_ID`, `TEACHERS`, `ADMIN_EMAIL`, `GEMINI_MODELS`/`GEMINI_MODEL`, `GEMINI_PROXY_URL`, `AI_DAILY_LIMIT`, `MD_ENV`, `STAGING_AI`, `STAGING_R2`, `DL_RAW_RETENTION`; staging build: `STAGING_FIREBASE_API_KEY`, `STAGING_FIREBASE_APP_ID`. Binding: `MD_KV` (KV), `MD_AUDIO` (R2). Không còn dùng: `ADMIN_SETUP_KEY`.

**KV thêm**: `jn:` (thử mã tham gia/IP), `assist`, `iup:`/`iue:` (upload ảnh), `ail*:`/`ailk:`/`ailv:` (AI bài học/Reading), `spin:` (idempotency), `env:marker`, `aidq:<email>:<ngày>` (AI Dictation 30/ngày), `dlpe:`, `dlreap:last`, `ailu:<email>:<ngày>` (tra từ AI 30/ngày), `ailuw:<word>` (cache tra từ 30 ngày).

**Khóa đăng nhập (MD-5, 12/2026)**: `checkPassword(env,email,pw,ip)` dùng 3 bộ đếm KV: `rl:<email>:<ip>` (10 lần/15 phút), `rlip:<ip>` (50 lần/giờ, mọi email), `rlg:<email>` (100 lần/giờ, mọi mạng). Đúng mật khẩu chỉ xóa `rl:<email>:<ip>`. `clearLocks(env,email)` (admin reset/mở khóa/kick) xóa `rlg:`, `rl:<email>` cũ và mọi `rl:<email>:*` (dùng `MD_KV.list`).

**Rủi ro đã biết (không đổi nếu chưa duyệt)**: người cùng mạng (cùng Wi-Fi) vẫn khóa tạm được nhau; `/api/register` yêu cầu mã lớp nhưng không xác minh email: ai có mã lớp vẫn nhận được tên chưa đăng ký của bạn khác (BACKLOG C9); `/api/env` công khai project/branch/sha (không có bí mật).

**Dictation xóa mềm (12/2026)**: `dlLessons/<lid>.deleted=true` (+ `deletedTs`, `deletedBy`) = bài bị admin xóa; không xóa phiên bản hay bài làm học sinh. Khôi phục: xóa trường `deleted` (và Publish lại nếu cần).

**KV mới (12/2026, mục 122)**: `aiqt:<email>:<ngày>` (đếm số lần THỬ chữa Writing, cộng trước khi gọi Gemini, ngày theo giờ server; TTL 172800 s; trần 3× giới hạn ngày; lượt thành công vẫn ở `aiq:`), `aipqt:<email>:<ngày>` (AI bài luyện, trần 150/ngày; TTL 172800 s).

**Commit nguyên tử Dictation (12/2026)**: `fsCommitNew(env, first, rest)` tạo `first` chỉ khi chưa có, và ghi `rest` cùng lúc (một lượt Firestore REST). Bài nộp Dictation ghi `dlSubs` + `attempts` qua hàm này; lỗi ghi trả **503** và không lưu nửa vời (`dictation-server.test.js`).

**Mã 503 (12/2026)**: `fail(…, 503)` dùng cho cấu hình sai (`code:'env'`), staging chưa an toàn, bảng lớp không đọc được, và ghi Firestore lỗi. Các lỗi khác vẫn 4xx/5xx như trước.
