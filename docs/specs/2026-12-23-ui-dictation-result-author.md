# UI spec 2026-12-23: Dictation result (A) + Create > Dictation author box and student preview popup (B)

Không sửa logic/dữ liệu/quyền. frontend-dev sửa `index.html` và `dictation/ui.js` (hai file khác nhau; chỉ một agent sửa index.html một lúc). Không có Figma/link: làm từ ảnh chụp (cột hẹp, teacher/admin xem kết quả) và đọc code.

## 0. Token spacing (cả hai màn dùng)
Thêm vào `:root` của index.html (ngay sau khối `--fs-*`/`--r-*`, dòng ~22-24). Không phụ thuộc theme nên **không cần** khai báo dark/media:
`--sp-1:4px; --sp-2:8px; --sp-3:12px; --sp-4:16px; --sp-5:24px; --sp-6:32px;`
(Tài liệu: khoảng này là số, không phải màu; ngoại lệ so với quy tắc "3 chỗ" của màu. Ghi chú trong CSS.) `dictation/ui.js` luôn viết `var(--sp-4,16px)` có dự phòng.

## A. Dictation result (index.html, chỉ Dictation)

### A1. Phạm vi: Writing không đổi
`dlResultHTML` bọc toàn bộ kết quả trong `<div class="dlres">...</div>` (mọi nhánh trả về, kể cả `R` null). Mọi CSS mới bắt đầu bằng `.dlres ` nên Writing (aiHTML dùng trực tiếp) không bị ảnh hưởng. Thêm tham số thứ 3 cho `aiHTML`/`correctedBlockHTML` KHÔNG cần: ẩn bằng CSS là đủ cho "Corrected essay", vì thế chỉ cần class. Giữ DOM để Writing/logic copy không đổi.

### A2. Kiểm kê khối (thứ tự mới) và quyết định
| # | Khối | Hiện tại | Quyết định Dictation |
|---|---|---|---|
| 1 | Audio player card (`#dlAud`, ngoài `dlResultHTML`) | trên cùng | Giữ. Thêm `margin-bottom:var(--sp-5)` cho `#dlAud` (`.dlaud` đang 12px) |
| 2 | 3 ô điểm `.dlsum` | nhỏ, ép sát | Đứng đầu kết quả, to hơn; ô 2 là trạng thái đạt/chưa đạt có ✓/✗ + chữ |
| 3 | Banner empty / tooDifferent | `p.banner` | Giữ, cách `--sp-5` |
| 4 | `p.muted` "The AI was busy…" | ngay dưới script | Đổi thành 1 dòng `.dlnote` ngay dưới ô điểm (trước Corrections), copy ngắn |
| 5 | Corrections (h4 + legend `.cxnote` + `.essay` diff) | 30px trên, legend 2px | Giữ là khối chính. Legend rút ngắn |
| 6 | Missing words (`fixListHTML`) | lặp cả script + câu giải thích Việt lặp lại cả script | Xem A4 |
| 7 | Corrected essay (`details.aisect`) | lặp lại Corrections | **Ẩn** trong `.dlres` (`.dlres .aisect:has(.cxhead){display:none}` KHÔNG dùng; dùng chọn lọc ở A3) |
| 8 | Script of the recording (`details.aisect`) | gập, đứng cuối | Giữ, gập |
| 9 | "Added to Error Notebook" `p.saved` | sau notes | Giữ, cách `--sp-5` |
| 10 | CTA "Write it again" (chỉ `mode==='pv'`) | dính heading kế | CTA chính duy nhất, bên trên, ngay sau điểm... xem A5 |
| 11 | Staff: Submitted answers `#dlRaw` | đoạn 90 ngày dài | Tách section có `border-top`, 1 dòng muted |

