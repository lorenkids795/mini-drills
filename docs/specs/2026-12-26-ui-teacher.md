# UI: màn Giáo viên / Admin / Homework Assistant (2026-12-26)

Chỉ rà code (`index.html`), **chưa xem trên trình duyệt**. Số dòng là lúc rà, định vị lại bằng tên hàm. Không lặp lại T1–T22 (`2026-12-25-ui-audit-staff.md`). Không đổi logic chấm, XP, dữ liệu, quyền, route, font, bảng màu; không thêm thư viện. Mọi CSS nằm trong `<style>` của `index.html`, không thêm biến màu.

## Kiểm kê (không bỏ, gộp hay chuyển khối nào)

| Màn | Tâm điểm / CTA chính | Kết luận |
|---|---|---|
| Dashboard | Số liệu; không cần CTA | giữ (mới làm lại, mục 134); chỉ thêm C7 |
| Classes, bài giao | `Create assignment` | C3, C6 |
| Marking | ô bài nộp; `Save grade` trong hộp | chỉ C6 |
| Create | `Add` ở đầu thẻ slot | không đề xuất riêng (lỗi lưu thuộc C5) |
| Prizes | `Add prize` | C1, C5, C6 |
| Admin | theo từng trang con | C1 (XP), C5, C6, C9 |
| Homework Assistant | `Create assignment` / `Refresh and copy` | C2, C3, C4, C8, C10 |

## Thay đổi, xếp theo lợi ích

### C1. "Reset to default" xóa cấu hình ngay, không hỏi
- **Bằng chứng**: 8397 `if(a==='pr-reset'){savePrizes(PRIZE0.slice());return true}`. Nút nằm sát phải CTA `Add prize` trong cùng một hàng (renderPrize, khối "Add a prize"). 8350 `xp-reset` → `xpSave(true)` ghi `{vals:{}}`, sát `Save XP values` (8249). Trong khi đó `pr-rm` (xóa 1 quà) lại có hỏi.
- **Ai, khi nào**: admin bấm trượt một lần là mất toàn bộ quà tự tạo, weight, link tài liệu, hoặc toàn bộ mức XP đã chỉnh. Không hoàn tác được.
- **Sửa**:
  - Hai handler dùng `uiGate(t,{title,text,ok,danger:true,cancel})`:
    - quà: `Reset the prize list?` / `Your prizes, weights and links are replaced by the starting list. This cannot be undone.` / `Reset prizes` / `Keep my prizes`
    - XP: `Reset all XP values?` / `Every box goes back to its default. This cannot be undone.` / `Reset values` / `Keep my values`
  - Chữ nút: `Reset to default` → `Reset prize list`; `Reset to defaults` → `Reset XP values`.
  - Dời `pr-reset` khỏi hàng form: đặt sau bảng quà (trước `h4 "Add a prize"`) trong `<div class="actions pzreset">`, class `linkish pzreset-b`, màu `--bad`. XP: giữ cùng hàng, thêm `margin-left:auto` và đổi sang `linkish` màu `--bad`.
- **Căn cứ**: ui-ux-pro-max `confirmation-dialogs`, `destructive-emphasis` (đặt xa CTA); DESIGN "Quy tắc dùng lại" 2.
- **Rủi ro**: `tests/ui-staff.test.js:124` bấm `pr-reset` và chờ "Prizes saved.", phải thêm bước đồng ý hộp.

### C2. Assistant: "Copy missing list" không copy gì
- **Bằng chứng**: 10022 `if(a==='hwa-rep'){HWA.rep.asg=t.dataset.id;showTab('hwa-miss');return true}`. Chỉ chuyển tab; hộp báo cáo nằm **dưới** bảng Missing (hwaMissingHTML), nên người dùng thấy một bảng dài và clipboard trống. `HWA.rep.mode` còn giữ lựa chọn cũ, có thể mở ra bản "Reminder before deadline". Bên giáo viên, nút cùng tên (`asg-copy`) copy thật.
- **Ai, khi nào**: Assistant, mỗi lần nhắc bài từ Dashboard (việc hằng ngày). Dễ dán nhầm nội dung cũ trong clipboard vào nhóm lớp.
- **Sửa**: chữ `Copy missing list` → `Open missing report` (hwaOverviewHTML). Handler: `HWA.rep.asg=HWA.asg=id; HWA.rep.mode='overdue'; HWA.st='all'; HWA.msg=''`, `showTab('hwa-miss')`, rồi cuộn `.hwa-rep` vào đầu màn (`scrollIntoView({block:'start'})`, `behavior` theo `reducedMotion()`) và focus `[data-act="hwa-copy"]` (`preventScroll`); không có nút (danh sách rỗng) thì focus `#hwaRepH` (`tabindex="-1"`). CSS `.hwa-rep{scroll-margin-top:var(--sp-4)}`.
- **Căn cứ**: taste `writing.md` "Read each label alone" (nút phải làm đúng điều nó ghi); ux `focus-management`.
- **Rủi ro**: thấp. Vẫn giữ bước Refresh trước khi copy.

