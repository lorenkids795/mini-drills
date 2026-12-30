# Đợt 5: màn làm bài (frontend-dev). Chỉ sửa `index.html` (CSS trong `<style>`) và test liên quan.
Nền: `redesign-work.md` (W03–W17), `redesign-student.md` mục 3. Ảnh: `scratchpad/shots/after3` (04–09). Đã xong W01, W02, W18, W19; W15 để đợt 6.
Căn cứ: ux "sticky không che nội dung", "báo kết quả ngay sau khi gửi"; taste "1 nút chính, không thẻ lồng thẻ". Giữ font, màu, token của DESIGN.md.
Luật chung: không đổi chấm, XP, dữ liệu, server. Đang làm bài thì không tự cuộn, không vẽ lại mất câu trả lời. Giữ nguyên class/id cũ, class mới **thêm vào** (test đang dò).
Chia **5a** (khung chung, bước 1–5) rồi **5b** (từng màn, bước 6–11). Làm lần lượt, mỗi bước xong chạy `node tests/check.js`. Tăng `APP_VERSION`.

## 5a. Khung chung
### B1. Đầu bài `exHeadHTML` (W06)
- Thêm class `pagehd` vào `.phead.exhd`. Thứ tự: nút quay lại (một hàng riêng) · icon 32px + `h2` + `.exmeta` (chữ thường, không viền) · dòng hướng dẫn (giữ nguyên chữ).
- Hàm mới `exBackHTML(ex)`: `<button type="button" class="linkish pgback" data-act="nav" …>`; data-* lấy như `.rmback` trong `rmHeadHTML`. Chữ: `← Home` (khi `onHome()`) hoặc `← Test 1 · Reading`. `PV` thì không có.
- Bỏ `.chip` trong đầu bài; bỏ nền màu/viền của `.exhd` (cả bản 640px); giữ `.exic` màu kỹ năng.
- Đang mở bài (HS, GV): `#crumbs.hidden=true` như `rmDraw`; kiểm `renderLib` bật lại ở màn khác. Không sửa `crumbs()`.
- Writing đang làm: nút này chạy `nav` thường. Trong app không phát `blur` nên **không tính rời trang**; không reset `md-wl-…`, nháp giữ nguyên. Đổi tab/app vẫn tính như cũ.
- CSS: `.exhd{background:none;border:0;padding:0;margin:0 0 var(--sp-4);gap:var(--sp-2) var(--sp-3)}` · `.pgback{flex:1 1 100%;text-align:left;min-height:44px}` · `.exic{width:32px;height:32px;border-radius:var(--r-sm)}` `.exic svg{20px}` · `.exhd h2{font-size:var(--fs-lg)}` · `.exmeta{color:var(--muted);font-size:var(--fs-sm)}`.

### B2. Thanh bước `.stepbar > .stepbtn` (W08, W09, W12)
- Listening `lsDraw`: `class="stepbar lsbar"` (đúng thứ tự này), mục `class="stepbtn lsstep…"`. Nhãn `<span class="mono">1</span> Vocabulary`; đã xong thay số bằng `✓`. HS vẫn là `span`, PV vẫn là nút.
- `STG`: `'Autopsy'` → `'Traps'` (chỉ nhãn; JSON `stage_2_autopsy` và chữ ở Create giữ nguyên).
- LM `luHTML`, `u0HTML`: thêm `stepbar` và `stepbtn`. Có bước khóa thì thêm `<p class="stepwhy muted">` ngay dưới, dùng chữ `ui.st.lockedPrev` / `u0.st.lockedPrev` sẵn có (không chỉ để trong `title`).
- Reading: bỏ `<select id="rmStepSel">`; `<div class="stepbar rmsteps">` là con của `.rmhd2`, giữa `.rmhl` và `.rmtools`. HS: `span`; PV: nút `data-act="rm-step" data-i` làm đúng việc của listener `change` cũ.
- CSS: `.stepbar{display:flex;gap:var(--sp-1)}` `.stepbtn{min-height:40px;padding:0 var(--sp-3);border:1px solid var(--line);border-radius:var(--r-sm);font-size:var(--fs-sm);white-space:nowrap}` `.stepbtn[aria-current="step"]{background:var(--ink);color:var(--bg)}` `button.stepbtn{min-height:44px}`.
- ≤640: `.stepbtn:not([aria-current]){font-size:0;flex:1}` `.stepbtn .mono{font-size:var(--fs-sm)}` `.stepbtn[aria-current]{flex:none}`: bước hiện tại đủ tên, bước khác chỉ còn số, một hàng, không cuộn. Bỏ luật grid + ellipsis của `.lsbar/.lsstep` (dòng ~1164).
- Reading ≤640 gọn còn **2 hàng**: hàng 1 `‹ · tên bài (được 2 dòng) · đồng hồ · bánh răng`; hàng 2 stepbar (`order:9;flex:1 1 100%`). Ẩn `.rmht p`; bỏ `width:100%` của `.rmtools` (dòng 599).

