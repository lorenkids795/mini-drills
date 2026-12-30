# Redline đợt 2 (bộ chuẩn) và đợt 3 (Home + mục Library)

Chuẩn đầy đủ: `2026-12-31-redesign-student.md` mục 3. Số dòng lấy lúc viết, `grep -n` lại. Sửa rule **tại chỗ**, không thêm khối override; rule khai báo nhiều nơi thì sửa hết. Không đặt `transition/animation` ngoài khối `no-preference`. Đã đối chiếu ảnh HEAD `shots/before` (02, 03, 04, 05, 13, 16).
**Căn cứ**: ui-ux-pro-max ux (empty state có hành động, chỉ vị trí đang mở); design-taste-frontend (một CTA, bỏ HOA/vạch trang trí). Bỏ gợi ý đổi font/bảng màu.
Chủ dự án đã quyết: Q1–Q4 làm; Q5, Q7, Q8, Q9 giữ nguyên; Q6 giữ bấm một lần.

## A. ĐỢT 2: làm đúng thứ tự (mỗi bước chạy `node tests/check.js`)
**B1. Token** (`:root`, không có biến màu mới, dark không đổi):
```
--fs-xs:.75rem; --fs-sm:.875rem; --fs-md:1rem; --fs-lg:1.25rem; --fs-xl:1.5rem; --fs-2xl:2rem; --fs-body:var(--fs-sm);
--lh-tight:1.25; --lh-ui:1.45; --lh-read:1.65;
```
**B2. Nền chữ**
| Selector | Giá trị mới |
|---|---|
| `body` | `font-size:var(--fs-md);line-height:var(--lh-read)` |
| `button,input,select` (sau `font:inherit`), `table`, `.pill` | `line-height:var(--lh-ui)`; textarea giữ lh-read |
| `h1,h2,h3,h4` | `line-height:var(--lh-tight)` |
| mọi `font-weight:800` / `font:800` | 700 (cả đăng nhập, leaderboard) |
| link Google Fonts (dòng 17) | IBM Plex Mono `wght@400;500;600` (hết đậm giả, không phải sửa từng số) |
| `.field`, `.chip`, `th`, `.brand small`, `.lbl`, `h4.tk`, `.cstats span`, `.ens span`, `.enb`, `.enlbl`, `.rs-last .lbl2` | bỏ `text-transform:uppercase` và `letter-spacing` |
| `.field` / `.field input,.field select` | `font-size:var(--fs-sm)` / `font-size:var(--fs-md);min-height:44px` (không đụng `.lgform`, `.stform`) |
| `.chip` | `font-size:var(--fs-xs)` |
| `.brand b` (65, và phần `.brand b` ở 723) | `font-size:var(--fs-lg)` mọi bề rộng |
**B3. Component gốc**
| Selector | Giá trị |
|---|---|
| `.btn` | `border:1px solid var(--line-2);padding:var(--sp-2) var(--sp-4)` (min-height 40/44 giữ) |
| `.btn.sm` | `padding:var(--sp-1) var(--sp-3)` (font sm giữ) |
| Thẻ: `.card,.hw,.daily,.lpanel,.rs` | `background:var(--surface);border:1px solid var(--line);border-radius:var(--r-md);padding:var(--sp-4);box-shadow:var(--sh-1),var(--edge)`; ≥1024px `padding:var(--sp-5)`. Bỏ padding cũ ở 225, 254, 413, 971, 1482, 1543, 1828 (`.rs` ≤640 giữ compact) |
| `.hw` / `.daily` | `margin:0 0 var(--sp-5)` |
| `.sechead` / `.sechead h2` | `gap:var(--sp-2);margin-bottom:var(--sp-2)` / `font-size:var(--fs-lg)` |
| `.pagehd` (mới) / `.pagehd h1,.lock` | flex wrap, `gap:var(--sp-2) var(--sp-3);margin:0 0 var(--sp-4)` / `font-size:var(--fs-xl);font-weight:700;margin:0;padding:0;border:0;letter-spacing:0`. Gộp 3 rule `.lock` (646, 723, 724) thành một: hết vạch xanh trái |
| `.subtabs` / `.subtabs button` | `margin:var(--sp-2) 0 var(--sp-4);overflow-x:auto;overflow-y:hidden;scrollbar-width:none` / `flex:none;white-space:nowrap`, `:focus-visible{outline-offset:-2px}` (Dashboard 390 đang tràn, 16px làm nặng thêm) |
| `#whoName>:not(b)+b` (≤640, khối ở ~1536) | ẩn kiểu chỉ cho trình đọc: `position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)`. Chỉ trúng tên HS đứng sau avatar; không có rule này header 390 vẫn 2 hàng dù logo đã nhỏ |
| `.rmtip` (≤640; lỗi có sẵn: tràn phải ở bài Reading) | `position:fixed;left:var(--sp-4);right:var(--sp-4);width:auto;top:auto;bottom:calc(var(--sp-4) + env(safe-area-inset-bottom))` |
| `table` / `th,td` | `font-size:var(--fs-sm)` / `padding:var(--sp-2) var(--sp-3)` (class `.tbl .cards .matrix` để đợt nhân viên) |
| `.rs .sq,.rt .sq` (767–770) | reading `#0b7a55`, speaking `#b1500d`, listening/writing giữ |
| `.tb.t2` / `.tb.t4` (1086) | `#0f766e` / `#b45309` (chữ trắng 5.5:1 / 5.0:1) |
| `.state` (mới) | `display:flex;flex-direction:column;align-items:center;gap:var(--sp-2);text-align:center;padding:var(--sp-6) var(--sp-4);border:1px dashed var(--line-strong);border-radius:var(--r-md);color:var(--muted)`; `h3{color:var(--ink);font-size:var(--fs-md)}` `p{margin:0;max-width:44ch}` |
`function stateHTML(title,line,btn)` trả `<div class="state"><h3>esc(title)</h3><p>esc(line)</p>`+(btn||'')+`</div>`.
**Ngoại lệ, KHÔNG đổi**: `.fcard .big` `clamp(2rem,5.5vw,3.6rem)`; `.dyqt` và `.dyqt b` giữ nguyên clamp; `.rm #rmBody` `calc(1rem*var(--rmfs,1))`; điểm số lớn; đăng nhập, Leaderboard. Ghi các ngoại lệ này và thang mới vào DESIGN.md.
**Để đợt 7**: cỡ chữ viết cứng theo màn, khoảng cách/bo/bóng viết tay, `.iconbtn`+SVG, gộp 8 kiểu tab, 12 class bảng, `style=""`, thẻ của màn làm bài và nhân viên. Đổi "Autopsy"/"Kick"/nền đầu bài làm thuộc đợt màn tương ứng.
**Nghiệm thu ảnh** (390 + 1280, sáng + tối): (1) Home, Flashcards, Error Notebook, Settings không còn nhãn/đầu cột/chip VIẾT HOA (tên người nói trong transcript giữ); (2) nút phụ viền xám, chỉ nút chính đặc; (3) header 390px một hàng (HS chỉ còn avatar, không tên), logo nhỏ hơn tiêu đề trang; (4) tiêu đề trang không vạch xanh; (5) không tràn ngang; chữ nút và tab không bị cắt; (6) mặt flashcard và câu Daily to như cũ; (7) Admin, Create, Marking, bài Reading không vỡ; tip highlight nằm trọn trong màn; tab Dashboard cuộn ngang, không đẩy rộng trang.

