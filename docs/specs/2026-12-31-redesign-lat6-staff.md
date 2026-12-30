# Đợt 6, phần nhân viên (làm sau đợt 5)

Chỉ client: `index.html` + test. Không đổi server, quyền, route, dữ liệu, câu kết báo cáo. `grep -n` theo tên hàm. Mỗi bước chạy `node tests/check.js`; xong: `--all`, tăng `APP_VERSION`.
**Đã xong ở đợt 4, không làm lại:** F18, F19, F20, F22, F21 (tiêu đề "Admin · Users", thẻ tài khoản gọn).
**Căn cứ:** ux "Submit Feedback" (kết quả cạnh nút vừa bấm), "Table Handling" (dạng thẻ ở 390), "Confirmation Dialogs" (giữ 2s); DESIGN.md một CTA/vùng, không chữ HOA. Không đổi font, màu, thư viện.

## B1. "Kick" → "Delete account" (chỉ chữ; `ad-kick`, `admin/kick`, `hold:2000` giữ nguyên)
- `adMenuItems`: nhãn "Delete account".
- Hộp `ad-kick`: tiêu đề "Delete this student’s account?" / "Delete this teacher’s account?", `ok:'Delete account'`, `busy:'Deleting…'`, toast "<name>’s account was deleted." (HS thêm " Their data was deleted too.").
- Banner server cũ: "…Delete account and Change password may not work." Demo: "The admin account cannot be deleted."
- Xóa lớp: "Deletes the accounts of the N student(s)…", "Deleting account i of N…", "N account(s) deleted" (toast xong và dòng "Stopped…").
- Guide tiếng Việt: "Học sinh nghỉ học (Delete account)", "Admin → Users → Delete account".
- `.adtbl th` và `.adt td[data-l]::before`: bỏ `text-transform`, `letter-spacing`; `::before` dùng `--fs-xs`.
- Test sửa: `admin-kick` (regex "Kick this student", "was kicked", "was kicked and their data deleted").

## B2. Header 390 một hàng (Admin đang 2 hàng, tên HA bị cụt)
- Thêm (không sửa rule cũ, `redesign-2` dò chuỗi) trong `@media (max-width:640px)`: `.top{flex-wrap:nowrap}` và `#whoName>b:first-child{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}`.
- Tên chuyển vào drawer: `<p class="sbwho" id="sbWho"></p>` đầu `#sideNav`; `showTab` gán `textContent` = tên. CSS `.sbwho{display:none}`; ≤640 `display:block;margin:0 0 var(--sp-2);padding:var(--sp-2);font-weight:600;border-bottom:1px solid var(--line)`.

## B3. F14
`.afform{max-width:720px}`; `.afgrid{grid-template-columns:repeat(3,minmax(0,1fr))}` + `.afgrid .afnm{grid-column:1/-1}` (giữ rule mobile).

## B4. HA: trạng thái, bảng thành thẻ, chi tiết học sinh
- `HWA_ST`: done "Done", late "Late", incomplete "Incomplete", missing "Missing", pending "Not yet", upcoming "Not sent", unverified "Unverified", none "No exercises". Màu pill giữ như cũ.
- Bảng Missing và bảng trong `hwaStuHTML`: wrapper `class="scroll tcards"` (**giữ** `<table class="hwa-t">`); thêm `data-l="Due"`, `data-l="Submitted"`; ô đầu để `<td>` trơn (`redesign-4` dò).
```
@media (max-width:640px){.tcards{border:0;background:none;overflow:visible}
 .tcards table,.tcards tbody,.tcards tr,.tcards td{display:block;width:auto}.tcards thead{display:none}
 .tcards tr{border:1px solid var(--line);border-radius:var(--r-md);background:var(--surface);padding:var(--sp-3);margin-bottom:var(--sp-2)}
 .tcards td{border:0;padding:var(--sp-1) 0}.tcards td:first-child{position:static;max-width:none;font-weight:600}
 .tcards td[data-l]::before{content:attr(data-l) ": ";color:var(--muted);font:500 var(--fs-xs) var(--font)}}
```
Đặt sau rule `.hwa-t td:first-child` (cùng độ mạnh).
- Tràn 568px: `.hwa-wgrid{grid-template-columns:minmax(0,1fr)}` (rule ≤899), thêm `.hwa-wl,.hwa-side{min-width:0}`.

## B5. HA: nhãn và nút
- `hwaAssignHTML`: nhãn ô thứ hai "Class" → **"New assignment for"**.
- Bỏ link "Cancel assignment" trên từng thẻ; chỉ hiện dưới form khi đang sửa (`AG.form.id`): `<p><button class="linkish hwa-del" data-act="hwa-cancel" data-id=…>Cancel assignment</button></p>`. Hủy xong đặt `AG.form=null`. Hộp xác nhận giữ nguyên.
- Nút `hwa-copy`: "Refresh and copy" → "Copy missing list" (overdue) / "Copy reminder" (reminder). "Open missing report", "Open reminder" giữ. Không gộp hàm dựng báo cáo.

