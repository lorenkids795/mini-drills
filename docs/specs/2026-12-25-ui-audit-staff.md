# Rà giao diện Teacher / Admin / Homework Assistant (2026-12-25)

Chỉ rà code `index.html` (chưa xem trên trình duyệt). Dòng là vị trí lúc rà, định vị lại bằng tên hàm.
P1 = mất dữ liệu / báo sai là đã lưu; P2 = rõ ràng tốt hơn cho việc hằng ngày; P3 = nhỏ.
Đã kiểm: `contrast.js`, `contrast-rules.js`, `ui-audit.test.js` (15/15), `ui-polish.test.js` (10/10) đều PASS. Không nêu lại việc trong spec ui-polish.

## P1

### T1. Đóng hộp chấm bài làm mất điểm và nhận xét đang gõ
- Bằng chứng: bấm nền tối đóng ngay, không hỏi (6392, `#mkModal`). `mkDirty()` (5240) chỉ biết `MK.sp.dirty` / `MK.wc.dirty`; không tính `#mkFb`, sticker, `#mkLink`, thanh band (`MK.wgt`, 6549), tô từ `MK.marks` (5013). Vì vậy Read-aloud không bao giờ "dirty": nút Close và Esc cũng đóng im lặng.
- Người dùng gặp: chấm xong, lỡ bấm ra ngoài, mất hết.
- Sửa: một cờ `MK.dirty` bật ở mọi thay đổi trong hộp (input/change/click mark, sticker), xóa khi lưu xong và khi mở bài; `mkDirty()` đọc cờ này; nhánh backdrop dùng cùng `uiAsk` như Esc; thêm `beforeunload` khi `MK.open && mkDirty()`.
- Kiểm: gõ nhận xét (cả 3 loại bài) rồi bấm nền / Close / Esc đều hỏi; chưa đổi gì thì đóng ngay.

### T2. Import CSV xóa học sinh mà không hỏi, và báo thành công khi lưu lỗi
- Bằng chứng: `importCSV` 5354 xóa mọi dòng `roster` không có trong CSV (trừ `self`, teacher) khi CSV có ít nhất 1 email; chữ hướng dẫn (1884) không nói "thay thế". 5355: `Promise.all(ops).then(fin, function(){localRoster=out;fin()})` nên lỗi vẫn hiện "Imported …". Chỉ xảy ra khi chưa nối Google Sheet.
- Người dùng gặp: dán thêm 1 học sinh mới, cả danh sách cũ biến mất.
- Sửa: trước khi ghi, nếu có dòng sẽ bị xóa thì `uiAsk({danger:true,title:'Replace the class list?',text:'N students not in this CSV will be removed…'})`; lỗi thì hiện "Could not save. Nothing confirmed, try again." và giữ nguyên ô CSV; nút khóa khi đang lưu.
- Kiểm: CSV thiếu người cũ thì có hộp nêu số người; Cancel không ghi gì; giả lập lỗi ghi không hiện "Imported".

### T3. "Added …" dù bài tập chưa lên server
- Bằng chứng: `addExercise` 6151: `dbh.collection('exercises').add(rec).then(fin,loc)`; `loc` đẩy vào `localCustom` rồi chạy `fin` ("Added “…” to …"). Nhánh Replace ngay trên đã báo lỗi đúng.
- Người dùng gặp: tưởng đã thêm, tải lại trang thì mất; học sinh không thấy.
- Sửa: dùng cùng hàm lỗi của Replace (`CP.adding=false; cpWarnUpdate(); toast('Could not save…')`).
- Kiểm: add bị từ chối thì không có chữ "Added", nút Add bấm lại được.

### T4. Các ghi khác báo xong / im lặng khi lỗi
- Bằng chứng: `saveClass` 4821 nuốt lỗi (`then(fn,fn rỗng)`); `cs-status` 6457 toast "Status saved." và `cs-code` 6459 "Join link ready" trước khi ghi xong; `savePrizes` 7501, `pr-code`, `pr-done`, `cp-xdel` cũng nuốt lỗi; `cs-save` (tên/màu lớp) không báo gì.
- Người dùng gặp: gửi mã lớp mới chưa hề lưu (học sinh không vào được); tưởng đã đổi tên / giao quà.
- Sửa: `saveClass(c,patch,okMsg)` toast okMsg trong `then`, lỗi toast "Could not save. Check your internet and try again." (mẫu: `setStuLevel` 4877). Áp cùng kiểu cho prizes, codes, delivered.
- Kiểm: ghi bị từ chối thì luôn có toast lỗi, không có toast thành công.

### T5. Assistant: ghi chú đang gõ bị mất
- Bằng chứng: `hwa-note` 9534 lỗi thì `renderHwa()` vẽ lại `#hwaNote` rỗng; lỗi hiện ở đầu trang, xa ô. Đổi Follow-up (9542) hoặc Refresh cũng vẽ lại và xóa chữ.
- Sửa: giữ nháp `HWA.draft[key]` (lưu khi `input`, đổ lại trong `hwaStuHTML`, xóa khi lưu thành công); lỗi dùng thêm `toast(e.message)`; khóa nút Save note khi đang gửi.
- Kiểm: ngắt mạng, Save note: chữ còn nguyên; đổi Follow-up khi đang gõ: chữ còn.

