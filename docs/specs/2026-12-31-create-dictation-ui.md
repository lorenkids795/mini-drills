# Create, 5-stage Listening/Reading, Dictation và component bài: khung chung
Cây `mini-drills-create` (nhánh admin-create-ui). Sửa: `index.html` (CSS + render Create), `dictation/ui.js`. Không đổi route, dữ liệu, cách chấm. Token/màu sẵn có, ES5 trong `index.html`, `esc()`.
Căn cứ: ux "tiến độ nhiều bước", "lỗi cạnh ô", "sticky không che ô nhập"; taste "1 nút đặc, không thẻ lồng thẻ". Ảnh hiện trạng: `scratchpad/cr/{l,r,d,s}` + `s1–s6.png`.

## 0. Đang xấu ở đâu (đã xem ảnh)
1. Dictation: 1 thẻ khổng lồ, ô không nhãn, audio ở cuối, thứ tự ngược 5-stage; mỗi bài đã lưu 5–6 nút, nhiều nút đặc, 2 nút đỏ.
2. Chọn loại bài bị tách 2 tầng (tab kỹ năng trong thẻ slot + `.seg` bên dưới); Preview/Add nằm đầu trang, xa chỗ làm, lặp lại dưới kết quả; lúc trống hiện 2 nút mờ.
3. Mọi thẻ viền xanh `--accent` (`.alstep`), tiêu đề/nhãn mỗi nơi một kiểu: không có thứ bậc.
4. 390: "Test 4" rớt một mình, tên bài trong slot bị cắt; player học sinh thanh tua còn ~25px.
5. Popup Preview bị `.mbox{width:min(640px,100%);padding:18px}` (dòng 744) đè `.cpPvBox` (550): 1280 chỉ 640px, 390 không kín màn.
Thêm: Reading có 2 nút đặc cùng lúc (Generate again + Approve Medium), `select` không style.

## 1. Component chung (đã chốt với ui-designer-staff; Admin dùng y hệt, dev chỉ viết một bản CSS)
| Component | Markup | CSS chính |
|---|---|---|
| Đầu trang, mục | `.pagehd > h1` + `.meta`/nút phải; tiêu đề mục ngoài thẻ: `.sechead > h2` + tối đa 1 `.btn.pri` | đã có |
| Tab, lọc | tab cấp 1 `.subtabs`; trang con, bộ lọc, chọn trong trang `.seg` (`aria-pressed`); không dùng `.chip` làm nút | đã có; `.seg button{min-height:44px}` |
| Khối gấp | `details.xfold > summary` (mới) | `.xfold{border:1px solid var(--line);border-radius:var(--r-md);background:var(--surface)}` `.xfold>summary{min-height:44px;display:flex;align-items:center;gap:var(--sp-2);padding:0 var(--sp-4);font-weight:600;cursor:pointer}` `summary::before{content:"▸"}` `[open]>summary::before{content:"▾"}` `.xfold>:not(summary){margin:0 var(--sp-4) var(--sp-4)}` |
| Hàng nút trong thẻ | `div.actions.xacts` (mới): nút chính trước, nguy hiểm đẩy phải | `.xacts{margin-top:var(--sp-3);gap:var(--sp-2)}` `.xacts>.btn.bad{margin-left:auto}` |
| Thẻ mục | `section.xcard > div.cardhd > (span.stepno, h3, phụ)` | `.xcard` đã có; `.cardhd{display:flex;flex-wrap:wrap;align-items:center;gap:var(--sp-2) var(--sp-3);margin-bottom:var(--sp-3)}` `.cardhd h3{margin:0;font-size:var(--fs-md);flex:1}` |
| Số bước | `<span class="stepno" aria-hidden="true">` | `#v-create{counter-reset:cps}` `.stepno{counter-increment:cps;width:28px;height:28px;border-radius:var(--r-pill);background:var(--ink);color:var(--bg);display:grid;place-items:center;font:600 var(--fs-sm) var(--mono)}` `.stepno::before{content:counter(cps)}` (thẻ `hidden` không đếm) |
| Form | `.fgrid > label.field(.wide)` | `display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--sp-3) var(--sp-4)`; ≤640 1 cột; `.wide{grid-column:1/-1}`; `textarea` trong `.field` rộng 100%, viền `--line-2` |
| Chọn loại | `.typepick > button.typet[aria-pressed]` | 4 cột (≤640: 2), `gap:var(--sp-3)`; ô: viền `--line`, `--r-md`, padding `--sp-3`, ≥64px, icon 32px nền `--sk-*`; chọn: viền 2px `--sk-*`, nền `color-mix(var(--sk-*) var(--tn-1),var(--surface))` + `✓` |
| Ô file/audio | `.filebox(.has)` bọc `recorderHTML` | viền 1px dashed `--line-2`, `--r-md`, padding `--sp-4`; `.has` liền; `.rec` bên trong bỏ viền, margin 0 |
| Danh sách, bảng | `ul.rowlist > li > div(tên, .pill, .meta), div.acts` (menu ⋮ = `.admenu` sẵn có); bảng thành thẻ ở 390 = `.tcards` (đã có) | `li{display:flex;flex-wrap:wrap;gap:var(--sp-2) var(--sp-4);padding:var(--sp-3) 0;border-top:1px solid var(--line)}` `.acts{margin-left:auto}` |
| Trạng thái | `stateHTML`, `skHTML`, `.okmsg`, `.cpwarn`, `.cperr`, `.pill` | đã có |
| Thanh hành động | `div.dockbar > p.saved, button…` | `position:sticky;bottom:0;z-index:4;display:flex;flex-wrap:wrap;gap:var(--sp-2) var(--sp-3);align-items:center;background:var(--surface);border:1px solid var(--line);border-radius:var(--r-md) var(--r-md) 0 0;padding:var(--sp-3) var(--sp-4) calc(var(--sp-3) + env(safe-area-inset-bottom))`; `p{margin:0 auto 0 0}`; `.btn{min-height:44px}`; `.btn.pri:disabled` vẽ như nút viền thường; ≤640 nút `flex:1 1 100%`; `:has(textarea:focus,input[type=text]:focus) .dockbar{position:static}` |

