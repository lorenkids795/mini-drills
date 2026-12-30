# Rà UI/UX màn nhân viên (Teacher, Admin, Homework Assistant): giai đoạn 1

Brief: `2026-12-31-redesign-brief.md`. Chỉ rà bằng code, chưa xem trình duyệt. Số dòng là `index.html` (xấp xỉ, `grep -n` trước khi sửa).
Token/component: dùng **bộ chuẩn chung (A) và mẫu chung của `ui-designer`** (`2026-12-31-redesign-student.md` mục 3); phần áp cho nhân viên ở mục 4b (đề xuất, chưa code).

## 1. Phát hiện (xếp theo tác động)
Dạng: ID | màn / vai | hàm (dòng) | vấn đề | lăng kính | đề xuất | tác động | công | rủi ro
- F1 | Classes / GV | `classCard` 5194, `currentAsg` 2581, `asgRow` 5185 | Hết hạn (sáng thứ Hai) thẻ lớp ghi "No active assignment"; không nơi nào ngoài lớp → mở bài cho biết ai thiếu | 3, 8 | Thẻ lớp lấy bài đang chạy, không có thì bài vừa hết hạn; dòng "7 of 18 not finished" + `.btn.sm` "Copy missing list" (dùng lại `asgOwe`/`asgCopy`); dòng bài trong lớp cũng ghi số chưa xong | 5 | S | thấp; test `asg-scope`, `dash-join-mark`
- F2 | Chấm Writing / GV | `wModalHTML` 5613, `wcCardsHTML` 5566 | Vùng chính là comment theo câu nhưng học sinh **không thấy**; phần học sinh thấy (band, note, voice) nằm trong `<details>` đóng ở đáy; ô comment lại ghi "Comment for the student…" | 4, 9 | "Band and feedback for the student" mở sẵn, đặt đầu cột phải (390px: ngay sau bài viết); nhóm comment ghi "Private · students do not see these"; placeholder "Private comment…" | 5 | S | thấp; chỉ đổi thứ tự/chữ
- F3 | Chấm / GV | `wModalHTML` 5622, `modalHTML` 5652, `saveGrade` 5708 | Thanh band mặc định 6: chỉ gõ note/sticker (Writing), hoặc chỉ đánh dấu từ (Read aloud, thang 10) vẫn lưu band 6 cho học sinh | 4 | Band để trống đến khi giáo viên kéo/chọn; không chọn thì không ghi điểm | 5 | M | **đổi dữ liệu được lưu → chủ dự án quyết**
- F4 | Create / Admin | `alGen` 6122, `renderPrev` 5979, `cpPvBtnHTML` 5957 | Sau Generate không có gì hiện ra: preview và lỗi nằm trong popup đang ẩn (`scrollIntoView` vô tác dụng); nút ghi "Preview · ready" cả khi JSON lỗi; Add ở đầu trang | 4, 6 | Ngay dưới nút Generate: khối kết quả (xong: `.btn` "Preview" + "Add to <slot>"; lỗi: danh sách lỗi + "Try again"); nút ghi "Preview · 3 errors" khi lỗi | 4 | S | vừa; `create-preview` test
- F5 | Missing / HA | `hwaMissingHTML` 10197, `HWA` 10145 | Trang "Missing homework" mặc định hiện **mọi** trạng thái kể cả đã nộp đúng hạn; việc chính (Copy report) nằm dưới bảng dài | 3, 9 | Lọc mặc định "Still owed" (missing + incomplete + pending; "All" vẫn còn); khối report lên đầu, bảng xuống dưới | 4 | S | thấp; `hw-assistant` test
- F6 | Dashboard / GV, Admin | `dashDraw` 4915 | "Homework per class" là khối cuối tab Overview, không có tên người thiếu hay nút copy, bấm vào ra ma trận icon | 8, 5 | Đưa thành khối đầu; mỗi lớp thêm "Copy missing list"; ring điểm và biểu đồ xuống dưới | 4 | S | thấp; `dashboard` test
- F7 | Sidebar / GV, Admin | `tabsDraw` 6877 | Không biết còn bao nhiêu bài chờ chấm cho đến khi mở Marking | 3 | Chip số trên tab "Marking" (cùng số với "To mark (N)", `aria-label` có chữ) | 3 | S | thấp
- F8 | Hộp chấm / GV | `mkNextHTML` 5689 | Chấm loạt: sau khi lưu, nút nền đặc vẫn là "Update grade", "Next unmarked" là nút nhỏ | 8, 6 | Sau khi lưu: "Next unmarked" = `.btn.pri`, "Update grade" = `.btn` | 3 | S | thấp
- F9 | Homework / HA | `hwaOverviewHTML` 10180 | 4 thẻ số không bấm được; hạn sắp tới không có nút nhắc; "pieces" khó hiểu | 3, 4 | Thẻ "missing" → Missing, "follow up" → Students to watch; hàng Upcoming có "Copy reminder" (`hwaReport(id,'reminder')`) | 3 | S | thấp
- F10 | Dashboard / GV | `.filters` 503, `.dbar` 704 | 390px: 5 ô chọn chiếm khoảng 3 hàng trước mọi nội dung | 5, 9 | ≤640px: hiện Class, Student; Course/Month/Year gập vào "More filters" (kèm số bộ lọc đang bật) | 3 | M | vừa: `renderDash` giữ focus
- F11 | Admin / Admin | `AD_NAV` 10324 | Mọi trang cần mở menu nhóm; Users / Students / Teachers / Assistants dễ nhầm ("Students" là danh sách CSV cũ); công cụ bảo trì lẫn việc hằng ngày; nhóm "Classes & data" chỉ 1 mục | 3, 4 | Nhóm: People (Users, Teachers, Assistants) · Class list (Google Sheet, "Class list (CSV)") · Rewards (XP, Season, Prizes) · Maintenance (4 công cụ); Guide, My account là nút thẳng | 3 | M | thấp; `admin-nav` test
- F12 | Prizes / Admin | `renderPrize` 8341 | Việc cần làm ("Claims from students") ở đáy trang rất dài; chữ "pity, tier, weight" | 8, 3 | Claims chưa giao lên đầu kèm số; "raised by pity" → "goes up the longer a student has not won a rare prize" | 3 | S | thấp
- F13 | Hai vai | `asgOweText` 5177 và `hwaReport` 10172; `hwRows`, `HWA_ST` | Cùng một việc hai bộ chữ và hai cách làm ("Copy missing list" / "Open missing report" → "Refresh and copy"; Missing / Not done / Not submitted) | 5, 4 | Một từ điển trạng thái (Done, Late, Incomplete, Missing, Not yet) và một nhãn nút "Copy missing list"; chung hàm dựng đoạn nhắc (refactor) | 3 | M | vừa: chữ test dò
- F14 | Form bài giao / GV, HA | `.afform` 657, `.afgrid` 676 | Không có max-width, form kéo dài cả màn 1600px (DESIGN: ≤720px) | 2 | `max-width:720px` | 2 | S | thấp
- F15 | Hộp chấm 390px | `.modal` 699, `.mbox.spmx/.wcmx` 1199/1225 | Không toàn màn hình như DESIGN yêu cầu (mất 32px + padding) | 5 | ≤640px: như `#pwModal` (800) | 2 | S | thấp; kiểm head/foot sticky

