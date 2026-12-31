# Create, 5-stage Listening/Reading, Dictation và component bài: khung chung
Cây `mini-drills-create` (nhánh admin-create-ui). Sửa: `index.html` (CSS + render Create), `dictation/ui.js`. Không đổi route, dữ liệu, cách chấm. Token/màu sẵn có, ES5 trong `index.html`, `esc()`.
Căn cứ: ux "tiến độ nhiều bước", "lỗi cạnh ô", "sticky không che ô nhập"; taste "1 nút đặc, không thẻ lồng thẻ". Ảnh hiện trạng: `scratchpad/cr/{l,r,d,s}` + `s1–s6.png`; bản dựng thử đã soát: `cr/mock/mock-{390,1280}-{light,dark}.png`, CSS mẫu `cr/mock/proposed.css`.

## 0. Đang xấu ở đâu (đã xem ảnh)
1. Dictation: 1 thẻ khổng lồ, ô không nhãn, audio ở cuối, thứ tự ngược 5-stage; mỗi bài đã lưu 5–6 nút, nhiều nút đặc, 2 nút đỏ.
2. Chọn loại bài bị tách 2 tầng (tab kỹ năng trong thẻ slot + `.seg` bên dưới); Preview/Add nằm đầu trang, xa chỗ làm, lặp lại dưới kết quả; lúc trống hiện 2 nút mờ.
3. Mọi thẻ viền xanh `--accent` (`.alstep`), tiêu đề/nhãn mỗi nơi một kiểu: không có thứ bậc.
4. 390: "Test 4" rớt một mình, tên bài trong slot bị cắt; player học sinh thanh tua còn ~25px.
5. Popup Preview bị `.mbox{width:min(640px,100%);padding:18px}` (dòng 744) đè `.cpPvBox` (550): 1280 chỉ 640px, 390 không kín màn.
Thêm: Reading có 2 nút đặc cùng lúc (Generate again + Approve Medium), `select` không style.