## 2. Khung Create (mọi loại)
```
h1 Create
┌① What are you making? ─ [Listening lesson][Dictation][Reading lesson][Writing task]
┌② Where does it go? (#cpSlotH) ─ [Cam 14 ▾] [Test 1][2][3][4]
│   [Part 1 · Taken      ][Part 2 · Empty  ][Part 3 …][Part 4 …]   + #cpWarn
┌③ Audio (chỉ Listening, Dictation)
┌④ Nội dung: Transcript / Script / Passage / Task JSON + nút tạo/kiểm
   kết quả: #cpRes (lỗi) · #rdRvBox (Reading)
═ dockbar: "Pick a slot" / "Ready to add → Cam 14 · Test 1 · Part 2"     [Preview] [Add to Part 2]
390: mọi thẻ 1 cột; ô loại 2×2; test chips lưới 4 cột đều; slot 1 cột; dockbar nút xếp dọc.
```
- Ô loại: `renderCpPrompt` vẽ 4 ô vào `#cpSkills`, giữ `data-act="cp-skill" data-v` (Listening/Dictation thêm `data-lt="l5|dl"`, handler gọi thêm `cpLType`); bỏ `.seg` trong `#cpTypeBox`. Dictation chỉ khi `ltypeOK()`. Phụ đề: `5 stages` · `Write what you hear` · `4 steps, 3 levels` · `Writing (JSON)`. Chuyển `#cpSkills` ra thẻ ① riêng.
- Thẻ ②: `.cpslot`, `.alstep` → `.xcard` (bỏ viền accent). `.cptests{display:grid;grid-template-columns:repeat(4,1fr)}`. `.cpsb`: tên 2 dòng (`-webkit-line-clamp:2`, bỏ `nowrap`), `Taken`/`Empty` là chữ; `.on` viền 2px `--accent`, nền `color-mix(var(--accent) var(--tn-1),var(--surface))` (bỏ nền vàng, áp cho `.cptp.on`). ≤640 `.cpsl` 1 cột.
- Dock: chuyển `#cpAddTop` xuống cuối `#v-create`, class `dockbar`; `renderAddTop` vẽ `cpAddBarHTML` vào đó (giữ tên hàm, `#cpAddBar`, `data-act="add-ex"`, `cp-pv-open`). Chữ trạng thái = `o.label`. `cpResHTML` chỉ còn lỗi/cảnh báo, **không** vẽ thanh Add thứ hai. Chưa có bài: chỉ hiện chữ trạng thái (bỏ nút Preview mờ).
- Sau khi thêm: dock đổi thành `.okmsg` + `Make another` + `Assign it` (pri), như cũ.
- **Một nút đặc**: chưa tạo bài → nút Generate/Check là `.pri`; đã có bài → Generate thành `.btn` ("Generate again"), dock Add là `.pri`; Reading chờ duyệt → `Approve Medium` là `.pri`, Add disabled.
- Popup Preview: `.mbox.cpPvBox{width:min(1100px,94vw);max-height:min(88vh,900px);padding:0}`; ≤640 `.mbox.cpPvBox{width:100vw;height:100dvh;max-height:none;border:0;border-radius:0}`. Footer = trạng thái + Add.
- Đổi loại: nội dung mới hiện dần 170ms sẵn có; không thêm hiệu ứng khác; reduced motion tắt.

