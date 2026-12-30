# Rà UI/UX: các màn làm bài của học sinh (giai đoạn 1, chưa sửa code)

Phạm vi: Reading (bài thường + lesson), Listening (bài thường + lesson 5 bước), Dictation, Writing, Speaking, Daily practice, Unit 0/2, flashcard, Error Notebook, popup từ vựng, kết quả/xem lại. Brief: `2026-12-31-redesign-brief.md`.
Cách rà: đọc code (`index.html`, `dictation/ui.js`), rồi đối chiếu ảnh chụp bản demo của `qa-reviewer` (390/1280, sáng/tối: Reading, hai lesson, Writing, hộp xác nhận, kết quả); các màn còn lại **chưa xem**. Số dòng xấp xỉ, `grep -n` trước khi sửa.
Token/component chung: theo bộ chuẩn của `ui-designer` (`2026-12-31-redesign-student.md`), mục 3 của file đó), cách áp dụng ở mục 6.

**Căn cứ**: ui-ux-pro-max `ux` (Submit Feedback, Error Placement, Sticky: không che nội dung); taste "Start inside the task / Keep controls by results / Critique the biggest issue first". Bỏ: `--design-system`, eight sections, mọi gợi ý đổi font, màu, thư viện.

## 1. Phát hiện (xếp theo tác động)

`ID | màn / vai trò | hàm, selector (dòng) | vấn đề người dùng gặp | lăng kính | đề xuất | tác động | công | rủi ro`