Chọn ẩn Corrected essay: `correctedBlockHTML` trả `<details class="aisect">` có `.cxhead` bên trong. Cách không đổi Writing: thêm class `aisect cxc` cho details đó ở `correctedBlockHTML` (thay thế an toàn, Writing không có CSS cho `.cxc`), rồi CSS `.dlres .cxc{display:none}`. Nút Copy mất theo (Dictation không cần: học sinh phải tự viết lại). Vocabulary (`vocab`) ở aiHTML: Dictation truyền `vocabulary_upgrades:[]` nên không hiện.

### A3. Copy cũ -> mới (chỉ Dictation)
| Chỗ | Cũ | Mới |
|---|---|---|
| Ô 1 nhãn | Words right, in order | Words right |
| Ô 2 | `✓ Passed` / `✗ Not passed`, "70% needed" | `✓ Passed` / `✗ Not passed` giữ; nhãn "Pass mark 70%" |
| Ô 3 | Words of the recording | Words in the recording |
| AI busy | The AI was busy, so the explanations are short. Your marks are complete. | Explanations are short (AI busy). Your marks are complete. |
| AI limit | AI explanations are used up for today; your marks above are complete. | AI explanations are used up for today. Your marks are complete. |
| Legend (`.cxnote` trong `.dlres`) | Red = mistake, green = correction. Tap one to see why. | Red = mistake, green = fix. Tap to see why. |
| Sau khi nộp (mode khác pv) | You have submitted this dictation. Your teacher can see your result. | Submitted. Your teacher can see this result. |
| Raw note 90 ngày (`dlRawHTML`) | Final answers are kept for 90 days after a student submits, then deleted automatically. Only the class teacher can see them. Scores stay. | Answers are kept 90 days, then deleted. Scores stay. (`d.on` false: "Answer details are not kept. Scores are shown." giữ ý) |
| Rỗng | No submissions yet. | No submissions yet. (giữ) |

### A4. Missing words (collapse lặp)
`fixListHTML` được dùng chung: chỉ ẩn/rút gọn bằng CSS trong `.dlres`, không đổi logic:
- Khi học sinh gần như không viết (`R.empty` hoặc pct < 10 hoặc một mục sửa chiếm >= 80% script): trong `dlResultHTML` (code Dictation, không chạm aiHTML) KHÔNG gọi aiHTML mà in `<p class="dlnote">Almost nothing matched the recording. Listen again, then write what you hear in order.</p>` + vẫn có Script (gập) và nút làm lại. Ngưỡng: `R.empty||R.tooDifferent||(S.pct||0)<10`. tooDifferent đã có banner; thêm trường hợp pct<10 dùng cùng câu như banner tooDifferent (không thêm banner thứ hai).
- Ngoài ra trong `.dlres .fxc` (mục thiếu từ) giới hạn lặp: `.dlres .fxp{max-height:none}` không cần; câu giải thích tiếng Việt (`.fxl` dòng lý do) giữ nhưng `.dlres .fxl .why{...}` không đổi. Nếu mục chứa > 40 từ: rút bằng CSS line-clamp 3 dòng + "Show more" là mở rộng ngoài phạm vi; **không làm**. Chỉ giảm bằng điều kiện đầu.

### A5. CTA chính + thứ bậc
Thứ tự hiển thị: audio -> **điểm (3 ô)** -> note AI (nếu có) -> **[Write it again]** (mode pv: `.btn.pri`, cách trên/dưới `--sp-5`) -> Corrections -> Missing words -> Script (gập) -> staff Submitted answers. Lý do: sau khi thấy điểm học sinh cần hành động ngay (một CTA, hiểu->làm->feedback->sửa); Corrections cuộn dưới. Nút nằm trong `.dlcta{display:flex;justify-content:flex-start}`; mobile: `width:100%`.
Mode khác pv: không có nút (không làm lại), chỉ 1 dòng muted "Submitted...".
`data-act="dl-again"` giữ nguyên.

