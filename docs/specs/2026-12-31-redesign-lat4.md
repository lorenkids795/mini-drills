# Redline đợt 4: màn giáo viên + Homework Assistant (sau đợt 2)

Chỉ client, không đổi server/dữ liệu/quyền. Tìm theo tên hàm (`grep -n`). Mỗi bước chạy `node tests/check.js`; xong hết: `--all`, tăng `APP_VERSION`.
**Đã xong, bỏ qua:** F3 (đợt 1); F16 (4 tab Dashboard vừa 390, thấy đủ "Mistakes": chỉ giữ, không sửa); F17 (thanh chưa xong đã sọc). F4, F11–F13: đợt 6.
**Căn cứ:** ui-ux-pro-max ux "Contextual Live Badge Updates" (số kèm ngữ cảnh, không live region), "Loading Indicators" (chưa có dữ liệu thì không hiện số); DESIGN.md một CTA/vùng. Không đổi font, màu, thư viện.

## Thứ tự bước

### S1. F18 + F20 (nhỏ)
- `dLine`: nhãn trục x cuối (`j===wks.length-1`) `text-anchor="end"`, còn lại giữ `middle`.
- `renderSlotMap`: ô đã có bài `<b>Part 1 · Taken</b>`; CSS `.cpsb.f{background:var(--bg)}` (đặt trước `.cpsb.on`). Tiêu đề "Pick a free slot" → **"Pick a slot"** (cả JS và HTML tĩnh `#cpSlotH`).
- Test sửa: `data-cleanup` (chuỗi `<h3 id="cpSlotH">…`), `extra-practice` (textContent).

### S2. F19 + F7 (đếm bài chờ)
- Hàm mới `mkTodo(cls)`: trả `null` khi `liveState(['roster','att','subs'])!=='ok'`; còn lại đếm bài chưa `gradeOf`, lọc đúng như `renderMark` (`testerEm`, `acctMap`, `clsOk`, `mkList(…,cls||'all',…)`).
- `showTab`: khi `t==='mark'` đặt `MK.f=null`. `renderMark`: `if(MK.f===null&&mkTodo()!==null)MK.f=mkTodo(MK.cls)?'todo':'all'`. Chỉ xét `===null` (test gọi thẳng `renderMark` vẫn ra All).
- Đang tải: nút ghi "To mark" (không số), ẩn dòng "N submitted · M marked".
- Pill trên thẻ bài chưa chấm: "Submitted" → **"To mark"** (`.pill.pend` giữ).
- `tabsCount()`: ghi lại `innerHTML` nút `#tabs [data-tab="mark"]` = `tabIco('mark')+'<span>Marking</span>'` + `<b class="pill ncount" aria-hidden="true">N</b>`; `aria-label="Marking, N to mark"`. N = 0 hoặc `null`: không chip, bỏ `aria-label`. Gọi cuối `tabsDraw` (cả nhánh return sớm), `renderMark`, `liveDraw`. Không có nút thì thoát.
- CSS: `.side .tabs button{position:relative}`; `.pill.ncount{position:absolute;top:2px;left:30px;min-width:20px;height:20px;padding:0 5px;border:0;background:var(--accent);color:var(--accent-ink);font:700 var(--fs-xs)/20px var(--font);text-align:center}` (góc icon, đúng cả khi rail thu gọn).
- Test sửa: `staging-qa` ("Submitted" → "To mark").

### S3. F8 + F15 (hộp chấm, cả 3: `wModalHTML`, `spModalHTML`, `modalHTML`)
- Thay `mkNextHTML()` + nút lưu bằng `mkFootHTML(g)`:
  - chưa lưu: `[.btn.pri Save grade | Update grade]`
  - server đã xác nhận (`MK.saved===MK.sel`) và còn bài: `[.btn Update grade] [.btn.pri Next submission]` (`data-act="mk-next"` giữ)
  - đã lưu, hết bài: `All marked` + `[.btn.pri Update grade]`
  - Sửa tiếp sau khi lưu: không vẽ lại nút; `mk-next` đã có hộp hỏi khi `mkDirty()`.