### C3. Bấm bút chì sửa bài giao: form mở ngoài màn hình
- **Bằng chứng**: renderAsg (5234) luôn chèn `formHTML()` **ở đầu** danh sách; 6921 `asg-edit` chỉ `openForm(...);return renderAsg()`, không cuộn, không focus. Assistant: 10019 `hwa-edit` và hwaAssignHTML y hệt.
- **Ai, khi nào**: giáo viên/Assistant sửa hạn một bài nằm thấp trong danh sách (xếp theo tháng): nhìn như bấm không ăn, các hàng chỉ bị đẩy xuống.
- **Sửa**: hàm `afReveal()` gọi sau khi vẽ ở `asg-new`, `asg-edit`, `hwa-new`, `hwa-edit`: `.afform` `scrollIntoView({block:'start'})`, `#afH` thêm `tabindex="-1"` và `focus({preventScroll:true})` (không focus ô nhập để điện thoại không bật bàn phím). CSS `.afform{scroll-margin-top:var(--sp-4)}`. Sau Save hoặc Cancel khi vẫn ở màn đó: focus và `scrollIntoView({block:'nearest'})` hàng vừa sửa (`[data-act="asg-open"][data-id]`; assistant: `[data-act="hwa-edit"][data-id]`); tạo mới rồi Cancel thì focus `asg-new`/`hwa-new`.
- **Căn cứ**: ux `focus-management`, `back-behavior` (giữ vị trí).
- **Rủi ro**: `saveAsg` xong khi đã sang tab khác thì không được cuộn (kiểm `TAB`).

### C4. Students to watch ≤ 899px: bấm tên học sinh như không có gì xảy ra
- **Bằng chứng**: CSS 668 `@media (max-width:899px){.hwa-wgrid{grid-template-columns:1fr}.hwa-side{position:static;order:-1}}`: chi tiết nhảy **lên đầu** danh sách; 10026 `hwa-stu` chỉ `renderHwa()`, không cuộn.
- **Ai, khi nào**: Assistant trên điện thoại/tablet dọc, chọn học sinh ở giữa hoặc cuối danh sách để ghi chú.
- **Sửa**: sau `renderHwa()` khi mở: focus `.hwa-sideh h3` (`tabindex="-1"`, `preventScroll`); nếu `matchMedia('(max-width:899px)')` thì `.hwa-side` `scrollIntoView({block:'start'})`. Khi đóng (tên hoặc `Close`): focus lại nút tên trong `.hwa-stu` có `data-k` tương ứng (lọc bằng `getAttribute`, không ghép `data-k` vào selector) và `scrollIntoView({block:'nearest'})`.
- **Căn cứ**: ux `focus-management`, `state-preservation`.
- **Rủi ro**: thấp.

```
390px sau khi chọn            ≥ 900px (không đổi)
+----------------------+     +-----------+-----------+
| Lan · 6.0-A  [Close] |<-   | danh sách | Lan       |
| bảng homework        |     |           | (sticky)  |
| Follow-up, ghi chú   |     |           |           |
+----------------------+     +-----------+-----------+
| danh sách ...        |
```

### C5. Lỗi "không lưu được" tự biến mất sau 3,2 giây
- **Bằng chứng**: 7080 `toast()` luôn `setTimeout(...,3200)`, lỗi và thành công cùng một kiểu. `saveDoc` (5147) báo lỗi **chỉ** bằng toast (lớp, quà, mã, delivered, ảnh, XP frame); tương tự `addFail` (addExercise 6499), `setStuLevel` (5210), `adSay` (9641).
- **Ai, khi nào**: giáo viên/admin mạng yếu, mắt đang ở chỗ khác: tưởng đã lưu mã lớp hay quà rồi đi tiếp.
- **Sửa**: `toast(msg,isErr)`. `isErr`: không đặt timer, `role="alert"`, class `.err`, chèn nút rỗng `<button type="button" class="toastx" data-act="toast-x" aria-label="Dismiss message">` (dấu × vẽ bằng `::before` để `textContent` không đổi). Thành công: như cũ (`role="status"`, 3,2 s) và thay được toast lỗi. Truyền `true` ở: hai `toast(SAVE_FAIL)` trong `saveDoc`, `addFail`, nhánh lỗi `setStuLevel`, `adSay`, nhánh `toast` của `gradeFail`. Chữ giữ nguyên.
- **Redline**: `.toast.err{display:flex;align-items:center;gap:var(--sp-3);border:2px solid var(--bad);padding-right:var(--sp-2)}`; `.toastx{flex:none;min-width:44px;min-height:44px;border:0;background:none;color:inherit;font-size:var(--fs-lg);cursor:pointer}`; `.toastx::before{content:"\00d7"}`. Chữ toast giữ `--bg` trên `--ink`.
- **Căn cứ**: ux "Persistent Error Messages" (High), `persistent-errors`; DESIGN "Quy tắc dùng lại" 1.
- **Rủi ro**: `toast` dùng chung với học sinh (cũng được lợi). DOM giả trong `tests/app-harness.js` cần có `createElement/appendChild/classList` cho `#toast`.