## 1. Component chung (**ĐÃ CHỐT, không đổi tên class nữa**; Admin dùng y hệt, dev chỉ viết một bản CSS)
| Component | Markup | CSS chính |
|---|---|---|
| Đầu trang, mục | `.pagehd > h1` + `.meta`/nút phải; tiêu đề mục ngoài thẻ: `.sechead > h2` + tối đa 1 `.btn.pri` | đã có |
| Tab, lọc | tab cấp 1 `.subtabs`; trang con, bộ lọc, chọn trong trang `.seg` (`aria-pressed`); không dùng `.chip` làm nút | đã có; `.seg button{min-height:44px}` |
| Khối gấp (chữ dài, công cụ ít dùng) | `details.xfold > summary` (mới) | `.xfold>summary{min-height:44px;display:flex;align-items:center;gap:var(--sp-2);font-weight:600;cursor:pointer}` `.xfold>summary::before{content:"▸"}` `.xfold[open]>summary::before{content:"▾"}` `.xfold[open]>summary{margin-bottom:var(--sp-2)}` `.xcard>.xfold{border-top:1px solid var(--line)}`; **không viền, nền riêng**; đứng ngoài thẻ thì bọc trong một `.xcard` |
| Hàng nút trong thẻ | `div.actions.xacts` (mới): nút chính trước, nguy hiểm đẩy phải | `.xacts{margin-top:var(--sp-3);gap:var(--sp-2)}` `.xacts>.btn.bad{margin-left:auto}` |
| Thẻ mục | `section.xcard > div.cardhd > (span.stepno, h3, phụ)` | `.xcard` đã có; `.cardhd{display:flex;flex-wrap:wrap;align-items:center;gap:var(--sp-2) var(--sp-3);margin-bottom:var(--sp-3)}` `.cardhd h3{margin:0;font-size:var(--fs-md);flex:1}` |
| Số bước | `<span class="stepno" aria-hidden="true">` | `#v-create{counter-reset:cps}` `.stepno{counter-increment:cps;width:28px;height:28px;border-radius:var(--r-pill);background:var(--ink);color:var(--bg);display:grid;place-items:center;font:600 var(--fs-sm) var(--mono)}` `.stepno::before{content:counter(cps)}` (thẻ `hidden` không đếm) |
| Form | `.fgrid > label.field(.wide)` | `display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--sp-3) var(--sp-4)`; ≤640 1 cột; `.wide{grid-column:1/-1}`; `textarea` trong `.field` rộng 100%, viền `--line-2` |
| Chọn loại | `.typepick > button.typet[aria-pressed]` | 4 cột (≤640: 2), `gap:var(--sp-3)`; ô: viền `--line`, `--r-md`, padding `--sp-3`, ≥64px, icon 32px nền `--sk-*`; chọn: viền 2px `--sk-*`, nền `color-mix(var(--sk-*) var(--tn-1),var(--surface))` + `✓` |
| Ô file/audio | `.filebox(.has)` bọc `recorderHTML` | viền 1px dashed `--line-2`, `--r-md`, padding `--sp-4`; `.has` liền; `.rec` bên trong bỏ viền, margin 0 |
| Danh sách, bảng | `ul.rowlist > li > div(tên, .pill, .meta), div.acts` (menu ⋮ = `.admenu` sẵn có); bảng thành thẻ ở 390 = `.tcards` (đã có) | `li{display:flex;flex-wrap:wrap;gap:var(--sp-2) var(--sp-4);padding:var(--sp-3) 0;border-top:1px solid var(--line)}` `.acts{margin-left:auto}` |
| Trạng thái | `stateHTML`, `skHTML`, `.okmsg`, `.cpwarn`, `.cperr`, `.pill` | đã có |
| Thanh hành động | `div.dockbar > p.saved, button…` | `position:sticky;bottom:0;z-index:4;display:flex;flex-wrap:wrap;gap:var(--sp-2) var(--sp-3);align-items:center;background:var(--surface);border:1px solid var(--line);border-radius:var(--r-md) var(--r-md) 0 0;padding:var(--sp-3) var(--sp-4) calc(var(--sp-3) + env(safe-area-inset-bottom))`; `p{margin:0 auto 0 0}`; `.btn{min-height:44px}`; `.btn.pri:disabled` vẽ như nút viền thường; ≤640 đúng **một dòng chữ + một hàng nút**: `p{flex:1 1 100%;margin:0;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}` `.btn{flex:1 1 0;min-width:0}` `.btn.pri{flex-grow:1.4}` (thay `flex:1 1 100%` của C0); `:has(textarea:focus,input[type=text]:focus) .dockbar{position:static}` |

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
390: mọi thẻ 1 cột; ô loại 2×2; test chips lưới 4 cột đều; slot 2×2; dock: một dòng chữ (cắt `…`) + một hàng `Preview` · `Add`.
```
- Ô loại: `renderCpPrompt` vẽ 4 ô vào `#cpSkills`, giữ `data-act="cp-skill" data-v` (Listening/Dictation thêm `data-lt="l5|dl"`, handler gọi thêm `cpLType`); bỏ `.seg` trong `#cpTypeBox`. Dictation chỉ khi `ltypeOK()`. Phụ đề: `5 stages` · `Write what you hear` · `4 steps, 3 levels` · `Task 1 or Task 2 question`. Chuyển `#cpSkills` ra thẻ ① riêng.
- Thẻ ②: `.cpslot`, `.alstep` → `.xcard` (bỏ viền accent). `.cptests{display:grid;grid-template-columns:repeat(4,1fr)}`. `.cpsb`: tên 2 dòng (`-webkit-line-clamp:2`, bỏ `nowrap`), `Taken`/`Empty` là chữ; `.on` viền 2px `--accent`, nền `color-mix(var(--accent) var(--tn-1),var(--surface))` (bỏ nền vàng, áp cho `.cptp.on`). `.cpsl` 4 cột, ≤640 2 cột.
- **Thứ tự CSS**: sửa tại chỗ luật cũ (`#v-create` có `max-width:1120px` → `760px`; `.cptp.on`, `.cpsb*`, `.cpsl`); luật mới đặt **phía trên** sẽ bị luật cũ đè (đã gặp khi dựng thử).
- Ô loại đánh dấu màu bằng `data-sk="l|r|w"`, **không** dùng class một chữ (`.w` đã có trong app, làm vỡ ô Writing). Dấu `✓` đặt `position:absolute` góc trên phải (đặt sau tên thì rớt dòng ở 390).
- Nhãn `Transcript`/`Script` cạnh nút Transcribe cùng cỡ nhãn field: `.fhd .lbl{font-size:var(--fs-sm);margin:0}`.
- Dock: chuyển `#cpAddTop` xuống cuối `#v-create`, class `dockbar`; `renderAddTop` vẽ `cpAddBarHTML` vào đó (giữ tên hàm, `#cpAddBar`, `data-act="add-ex"`, `cp-pv-open`). Chữ trạng thái = `o.label`. `cpResHTML` chỉ còn lỗi/cảnh báo, **không** vẽ thanh Add thứ hai. **Chưa có bài: dock chỉ có dòng chữ, không vẽ nút nào** (không nút mờ, cả `Preview` lẫn `Add`).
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
| Tên, nội dung | field có nhãn | chỉ placeholder | field `Title`, `Script` + đếm từ + Transcribe | tên bắt buộc; script là đáp án nên không có Generate; 2 ô tick |
| Kiểm lỗi | `.cperr` | chữ rải rác | cùng `.cperr` / lỗi cạnh ô | |
| Xem trước | popup Preview | popup riêng | giữ cách chạy riêng, **khung, nút, vị trí** như `.cpPv` | có `Try an answer` |
| Thêm | dock `Preview` + `Add to Part N`, bấm thường | Save → Approve → Publish, 3 chỗ | **một nút `Add to Part N`** ở dock, bấm thường (2 ô tick là xác nhận) | chạy 3 bước bên trong |
| Thêm xong | `Assign it` / `Make another` | toast "Done." | cùng khối | bài practice không có `Assign it` |
| Bài đã có | ở Library | lưới thẻ chen giữa | `Saved dictations (n)` cuối trang, dưới dock | giữ đủ sửa/gỡ/xóa |