| ID | Màn / vai | Bằng chứng | Vấn đề | LK | Đề xuất | TĐ | Công | Rủi ro |
|---|---|---|---|---|---|---|---|---|
| W01 | Listening lesson / HS | `lsCheck` (8829), `lsAct` `ls-retry`; so `rmCheck` (9560), `a==='submit'` (7048) | Bấm "Check answers" là chấm ngay dù còn ô trống; dưới 70% thì "Try again" xóa hết câu của bước. Reading lesson chặn và nhảy tới câu thiếu, bài thường thì hỏi xác nhận: 3 cách cho 1 việc | 4, 9 | Còn câu trống thì `uiGate` "Check with N blank answers?" (cancel "Keep working", đưa focus tới ô trống đầu). Câu highlight 2.1 tính "đã làm" khi có ≥ 1 từ được chọn | 5 | S | Thấp; không đổi `lsGrade` |
| W02 | Writing / HS | `leaveEvt` (4629), `showWL` (4628), `#wLock` trong `renderWriting` (4680) | Cảnh báo "Left 2/3" và "your text was deleted" chỉ nằm ở banner đầu trang; đang gõ ở ô dưới (nhất là 390px) thì không thấy, lần thứ 3 mất bài | 4, 6 | Thêm cùng câu đó ngay trên `#wText` (`role="alert"`, `.err`, gap `--sp-2`) và toast lỗi khi quay lại. Giữ nguyên luật 3 lần | 5 | S | Thấp |
| W03 | Writing vừa nộp / HS | `doneHTML` trong `submitWriting` (4740): `nextBtns(true)` | Ngay sau khi nộp, nút đặc là "Back to Home / Next" trong lúc AI còn chấm; không có "Write a new version" (chỉ có khi mở lại bài). Đứt bước sửa lỗi | 4, 9 | Thêm "Write a new version" (`w-new`) cạnh nút đi tiếp; AI tìm thấy lỗi thì nút này `.pri`, nút đi tiếp thành `.btn`; không có lỗi thì giữ như cũ | 5 | S | TB: `w-new` cần id bài vừa gửi (`lastRef.id`) và text đã vào `mySubs` |
| W04 | Reading lesson 390px / HS | CSS `@media (max-width:899px)` `.rmdeep` (~1371), `.rm .rmtop` (1171), `.rmdock` (1349) | Passage cao 46dvh nhưng không dính, cuộn trang xuống câu hỏi là mất; header dính + dock 3 tầng (tiến độ, ô số, nút) ăn phần lớn màn. Bài Reading thường lại dùng tab Passage/Questions | 3, 5, 9 | Dưới 900px dùng `.ptabs` như bài thường (nhớ vị trí bằng `PANEY`); bước Pronouns mở câu hỏi bằng `.msheet`; header 1 hàng; dock 2 hàng | 5 | M | TB: highlight, kéo thả, `rmGoQ`, `rmKeep`; cần xem máy thật |
| W05 | Writing < 1280px / HS | `.wsplit` chỉ trong `@media (min-width:1280px)` (~1819); `t1On` luôn `false` (4406) | Laptop nhỏ, tablet, điện thoại: đề và biểu đồ trôi mất khi viết, phải cuộn qua lại (trái DESIGN nguyên tắc 7) | 3, 5 | Chia 2 cột từ 1024px; dưới đó thêm nút `.btn.sm` "View task" cạnh bộ đếm từ, mở đề + biểu đồ trong `.msheet` (trong trang nên không kích luật rời trang) | 4 | S-M | Thấp; thử biểu đồ trong sheet 390px |
| W06 | Mọi bài thường / HS | `crumbs` (2617), `exHeadHTML` (4209), `.exhd` (~1831), `renderWriting` xóa `#crumbs` | Kỹ năng hiện 3 lần (crumb, icon, chip), tên bài 2 lần; ở 390px đẩy câu 1 xuống. Đường quay lại có 5 kiểu (crumbs, `.rmback`, "← Back to Home", "← Back to my cards", "End review") | 1, 3, 9 | Theo chuẩn `.pagehd.exhd` + `.pgback` (`.linkish` "← nơi về") + h1 `--fs-lg` + `.pgmeta`; thay crumbs khi đang làm; bỏ `.chip`; giữ icon kỹ năng (nền tô: mục 3) | 4 | M | TB: `SCR_BAR` có `.crumbs`; Writing đang khóa (xem mục 3) |
| W07 | Kết quả bài thường + lesson / HS | `gradeNow` (4236), `.exdock:has(#submit:disabled){position:static}` (~1853), `lsDraw` (8811), `rmDraw` | Sau khi chấm, nút Submit mờ + "10/10 answered" vẫn chen giữa câu hỏi và điểm; điểm ở đáy, không có lối tới câu sai | 3, 4, 9 | Ẩn `.exdock` sau khi chấm; thêm `.btn` "Review mistakes (N)" cuộn + focus `.opt.bad,.gap.bad,.msel.bad` đầu tiên; lesson: link "N to review" cạnh `.lsscore`. Khi bị giữ đáp án (chưa đạt) thì không hiện | 4 | S | Thấp; không đổi logic giấu đáp án |
| W08 | Listening lesson 390px / HS | `.ls .lsbar` 5 cột bằng nhau + `ellipsis` (~1152); `STG` (8619) | Mỗi cột ~63px, nhãn thành "1. Voc…", "✓ Auto…", không biết đang ở bước nào | 2, 3 | ≤ 640px: bước hiện tại có đủ chữ (cột `auto`), bước khác chỉ số hoặc ✓, tên đầy đủ để ở `.sr` | 4 | S | Thấp |
| W09 | Reading lesson, LM, Daily / HS | `rmStepSelHTML` (9300) `disabled`; `.lsbar`, `.lusteps` | Thanh bước có 3 kiểu; ở Reading là menu thả mà HS không chọn được gì (trông bấm được nhưng không) | 4, 5 | Theo chuẩn `.stepbar > .stepbtn` thay `.lsbar`, `.lusteps`, `.rmstepsel` (xong "✓ ", khóa có lý do, 390px cuộn ngang). `.dyst` là chấm tiến độ, giữ, thêm ✓/✗ để không chỉ bằng màu. Bỏ select cần chủ dự án duyệt | 3 | M | TB: đang theo Option A đã chốt |
| W10 | Writing xem lại / HS | `renderSubmittedWriting` (4665), `markAnswer`, `correctionsHTML` (4475) | Bài viết 250 từ hiện 2 lần (bản tô đỏ, rồi bản "Corrections") + bản đã sửa gập; phải cuộn rất dài mới tới danh sách lỗi | 1, 9 | Phía HS: đưa bản gạch/sửa vào đúng chỗ "Your answer", bỏ khung thứ hai; danh sách lỗi ngay dưới. Hộp chấm của GV giữ nguyên | 3 | S | Thấp; chạy test feedback |
| W11 | Kết quả mọi kỹ năng / HS | `resultStateHTML` (4229) chỉ bài thường; `lsFinish` (8843), `rmFinal` (9500), `.dlsum` | Lesson không nói Passed/Not passed; 4 kiểu khối kết quả | 1, 5 | Theo chuẩn `.result` + `resultStateHTML`: `.score b` `--fs-2xl`, `.pill` "✓ Passed / ✗ Not passed", 1 câu luật 70%, 1 `.pri` (đạt: Next; chưa: Try again). Chỉ đổi hiển thị. `.dlsum` nằm trong `.result`, chi tiết là hàng số không hộp | 3 | M | Thấp |
| W12 | Unit 0/2 / HS | `luGuided`, `.lusteps` `title` khi khóa (3278, 3570) | Bước viết có nhiều nút viền ngang hàng, không rõ bấm gì tiếp; lý do khóa bước chỉ ở `title` (cảm ứng không thấy) | 3, 4 | Nút của thẻ chưa xong đầu tiên là `.pri` (dùng `.lucard.cur`); 1 dòng `.lunote` dưới thanh bước nói cách mở bước kế | 3 | S | Thấp |
| W13 | Speaking / HS | `recInner` trạng thái `done`, `spSync`, `.btn.pri.sm` "Use this recording" | Dừng ghi tưởng là xong; phải bấm thêm "Use this recording", lời nhắc nằm tít dưới cạnh Submit | 4, 6 | Ngay trong recorder trạng thái `done`: "Not uploaded yet" cạnh nút (dùng `.saved`); giữ 2 bước (xem mục 3) | 3 | S | Thấp |
| W14 | Bài thường ≥ 1280px / HS | `.pane.single.exl,.exs,.dlw,.dyq{max-width:1240px}` (1893); `.para` không giới hạn | Dòng câu hỏi/bài đọc quá dài; trái DESIGN (1 cột ≤ 1080px, văn bản ≤ 72ch) | 2 | `max-width:1080px`; `.player .para{max-width:72ch}` | 2 | S | Rất thấp |
| W15 | Error Notebook / HS | `renderErrors` (7610): `enrvbox` rồi vẫn vẽ cả danh sách | Đang ôn thì thống kê và danh sách lỗi (kể cả đáp án khi nhóm đang mở) vẫn nằm dưới, phân tán | 9 | Khi `EN.rv`: chỉ vẽ hộp ôn + "End review" | 2 | S | Thấp |
| W16 | Listening lesson / HS | `.lshw` `role="button"` trong `lsBody` | Từ đã chọn chỉ báo bằng nền vàng, trình đọc màn hình không biết | 5 | Thêm `aria-pressed`, cập nhật trong `ls-hw` | 2 | S | Không |
| W17 | Bài thường, Writing, LM / HS | `.exl>.mq,.qpane>.mq,…{border:1px solid …}` (~1835) trong `.pane`; `.luq` trong `.lucard` trong `.lmshell` | Thẻ có viền lồng 2-3 lớp; ở 390px mất bề ngang cho câu hỏi và trông rối (trái chuẩn thẻ) | 1 | Bỏ viền trong, ngăn câu bằng `border-bottom:1px solid var(--line)`, cách `--sp-4`; giữ số câu đổi màu khi đã làm (`.an .qn`). Kèm: TRUE/FALSE/NOT GIVEN ở 390px xếp 3 ô đều nhau hoặc 2+1 cân (ảnh 04: "Not Given" lẻ dòng). Reading lesson đã làm vậy (`.rm #rmBody .lsc{border:0}`) | 3 | S | TB: khung câu hỏi có màu là chủ ý của đợt "Exercise screens" |
| W18 | Reading lesson 390px / HS | `.rmtools{display:flex}` không xuống dòng (1179), `.rmtip` `right:0`; ảnh 05 (scrollWidth 426) | Thấy trên ảnh: nút bánh răng bị đẩy ra ngoài màn hình, hộp tip tràn phải, trang cuộn ngang | 5 | ≤ 640px: `.rmstepsel{flex:1 1 0;min-width:0}`, `.rmtools{width:100%}`; kiểm lại tip không tràn | 5 | S | Thấp |
| W19 | Kết quả bài làm / HS | `.pane .result .score b{color:var(--ex,…)}` (~1884); ảnh 09 | "0/5" tô xanh lá (màu kỹ năng Reading) cạnh "Not passed": đọc như đúng | 1, 4 | Điểm số dùng `--ink`; đạt/chưa đạt chỉ do `.pill` ✓/✗ và màu `--good/--bad` | 4 | S | Không |

