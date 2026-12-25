# Rà UI/UX phần học sinh (2026-12-25)

Rà bằng đọc code, chưa xem trình duyệt. Số dòng xấp xỉ: `grep -n` trước khi sửa. ES5, không thêm `data-act` mới, không đổi chấm điểm / dữ liệu / server / rules, không thêm biến màu.
Thứ tự nên làm: S1–S4 (cùng khối click, một lượt) rồi P2 rồi P3. Đổi `md-backend.js` thì đổi `?v=`; tăng `APP_VERSION`.

## P1: cản trở

**S1. Bấm "Home" khi đang trong bài không về Home mà vẽ lại bài, mất câu trả lời.**
- Bằng chứng: click handler `a==='tab'` (~6405) chỉ xoá `NAV.daily`, giữ `NAV.ex` → `renderLib` → `renderPlayer` dựng bài mới (bài 4/5 stage bắt đầu lại).
- Sửa: trong nhánh `tab`, trước `showTab`: nếu `TAB==='library'&&t.dataset.tab==='library'` thì `LMV=null;XED=null`; luôn đặt `NAV={book:null,test:null,skill:null,ex:null}` (giữ `LIBX`). Làm sau cổng S2.
- Kiểm: đang làm Reading, bấm Home → thấy Home (thẻ bài về nhà), không phải bài trống.

**S2. Câu trả lời Reading / Listening mất không báo trước khi rời bài** (chỉ ghi âm và Writing được bảo vệ, ~6402, ~6522).
- Sửa: thêm `workDraft()`: false nếu không phải học sinh, `PV`, hoặc không có `NAV.ex`; true khi (bài thường: `!done&&ex.qs&&blankCount().n<blankCount().t`) hoặc (Listening 5 stage: `LS.ex.id===NAV.ex&&!LS.final` và đã chọn/điền ≥ 1 ô, kể cả ô chưa Check trong `#lsBody`) hoặc (Reading: `RM.ex.id===NAV.ex&&!RM.fin&&!RM.root` và `rmDone()>0` hay có ≥ 1 câu đã trả lời).
- Ở điều kiện `a==='tab'||'nav'||'next'||'daily'`: `if(workDraft()&&uiGate(t,{title:'Leave this exercise?',text:'Your answers are not submitted yet. If you leave, they are lost.',ok:'Leave',cancel:'Stay',danger:true}))return;`. Thêm `workDraft()` vào `busy` của Sign out và vào `beforeunload`.
- Kiểm: chọn 1 đáp án, bấm Home / breadcrumb / mũi tên lùi Reading / đóng tab → có hỏi; chưa chọn gì hoặc đã nộp → không hỏi.

**S3. Làm xong bài về nhà, nút "Next: …" đưa ra khỏi bài về nhà.**
- Bằng chứng: `nextBtns` (~3975) lấy bài kế trong Library (`exIds(NAV.book,…)`); `next` giữ `NAV.asg` cũ, `exCtx` không khớp → làm tự do, học sinh tưởng đang làm bài về nhà. "Back to list" về Library. `dlResultHTML` (~3862) bài Dictation về nhà không có nút đi tiếp.
- Sửa: trong `nextBtns`, khi `!PV&&U.role==='student'&&PCTX`: `S=asgState(asg,U.email)`; `nx` = bài đầu tiên (tính từ sau bài hiện tại, quay vòng) trong `S.ids` có `!S.dm[id]&&id!==NAV.ex`. Có `nx`: `<button class="btn pri" data-act="nav" data-book data-test data-skill data-ex data-asg>Next homework: <title></button>` (lấy bằng `locOf`, `esc`). Không có: `<button class="btn pri" data-act="nav">Back to Home</button>`. "Try again" giữ viền.
- Dictation (`W.mode==='hw'`, có kết quả): nối cùng cụm nút này dưới dòng "Submitted. Your teacher can see this result."
- Kiểm: bài giao 2 bài khác sách: nộp bài 1 → "Next homework" mở bài 2 và có dòng "Counts for …"; nộp bài 2 → "Back to Home".