### Dock và chuỗi một nút
- Dock: `Save draft` (= `save` cũ; đang sửa: `Save new version`) · `Preview` · `Add to Part N` (pri). **≤640: dock chỉ `Preview` + `Add`; `Save draft` nằm cuối thẻ ④** (`.btn` rộng 100%, cùng handler, ẩn ở >640). "Có bài" = đã có audio và script ≥ 5 từ; trước đó dock chỉ có dòng chữ. Có bài nhưng chưa chọn ô: `Add` disabled + `Pick a slot`, như 5-stage. Đang sửa bài đã ở ô: ô do chính bài đó giữ tính là trống, nhãn `Update Part N`. Bật khi đủ: ô, tên, audio đã tải lên và phát được, script ≥ 5 từ, tick `I may use…`, không còn lỗi kiểm. Chưa đủ: dòng trạng thái nói thứ đầu tiên còn thiếu.
- Trước khi bấm, dòng trạng thái nói rõ chế độ, đặt chế độ **trước** để không bị cắt: `Homework → Cam 14 · Test 1 · Part 2` hoặc `Practice only → …` (nhãn ô tick đã nói `needed for homework`, không lặp ở dock). Không tự tick.
- **Bấm là chạy, không hộp giữ**: `save` → `approve(n, mode)` → `publish` (route cũ, không đổi server). `homework` chỉ khi đã tick checked và `save` trả `audited`. Tiến trình `aria-live`: `Saving 1/3` · `Approving 2/3` · `Adding 3/3`, mọi nút dock disabled. Gỡ, xóa vẫn là nút giữ.
- Kiểm trước khi chạy: bài đang sửa thuộc homework còn hạn mà bản mới là practice → `unpublish dry:true`, có `live[]` thì báo lỗi ngay (tránh 409 `in_use` ở bước cuối).
- Hỏng giữa chừng: giữ mọi ô; `.cperr`: `Step 2 of 3 (approve) failed: <msg>. The lesson is saved as a draft.`; nút chính thành `Try again`, làm tiếp từ bước hỏng. Nhớ `{lid,n,step,sig}` (sig = title, script, audio, checked); chỉ `save` lại khi sig đổi (save không lặp an toàn). Hủy hộp mật khẩu admin = dừng, `Try again` làm tiếp. `approve` 409 = có bản mới hơn: bảo mở lại bài.
- Mất phản hồi khi `save` bài mới: `Try again` gọi `list` trước; khớp = cùng title + `ts` sau lúc bấm (trừ hao lệch giờ) + `get` thấy cùng audio và script (không so ô). 1 bản → approve với `lid/n` đó; 0 → save lại; >1 → `Open the right draft below`; `list` lỗi → **không** save lại.
- Xong, homework: `.okmsg` `Added to <slot>.` + `Make another` (`newLesson`) + `Assign it` (pri, `asg-from`, `data-ex="c_"+exId` từ `publish`, qua `o.onPublished`).
- Xong, practice only: `.okmsg` `Added to <slot> as practice only.` + dòng `Students cannot get it as homework. To assign it: Edit, tick “Script checked against the audio”, then add it again.` + chỉ `Make another` (pri). **Không** có `Assign it`.
- **Transcribe (đã chốt: có)**: cùng nút `Transcribe from audio (AI)`, cùng route `ai/transcribe {audioId}` và cách báo chờ/lỗi như 5-stage (`al-trn`); bật khi audio đã tải lên. Chữ AI đổ vào `Script` thì bỏ tick `checked` và không bao giờ tự tick; ô đã có chữ thì hỏi trước khi ghi đè như 5-stage.