- Nút đóng: chữ "Close" → `×`; giữ nguyên `data-act="mclose" type="button" aria-label="Close the marking box"` (`ui-pass` đếm 3).
```
#mkModal .sechead{flex-wrap:nowrap;align-items:flex-start}  #mkModal .sechead>div{flex:1;min-width:0}
#mkModal .sechead .iconbtn{width:44px;height:44px;flex:none;font-size:var(--fs-lg)}
@media (max-width:640px){#mkModal{padding:0;place-items:stretch}#mkModal .mbox{width:100%;height:100vh;height:100dvh;max-height:none;border:0;border-radius:0}
 #mkModal .spft{flex-wrap:wrap}#mkModal #mkMsg{flex:1 1 100%}}
```
### S4. F2 (`wModalHTML`, `wcCardsHTML`)
Cột phải theo thứ tự (390: ngay sau bài của học sinh):
```
[Band and feedback · the student sees this]   <details class="sec wcgrade" open> (luôn mở)
  3 thanh band · Overall band · Written note (students see it)
  > Sticker, voice note or link               <details class="wcextra">, open khi đã có 1 trong 3
[Private comments (optional)]  "Private · students do not see these."
  thẻ nhận xét: placeholder "Private comment…"
[Private overall comment (optional)]  placeholder "Private note for teachers…"
```
Xóa câu "Comments are saved for teachers. Students do not see them yet." Đổi `.wcr{position:sticky;top:70px}` → `static` (cột cao hơn khung).

### S5. F1 (`classCard`, `asgRow`)
- `shownAsg(cls)` = `currentAsg(cls)` || bài đã đóng mới nhất có `due>=now-14 ngày`. Chân thẻ: `Active: X` | `Closed: X` | `No active assignment`.
- Sau `</button class="cmain">` (anh em, không lồng trong nút) thêm `asgOweHTML(a)`: "4 of 7 not finished" + `.btn.sm` Copy missing list. Hàm này đã trả `''` khi đang tải. Không thêm khi `bare`. CSS `.ccard>.asgowe{margin:0;padding:0 14px 12px}`.
- `asgRow`: dòng `small.dts` thêm ` · 3 not finished` (cùng điều kiện với `asgOweHTML`; 0 hoặc đang tải thì không thêm).
```
| Class 6.0-A        (gear) |
| 7 students               |
| Closed: HW SUN 27.12     |
| 4 of 7 not finished      |
| [Copy missing list]      |
```
### S6. F6 + F10 (`renderDash`)
- Overview theo thứ tự: thẻ việc → "Homework, current or latest per class" → dhero → Classes/Hardest. Tài khoản tester (`TS`): không thẻ việc, không homework.
- Thẻ việc: `.card.todocard` = `<b class="mono">` (fs-2xl) · nhãn · `.btn.sm`; grid `repeat(auto-fit,minmax(200px,1fr))`, gap `--sp-3`.
  - `7` "submissions to mark" [Open marking] (`data-act="tab" data-tab="mark"`, số = `mkTodo(F.cls)`); 0: "✓ Nothing to mark", không nút.
  - `4` "students not finished" [See homework] (`data-act="dtab" data-t="hw"`, cộng `asgOwe(a).n` các lớp đang hiện); 0: "✓ Everyone has finished".
  - Bỏ hẳn thẻ khi `mkTodo` là `null`, hoặc `hwBad`, hoặc có bài "not loaded". Không bao giờ hiện 0 lúc đang tải.
- Dưới mỗi thanh lớp: `asgOweHTML(a,true)` (tham số mới: chỉ nút + textarea; hết nợ thì `''`), chỉ khi `F.stu==='all'`. `asgCopy` khi copy bị chặn: vẽ lại `TAB==='dash'?renderDash():renderAsg()`.
- Lọc 390: ô Class luôn hiện; Course, Student, Month, Year thêm class `fx`; nút `<button id="fMore" class="btn sm fmore" data-act="dmore" aria-expanded>` chữ "More filters" / "More filters (2)" (số ô ẩn đang lọc). `F.more` đảo khi bấm.
  CSS: `.fmore{display:none}@media (max-width:640px){.filters .fmore{display:inline-flex}.filters:not(.open) .fx{display:none}}`.