**S4. Mở bài thì đứng giữa trang; quay về thì mất chỗ; "Try again" đứng ở đáy.**
- Bằng chứng: `nav`, `tab`, `dstart`, `dback`, `retry`, `ls-retry` không gọi scroll (chỉ `next`, `ctx-pick`, `ls-next`, LM có).
- Sửa: biến `HOMEY`. Mở bài từ danh sách (`ne&&!NAV.ex`, hoặc `dstart`): `HOMEY=window.pageYOffset`; vẽ xong `scrollTo(0,0)`. Từ bài về danh sách (`nav` không `ex`, `dback`): `scrollTo(0,HOMEY)`. `tab`: `scrollTo(0,0)`. `retry`, `ls-retry`: `pvTop()`.
- Kiểm: cuộn Home xuống, mở bài → thấy tiêu đề bài; breadcrumb "Home" → về đúng chỗ cũ.

## P2: rõ ràng tốt hơn

**S5. Lưu lỗi báo khó hiểu** "Kept for this session only (no data store)." (~3969, ~8158, ~8874). Đổi cả 3 thành `Not saved. Check your internet and do this exercise again. Homework past its deadline cannot be saved.` và đặt `class="err" role="alert"` (thành công giữ nguyên). Kiểm: grep không còn "no data store".

**S6. Điện thoại: chạm sách ở Home tưởng không có gì xảy ra.** `.lpanel` nằm sau cả lưới 2 cột (`renderLib` ~3354, `lx` ~7844). Sửa: sau `renderLib` khi vừa mở sách: trả focus (`preventScroll`) về `[data-l="book"][data-v]`; nếu `.lpanel` có `top > innerHeight-160` thì `scrollIntoView({block:'start',behavior:reducedMotion()?'auto':'smooth'})`. Kiểm 390px: chạm Cam 19 → thấy danh sách Test.

**S7. Reading điện thoại: tab Passage/Questions trôi mất khi cuộn** (`.ptabs` ~421, `a==='pane'`). CSS `@media (max-width:900px){.ptabs{position:sticky;top:env(safe-area-inset-top,0px);z-index:4;box-shadow:var(--sh-1)}.ptabs button{min-height:44px}}`. JS: trước khi đổi pane lưu `pageYOffset` theo pane, đổi xong trả lại (pane chưa xem: cuộn tới đầu `#player`). Kiểm: đang ở câu 9, xem Passage rồi quay lại vẫn ở câu 9.

**S8. Dictation: trình phát trôi khỏi màn hình khi gõ** (`.dlaud{margin:0 0 12px}`, ô 12 dòng). CSS index.html: `.dlw .dlaud{position:sticky;top:env(safe-area-inset-top,0px);z-index:4;background:var(--surface)}` và `@media (max-width:640px){.dlw:has(#dlText:focus) .dlaud .dl-keys,.dlw:has(#dlText:focus) .dlaud .dl-hint{display:none}}`. Kiểm 390px: cuộn/gõ ở cuối ô vẫn bấm được Play và lùi 3 giây.

**S9. Writing nộp dưới số từ tối thiểu không hỏi** (`submitWriting` ~4406, chỉ chặn 0 từ). Sửa: nếu học sinh và `wordCount(t)<ex.minWords`: `uiGate(nút,{title:'Submit with '+n+' words?',text:'This task asks for at least '+ex.minWords+' words.',ok:'Submit anyway',cancel:'Keep writing'})`; `sub-w` truyền nút vào hàm. Kiểm: 40/150 từ → có hỏi; đủ từ → nộp ngay.

**S10. Luật rời trang Writing nói nhẹ hơn thực tế** ("restarts" nhưng thật ra xoá sạch bài, `leaveEvt` ~6544). Chỉ đổi chữ: banner `Stay on this page until you submit. Switching to another app or tab 3 times deletes your text.`; cảnh báo `You left the page (N/3). The 3rd time deletes your text.`; lần 3 `You left the page 3 times, so your text was deleted. Start again.`

**S11. Thẻ bài về nhà có 2 nút đặc** "I'm done!" và "I need more time" (`actionsHTML` ~2457: khi đủ bài thì mất class `sec`). Sửa: luôn `class="btn more sec"`; khi `ready&&!x.over` thêm trước nút `<span class="hwleft">All exercises done. Turn in your homework:</span>`. Kiểm: chỉ "I'm done!" có nền đặc.

**S12. Điểm stage trông như nút chính bấm được** (`lsDraw` ~8119, `rmDraw` ~8812: `<span class="btn pri lsscore">`). Đổi thành `<span class="pill lsscore">`; CSS `.pill.lsscore{font-size:var(--fs-body);font-weight:600;padding:var(--sp-1) var(--sp-3)}`. Kiểm: sau Check chỉ còn 1 nút đặc (Next / Finish).