### Audio, cảnh báo, giao diện
- `renderAudBox` hiện cả khi `dl`, rid `dl_aud`, không dùng `CP.aud`/`md-craud`; truyền cho `mountAuthor` `getAudio()`, `setAudio(url)` (khi Edit), `onAudio(fn)`; bỏ `file`/`audBtn` trong `ui.js`.
- File phải phát được: trong `recFile` thêm `au.onerror` → `This file cannot be played. Choose another one.` (hiện ở `.recerr` cạnh ô, bỏ file; dùng chung cho 5-stage). Kiểm loại và 8 MB giữ. Mới ghi/chọn mà chưa bấm `Use this recording` → trạng thái dock nói đúng việc đó.
- `cpWarnHTML` khi `dl`: không còn "Adding will replace it"; chữ `Part 2 already has “<bài>”. Dictation cannot replace it: choose another part or remove it first.`; cảnh báo trùng tên lấy tên Dictation.
- `ui.js` dựng bằng class của app (`xcard cardhd stepno fgrid field rowlist dockbar cperr okmsg`), xóa CSS `dl-form/dl-actions/dl-card*` không dùng; `#dlBox` không viền; `#cpAddTop` trống khi `dl`. Bỏ `How it works`; `Fill in a sample` thành `.linkish` ở thẻ Script.
- Danh sách: tên · pill `In Library` / `In Library vN · newer draft` / `Draft` + `Checked against audio` · meta 1 dòng · một `.btn.sm` bước kế, `Edit`, `details "More"` (mọi nút cũ: approve homework/practice, `Add to Library`, `Remove from Library`, `Delete`). Không `.pri`; giữ luật `canPub/pubOld/prac/hw` và hộp giữ. Trống `stateHTML('No dictations yet',…)`; tải `skHTML`; lỗi tải `.state` + `Try again`.

## 3b. Dictation phía học sinh (**ưu tiên cao**: chủ dự án tưởng bài hỏng vì không thấy ô trả lời)
`renderDictation`, `dlDraw`, `dlResultHTML`, `dlSubmit`. Quy tắc nộp một lần giữ nguyên. Đầu bài dùng `exHeadHTML` như mọi bài.

**Chưa nộp** (tâm điểm: ô viết; CTA: `Check and submit`)
```
1280                                              390
Write all you hear, in order (about 40 words).    Write all you hear… (about 40 words).
┌ [−3][▶][+3] ━━━●────── 0:12 / 0:40 ┐            ┌ [−3] [▶] [+3]          ┐
└ Speed [1×]  Loop  ▸ Keyboard       ┘ (dính)     │ ━━●──────── 0:12/0:40  │
┌ Your text                          ┐            └ Speed [1×]  Loop       ┘
│ (min-height min(40vh,320px))       │            ┌ Your text (≥320px) ┐
└────────────────────────────────────┘            └────────────────────┘
═ 0 words                 [Check and submit]      ═ 0 words / [Check and submit]
```
- Ô viết thấy ngay, không cuộn, ở 1280×800 và 390×844. `#dlText{scroll-margin-top:140px}`; trình phát dính khi đang viết (`:has(#dlText:focus)`), không che con trỏ. Phím tắt trong `details`, ẩn ở `pointer:coarse`.
- Trạng thái: rỗng mà bấm → `Write what you hear first.` dưới ô · đang chấm `Checking… keep this page open` disabled · quá hạn: disabled + lý do · lỗi mạng: `.err` dưới ô, giữ chữ, bấm lại · nháp tự lưu trên máy.
- Hộp nộp: `You wrote 3 of about 40 words. You can submit only once.`; dưới một nửa thêm `That is very few: missing words score 0.` + `danger`; nút `Submit` / `Keep writing`.