### Nội dung thẻ ④
- 5-stage: `.fgrid`: `Title (optional)` wide · `Transcript` wide, `cardhd` bên phải `Transcribe from audio (AI)` (`.btn.sm`) · `details` đáp án · `Generate 5-stage lesson` + `#alMsg`. `alShow` giữ.
- Reading: `Passage` (đếm từ dưới ô) · `Title (optional)` · `Generate reading lesson` · `Advanced (JSON)` giữ. Bỏ chữ "1. 2. 3." (đã có số bước). `#rdRvBox` là `.xcard`; hàng bước dùng `.stepbar > span.stepbtn` (không trông như nút); `select` dùng style `.field select`.
- Writing: `cardhd`: `Task (JSON)` + `Fill in an example` (`.btn.sm`, `ws-ex`, bỏ `details`) · textarea · `Check and preview`.
- Trạng thái: trống = placeholder + dock "Generate a lesson first"; đang chạy = nút `Generating…` disabled + `.saved aria-live`; lỗi = `.cperr` ngay dưới thẻ ④, nút `Try again`.

## 3. Dictation giống 5-stage
| Bước | 5-stage | Dictation hiện nay | Làm mới | Khác biệt bắt buộc |
|---|---|---|---|---|
| Loại, vị trí | ①② | Add nằm trong từng thẻ bài | ①② + dock | không thay được ô đã có bài |
| Audio | thẻ ③ Record / Upload | chỉ chọn file, ở cuối | **cùng thẻ ③** (`recorderHTML`, rid `dl_aud`) | đổi audio thì bỏ tick "checked" |
| Tên, nội dung | field có nhãn | chỉ placeholder | field `Title`, `Script` + đếm từ + Transcribe (B) | tên bắt buộc; script là đáp án nên không có Generate; 2 ô tick |
| Kiểm lỗi | `.cperr` | chữ rải rác | cùng `.cperr` / lỗi cạnh ô | |
| Xem trước | popup Preview | popup riêng | giữ cách chạy riêng, **khung, nút, vị trí** như `.cpPv` | có `Try an answer` |
| Thêm | dock `Preview` + `Add to Part N` | Save → Approve → Publish, 3 chỗ | **một nút `Add to library`** ở dock | chạy 3 bước bên trong |
| Thêm xong | `Assign it` / `Make another` | toast "Done." | cùng khối | `Assign it` chỉ khi duyệt homework (`pkLock`) |
| Bài đã có | ở Library | lưới thẻ chen giữa | `Saved dictations (n)` cuối trang, dưới dock | giữ đủ sửa/gỡ/xóa |