### A6. Redline (chọn lọc -> thuộc tính -> token)
| Selector | Thuộc tính | Giá trị |
|---|---|---|
| `.dlres` | display;flex-direction;gap | `flex`;`column`;`var(--sp-5)` (container dùng gap, bỏ margin rải rác) |
| `.dlres .dlsum` | margin | `0` (gap lo); grid `repeat(auto-fit,minmax(150px,1fr))`, gap `var(--sp-3)` |
| `.dlres .dlsum div` | padding | `var(--sp-4)`; radius `--r-md` |
| `.dlres .dlsum b` | font-size/line-height | `--fs-lg` / 1.3 (ô 2 thêm `.ok{color:var(--good)}` hoặc `.no{color:var(--bad)}`; chữ ✓/✗ luôn có) |
| `.dlres .dlsum span` | margin-top | `var(--sp-1)`; màu `--muted`; `--fs-sm` |
| `.dlres h4.tk.sect` | margin | `0 0 var(--sp-2)` (đè `30px 0 10px` và mobile 24px; container gap tạo khoảng `--sp-5` phía trên) |
| `.dlres .cxnote` | margin | `0 0 var(--sp-3)` |
| `.dlres .essay` | margin | `0` ; padding `var(--sp-4)` |
| `.dlres .fxl` | margin-top | `var(--sp-4)` (khối Missing words cách ô diff, cách nhóm trong gap) |
| `.dlres .cxc` | display | `none` |
| `.dlres details.aisect` | margin-top | `0` ; `summary` min-height 44px |
| `.dlres .dlnote` | margin;color;font-size | `0`;`--muted`;`--fs-sm` |
| `.dlres .actions`/`.dlcta` | margin | `0`; không dính khối kế vì có gap |
| `#dlRaw` (staff) | margin-top;padding-top;border-top | `var(--sp-6)`;`var(--sp-5)`;`1px solid var(--line)` |
| `.dlraw` | margin | `0 0 var(--sp-2)`; summary min-height 44px |
| `@media (max-width:640px) .dlres .dlsum` | grid | `repeat(3,1fr)` KHÔNG; 1 cột -> ô điểm % và Pass cùng hàng: `grid-template-columns:1fr 1fr`, ô 3 `grid-column:1/-1` |

Bỏ `p.muted` đơn lẻ trong kết quả bằng class `dlnote` (cho cả 3 note: AI, 90 ngày, "no longer kept"). `h3.sr` "Your text, marked" giữ (ẩn thị giác).

### A7. Wireframe
Desktop >= 1280 (cột đọc <= 760px, gap `--sp-5`):
```
[ audio card ................................................ ]
[ 2%  Words right ][ ✗ Not passed  Pass mark 70% ][ 1 / 40 ... ]
 Explanations are short (AI busy). Your marks are complete.
[ Write it again ]   <- .btn.pri
| Corrections
 Red = mistake, green = fix. Tap to see why.
[ essay box: Hello -> ... ]
 (i) Missing words ...
> Script of the recording   (gập)
-------------------------------------------- (staff)
Submitted answers
Answers are kept 90 days, then deleted. Scores stay.
> Name · Class · 2% · Not passed
```
390px: một cột; điểm hàng 1 gồm 2 ô, ô 3 trải hết hàng 2; nút làm lại 100% rộng, cao 48px; mọi khoảng giữa khối `--sp-5`.

## B. Create > Listening > Dictation author box (`dictation/ui.js`)