**Kết quả** (tâm điểm: điểm; CTA: bài tiếp theo)
```
✓ Submitted on 31 Dec. You can submit only once. This is your result. Your teacher can see it.
[ 62%  Words right ] [ ✓ Passed · Pass mark 70% ] [ 25 / 40  Words in the recording ]   390: 2 ô + 1 ô rộng
Your text (đã đánh dấu đúng/sai; luôn có, kể cả điểm thấp)
[Next homework →] [Practise again]                                                        390: nút rộng 100%
```
- Điểm thấp (rỗng, quá khác, < 10%): banner lý do **và** `Your text` (rỗng: `You did not write anything.`). Chữ hết hạn lưu: câu cũ. Không có script hoặc audio: không có `Practise again`. Đang tải: `skHTML`.
- `.dlsum b{font:500 var(--fs-2xl)/1.2 var(--mono)}` (giống `.score b` của 5-stage); Passed/Not passed là `.pill.ok/.bad` như `resultStateHTML`.

**Luyện lại** (`data-act="dl-practise"`; CTA: `Check`)
```
! Practice only. Your mark stays the same.          (.cpwarn, luôn ở đầu)
[player]   [ô viết trống, nháp riêng]
═ 0 words          [Back to my result] [Check]
 → sau Check: .cpwarn · 3 ô số · chữ đã đánh dấu · [Write again (pri)] [Back to my result]
```
- Chấm **trên máy** bằng `compareScript` (`window.MD_DL` trong `bridge.js`); không gọi server, không lưu bài, không đổi điểm/XP/Error Notebook. Rỗng: cùng câu nhắc như trên. Vẽ lại màn (snapshot) không thoát luyện; rời bài thì thoát.

## 4. Component học sinh 5-stage Listening / Reading (soi ảnh `cr/vl`, `cr/vr`, `s7–s12.png`)
| Chỗ | Ảnh cho thấy | Quyết định (selector → giá trị) |
|---|---|---|
| Audio `.abar` 390 | thanh tua gần mất, đè lên giờ (ls3, ls4) | ≤640 `.abar .arow{flex-wrap:wrap;gap:var(--sp-2)}` `.abar #aRange{order:-1;flex:1 1 100%;min-height:28px}` `.abar .atime{margin-left:auto}` |
| Nút player | cao 36px | `.abar .abtn{min-height:44px;min-width:44px}`; dáng chung với `.dl-player`: khung `--r-lg`, viền `--line`, padding `--sp-3`, Play nền `var(--ex,var(--accent))` |
| Stage 4, 5 | audio đứng trước hướng dẫn, ngược stage 3 | thứ tự: hướng dẫn → audio → bài |
| Nhãn `AMBER:` bị chọn sai (ls2 tối) | chữ xanh đậm trên nền đỏ, không đọc được | `.lshw.wr,.lshw.on.wr{color:var(--bad)}` |
| Giải thích `.lsflash`, `.lsexp` (ls1, ls2, rm3) | cả khối tím nghiêng như link; từ gốc `--fs-xl` to hơn câu hỏi | `.lsflash,.lsexp{color:var(--ink);background:var(--bg);border-radius:var(--r-sm);padding:var(--sp-3) var(--sp-4);font-style:normal}` `.lsflash .lsfh{font-size:var(--fs-md)}` `.lsflash b,.lsflash small,.lsflash i{color:inherit}` `.lsflash .lsfl{color:var(--muted);font-size:var(--fs-sm)}` `.lsflash .lsfe{font-style:normal;color:var(--muted)}` |
| Ô kéo thả Reading (rm4) | `✗ 25 ✗`: hai dấu | xóa luật `.rmslot.ok::after,.rmblank.ok::after,…no::after` (markup đã viết ✓/✗) |
| Ô điền `.gap` trống bị sai (rm1) | chỉ nền đỏ + gạch đứt; ô đúng không có ✓ | `lsGap` và ô điền Reading: đúng thêm `<span class="fix">✓</span>`, sai `✗ → đáp án`; `aria-label` thêm `correct`/`wrong` |
| Lựa chọn | Listening 2 cột, Reading 3.1 một cột dài 1040px (ls1, rm3) | trong `@media (min-width:1280px)` thêm `.rm:not(.rmwide) .lsc .opts:not(.h)` vào luật 2 cột của `.ls` |
| Chân stage preview | Reading đặt `Try this stage again` sau nút chính (rm1) | `rmDraw`: thứ tự điểm · Review · Try again · **Next (pri, ngoài cùng phải)** |
| Khung kết quả `.result` (ls5) | tag lỗi viền đỏ trông như nút; hở giữa 2 nút | `.result .tag{border-color:var(--line);color:var(--ink);background:var(--bg)}` `.result .saved:empty{display:none}` |
| Đầu bài 390 | tên Listening chiếm 3 dòng, Reading nhỏ hơn | ≤640 `.ls .exhd h2{font-size:var(--fs-md)}` |
| Step bar 390 | cao 40px | ≤640 `.stepbtn{min-height:44px}` |
| Reading dock ≤640 | hàng số câu bị cắt | `.rmdock .rmpal{flex-wrap:nowrap;overflow-x:auto;flex:1 1 100%}` nút `Check answers` rộng 100% |
| MCQ đúng/sai | cùng một hộp ở cả hai, có ✓/✗ + màu + gạch (ls1, rm3) | **giữ** |
| Step bar (dạng) | cùng component, bước hiện tại có tên, bước xong `✓` | **giữ** (màu theo kỹ năng) |
| Word bank stage 4 Listening | chip nhỏ, chỉ để đọc | **giữ**: không bấm được thì không được trông như nút `.rmchip` |
| Tiêu đề `.lsh` | stage có 2 phần mới đánh số 2.1/2.2; còn lại step bar đã gọi tên | **giữ**, không thêm tiêu đề lặp |