Ổn, giữ nguyên: khi chọn "To mark" thì bài chờ lâu nhất đứng đầu (nhưng mặc định là All, xem F19); mặc định hạn Chủ nhật 22:00 và hỏi trước khi bỏ form; Users có thẻ điện thoại và menu ⋯; mọi việc xóa dùng nút giữ; Delete class gập trong Class settings.

## 2. Kiểm kê khối (giữ / gộp / bỏ / chuyển)
| Màn | Khối | Quyết định |
|---|---|---|
| Classes (GV) | thẻ lớp Active/Pending/Archived | giữ; thêm số chưa xong + copy (F1) |
| Chi tiết lớp | Create assignment, dòng bài, ma trận | giữ; một CTA "Create assignment" |
| Dashboard | Overview: Homework | chuyển lên đầu (F6); ring, biểu đồ, Classes, Hardest: giữ, xuống dưới |
| Dashboard | tab Homework (ma trận) | giữ; chú giải 6 ký hiệu (câu dài) rút thành hàng chip |
| Marking | lọc Class + To mark/All, ô bài | giữ; đề xuất thêm lọc Writing/Speaking (cùng `.seg`) |
| Hộp chấm Writing | band/note/voice | chuyển lên đầu (F2) |
| Create | Pick slot, Generate, popup Preview | giữ; thêm khối kết quả cạnh Generate (F4) |
| Prizes | Claims | chuyển lên đầu; danh sách quà, mã, ảnh, khung: giữ |
| Admin | menu nhóm | gộp/đổi tên (F11); "Class list (CSV)" chuyển khỏi People |
| HA | Missing: report / bảng | đảo thứ tự (F5); Overview: thẻ thành link (F9) |