## P2

### T6. Tìm học sinh chưa nộp: phải dò bảng, không copy được danh sách
- Bằng chứng: `hwMatrixBody` 4788 giữ thứ tự danh sách (chỉ `extSubsHTML` đưa người chưa xong lên đầu); `asgRow` 4803 chỉ có %; Assistant có "Copy missing list" (`hwaReport`/`hwaCopy`), teacher không có.
- Sửa: trong `.adet` thêm dòng tóm tắt "N of M not finished" + `.btn.sm` "Copy missing list" (tái dùng mẫu chữ của `hwaReport`, lấy tên từ `hwRows(a).rows` chưa `fin`); sắp người chưa xong lên đầu.
- Kiểm: mở bài giao thấy ngay số còn thiếu; bấm copy được đúng tên, không có email/điểm.

### T7. Marking: không lọc được bài chưa chấm, chấm xong phải đóng rồi tự tìm
- Bằng chứng: `renderMark` 5266 chỉ có ô Class, xếp theo ngày, bài đã/chưa chấm trộn nhau; `saveGrade` 5301 giữ nguyên hộp.
- Sửa: `.seg` "To mark (n) · All" cạnh ô Class (`data-act` mới `mk-filter`, nhớ trong `MK`); sau khi lưu hiện `.btn.sm` "Next unmarked" cạnh `#mkMsg` (`mk-next`). Hết bài: "All marked".
- Kiểm: chấm 3 bài liên tiếp không phải đóng hộp; số trên seg giảm đúng.

### T8. Rời Classes rồi quay lại là về đầu
- Bằng chứng: `showTab` 6343 đặt `AG.cur=null, AG.open=null` mỗi lần vào tab.
- Sửa: giữ `AG.cur` và `AG.open` (bỏ 2 phép gán đó; `renderAsg` đã tự kiểm lớp còn tồn tại).
- Kiểm: mở lớp + bài giao, sang Marking, quay lại: còn nguyên.

### T9. Form giao bài bị bỏ không hỏi
- Bằng chứng: `asg-cancel` 6467, `cls-back` 6447, `cls-set`, `asg-new`/`asg-edit`, `showTab` 6343 và 6330+ (`HWA_TABS`) đều đặt `AG.form=null` hoặc mở form mới.
- Sửa: cờ `AG.form.dirty` (bật khi input/change trong `.afform`, chọn bài, thêm task); Cancel / Back / Create mới dùng `uiGate` "Discard this assignment?"; đổi tab thì giữ form (cùng T8) thay vì xóa.
- Kiểm: đã chọn bài rồi bấm Cancel thì hỏi; form trống thì đóng ngay; sang tab khác rồi về còn nguyên.

### T10. Thêm teacher / tester / assistant xong là mất mật khẩu vừa tạo
- Bằng chứng: `ad-teacher-add` 9788, `ad-tester-create` 9727 (`adDone` 9164 vẽ lại form rỗng), `ad-as-add` 9557 (`adLoad(true)`). Chỉ có toast "Give X their password"; form thêm không có nút Copy (hộp Change password thì có).
- Sửa: sau khi tạo, hiện `.banner` (không tự tắt, có ×) "email · password" + `.btn.sm` Copy (`ad-copy`), chỉ giữ trong bộ nhớ. `ad-as-add` thêm `adBusy` để không gửi 2 lần.
- Kiểm: Generate, Add: vẫn đọc và copy được mật khẩu; đổi trang con thì biến mất.

### T11. Bảng bài nộp: cuộn ngang là mất tên học sinh (390px, nhiều cột)
- Bằng chứng: `.hmx` (730-732) không có cột dính; dùng ở Classes và Dashboard › Homework.
- Sửa: `.hmx th:first-child,.hmx td:first-child{position:sticky;left:0;background:var(--surface);z-index:1}`.
- Kiểm: cuộn ngang ở 390px tên vẫn đứng yên, sáng và tối.

## P3

- T12. Dashboard: `refreshLive` 6373 gọi `renderDash()` không điều kiện, ô lọc đang mở bị đóng / mất focus. Sửa: bỏ qua khi `activeElement` trong `#v-dash` là SELECT/INPUT (như nhánh errors 6377). Kiểm: mở dropdown khi có dữ liệu mới, không đóng.
- T13. Teacher lưu bài giao không có xác nhận (`saveAsg` → `fin`; Assistant có toast). Sửa: `toast('Assignment saved.')`. Kiểm: lưu xong thấy toast.
- T14. Lỗi Admin hiện ở `#adMsg` cuối trang (`adSay` 9153), nút bấm ở đầu trang dài (tester, assistant, Resume). Sửa: `adSay` thêm `toast(m)` khi có lỗi. Kiểm: bấm Add assistant thiếu email thấy lỗi ngay.
- T15. Vùng bấm < 44px trên cảm ứng: `.cgear` 36px (767), `.xchip button` (724), `.cslv` 34px (140). Sửa: thêm vào `@media (pointer:coarse)` (1708) `min-width/min-height:44px`. Kiểm: đo ở chế độ cảm ứng.
- T16. Prizes › Remove (`pr-rm`) xóa ngay, không hỏi, không hoàn tác. Sửa: `uiGate` danger nêu tên quà. Kiểm: Cancel giữ nguyên.