## B. ĐỢT 3: Home và Library
**Điều hướng** (không đổi giá trị `TAB`; thêm `var LIBV='home'|'lib'`, chỉ có nghĩa với học sinh; staff luôn coi là `lib` và menu không đổi)
- Menu HS: `['library','Home'],['books','Library'],['cards',…]`; `TABI.books=['r',SKSVG.reading]`. `showTab('books')` → `LIBV='lib';t='library'`; `tabsDraw` đánh dấu `books` khi `LIBV==='lib'`; `uxEnter(id,t+LIBV)`. Đăng xuất: `LIBV='home'`.
| Đường vào | LIBV sau đó |
|---|---|
| menu Home / menu Library | home / lib (bấm lại mục đang mở: đóng bài Learning Materials) |
| `nav` có `data-ex` (mở bài) | giữ nguyên, nên quay lại đúng nơi xuất phát |
| `nav` không có data ("Back to Home" sau bài tập, bài bị khoá) | home |
| `nav` có `data-book`, không `data-ex` (crumbs sách/test/kỹ năng) | lib |
| `lib-tab`, `lm-open`, `lm-back`, `lx` | lib |
| `dback` ("← Back to Home" của Daily) | giữ (home) |
| Nút "Practise in Library" (mới) / "Go to Home" (đợt sau) | `data-act="tab"` `data-tab="books"` / `"library"` |
- `crumbs()` mục đầu: home → "Home" (`nav`); lib → "Library" (`data-act="tab" data-tab="books"`).
- Nút lùi đầu bài Reading (`rmback`, ~9338): `LIBV==='home'` → `data-act="nav"` không data, `aria-label="Back to Home"`; lib → như cũ.
- Test nào đọc nội dung Library của HS phải bấm tab `books` trước. Tăng `APP_VERSION`.