## 2. Ổn, giữ nguyên
- Daily practice: một câu một màn, ✓/✗, chân nút cố định không xê dịch (`.dyft`); nên lấy làm mẫu.
- Dictation: audio dính và tự gọn khi mở bàn phím, giữ bản nháp, xác nhận trước khi nộp, kết quả gọn có "Write it again" ngay dưới điểm.
- Bài thường: tiến độ + Submit dính đáy, nhả khi gõ; hỏi khi còn câu trống; hỏi khi rời bài làm dở; phản hồi đúng/sai có ✓/✗ và đáp án cạnh ô.
- Flashcard: một thẻ một việc. Popup từ vựng: đóng bằng ×, Esc, bấm ngoài. Trạng thái đang gửi / gửi lỗi / "Not sent yet" của Writing, Speaking rõ.

## 3. Cần chủ dự án quyết (đề xuất in đậm)
1. W01: còn ô trống thì **hỏi xác nhận** hay chặn hẳn như Reading lesson.
2. "Try again" đang xóa hết câu của bài/bước. Có giữ câu đúng không: **giữ như cũ** (đụng luật 70%).
3. Writing đang làm không có nút quay lại (crumbs bị xóa). **Thêm nút quay lại** (nháp vẫn lưu) hay giữ để HS không rời trang.
4. W09: đổi menu bước của Reading (Option A đã chốt) sang thanh bước: **đổi**.
5. Speaking tự tải lên ngay khi dừng ghi (bỏ 1 bước): **chưa**, chỉ thêm nhắc (W13).
6. Listening bài thường: cho xem transcript sau khi đạt (tính năng mới, hiện HS không xem được): **nên có**.
7. Tên bước "Autopsy" khó hiểu với HS: **đổi "Traps"** (chỉ nhãn hiển thị).
8. Chuẩn đầu màn bỏ nền tô màu kỹ năng của `.exhd` (đợt "Exercise screens" đã thêm có chủ ý): **bỏ nền, giữ icon màu**.