### B3. Thanh hành động và xem lỗi (W07)
- Thêm class `exdock` vào các `.actions` chứa nút chính của `lsDraw`, `rmDraw` (không đụng `#rmDock`). Máy tính: `.rmdprog` bên trái, nút phụ, một `.btn.pri` ngoài cùng phải. 390: tiến độ một hàng, nút rộng 100%.
- `gradeNow`: sau khi chấm `.exdock` của bài thường bị ẩn (CSS `.exdock[hidden]{display:none}`); `retry` vẽ lại nên hiện lại.
- Đáp án được hiện và có N>0 câu sai: dưới dòng `Review:` thêm `<button type="button" class="btn sm" data-act="ex-review">Review mistakes (N)</button>`. Bài thường, Listening, Reading (sau Check, không thêm khi `fail`).
- `ex-review`: cuộn tới và focus phần tử sai đầu tiên `.opt.bad,.gap.bad,.msel.bad,.lsc .bad,.lsc.no,.rmal.no` (thêm `tabindex="-1"`); ở Reading tab (B7) chuyển sang Questions trước. Answer bị ẩn (gate) thì không có nút.

### B4. Khối kết quả (W11)
- `.result` (cả `.pane .result`): `background:var(--surface);border:1px solid var(--line);border-radius:var(--r-md);padding:var(--sp-4)`; bỏ `border-top` màu và nền tint. `.score b{font-family:var(--mono);font-size:var(--fs-2xl)}`.
- `resultStateHTML`: câu cuối → `Pass mark: 70%.` (dùng `PASS_PCT`).
- Nhánh gate: `The correct answers stay hidden until you pass. Review the material and try again.` → `Answers stay hidden until you pass. Review and try again.` Nút `Try again` giữ như cũ; `nextBtns` không đổi.
- `lsFinish`, `rmFinal`: thêm `resultStateHTML(score,total,total,total)` ngay dưới `.score` (đổi tên biến theo từng hàm).

### B5. Hộp tip che nút Check answers
- Giữ `position:fixed` ở ≤640, đổi `bottom` → `calc(var(--rmdh,0px) + var(--sp-2))`.
- Đầu `rmFit()` (trước mọi `return`): đặt `--rmdh` trên `documentElement` = `offsetHeight` của `#rmDock` (không có thì 0px).

## 5b. Từng màn
### B6. Writing vừa nộp (W03)
- `submitWriting`, nhánh lưu xong (`here()`): ẩn `#submit` (giữ `#saveMsg`); nếu HS và không `lockInfo(ex.id)` thì thêm `<button type="button" class="btn" data-act="w-new" data-ex="…">Write a new version</button>` cạnh nút Next/Back (nút chính không đổi, không đổi lại khi AI trả về). Gửi lỗi hoặc Preview: như cũ.

### B7. Reading Deep reading dưới 900px (W04, chỉ stage 1)
- Trong `.rmtop`, dưới stepbar: `.ptabs.rmtabs` hai tab `Passage` / `Questions`, `data-act="rm-pane"`, `RM.pane` mặc định `'m'`. Chỉ đổi `data-pane` trên `.rmdeep` (không vẽ lại), nhớ vị trí cuộn từng tab như `PANEY`.
- `@media (max-width:899px)`: `.rm .rmdeep[data-pane="m"]>.rmqs,.rm .rmdeep[data-pane="q"]>.rmpsg{display:none}`; `.rm .rmdeep[data-pane]>.rmpsg{max-height:none}`; `.rmtabs{position:static}`. ≥900 ẩn `.rmtabs`.
- `rm-qn` chuyển sang `q` rồi mới `rmGoQ`. Pronouns giữ xếp chồng như hiện tại.

### B8. Writing xem đề (W05), và bài không lặp (W10)
- `.wsplit` 2 cột từ **1024px** (chuyển 3 luật `.wsplit` ra khỏi khối 1280).
- Dưới 1024: cạnh nhãn `Your answer` có `<button type="button" class="btn sm wtaskbtn" data-act="w-task">View task</button>`. Bấm: thêm `.open` vào `.wtsk` (không nhân bản DOM), hiện nút `Close` (`data-act="w-task-x"`) dính đầu; Esc đóng; focus vào Close, đóng thì trả focus; khóa cuộn nền; chữ đang gõ giữ nguyên.
- CSS: `.wtsk.open{position:fixed;inset:0;z-index:71;overflow:auto;background:var(--bg);padding:var(--sp-4)}`; `.wtaskbtn{min-height:44px}`, ≥1024 `display:none`.
- W10: `.wwide #fixes .aib>.essay,.wwide #fixes .aib>.cxnote{display:none}` (còn danh sách lỗi + Corrected essay gập). Marking của GV và Dictation không đổi.