### Dock và chuỗi một nút
- Dock: `Save draft` (= `save` cũ; đang sửa: `Save new version`) · `Preview` · `Add to library` (pri). Bật khi đủ: ô trống, tên, audio đã tải lên, script ≥ 5 từ, tick `I may use…`, không còn lỗi. Chưa đủ: dòng trạng thái nói thiếu gì (đầu tiên còn thiếu).
- Dòng trạng thái nói rõ chế độ trước khi bấm: `→ Cam 14 · Test 1 · Part 2 · homework` hoặc `· practice only (tick "Script checked" to allow homework)`. **Không tự tick** thay giáo viên.
- Một hộp giữ (`o.ask`): `Add “<title>” as <mode> to <slot>?` Sau đó `save` → `approve(n, mode)` → `publish` (route cũ, không đổi server). `homework` chỉ khi đã tick checked và `save` trả `audited`. Tiến trình `aria-live`: `Saving 1/3`, `Approving 2/3`, `Adding 3/3`; nút disabled.
- Kiểm trước khi chạy: ô còn trống; bài đang sửa thuộc homework còn hạn mà bản mới là practice → `unpublish dry:true`, có `live[]` thì báo lỗi ngay (tránh 409 `in_use` ở bước cuối).
- Hỏng giữa chừng: giữ mọi ô đã nhập; `.cperr`: `Step 2 of 3 (approve) failed: <msg>. The lesson is saved as a draft.`; nút thành `Try again`, làm tiếp từ bước hỏng. Nhớ `{lid,n,step,sig}` (sig = title, script, audio, checked); **chỉ `save` lại khi sig đổi** (save không lặp an toàn). Approve/publish lặp được. Hủy hộp mật khẩu admin giữa chừng = dừng, `Try again` làm tiếp. `approve` 409 = có bản mới hơn: báo và bảo mở lại bài.
- Mất phản hồi khi `save` bài mới: `Try again` gọi `list` trước; khớp = cùng title + `ts` sau lúc bấm (trừ hao lệch giờ) + `get` thấy cùng audio và script (không so ô). 1 bản khớp → approve với `lid/n` đó; 0 → save lại; >1 → báo `Open the right draft below`; `list` lỗi → **không** save lại.
- Xong: `.okmsg` + `Make another` (`newLesson`) + `Assign it` (`asg-from`, `data-ex="c_"+exId` từ `publish`, qua callback `o.onPublished`).

### Audio, cảnh báo, giao diện
- `renderAudBox` hiện cả khi `dl`, rid `dl_aud`, không dùng `CP.aud`/`md-craud`; truyền cho `mountAuthor` `getAudio()`, `setAudio(url)` (khi Edit), `onAudio(fn)`; bỏ `file`/`audBtn` trong `ui.js`.
- File phải phát được: trong `recFile` thêm `au.onerror` → `This file cannot be played. Choose another one.` (hiện ở `.recerr` cạnh ô, bỏ file; dùng chung cho 5-stage). Kiểm loại và 8 MB giữ. Mới ghi/chọn mà chưa bấm `Use this recording` → trạng thái dock nói đúng việc đó.
- `cpWarnHTML` khi `dl`: không còn "Adding will replace it"; chữ `Part 2 already has “<bài>”. Dictation cannot replace it: choose another part or remove it first.`; cảnh báo trùng tên lấy tên Dictation.
- `ui.js` dựng bằng class của app (`xcard cardhd stepno fgrid field rowlist dockbar cperr okmsg`), xóa CSS `dl-form/dl-actions/dl-card*` không dùng; `#dlBox` không viền; `#cpAddTop` trống khi `dl`. Bỏ `How it works`; `Fill in a sample` thành `.linkish` ở thẻ Script.
- Danh sách: tên · pill `In Library` / `In Library vN · newer draft` / `Draft` + `Checked against audio` · meta 1 dòng · một `.btn.sm` bước kế, `Edit`, `details "More"` (mọi nút cũ: approve homework/practice, `Add to Library`, `Remove from Library`, `Delete`). Không `.pri`; giữ luật `canPub/pubOld/prac/hw` và hộp giữ. Trống `stateHTML('No dictations yet',…)`; tải `skHTML`; lỗi tải `.state` + `Try again`.

## 3b. Dictation phía học sinh (**ưu tiên cao**: chủ dự án tưởng bài hỏng vì không thấy ô trả lời)
`renderDictation`, `dlDraw`, `dlResultHTML`, `dlSubmit`. Quy tắc nộp một lần giữ nguyên.
**Màn đã nộp**
- Dòng đầu `.okmsg`: `✓ Submitted on 31 Dec. You can submit only once. This is your result.` (ngày = `dlSubOf(ex).ts`, không có thì bỏ "on …"); bỏ câu cuối trang, thêm "Your teacher can see it." vào đây.
- **Luôn** có chữ học sinh đã viết (`R.text`): điểm thường thì là bản đã đánh dấu như nay; khi `low` (rỗng, quá khác, < 10%) thêm `<h3>Your text</h3><div class="essay">` (rỗng ghi `You did not write anything.`). Hết hạn lưu: giữ câu cũ.
- `Practise again` (`data-act="dl-practise"`, `.btn`; nút chính vẫn là `hwNextHTML`): chỉ hiện khi có script **và** audio. Mở lại ô viết, băng `.cpwarn`: `Practice only. Your mark stays the same.`; `Check` (`dl-pcheck`) chấm **trên máy** bằng `compareScript` (thêm vào `window.MD_DL` trong `bridge.js`); kết quả có `Write again` (`dl-again`) và `Back to my result` (`dl-back`). Không gọi server, không lưu, không XP/Error Notebook.
**Màn chưa nộp**
- Ô viết là tâm điểm, thấy ngay không cần cuộn ở 1280×800 và 390×844: trình phát gọn (hàng 1: play, ±3 s, thanh tua, giờ; hàng 2 nhỏ: tốc độ, lặp), phím tắt trong `details`; hướng dẫn 1 dòng; `#dlText{min-height:min(40vh,320px);scroll-margin-top:140px}`.
- Trình phát dính trên khi đang viết (luật `:has(#dlText:focus)` sẵn có), không che ô/con trỏ; `.dlact` thành `.dockbar`: số từ trái, `Check and submit` phải.
- Hộp nộp: `You wrote 3 of about 40 words. You can submit only once.`; dưới một nửa thêm `That is very few: missing words score 0.` và `danger:true`; nút `Submit` / `Keep writing`.