**S13. Đăng nhập (`md-backend.js` `ui()`).**
- `show()` đổi `h1` trong card: `Sign in` / `Create your password` / `Teacher sign in` (hiện luôn "Sign in").
- Dưới ô Password học sinh: `<p class="h">Forgot your password? Ask your teacher for a new one.</p>`.
- `say(t,true)` dùng `var(--good,#12703f)` thay `var(--ok,#12896f)` (4.34:1 sáng, 3.83:1 tối → 6.15 / 9.23).
- Lỗi tải Firebase: `Could not start sign-in. Check your internet and reload the page.` (bỏ "md-config.js").

**S14. Flashcards** (`renderCards` ~6755).
- `Due now` dùng `var(--more)` làm chữ: 2.75:1 → `var(--warn)` (5.73 / 9.31).
- `Remove` xoá ngay (`card-del` ~7879): thêm `uiGate(t,{title:'Remove this word?',text:'Its review progress is lost.',ok:'Remove',danger:true})`.
- 390px bảng `min-width:520px` phải cuộn ngang: thêm class `cardt`; `@media (max-width:640px){.cardt{min-width:0}.cardt thead{display:none}.cardt tr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:var(--sp-1) var(--sp-3);padding:var(--sp-3);border-bottom:1px solid var(--line)}.cardt td{border:0;padding:0}.cardt td:nth-child(2){grid-column:1/-1;grid-row:2}}`.

**S15. Inventory bảo "Win prizes on the Lucky Wheel" trong khi học sinh thường không có Wheel** (`renderBag` ~7608, `wheelOn()`). Khi `!wheelOn()`: chữ trống `Nothing here yet. Prizes you receive show up here.`, bỏ ô "Spins".

## P3: nhỏ

- **S16.** `@media (pointer:coarse){#themeBtn,#logoutBtn{min-width:44px}}`; trong `css()` của `dictation/ui.js` thêm `@media (pointer:coarse){.dl-keys{display:none}}` (phím tắt vô nghĩa trên điện thoại).
- **S17.** Settings: đổi / xoá ảnh vẽ lại form, mất tên / SĐT / band / ngày thi đang gõ (`avFrom` ~7734, `st-avclr`). Giữ 4 giá trị trước khi vẽ lại và gán lại.
- **S18.** Error Notebook (`renderErrors` ~6957): bỏ `.btn.bad sm` cạnh tiêu đề, đặt cuối danh sách `<button class="linkish" data-act="en-clear">Delete all errors</button>` (vẫn qua hộp xác nhận); meta "Spaced Repetition System (SRS)" → `Practise each mistake until you remember it`.
- **S19.** Kết quả dưới 70% lặp luật 2 lần (`gradeNow`): câu dưới đổi thành `The correct answers stay hidden until you pass. Review the material and try again.`
- **S20.** Đăng ký: tự chạy `findClass()` khi ô mã `change` và đủ ≥ 8 ký tự; tìm xong focus ô "Your name". Nút "Find my class" giữ.

## Trạng thái sau khi nộp (S3, S12)
```
Desktop                                   390px
[2/3 đúng 67%  · Completed · Passed]      [2/3  67%]
Review: tag tag                           [Completed][Passed]
[Try again]  [■ Next homework: …]         [Try again]
                                          [■ Next homework: …]   (xuống dòng, không tràn; min-height 44px)
```

## Cần chủ dự án quyết (không làm trong đợt này)
1. Writing: rời trang 3 lần xoá bài. Cuộc gọi / kéo thông báo trên điện thoại cũng tính. Giữ, nới, hay chỉ ghi nhận cho giáo viên?
2. Writing khoá thì breadcrumb bị ẩn, điện thoại chỉ ra được qua ☰. Có thêm "Back to Home" không?
3. Lưu nháp Reading/Listening qua lần tải lại trang (liên quan D12, luật 70%). S2 chỉ cảnh báo.
4. Tab Inventory của học sinh khi Lucky Wheel đang ẩn: giữ hay ẩn?