```
390: [Class v] [More filters]        1280: [Course][Class][Student][Month][Year]
     Overview Homework Students Mistakes
     [7 to mark      Open marking]        [7 to mark][4 not finished]
     [4 not finished See homework]        [Homework per class ... Copy missing list]
```
### S7. F5 + F9 (Homework Assistant)
- `HWA.st` mặc định `'owed'`; option đầu "Still owed" (lọc `hwaOwe(r)` khác rỗng), rồi "All" và các trạng thái cũ. `hwa-rep` đặt `'owed'`. Rỗng khi owed: "Nobody owes homework here."
- `hwaMissingHTML`: khối `.hwa-rep` lên **trên** bảng (id, `data-act` giữ).
- Khối report mặc định đang chọn bài mới nhất chưa đóng → đầu trang ghi "Nobody is missing this homework." dù còn 14 bài thiếu. Chọn `cur`: `rp.asg` nếu **có trong `due`** (đổi lớp thì bỏ); không thì mode overdue = bài đã đóng mới nhất có `hwaCnt(a).missing>0`; mode reminder = bài còn mở, hạn gần nhất, có `pending>0`; không có thì `due[0]`.
- `#hwaRepTxt`: `rows="'+Math.min(R.n+6,10)+'"` để nút copy và đầu bảng không bị đẩy xa.
- Thẻ số: "Students" / "Submitted" + "per student, per assignment" / "Missing" + "deadline passed" / "To follow up" + "Needs attention or Watch". Bỏ câu "One piece = one student’s homework."
- "Missing" và "To follow up" là `<button type="button" class="hwa-num" data-act="hwa-go" data-tab="hwa-miss|hwa-watch">` (đặt `HWA.asg=''`, `HWA.st='owed'`, `HWA.rep={asg:'',mode:'overdue'}`, `showTab`). CSS `button.hwa-num{font:inherit;color:var(--ink);text-align:left;cursor:pointer}button.hwa-num:hover{border-color:var(--accent)}button.hwa-num small::after{content:" →"}`.
- Dòng "Upcoming deadlines" có `hwaCnt(a).pending>0`: `.btn.sm` **"Open reminder"** (như `hwa-rep` nhưng `HWA.rep.mode='reminder'`). Đang tải: `skHTML` sẵn có.

### S8. F21 + F22 (Admin, chỉ bảng tài khoản: thêm class `people` vào `.scroll.adt` của `adListHTML` và `adTeachersHTML`)
- F21: `renderAdmin` h2 = `Admin<span class="adpg"> · Users</span>` (tên trang con đang mở); `.adpg` ẩn từ 641px. ≤640:
  `.adt.people td[data-l]::before{content:none}.adt.people tr{display:flex;flex-wrap:wrap;align-items:center;column-gap:var(--sp-2)}.adt.people td.c-nm,.adt.people td.c-em{flex:1 1 100%}`;
  ẩn ô Class "—" của nhóm không phải học sinh: `.adgrp[aria-labelledby="adG_admin"] td[data-l="Class"]`, tương tự `adG_teacher`, `adG_assistant` `{display:none}`.
- F22: từ 641px `.adt.people .adtbl{table-layout:fixed}`; `th.c-nm{width:30%}`, `th.c-sm{width:130px}`, `th.c-ac{width:64px}`, Email lấy phần còn lại (viết selector đủ mạnh hơn `.adtbl .c-sm`); `td.c-sm{white-space:normal}`; `.adtbl th.c-em{font-size:var(--fs-xs)}`. Không đổi chuỗi `data-l`/class ô (test đang dò).

## Test
Sửa: `staging-qa`, `data-cleanup`, `extra-practice`. Chạy lại: `ui-staff` (T6, T7), `ui-pass`, `dash-join-mark`, `dashboard`, `asg-scope`, `hw-assistant`, `save-safety`, `ui-polish`, `sidebar-rail`, `admin-nav`, `admin-users-groups`, `create-reading-ui`, `redesign-2`. Thêm `tests/redesign-4.test.js`: `mkTodo` null khi đang tải; chuỗi nút `mkFootHTML`; "Still owed"; thẻ lớp đã đóng hạn còn "Copy missing list".

## Nghiệm thu trên ảnh (14–20, 390 + 1280, sáng + tối)
1. Classes: thẻ lớp có "N of M not finished" và nút copy, không nằm đè nút bánh răng.
2. Sidebar/drawer: chip số ở góc icon Marking, khớp "To mark (N)"; Marking mở ra chọn "To mark".
3. Hộp chấm 390: toàn màn hình, `×` cùng hàng tên, chân nút luôn thấy; khối band nằm ngay sau bài viết, có chữ "Private" ở nhận xét.
4. Dashboard: thẻ việc và khối homework đứng đầu; 390 một hàng lọc; nhãn "28/12" không bị cắt; đủ 4 tab.
5. Create: ô có bài ghi "Taken". Admin 390: tiêu đề "Admin · Users", mỗi tài khoản 3 dòng; 1280: cột ba bảng thẳng nhau.
6. HWA (ảnh `shots/b4base/hwa*`): Missing mở ra có khối copy ở trên, đã có chữ báo cáo (không phải "Nobody is missing"), lọc "Still owed"; Dashboard thẻ "Missing"/"To follow up" bấm được.
## Để đợt 6 (thấy trên ảnh HWA, KHÔNG làm ở đợt 4)
Bảng Missing ở 390 bị cắt cột Status/Submitted (cần `.tbl.cards`, nhãn trạng thái ngắn hơn); Assignments có 2 ô cùng nhãn "Class" và chữ đỏ "Cancel assignment" lặp mỗi thẻ; tên ở header bị cụt "Hwa Assi...".