**Thứ tự khối**
```
>=1280  Home                                          390  Home
[pwnote nếu có]                                        [pwnote]
h1 Let's lock in                                       h1 Let's lock in
[Week 12              Due Sun · 2 days][ Daily       ] [Week 12        2 days]
[(Start next: <tên bài>)               ][ 3 day streak] [( Start next: <tên bài> )]
[ row …………………………………………………………… 0% ][ XP ▓▓░ 120 XP ] [ row ]  [ row ]
[ n of m to do.        I need more time][ task, task  ] [ I need more time ]
h2 Recent results (chỉ kỹ năng có kết quả)             [ Daily practice ]  [ Recent ]

Library (cả hai cỡ): h1 Library · [Cambridge | Extra practice] (+ Learning Materials) · sách/thẻ
```
Home không còn tiêu đề "Library", tab, sách. Library không có homework, Daily, Recent. Lưới giữ `.hgrid`/`.hgw` và quy tắc cũ (còn bài: homework trước 3fr/2fr; hết bài: Daily trước). `.hgrid>.daily{margin-top:calc(var(--fs-xl)*var(--lh-tight) + var(--sp-4))}` (rule 1817, giữ trong `@media (min-width:1280px)`). `recentHTML` dùng `<h2>Recent results</h2>`.

**CTA "làm tiếp"** (`nextStep(items)`; tối đa MỘT trên cả Home, nằm dưới dòng đầu của thẻ đó)
1. Duyệt `items` theo thứ tự sẵn có, chỉ lấy assignment `!x.over && !x.turned` (hạn gần nhất trước; late pass đang hiệu lực tính là còn hạn).
2. Trong assignment, theo thứ tự giáo viên giao: id đầu tiên có `!x.dm[id] && !x.wait[id] && !exCtx(id,x.a.id).lock`. Nhãn "Start next: <tên>"; nếu `x.P[id].st==='incomplete'` thì "Finish: <tên>". Nút `.btn.pri.hwnext` mang đúng `data-act="nav"` + data của hàng bài đó.
3. Hết bài Library mà thiếu ảnh bài ngoài: task đầu chưa nộp, không đang gửi: "Upload screenshot: <src hoặc External task>" với `data-act="hw-xopen"`. Hàng đó đang mở thì không vẽ CTA (nút Upload trong hàng là CTA). Thẻ đã có `.hwnext` thì nút Upload trong hàng là `.btn` thường.
4. Đủ bài, chưa nộp: CTA là "I'm done!" sẵn có (`.btn.done`), không thêm nút.
5. Không bước nào (đang gửi hết, hoặc chỉ còn bài quá hạn): không có CTA. Thẻ quá hạn giữ chip "Missing" và "I need more time"; hàng vẫn bấm được.
CSS: `.hwnext{max-width:100%;margin:0 0 var(--sp-3);text-align:left;overflow-wrap:anywhere}`; ≤640 `display:block;width:100%`.
"I need more time": giữ `class="btn more sec"` (test dò), chỉ đổi `.hwact .btn.more.sec{border:0;background:none;color:var(--accent);padding-inline:0;margin-left:auto}`.