## Cần nhìn trên trình duyệt (chưa xác nhận)
- Hộp chấm Writing/Speaking ở 390px: nút Save dính đáy, có che `#mkFb` khi bàn phím mở không; `.spm` 2 cột có xếp dọc không.
- `.dbar`/`.adtool` dính (≥ 900px) và `.affoot` dính trong form giao bài ở màn thấp.
- Bảng Prizes, Claims, Missing homework (`.hwa-t`) ở 390px.
- Nút sao / chip chấm Speaking (cao 36px) trên máy cảm ứng.

## Cần chủ dự án quyết
- Giao một bài cho nhiều lớp cùng lúc (ô "Also assign to"): không đổi schema (mỗi lớp một bản ghi) nhưng đổi cách sửa/xóa về sau.
- Teacher xóa được bài giao: đã có ở BACKLOG B11.
- Import CSV (T2): "thay toàn bộ danh sách" (hiện tại, thêm xác nhận) hay chỉ "thêm/cập nhật"? Đề xuất giữ thay toàn bộ + xác nhận.

## Lượt cuối (sau khi code T1–T16)

Đọc code + `git diff`, chưa xem trên trình duyệt. T1–T16: đúng ý. Không thấy hỏi thừa, không thấy nháp lẫn lớp (form gắn `AG.form.cls`, `dropDrafts` khi đăng nhập/đăng xuất, nháp Assistant theo từng học sinh), thanh lọc và cột dính không có lỗi suy ra được từ CSS. Còn lại:

- **T17 (P1) Sửa bài tập: báo "Exercise updated." khi lưu lỗi.** `xSave`: `.set(upd).then(done,done)`; khi `dbh=null` mà `DBON` (attFail) cũng chạy `done()`. Người dùng mất bản sửa mà tưởng đã lưu. Sửa: `saveDoc(write, done)` (giữ form khi lỗi). Kiểm: ghi bị từ chối thì form còn nguyên, chỉ có toast lỗi.
- **T18 (P2) Còn chỗ ghi nuốt lỗi và báo xong trước khi lưu.** `ex-del` ("Exercise deleted." rồi bài vẫn còn với học sinh), `xpSave` ("Saved."), `imgFrom` và `rf-del` (`config/images`, "Frame removed."). Sửa: dùng `saveDoc`, chỉ đổi bản cục bộ và báo trong `ok`. Kiểm: như T17.
- **T19 (P2) "Copy missing list" có thể ghi sai tên khi dữ liệu chưa tải hoặc tải lỗi.** `asgOweHTML` chỉ kiểm `attHas`; nếu `att`/`hwdone` còn đang tải hoặc lỗi thì cả lớp thành "còn thiếu bài" và có thể bị dán vào nhóm lớp. Sửa: thêm `if(liveState(['att','hwdone','roster'])!=='ok')return ''` đầu `asgOweHTML`. Kiểm: `LIVE.att=-1` thì không có nút.
- **T20 (P3) Prizes: gõ Weight ô thứ hai thì bị vẽ lại.** `savePrizes(...,renderPrize)` vẽ lại khi server trả lời, không kiểm ô đang gõ. Sửa: trong `ok`, nếu `activeElement` là `.pzw` thì chỉ toast.
- **T21 (P3) Gõ tiếp trong lúc "Saving…" bài chấm thì chữ đó mất.** `saveGrade` `fin`/`finW` vẽ lại hộp bằng bản đã gửi và xóa cờ dirty. Sửa: khóa nút Save và các ô trong hộp khi đang lưu, hoặc không vẽ lại nếu `MK.dirty` bị bật sau khi gửi.
- **T22 (P3) `.seg` "To mark / All" thấp hơn 44px trên cảm ứng** (quy tắc `pointer:coarse` không gồm `.seg button`). Sửa: thêm `.filters .seg button{min-height:44px}`.

Nghi ngờ trình duyệt đã kết luận từ CSS: `.spm` xếp 1 cột ở màn hẹp (đạt); bảng Prizes, Claims, `.hwa-t` nằm trong `.scroll` nên cuộn trong khung (đạt); `.hmx` cột tên dính có nền `--surface`, đúng cả sáng và tối (đạt). Còn cần nhìn thật: `.spft` ở 390px khi có thêm "Next unmarked" và khi bàn phím mở.