### B1. Class cần thêm/đổi (CSS ở `css()` trong ui.js)
Quy tắc: ui.js chỉ dùng `.modal`/`.mbox`/`.btn` (index.html, dùng chung) và biến `--*`; CSS riêng của nó vào `css()`; CSS của khung `.mbox` rộng vào ui.js (`.dl-pvbox`) vì nó là class mới của module. index.html chỉ cần `--sp-*` và (nếu chưa có) `.btn.pri`.
| Selector | Thuộc tính | Giá trị |
|---|---|---|
| `.dl` | gap | `var(--sp-5,24px)`; `max-width:720px` (form tạo bài; list full width nếu 2 cột, xem dưới) |
| `.dl-sec h3` | margin | `0 0 var(--sp-3,12px)` |
| `.dl-form` (mới, bọc form) | display;gap | `grid`;`var(--sp-4,16px)` |
| `.dl textarea.dl-script` | min-height | `220px` desktop, `180px` 390px; `rows` 10 -> 9; resize vertical |
| `.dl-meta2` (hàng "N words" + audio) | | `display:flex;gap:var(--sp-3);flex-wrap:wrap;align-items:center` |
| `.dl-actions` (Preview/Save) | display;gap;justify | `flex`;`var(--sp-3,12px)`;`flex-end` (mobile `column-reverse`, nút 100% rộng, cao >= 48px). Cách trên `--sp-2` thêm |
| `.dl-actions .btn.pri` | min-width;font-weight | `160px`;700 (nút Save là nút đặc duy nhất vùng form) |
| `.dl-actions .btn` (Preview) | | `.btn` viền (không `.pri`), cao 44px |
| `.dl-cards` | grid | `repeat(auto-fill,minmax(340px,1fr))`; gap `--sp-4`; >= 1280px thành 2 cột; 390px 1 cột. `.dl` list section bỏ max-width 720 (đặt `.dl-lessons{max-width:none}`; dùng `.dl{max-width:none}` + `.dl-form{max-width:720px}`) |
| `.dl-card` | padding;gap | `var(--sp-4)`;`var(--sp-3)` |
| `.dl-card .dl-row:last-child` | margin-top;gap | `var(--sp-2)`;`var(--sp-2)`; nút primary đứng đầu hàng; Unpublish (`.dl-unpub`) `margin-left:auto` (xa CTA), kiểu `.btn.bad` viền |
| `.dl-editbar` | padding | `var(--sp-3) var(--sp-4)`; 1 dòng |
| `.dl-chk` | min-height | 44px (đã có) |
| `.dl-pvbox` | width;max-height | `min(1100px,94vw)`;`min(88vh,900px)`; `padding:var(--sp-5)`; `display:flex;flex-direction:column`; vùng nội dung `overflow:auto` |
| `.dl-pvhead` | display | `flex;justify-content:space-between;align-items:center;gap:var(--sp-3);margin-bottom:var(--sp-4)` |
| `@media(max-width:640px) .dl-pvbox` | | `width:100vw;max-height:100dvh;height:100dvh;border-radius:0;padding:var(--sp-4)`; `.modal` padding 0 |

### B2. Copy cũ -> mới (bỏ mô tả thừa)
| Vị trí | Cũ | Mới |
|---|---|---|
| Guide `<summary>` | How to make a dictation exercise (5 steps) | How it works (folded, `open` mặc định = false cho mọi lần; bỏ `store md-dlguide2` tự mở) |
| Guide 5 bước | 5 mục dài + đoạn "After a student submits, the app marks..." | 3 mục: 1 Pick a slot at the top of Create. 2 Add title, script and audio; tick the two boxes. 3 Preview, Save, then Approve and Publish in Lessons. **Xóa** đoạn "After a student submits..." |
| Nút Sample | Fill in a sample script | Fill in a sample (đưa vào `.dl-row` cuối guide, `.btn.sm`) |
| title placeholder | Lesson title | Lesson title (giữ) |
| script placeholder | Paste the script of the recording here. One speaker turn per paragraph; “TOM:” labels are optional and are not marked. | Paste the script. One paragraph per speaker turn. |
| Audio button | Choose audio file / Change audio | giữ |
| Audio status | No audio yet (students need it) | No audio yet |
| Word count `p.dl-muted` | N words to write | N words (cùng hàng với trạng thái audio) |
| Checkbox 1 | I may use this recording and script with my class | I may use this recording and script (giữ nghĩa, bỏ "with my class") |
| Checkbox 2 | I checked the script against the audio (needed for homework) | Script checked against the audio (needed for homework) |
| Preview btn | Preview as a student | Preview |
| Save btn | Save lesson / Save as a new version | Save lesson / Save new version |
| Editbar | Editing: X · version N + Start a new lesson | Editing: X · v N + `Start new` |
| Msg khi lưu | Saved version N (…). Approve it below before students can use it. | Saved v N (checked against the audio: can be homework). Next: Approve below. (giữ nhánh practice-only) |
| Lessons rỗng | No dictation lessons yet. Follow the steps above to make the first one. | No lessons yet. |
| `.dl-card` text thừa | Homework needs the script checked against the audio. (đoạn p.dl-muted) | Bỏ đoạn; pill "Practice only" đã đủ nghĩa (title attribute giải thích) |
| Meta | Version N · Approved vN (mode) · Not in the Library · Saved date · #id | `v N · Approved v N (mode) · In Library v N · date`; bỏ `#id` (đưa vào `title` attribute) |
| `Publish to the selected slot` | | Publish (dialog xác nhận đã nêu slot) |