**Daily** (`dailyHTML`): `.dstat b,.dstat .flame{font-size:var(--fs-2xl)}` (1477, 1478, 1542); sau số thêm `<small>day streak</small>`, bỏ `aria-label` trên `<b>`; `.dstat{flex-wrap:wrap;justify-content:center;max-width:6rem}` `.dstat small{flex:1 0 100%;text-align:center;font-size:var(--fs-xs)}` (chữ xuống dưới số, không ép thang hạng ở 390); dưới thanh XP `<small>`: `(lv.next-xp)+' XP to '+TIERS[lv.idx+1].name`, `lv.max` → "Top rank".
**Recent** (`recentHTML`): chỉ gọi `rsCell` cho kỹ năng `by[sk].length>0`; không kỹ năng nào → trả `''`. `.rs-grid>.rs:only-child{grid-column:1/-1}`. `.rs` (1482) đổi thành `aspect-ratio:auto;min-height:0` (ảnh 1280: thẻ cao ~377px, nửa dưới trống); rule vuông ở 421–640px giữ.
**Q3** (`libTabsHTML`, `renderLib`): `lmOn = U.role!=='student' || lmData().lessons.some(lmVisible)`. `!lmOn` thì không vẽ tab lm và coi `LIBT==='lm'` như `cam` khi vẽ (không ghi đè localStorage). Tester/staff vẫn thấy; `lmHTML` không đổi.
**Library**: `.sechead` + `margin-top:26px` → `<div class="pagehd"><h1>Library</h1></div>` (cả staff).

**Trạng thái Home** (luôn có h1; cụm "caught up" giữ nguyên vì test)
| Trạng thái | Hiển thị |
|---|---|
| loading | `skHTML()` trong `.hw` như cũ; không CTA; Daily vẫn vẽ |
| lỗi | `stateHTML('Could not load your data','Check your internet.', nút "Try again" data-act="ux-reload")` (sửa trong `liveHTML`) |
| không còn mục nào, từng được giao | "You are all caught up" · "Nothing is due." · `.btn.pri` "Practise in Library" |
| HS mới (lớp chưa có assignment đã bắt đầu) | "You are all caught up" · "Homework from your teacher will appear here." · cùng nút; không có Recent |
| có thẻ nhưng đã xong hết | thẻ "All done ✓", Daily lên trước, không CTA |
| chỉ quá hạn | thẻ "Missing", không CTA |

**Nghiệm thu ảnh**: (1) HS còn bài: đúng một nút xanh đặc, thấy được ở 390×844 không cần cuộn, ghi tên bài; (2) bấm nút vào đúng bài, lùi về Home; (3) menu có Home và Library, mục đang mở đúng; (4) Home không có sách/tab; Library không có homework; (5) mở bài từ Library thì crumbs bắt đầu bằng "Library", nút lùi về đúng test; (6) HS thường không thấy tab Learning Materials, tester thấy; (7) Recent không có ô "No … results yet"; (8) streak ghi "day streak" và có số XP còn thiếu; (9) menu staff không đổi.