## Nghi ngờ, cần nhìn trình duyệt (chưa phải lỗi đã xác nhận)
- Header 390px: avatar + tên + chấm trạng thái kèm chữ "Not sent yet" + 2 nút + ☰ không xuống dòng, có thể tràn.
- Reading 4 stage: dock dưới cùng cao bao nhiêu khi bàn phím mở (máy nhỏ).
- Daily: dãy hạng `.lad` xuống nhiều dòng ở 390px.
- Sticky S7/S8 với bàn phím iOS; S8 chiếm quá 40% chiều cao thì ẩn thêm `.dl-loop` khi đang gõ.

## Nghiệm thu chung
Sau khi sửa: `node tests/check.js`, `node tests/contrast-rules.js`, `node tests/check.js --all`; thử tay sáng/tối ở 390px và 1280px theo dòng "Kiểm" từng mục; Create › Preview và vai giáo viên không hỏi "Leave this exercise?".

## Lượt cuối (sau khi code S1–S20; rà bằng đọc code, chưa xem trình duyệt)

S1–S20 đúng ý spec, không thấy hỏi xác nhận thừa (trừ S23), không thêm CTA tranh nhau, hộp xác nhận (z 80) nằm trên drawer (z 76). "Change password" không có lỗi cần sửa. Còn 4 mục:

**S21 (P2). Dictation: trình phát dính quá cao.** Cộng từ `css()` ở 390px: padding 24 + hàng nút xuống 2 dòng 98 + thanh tua 48 + "Repeat a part" 55 + gap 20 ≈ 245px. Bàn phím mở còn khoảng 450px nên ô gõ chỉ còn một nửa; ở màn kết quả nó cũng che cố định khoảng 1/3. Sửa trong `<style>` index.html:
- `.dlw .dlaud{position:sticky;…}` → `.dlw:has(#dlText) .dlaud{position:sticky;…}` (chỉ dính lúc đang viết).
- Trong `@media (max-width:640px)`: `.dlw:has(#dlText:focus) .dlaud :is(.dl-hint,.dl-spw),.dlw:has(#dlText:focus) .dlaud .dl-loop:not(:has(.on)){display:none}` (đang lặp đoạn thì vẫn hiện để tắt). Còn khoảng 135px.
- Kiểm 390px: gõ thì chỉ còn nút phát / lùi / tới và thanh tua; bỏ con trỏ thì tốc độ và Repeat hiện lại; màn kết quả trình phát cuộn theo trang.

**S22 (P2). Bài về nhà quá hạn: nút dẫn sai chỗ.** `renderPlayer`, nhánh `lk`: banner nói cần late pass, nhưng nút duy nhất "Back to the list" về danh sách sách, còn nút xin pass nằm trên thẻ ở Home. Sửa: khi `U.role==='student'`, thay bằng `<button class="btn" data-act="nav" type="button">Back to Home</button>` (giữ nút "Do it for …" khi có). Trong `ctxBarHTML`, thêm sau "…with a late pass.": ` Ask for one with “I need more time” on Home.` chỉ khi `!passFor(U.email,C.lock.id)`. Kiểm: mở bài quá hạn → nút về Home, thấy thẻ có "I need more time".

**S23 (P3). Bấm lại đúng bài về nhà đang chọn thì hỏi "Leave this exercise?"** và đồng ý là mất câu trả lời (`ctx-pick`, `.ctxseg`). Sửa: đầu nhánh `ctx-pick`: `if(t.dataset.asg&&t.dataset.asg===PCTX)return;`. Kiểm: bấm nút đang sáng → không có gì xảy ra.

**S24 (P3). Reading 4 stage: dock không nhả dính khi gõ.** Luật `:has(…:focus)` chỉ bắt `.rm>.actions`, còn `.rmdock` là con trực tiếp khác (khoảng 150–170px). Thêm vào cùng `@media (max-width:640px)`: `.rm:has(input[type=text]:focus,input:not([type]):focus,textarea:focus)>.rmdock{position:static}`.

### Bốn nghi ngờ trước
- Header 390px: không tràn ngang. Chữ trạng thái và tên nằm trong flex item co được, tên bị cắt ở 8ch; cùng lắm xuống dòng. Không sửa.
- Daily `.lad`: có `flex-wrap:wrap`, xuống dòng bình thường. Không sửa.
- Dock Reading: xem S24 (bàn phím có thật sự che hay không còn tuỳ máy).
- Sticky với bàn phím: S7 thấp (khoảng 50px), ổn; S8 xem S21. Hành vi trên iOS vẫn cần thử máy thật.