### B3. Phân cấp nút
- Form: Save = `.btn.pri` (đặc, duy nhất); Preview = `.btn` viền; Fill sample/Start new = `.btn.sm`.
- Mỗi thẻ lesson: đúng một `.btn.sm.pri` (Approve for practice hoặc Publish); các nút còn lại `.btn.sm` viền; `Edit` luôn có; `Unpublish` kiểu `.bad` (viền đỏ, ✗ không cần) ở cuối hàng bên phải.
- Disabled (Preview/Save khi < 5 từ): `opacity:var(--dis-op)`, cursor not-allowed, kèm `title="Write at least 5 words first"` và `aria-describedby` tới dòng đếm từ.

### B4. Preview popup (thay `previewIt`)
Hành vi: bấm Preview mở `.modal.dl-pv` (`role="dialog" aria-modal="true" aria-labelledby`), con `.mbox.dl-pvbox`. Không còn div inline `preview`.
Cấu trúc:
```
.modal.dl-pv
  .mbox.dl-pvbox
    .dl-pvhead  <h3 id>Student preview — <title></h3>  [✕ Close](.btn.sm.iconbtn, aria-label="Close preview")
    .dl-pvbody (overflow:auto)
       p.dl-muted  "Nothing is saved."  (1 dòng)
       audioPlayer(S.audio) | "No audio yet."
       <textarea aria-label="Write what you hear (preview)" rows=8..12>
       .dl-row  [Check (preview)] (.btn.pri)   <- CTA chính
       result div (o.renderResult, mode 'pva' không có nút làm lại)
```
Desktop >= 1280: hộp 1100px; bên trong `.dl-pvbody` 2 cột `grid-template-columns:minmax(0,1fr) minmax(0,1fr)` khi chưa có kết quả? Không: một cột (giống học sinh thấy, <= 760px canh giữa `margin:0 auto`) để "đúng những gì học sinh thấy". 390px: toàn màn hình, textarea >= 40vh, nút Check dính đáy thân popup (`position:sticky;bottom:0;background:var(--surface);padding:var(--sp-3) 0`) và `:has(textarea:focus)` không che ô nhập (đặt sticky `static` khi bàn phím mở).
- Đóng: nút Close, bấm nền `.modal` (target === modal), Esc. **Esc cần handler riêng**: handler toàn cục (index.html:5885) `if(!UIA)return` nên không đóng popup này. Trong ui.js: khi mở `document.addEventListener('keydown',onKey,true)` (Esc -> đóng, `stopPropagation` không cần); gỡ khi đóng. Nếu `uiAsk` hiện lên chồng (UIA) thì global handler (capture) chạy trước và `stopImmediatePropagation`: OK, Esc chỉ đóng hộp xác nhận. Trong onKey: `if(document.getElementById('uiDlg')&&!document.getElementById('uiDlg').hidden)return`.
- Focus: lưu `document.activeElement` (nút Preview), mở xong focus vào nút Close (hoặc textarea); Tab bẫy trong hộp (focusables: button, textarea, a, audio controls); đóng -> trả focus nút Preview. `body.style.overflow='hidden'` khi mở, khôi phục khi đóng.
- Z-index: `.modal` 50 < `.uidlg` 80 (xác nhận vẫn hiện trên).
- Preview dùng `src.value` hiện tại và `S.audio`; `Check (preview)` giữ logic `compareScript` + `o.renderResult`. Mỗi lần mở là trạng thái sạch. Đổi sang renderDlBox: bỏ regex `.replace(/<div class="actions">...dl-again.../)` vì `dlResultHTML(r,null,r.script,'pva')` (mode `pva`: không hiện nút làm lại, không câu "Submitted"). Với mode `pva` luồng trả sau script là chuỗi kết quả bình thường.
- Đóng popup khi `newLesson()`/`edit()` đổi bài (gọi `closePv()`).