## 3. Chữ rút gọn (cũ → mới)
| Cũ | Mới |
|---|---|
| "No active assignment" (khi có bài vừa hết hạn) | "Last: HW … · 7 of 18 not finished" |
| "Marking is optional. If you skip it, this still counts as done." | "Optional. Skipping still counts as done." |
| "Comments are saved for teachers. Students do not see them yet." (cuối cột) | "Private · students do not see these" (đầu nhóm) |
| "Students open the link, do the task, then upload a screenshot. The screenshot shows it was submitted; it is not marked right or wrong." | "Students upload a screenshot. It shows they submitted, it is not marked." |
| "Homework handed in / missing · pieces…" + dòng giải thích "One piece = …" | "Submitted / Missing" + "count per student per assignment" |
| "Paste the task as JSON." | giữ cho tới khi quyết Q7; thêm "Start from the example below." |
| Ô bài Marking: pill "Submitted" | "To mark" |
| "Next unmarked" (nút nhỏ cạnh "Update grade") | "Next submission" (nút chính sau khi lưu) |

## 4. Wireframe các thay đổi chính
```
Thẻ lớp (desktop lưới; 390px 1 cột)        Hộp chấm Writing (desktop 2 cột)
+------------------------------+          | Task + bài viết | For the student     |
| [bìa] Class 6.0-A            |          | (chọn câu để    |  4 band, note, voice|
| 18 students                  |          |  ghi chú riêng) |---------------------|
| HW SUN 28.12 · 7 not finished|          |                 | Private comments    |
| [Copy missing list]          |          [Update grade]  [Next submission: chính]
+------------------------------+          390px: Task → Bài → For the student → Private → nút dính đáy
HA Missing: [Class][Assignment][Status: Still owed] → [Report: Missing|Reminder, ô chữ, Copy] → bảng
```
Khoảng cách: trong thẻ `--sp-3`, giữa khối `--sp-5`, nút ≥ 44px. Trạng thái trống/loading/lỗi giữ `liveHTML`/`skHTML` hiện có (thẻ lớp: đang tải thì không hiện số, không báo 0).

## 4b. Áp bộ chuẩn (A) cho màn nhân viên
**Bảng** `.tbl` (gốc), trong `.scroll`:
| Selector | Giá trị |
|---|---|
| `.tbl` | `width:100%; min-width:0; border-collapse:collapse; font-size:var(--fs-sm); line-height:1.45` |
| `.tbl th` | `padding:var(--sp-2) var(--sp-3); font-size:var(--fs-xs); font-weight:600; color:var(--muted); text-align:left; text-transform:none; border-bottom:1px solid var(--line)` |
| `.tbl td` | `padding:var(--sp-2) var(--sp-3); vertical-align:middle; border-bottom:1px solid var(--line)`; dòng cuối không viền |
| `.tbl .num` | `text-align:right; font-family:var(--mono); font-variant-numeric:tabular-nums` |
| `.tbl.cards` ≤640px | mỗi `tr` là một khối `padding:var(--sp-3)`; `td[data-l]::before` nhãn `--fs-xs --muted`; `thead` ẩn kiểu `.sr`; ô nút góc phải trên 44x44 |
| `.tbl.matrix` | cột đầu `position:sticky; left:0; background:var(--surface)`; ô giữa; tiêu đề cột `max-width:140px`, tối đa 2 dòng thay vì cắt 1 dòng 110px |