## 4. Trình duyệt
Đã thấy trên ảnh: W08 (nhãn "1. Voc…", "2. Aut…"), W04 (dock + header dính chiếm chỗ), W06 (390px: câu 1 bắt đầu ở khoảng y=710 trên màn cao 844), W07 (Submit mờ còn đó), W05/W02 (390px: banner cảnh báo và biểu đồ nằm trên ô viết; chữ trục biểu đồ rất nhỏ, nên tăng cỡ trong sheet "View task"). Writing 1280px hai cột ổn.
Còn phải xem máy thật:
- 390px mở bàn phím (iOS/Android): `.lsbar`, `.abar`, `.rmtop` còn dính ở trên có chừa đủ chỗ cho ô đang gõ không.
- Writing: `window blur` trên điện thoại có đếm nhầm (kéo thanh thông báo, gợi ý bàn phím) thành "rời trang" không.
- Popup `.vpop` (đáy, z 60) che dock; tương phản chữ `.lshw.tg`, `.dtask.dn` ở tối; Dictation, Speaking, Daily, Unit 0/2, flashcard, Error Notebook.

## 5. Thứ tự làm (lát nhỏ; đều sửa `index.html` nên làm lần lượt)
| Lát | Gồm | Công | Biết đã tốt hơn khi |
|---|---|---|---|
| 1 Writing an toàn + sửa bài | W02, W03 | S | Cảnh báo thấy được ngay chỗ gõ; nộp xong có đường viết lại |
| 2 Chấm và xem lỗi | W01, W07 | S | Không bị chấm khi còn trống mà không hỏi; 1 bấm tới câu sai |
| 3 CSS gọn + lỗi nhìn thấy | W18, W19, W08, W14, W16, W17 (làm đầu tiên) | S | Đọc được tên bước ở 390px; dòng ≤ 72ch |
| 4 Writing bố cục | W05, W10 | S-M | Xem đề khi đang viết; bài viết chỉ hiện 1 lần |
| 5 Reading điện thoại | W04 | M | Đổi Passage/Questions 1 chạm, không mất chỗ (xem máy thật trước) |
| 6 Khung chung màn làm bài | W06, W11, W09 | M | Một header, một thanh bước, một khối kết quả; quyết định 3, 4, 8 đã chốt |
| 7 Việc lẻ | W12, W13, W15 | S | Mỗi bước chỉ một nút đặc |