## C. Trạng thái
| Phần tử | Hover | Focus | Disabled | Đúng/sai |
|---|---|---|---|---|
| `.btn`/`.btn.pri` | nền đậm hơn 1 bậc (đã có) | outline 3px `--accent` offset 2px | `--dis-op`, không con trỏ tay | n/a |
| Ô điểm 2 | n/a | n/a | n/a | `✓ Passed` (`--good`) / `✗ Not passed` (`--bad`): chữ + ký hiệu, không chỉ màu |
| `summary` (Script, Raw) | nền `--surface-2` | outline như trên | n/a | n/a |
| Popup Close | nền `--surface-2` | focus-visible ring | n/a | n/a |
| Trống/lỗi/loading | Lessons rỗng "No lessons yet."; lỗi `.dl-err` có chữ "Could not load…"; loading "Loading…" `aria-live="polite"` | | | |

## D. A11y và tương phản (đã tính, WCAG)
- Vùng bấm: mọi nút/summary/checkbox >= 44px (ô cảm ứng); Close popup 44x44; nút làm lại cao 48px mobile.
- Tương phản (sáng / tối): `--ink` #14213d trên #fff = 16.0:1; `--muted` #535e74 trên #fff = 6.5:1; `--muted` tối #a6b0c5 trên #171e2e = 7.6:1; chữ nút `.pri` `--accent-ink` #fff trên `--accent` #2347d6 = 7.1:1; tối #0f1420 trên #8fa8ff = 8.1:1. Chữ `--good`/`--bad` trên `--surface` dùng đúng cặp đã được `tests/contrast.js`; không thêm màu mới nên không có biến mới cần khai ba chỗ. Chạy `node tests/contrast.js` sau khi code.
- Popup: `role=dialog`, `aria-modal`, `aria-labelledby`, nút Close có `aria-label`, `.dl-pvbody` có `tabindex=-1` cho focus, kết quả `aria-live="polite"`.
- Đạt/trượt dùng chữ + ✓/✗. `prefers-reduced-motion`: không animation mở popup (hoặc fade <= 120ms bọc media).

## E. Tiêu chí nghiệm thu
1. Writing result giống hệt trước (`aiHTML` không đổi hành vi; chỉ thêm class `cxc` vô hại).
2. Dictation result: khoảng giữa các khối đều `--sp-5`, "Write it again" tách rõ khỏi heading kế, không còn "Corrected essay", note AI/90 ngày một dòng, staff phần Submitted answers có đường kẻ trên.
3. pct<10: một câu thay vì lặp script hai lần; vẫn có Script gập + CTA.
4. Author: form <= 720px, Save là nút đặc duy nhất, guide rút còn 3 bước, mỗi thẻ lesson 1 nút primary, 2 cột >= 1280px, 1 cột 390px.
5. Preview mở popup 1100px / toàn màn hình 390px; đóng bằng Esc, nền, nút Close; focus trả về nút Preview; không lưu gì; Esc không đóng khi hộp xác nhận mở.
6. Không có overflow ngang ở 390px; sáng/tối đều đọc được; `node --check` và các test hiện có pass; tăng `APP_VERSION`.