Chuyển: `.adtbl .hwa-t .hwxt .rstbl` và bảng Students của `.dtbl` -> `.tbl.cards` (mỗi `td` cần `data-l`); `.hmx` -> `.tbl.matrix`; `.pzt .seatbl`, `.dtbl` còn lại -> `.tbl`. `.wtable .chtbl .u0ba` là nội dung bài, không thuộc phần này.
**Trạng thái** (Teacher và HA, F13), luôn có chữ: Done, Marked `.pill.ok`; Late, Incomplete, To mark `.pill.pend`; Missing, Not counted `.pill.bad`; Not started, In progress, Not sent trung tính. Ma trận giữ ký hiệu kèm `aria-label`.
**Mẫu chung áp vào màn nhân viên** (tên chốt, chi tiết ở spec student mục 3):
- Lọc: `.filters` (gộp `.hwa-bar .adtool`) + `.fcount`, `gap:var(--sp-3)`, cách nội dung `--sp-4`; ≤640px: tìm + 1 lọc hiện, còn lại trong `details.fmore` (F10: Dashboard giữ Class hiện, Student vào `.fmore`).
- Form: `.afform` max 720px, `gap:var(--sp-4)`, chân `.formfoot` (= `.affoot`) dính; ô cao 44 (F14).
- Chip đếm (F7): `.pill.ncount` cao 20px, `--fs-xs` 700, `--accent`/`--accent-ink`, 0 thì ẩn, tên truy cập "Marking, 7 to mark", rail thu thì ở góc icon. `tabsDraw` chỉ đổi `aria-selected` khi danh sách tab không đổi nên số đếm phải cập nhật riêng.
- Hộp chấm (F8, F15): `.modal>.mbox.wide` + `.mfoot`, `min(1100px,94vw)` x `min(88vh,…)`, 390px toàn màn; foot: trạng thái · `.btn` · 1 `.btn.pri`. Nút chính "Save grade" đổi thành "Next submission" chỉ sau khi server xác nhận; sửa tiếp thì trở lại Save.
- Dashboard (F6): đầu trang là lưới `.card.todocard` (`minmax(200px,1fr)`): số mono `--fs-2xl` · nhãn · 1 `.btn.sm` ("N not finished", "N to mark"); 0 thì "✓ Nothing to mark", không nút.
- Đầu màn con: chi tiết lớp và Class settings dùng `.pagehd` + `.pgback` ("← All classes").
**Khác:** `.mode` -> `.seg`, `.ctab` -> `.chips`; "Close" đang là chữ trong `.iconbtn` (hộp chấm, HA) -> icon × SVG + `aria-label`; bỏ nhãn VIẾT HOA `.wcmx .lab`, `.spmx .lab`; tiêu đề "Admin", tiêu đề HA = `h1` `--fs-xl`; menu `.adnav` giữ dạng menu nhóm (không thuộc 3 kiểu tab).

## 5. Thứ tự làm (lát nhỏ, độc lập; mỗi lúc một agent sửa `index.html`)
1. L1 = F1 (sáng thứ Hai). Xong khi: thẻ lớp và dòng bài có số chưa xong, copy được.
2. L2 = F2 + F8 (+ F3 nếu được duyệt).
3. L3 = F4 (Create).
4. L4 = F5 + F9 (HA).
5. L5 = F6 + F7.
6. L6 = F14 + F15 + F10 (sau khi token/component A đã vào code).
7. L7 = F11 + F12.
8. L8 = F13 + bảng/pill theo mục 4b (cuối, vì chạm nhiều chỗ và chữ test dò).
Mỗi lát: `node tests/check.js` và test của vùng; QA rà.