## 4. Component học sinh (không đổi luồng)
- Audio `.abar` và `.dl-player` một dáng: khung `--r-lg`, viền `--line`, padding `--sp-3`; Play tròn 52px nền `var(--ex,var(--accent))` chữ `--surface`; nút ±, tốc độ ≥44px; thời gian mono. ≤640: `.abar .arow{flex-wrap:wrap}` `.abar input[type=range]{order:-1;flex:1 1 100%}`. Giữ `.noseek`.
- Dictation: mục 3b.
- Reading ≤640: `#rmDock` hàng số câu cuộn ngang, `Check answers` rộng 100%.
- MCQ, gap, step bar, đầu bài: giữ (đã làm đợt 5).

## 5. Chia đợt (tuần tự; mỗi đợt `node tests/check.js`, tăng `APP_VERSION` + `?v=` của `ui.js` trong `bridge.js`)
| Đợt | Việc | Tiêu chí kiểm được (ảnh 390 + 1280, sáng/tối) |
|---|---|---|
| C0 (làm trước) | mục 3b | ảnh/test: đầu màn kết quả có `Submitted`, luôn thấy chữ đã viết; `Practise again` không gọi server (test đếm request); màn chưa nộp thấy ô viết không cuộn; hộp nộp có số từ |
| C1 | mục 1 (CSS), khung mục 2, popup | 4 ô loại; chỉ 1 thanh Add, nằm đáy; popup 1280 rộng ≥1100px, 390 kín màn; 4 test cùng một hàng; không cuộn ngang |
| C2 | thẻ ④ của 3 loại, review Reading | mỗi trạng thái đúng 1 nút đặc (đếm `.pri:not(:disabled)` ≤1); mọi ô có nhãn; không còn viền accent ở thẻ |
| C3 | Dictation mục 3 | thứ tự thẻ ③④ + dock trùng 5-stage; chụp 2 loại đặt cạnh nhau; một nút thêm → `Assign it`; giả lỗi từng bước rồi `Try again` không tạo bài trùng; sửa/xóa/gỡ còn đủ; đổi audio bỏ tick |
| C4 | mục 4 | thanh tua 390 rộng ≥250px; mọi nút player ≥44px |
Test phải rà: `redesign-6b` (`cpRes`, `cpAddTop`, `cp-skill`), `assign-flow`, `data-cleanup` (`cpAddBarHTML`, `cpPvFt`), `reading-gen`, `reading-review`, `reading-workspace` (`.abar`), `ui-student` (player dính, `?v`), `dictation-decisions` (dò chữ `ui.js`), `font-size`. `assign-flow` đang khóa chuỗi `Add to Library` (hàng bài), `Try an answer`, `hold: live.length ? 2000`, `checked.checked = false; /*` (2 lần): giữ hoặc sửa test cùng lúc; cuối đợt `--all`. Chụp: `node tests/shots.js --extra scratchpad/cr/parts.js` với `PART=l|r|d|s` chạy song song (~30 giây); Dictation demo phải tự `mountAuthor` với API giả như script đó.

## 6. Đã chốt và còn hỏi
- Đã chốt (lead): Dictation một nút `Add to library` chạy Save → Approve → Publish; không đổi server.
- **B.** Thêm "Transcribe from audio (AI)" cho Dictation (dùng route `ai/transcribe` sẵn có, tốn lượt AI)? Đề xuất: **có**; không thì bỏ nút ở riêng Dictation.