### C6. Mất focus bàn phím sau khi vẽ lại (Classes, Marking, Prizes, Admin, Assistant)
- **Bằng chứng**: chỉ `renderDash` (4844) nhớ và trả focus. `renderAsg`, `renderMark`, `renderPrize`, `renderAdmin`, `renderHwa` gán `innerHTML` rồi thôi; ví dụ `asg-open` (nút `aria-expanded`), `mk-filter`, `hwa-mode`, `cs-rm`: focus rơi về `body`. Riêng `ad-sh-cls` đã phải tự focus lại bằng tay, tức là lỗi đã gặp.
- **Ai, khi nào**: giáo viên dùng bàn phím/trình đọc màn hình: mở một bài giao xong phải Tab lại từ đầu trang.
- **Sửa**: tách phần nhớ/trả focus của `renderDash` thành `keepFocus(rootEl, draw)` rồi bọc 5 hàm trên. Khóa: `id`, nếu không thì `tag + data-act + data-id/data-k/data-t/data-v/data-i/data-email/data-cls`. So bằng `getAttribute`, `focus({preventScroll:true})`. Chỉ trả khi trước lúc vẽ focus nằm trong `rootEl`; không kéo focus ra sau `.modal` đang mở; không tìm thấy (hàng đã bị xóa) thì bỏ qua. Lệnh focus riêng sẵn có (C3, C4, `ax-add`, `mk-next`) chạy sau nên vẫn thắng.
- **Căn cứ**: ux `keyboard-nav`, `focus-on-route-change`; taste "Restore choices, focus and position".
- **Rủi ro**: trung bình (chạm 5 hàm vẽ); thêm test DOM giả cho `asg-open` và `mk-filter`.

### C7. Dashboard › Homework: thấy ✕ nhưng không bấm vào bài được
- **Bằng chứng**: 4921 chú thích bảo "Open an assignment in the Classes tab…", còn tên bài ở đầu cột (4927) chỉ là chữ (`title`, bị cắt ở 110px). Giáo viên phải sang Classes, mở lớp, dò bài theo tháng; `Copy missing list` chỉ có ở đó.
- **Ai, khi nào**: giáo viên soát bài hằng tuần.
- **Sửa**: đầu cột thành `<button type="button" class="linkish hmxa" data-act="dasg" data-k="{cls}" data-id="{asg.id}">{tên}</button>` (đều qua `esc()`), giữ `<small>Due …</small>`. Handler `dasg`: nếu `agDrop(t)` thì thôi; `AG.cur=k; AG.open=id; AG.sub='list'; AG.form=null; showTab('asg')`, rồi focus và cuộn hàng bài giao (như C3). Thêm `dasg:1` vào `SCR_ACT`. Chú thích: `Open an assignment in the Classes tab for the exercise-by-exercise view.` → `Choose an assignment name for the exercise-by-exercise view.`
- **Redline**: `.hmxa{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-transform:none;letter-spacing:0}`.
- **Căn cứ**: CLAUDE 5b "bớt thao tác"; ux `drill-down-consistency`.
- **Rủi ro**: thấp; không đổi số liệu.

### C8. Assistant › Assignments: mỗi hàng một nút đỏ đặc ghi "Cancel"
- **Bằng chứng**: hwaAssignHTML (9972) `class="btn sm bad" data-act="hwa-cancel">Cancel</button>`, sát bút chì. 10 bài là 10 khối đỏ lấn CTA `Create assignment`; chữ "Cancel" trơ trọi dễ hiểu là "đóng/bỏ qua".
- **Ai, khi nào**: Assistant mỗi lần xem danh sách.
- **Sửa**: class `linkish hwa-del`, chữ `Cancel assignment` (khớp nút trong hộp hỏi đã có). Hộp hỏi giữ nguyên.
- **Redline**: `.hwa-acts{gap:var(--sp-4);align-items:center}`; `.hwa-del{color:var(--bad);min-height:40px}` (cảm ứng đã được `pointer:coarse` nâng 44px). Tương phản `--bad` trên `--surface`: sáng khoảng 5.9:1, tối khoảng 7.8:1.
- **Căn cứ**: DESIGN "xóa/gỡ = `.btn.bad`/link"; ux `primary action`, `destructive-emphasis`.
- **Rủi ro**: thấp.