## 6. Cần chủ dự án quyết
- Q1 (F3): bỏ band mặc định 6? Điểm đã lưu giữ nguyên.
- Q2: cho học sinh thấy comment theo câu của Writing? (chức năng mới; nếu không, F2 giữ "Private").
- Q3: giáo viên được xóa bài giao? (HA có "Cancel assignment", GV không có nút; rules đã cho phép.)
- Q4: nhân bản bài giao sang lớp khác (đỡ tạo lại từng lớp)? Chức năng mới.
- Q5: đổi chữ "Kick" → "Delete account" (kể cả hướng dẫn tiếng Việt)?
- Q6: lời nhắc copy có câu cố định "các bạn nhắn anh nhé" (`asgOweText`, `hwaReport`): đổi trung tính hay cho sửa?
- Q7: thay ô JSON của Create Writing bằng form? Chức năng mới.
- Q8: chuyển "Lucky Wheel" (bản xem thử) và "Prizes" khỏi sidebar vào Admin (hiện Prizes có ở cả hai)?

## 7. Đối chiếu ảnh bản gốc (HEAD, demo; `scratchpad/shots/before` 14-20)
Ảnh xác nhận F1, F2, F6 (1280x800: thẻ homework dưới màn đầu), F10 (lọc chiếm 3 hàng), F15 (nút Close rớt hàng, đầu hộp ~150px/844), F4 (Add ở trên, Generate ở đáy, cách ~950px). F2 nặng hơn: ô "Overall comment" ghi "for the student" ngay trên câu "Students do not see them". `index.html` đã đổi sau ảnh: `grep -n` lại số dòng.
- F16 | Dashboard 390 | `.subtabs` | Tab con tràn ngang (441px), "Mistakes" bị cắt (QA đo) | cuộn ngang trong `.subtabs`, không tràn trang | 3 | S (L5)
- F17 | Dashboard | `dashDraw` thanh `.dseg` | 0 bài xong mà thanh đầy màu xanh đậm, đọc như đã xong 100% | đoạn "not finished yet" và chấm chú giải dùng `--line-strong` | 4 | S (L5)
- F18 | Dashboard 390 | `dLine` | Nhãn tuần cuối bị cắt ("28/1") | nhãn cuối `text-anchor="end"` | 2 | S (L5)
- F19 | Marking | `MK.f`, `renderMark` | Mở ra là "All", bài mới trước; phải bấm "To mark" mới xếp chờ lâu nhất | còn bài chờ thì mặc định "To mark" | 3 | S (L2; test `dash-join-mark`)
- F20 | Create | `renderSlotMap` | Tiêu đề "Pick a free slot" nhưng ô đã có bài trông như ô trống, chữ "Taken" chỉ có trong `aria-label` | thêm chữ "Taken" trên ô; tiêu đề "Pick a slot" | 3 | S (L3)
- F21 | Admin 390 | `.adngc`, `.adt` | Không thấy đang ở trang con nào (tên bị ẩn); thẻ 4 dòng nhãn, 12 tài khoản dài ~3000px | hiện `h2` tên trang con; thẻ 2 dòng: tên + email / lớp · pill | 3 | S (L7)
- F22 | Admin 1280 | 3 bảng `.adtbl` | Cột Email/Class lệch nhau giữa các nhóm | cùng độ rộng cột | 2 | S (L7)

Chưa có ảnh: Homework Assistant (demo không có tài khoản), Prizes, Class settings, form bài giao, hộp chấm Speaking, ma trận bài nộp, menu Admin đang mở, Create sau Generate, chọn câu bằng ngón tay.

## Căn cứ
- `ui-ux-pro-max` (ux): Table Handling (cuộn ngang hoặc dạng thẻ), Submit Feedback (F4), Confirmation Dialogs (đã đạt), Form Labels.
- `design-taste-frontend`: Dashboard "bắt đầu ngay trong việc" (F6), giữ control cạnh kết quả (F4, F5).
- Bỏ: `--design-system`, quy tắc trang giới thiệu (8 section, ảnh), thêm thư viện/đổi màu, vì trái DESIGN.md.