## B6. F13 phía giáo viên
- `extSubsHTML`: "Submitted" → "Done", "Submitted late" → "Late" (`.pill.pend`), "Not submitted" → "Not yet". Cột "Submitted" (giờ nộp) giữ.
- Ma trận và Dashboard: "Not done" → "Missing" (`hwCompCell`, `aria-label` của `MKI`), "missed" → "missing" (chú giải, thanh lớp). "Complete", "In progress", cột "I'm done" giữ. Màn học sinh không đổi.
- Test sửa: `hw-external` (dòng `extSubsHTML`), `hw-submission` ("Not done"), `dashboard` ("Not done", "1 missed").

## B7. F11 menu Admin (`AD_NAV`, `adNavHTML`, `subs` trong `renderAdmin`)
```
[People v: Users · Teachers · Assistants]  [Class list v: Google Sheet · CSV import]
[Rewards v: XP · Season · Prizes]          [Maintenance v: AI test · Reading check · Library samples · Voucher check]
[Guide]  [My account]        <- nút thẳng data-act="ad-sub", không menu; đang mở thì aria-current="page" + nền như .adng.on
```
Nhãn `students` = "CSV import"; chữ "Admin › Students" → "Admin › Class list › CSV import" (grep cả `Admin →`). 390: giữ lưới 2 cột.
Test sửa: `admin-nav` (tên nhóm; `guide`, `me` không còn `role="menuitem"`).

## B8. F12 Prizes (`renderPrize`)
- Khối "Claims from students" lên ngay dưới tiêu đề; cạnh h3 `<span class="pill pend">2 to deliver</span>` (0 thì không). Chưa giao ở bảng trên; đã giao trong `<details><summary>Delivered (n)</summary>`. Không còn gì chờ: "Nothing to deliver."; chưa ai nhận: "No claims yet."
- Đang tải: `liveState(['redeems'])!=='ok'` → `liveHTML(['redeems'],'')`, không số. Bảng dùng `.scroll.tcards` + `data-l`.
- Câu mô tả: "The server picks the tier (Common 50%, Materials 30%, Teacher perk 15%, Real-life 5%), then a prize by weight. Rare tiers get more likely the longer a student has not won one. The chances below are the starting chances."

## B9. F4 Create + ô JSON
- `wsWriteHTML`: "Paste the task as JSON. Start from the example below."
- `<div id="cpRes"></div>` sau `#wsBox` trong `#cpEditor`; vẽ trong `renderAddTop` (`renderPrev` đã gọi):
  - rỗng khi: chưa có `CP.last`, Dictation, hoặc Reading đang hiện khối review (`rdRvHTML()` khác rỗng).
  - lỗi: khối `.cperr` cùng câu với `renderPrev` ("Invalid format: fix N issues before adding." + danh sách); `#cpAddTop` giữ như cũ.
  - hợp lệ: "✓ Ready to add" (`.okmsg`, `role="status"`) + `cpAddBarHTML(cpPvBtnHTML())` bỏ `id="cpAddBar"`; lúc đó `#cpAddTop` **để trống** (vẫn chỉ một nút Add trên trang). Chọn slot khác thì nhãn "→ …" cập nhật.
- `cpPvBtnHTML` khi lỗi: "Preview · 3 errors".
- `alGen`, `ws-check`, `rd-check`: thay `#createPrev.scrollIntoView` (popup đang ẩn) bằng `reveal($('#cpRes'))`. Chữ: "Done. Preview it, then add it." / "The AI lesson has a few problems (listed below). Press Try again."
- Test: `data-cleanup` (nút Add ở đầu khi chưa có bài: giữ xanh), `create-preview`, `create-reading-ui`, `reading-workspace`.

## Nghiệm thu (390 + 1280, sáng + tối)
1. Không còn chữ "Kick"; bảng Admin không chữ HOA; header Admin và HA một hàng, tên đầy đủ ở đầu drawer.
2. HA Missing 390: mỗi học sinh một thẻ, thấy đủ trạng thái và giờ nộp; mở chi tiết không cuộn ngang trang.
3. Assignments: hai ô khác nhãn, không còn chữ đỏ lặp. Form tạo bài rộng ≤ 720px.
4. Admin: 4 menu + Guide, My account. Prizes: Claims ở đầu (không có ảnh sẵn, QA chụp thêm).
5. Create: Generate xong thấy ngay "Ready to add", Preview, Add dưới nút; JSON sai thấy lỗi tại chỗ.