### C9. Hộp xác nhận Admin đảo thứ tự nút so với cả app
- **Bằng chứng**: adModalHTML (10127) vẽ `[OK/Kick] [Cancel]` căn trái; `uiDraw` (6530) vẽ `[Cancel] [OK]` căn phải (`.uidact`). Cùng admin, chỗ này bên trái là "Cancel", chỗ kia bên trái là "Kick".
- **Ai, khi nào**: admin kick học sinh, gỡ giáo viên, mở season mới, unlink Sheet (đều không hoàn tác).
- **Sửa**: trong adModalHTML đặt `ad-close` trước, `ad-ok` sau; `<div class="actions uidact">`. Focus hiện dùng selector nên không đổi.
- **Căn cứ**: CLAUDE 5b nhất quán; ux `confirmation-dialogs`.
- **Rủi ro**: kiểm `tests/admin-actions.test.js` nếu dựa thứ tự.

### C10. Bảng Missing homework 390px: cuộn ngang là mất tên học sinh
- **Bằng chứng**: `.hwa-t` (663) 5 cột trong `.scroll`, không có cột dính; `.hmx` đã sửa ở T11 (742), bảng này thì chưa.
- **Ai, khi nào**: Assistant trên điện thoại xem Status / Submitted / screenshot.
- **Sửa**: `.hwa-t th:first-child,.hwa-t td:first-child{position:sticky;left:0;background:var(--surface);z-index:1;max-width:42vw}`. (Cũng áp cho bảng trong khung chi tiết học sinh, cột Homework; chấp nhận.)
- **Căn cứ**: ux "Table Handling"; đồng bộ với `.hmx`.
- **Rủi ro**: thấp.

## Tiêu chí chấp nhận
1. `Reset prize list` / `Reset XP values` luôn hỏi; chọn Keep thì không ghi gì; nút không nằm sát CTA.
2. `Open missing report` tới đúng báo cáo "Missing after deadline" của bài đó, nút copy đang focus và nhìn thấy.
3. Sửa bài ở cuối danh sách: form hiện ngay trên màn; Cancel thì về đúng hàng cũ.
4. 390px: chọn học sinh ở cuối danh sách thấy ngay chi tiết; Close thì về đúng tên.
5. Ngắt mạng rồi lưu: thông báo lỗi còn đó sau 10 giây, đóng được bằng ×; thông báo thành công vẫn tự tắt.
6. Chỉ dùng bàn phím: mở bài giao, đổi To mark/All, đổi loại báo cáo, focus vẫn ở nút vừa bấm.
7. Dashboard › Homework: bấm tên bài thì tới Classes với bài đó đang mở.
8. Sáng và tối, 390px và ≥ 1280px không tràn ngang trang.

## Căn cứ chung và phần không dùng
- Dùng: ui-ux-pro-max (`search.py --domain ux`: destructive confirm, persistent error, table, focus, empty state; `quick-reference` mục 1, 2, 5, 8, 9, 10); taste `writing.md` (nhãn nút đúng hành động).
- Đã tra, không đề xuất: chọn nhiều/sửa hàng loạt (chưa có việc thật cần), đổi loại biểu đồ (`--domain chart` không thêm gì cho Dashboard mới làm), URL riêng từng màn (đổi kiến trúc), `--design-system` (đã có DESIGN.md), taste `layout-v4` (không đổi bố cục).

## Cần chủ dự án quyết
- **Marking "To mark"**: hiện mới nhất trước. Đổi sang bài chờ lâu nhất trước thì không ai bị bỏ quên, nhưng đổi thói quen. Đề xuất: đổi, riêng trong "To mark".
- **Assistant copy một chạm** ngay từ Dashboard (thay C2): nhanh hơn nhưng dùng dữ liệu đã tải, có thể cũ. Đề xuất: giữ C2.
- **`Refresh and copy` trên iPhone/Safari**: code ghi clipboard sau khi chờ server, Safari có thể chặn và chỉ hiện "Copy is blocked". Cần thử thật; nếu chặn thì tách hai nút `Refresh` rồi `Copy`.
- **Admin › Students**: bảng không có ô tìm, lại trùng Admin › Users khi đã nối Google Sheet. Thêm ô tìm, hay bỏ bảng và để link sang Users?