### B9. Speaking (W13)
`recInner`, trạng thái `done` không `o.local`: trước hàng nút thêm `<p><span class="pill pend">Not uploaded yet</span></p>`. Không tự tải lên.

### B10. Bề rộng và thẻ lồng (W14, W17)
- `.pane.single.exl,.exs,.dlw,.dyq{max-width:1080px}`; `.player .para{max-width:72ch}`.
- `.exl>.mq,.qpane>.mq,.ls .lsc:not(.ok):not(.no),.rm .lsc:not(.ok):not(.no),.lucard .luq`: `border:0;border-top:1px solid var(--line);border-radius:0;background:none;padding:var(--sp-4) 0`. Màu đúng/sai của đáp án giữ nguyên.
- ≤640: `.opts.h{display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:var(--sp-2)}` (True/False/Not Given đều 3 cột).

### B11. Nút chọn từ (W16)
`.lshw` thêm `aria-pressed="true|false"`, cập nhật trong `ls-hw`.

Giữ nguyên: chữ flashcard, câu Daily cỡ lớn. Không làm "xem transcript sau khi đạt".

## Wireframe
```
390, bài thường             390, Reading stage 1          390, Listening
← Test 1 · Reading          [‹] Cycling in   00:00 [⚙]    ← Test 1 · Listening
[i] True / False / NG           the City                  [i] Bankside Agency  5 stages
    5 questions             [1 Deep reading][2][3][4]     [1 Vocabulary][2][3][4][5]
Do the statements agree…    [ Passage | Questions ]       …câu hỏi, ngăn bằng đường kẻ
1 Flat roofs…               …                             ─ sticky ─
[True][False][Not Given]    ─ sticky ─                    [      Check answers      ]
─ sticky ─                  0/12 answered · 1 2 3 …
0 / 5 answered ▭▭▭          [ Check answers ]
[     Submit answers    ]

1280, bài có bài đọc                         1280, Writing (từ 1024)
┌ Passage ────────┬ ← Test 1 · Reading ────┐ ┌ đề + biểu đồ ──┬ Your answer ─────────┐
│ A …             │ [i] TFNG   5 questions │ │ (sticky)       │ [ textarea         ] │
│ B …             │ 1 …  ─── 2 …           │ │                │ 21 words · min 150   │
│                 │ 0/5 ▭▭   [Submit]      │ │                │ [Submit essay]       │
└─────────────────┴────────────────────────┘ └────────────────┴──────────────────────┘
Đầu bài Writing có "← Home" phía trên. Reading 1280: [‹] tên · [1 Deep reading][2 Pronouns][3 Vocabulary][4 Output] · 00:00 ⚙
Sau khi chấm: [ 3/5 60% · Completed · Not passed · Pass mark: 70% · … · (Try again) ] không còn thanh Submit.
```

## Nghiệm thu (nhìn trên ảnh 390 + 1280, sáng/tối)
1. Đầu mọi bài: một đường "←", không crumbs, không khối nền màu; 390 câu 1 của bài TFNG nằm trong màn đầu.
2. Listening, Reading 390: thanh bước một hàng, bước hiện tại đủ tên, không có "…" hay ô select.
3. Đã chấm: không còn nút Submit mờ; có kết quả "Review mistakes (N)" thì bấm tới đúng câu sai. Trượt: không lộ đáp án.
4. Reading 390 lần đầu: tip và nút Check answers cùng thấy, không đè nhau.
5. Reading 390: đổi tab Passage/Questions giữ câu đã chọn. Writing 390: View task, Close, chữ còn nguyên.
6. Writing đang làm: bấm "←" rồi mở lại, nháp còn, bộ đếm rời trang không tăng.
7. Vừa nộp Writing: có "Write a new version", bài chỉ hiện một lần. Speaking đã ghi: thấy "Not uploaded yet".
8. Không tràn ngang ở 390; nút bấm được ≥ 40px (nút ≥ 44px).

## Test
Phải sửa: `data-cleanup` (~149, `rmStepSel` → `rmsteps`; ~150 `rm` không được có `lsbar`), `create-reading-ui` (~33), `redesign-2` (~49 `.rmstepsel`).
Chạy lại: `ui-student` (dock Reading), `create-preview` (`lsbar">`), `lm-access`, `lm-unit0`, `lm-unit2-ui`, `save-safety`, `extra-practice`, `redesign-1/3`; cuối đợt `node tests/check.js --all`. Ảnh: `node tests/shots.js`.