## 5. Chia đợt (tuần tự; mỗi đợt `node tests/check.js`, tăng `APP_VERSION` + `?v=` của `ui.js` trong `bridge.js`)
| Đợt | Việc | Tiêu chí kiểm được (ảnh 390 + 1280, sáng/tối) |
|---|---|---|
| C0 (làm trước) | mục 3b | ảnh/test: đầu màn kết quả có `Submitted`, luôn thấy chữ đã viết; `Practise again` không gọi server (test đếm request); màn chưa nộp thấy ô viết không cuộn; hộp nộp có số từ |
| C1 | mục 1 (CSS), khung mục 2, popup | 4 ô loại; chỉ 1 thanh Add, nằm đáy; popup 1280 rộng ≥1100px, 390 kín màn; 4 test cùng một hàng; không cuộn ngang |
| C2 | thẻ ④ của 3 loại, review Reading | mỗi trạng thái đúng 1 nút đặc (đếm `.pri:not(:disabled)` ≤1); mọi ô có nhãn; không còn viền accent ở thẻ |
| C3 | Dictation mục 3 | thứ tự thẻ ③④ + dock trùng 5-stage; chụp 2 loại đặt cạnh nhau; một nút thêm (không hộp giữ) → `Assign it`, practice only thì không có; giả lỗi từng bước rồi `Try again` không tạo bài trùng; sửa/xóa/gỡ còn đủ; đổi audio bỏ tick |
| C4 | mục 4 | thanh tua 390 rộng ≥250px; nút player ≥44px; không còn `✗ 25 ✗`; `AMBER:` chọn sai đọc được ở tối; giải thích chữ thường màu `--ink`; chữ trong ô đúng/sai và nhãn `AMBER:` bị chọn sai tương phản ≥ 4.5:1 cả sáng lẫn tối (`--bad` trên `--bad-bg`: 4.96 sáng, 6.50 tối; hiện tại tối chỉ 1.14) |
Test phải rà: `redesign-6b` (`cpRes`, `cpAddTop`, `cp-skill`), `assign-flow`, `data-cleanup` (`cpAddBarHTML`, `cpPvFt`), `reading-gen`, `reading-review`, `reading-workspace` (`.abar`), `ui-student` (player dính, `?v`), `dictation-decisions` (dò chữ `ui.js`), `font-size`. `assign-flow` đang khóa chuỗi `Add to Library` (hàng bài), `Try an answer`, `hold: live.length ? 2000`, `checked.checked = false; /*` (2 lần): giữ hoặc sửa test cùng lúc; cuối đợt `--all`. Chụp: `node tests/shots.js --extra scratchpad/cr/parts.js` với `PART=l|r|d|s` chạy song song (~30 giây); Dictation demo phải tự `mountAuthor` với API giả như script đó.

## 6. Đã chốt (lead)
- Dictation một nút `Add to Part N`, bấm thường, chạy Save → Approve → Publish; không đổi server; gỡ/xóa giữ nút.
- Có `Transcribe from audio (AI)` cho Dictation; chữ AI không tự tick "checked".
- Bài practice only: sau khi thêm không có `Assign it`, nói rõ cần tick đã soát để giao.