Tiêu chí chung cho mọi lát: 390px và ≥ 1280px, sáng/tối, một nút `.pri` mỗi vùng, khoảng cách `--sp-*`, không đổi chấm điểm, dữ liệu, XP, quyền; lúc làm bài nội dung đứng yên.

## 6. Áp bộ chuẩn chung cho màn làm bài (làm cùng lát tương ứng, không đặt tên riêng)
- Nút: `.vx .spk .mab .rmsetx .abtn` và ký tự × ▶ ⏸ thành `.iconbtn` + SVG nét (lát 7); `.btn.sec`, `.btn.done` bỏ theo chuẩn. Một `.btn.pri` mỗi vùng.
- Trống: "All caught up" (`reviewHTML`), "No cards yet" (`renderCards`), "No errors yet" (`renderErrors`), Dictation chưa mở được, thành `.state`; tải giữ `.ux-skel`.
- Tab: `.ptabs` thuộc `.seg` (W04 dùng đúng kiểu này); `.cardt` thành `.tbl.cards`.
- Cỡ chữ 1.05/1.07/1.1rem của màn làm bài về `--fs-md`/`--fs-lg`; đậm 800 (`.lun`, `.lsflash .lsfh`) về 700.
- Cỡ ngoại lệ: chữ bài đọc `calc(var(--fs-md)*var(--rmfs,1))`; từ flashcard, từ trong câu Daily, điểm số = `--fs-2xl`. Chữ flashcard (tới 3.6rem) và Daily (tới 3rem) sẽ nhỏ đi thấy rõ, cần xem trên trình duyệt.
- Trong thẻ tách khối bằng đường kẻ 1px `--line`; khối lõm dùng `--bg`; không dùng `--surface-2` ở giao diện sáng (trùng #fff).
- Thanh hành động: giữ `.exdock`, gộp `.rmdock` và `.ls>.actions,.rm>.actions` (tiến độ, ô số nếu có, nút phụ, 1 `.pri` bên phải; nhả dính khi gõ trên điện thoại; 390px tiến độ một hàng riêng). Sau khi chấm thì ẩn hẳn (W07). Làm cùng lát 6, riêng Reading điện thoại ở lát 5.
- Rủi ro khi đổi tên class: `rmFit`/`rmDockSync` bám `#rmDock`, `uiFocus('.ls>.actions …')`, `SCR_BAR`, và các test `lm-*`, `ui-student`, `create-*` đang dò tên cũ.
