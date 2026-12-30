# Redesign giai đoạn 1: hệ thống thiết kế (A) + màn học sinh (B)

Rà bằng đọc code và đếm trong `index.html`, `dictation/ui.js`; **chưa xem trình duyệt**. Số dòng là bản đang làm, `grep -n` lại trước khi sửa. Đây là kế hoạch, không phải redline.
**Căn cứ**: brief 9 lăng kính; ui-ux-pro-max ux (empty state có hành động, chỉ vị trí đang mở, tiến độ nhìn thấy được); design-taste-frontend (bỏ eyebrow/chữ HOA, bộ ba thẻ trang trí, glow mới; một chủ thể mỗi màn). Bỏ quy tắc landing page, đổi font/bảng màu (trái DESIGN.md).

## 1. Hướng thị giác: "vở luyện đề có bút dạ"
1. Trang gọn như vở: nền xám xanh, thẻ trắng phẳng, mực navy, ít viền, một màu xanh cho hành động.
2. Nét riêng duy nhất: **bút dạ vàng `--hl`** (đã có ở logo) đánh dấu "việc tiếp theo / đang ở đây"; không dùng trang trí chỗ khác.
3. Điểm, streak, XP là số Plex Mono to, thẳng cột. Màu `--sk-*` chỉ khi nói về kỹ năng.
4. Giữ: hai font, sáng/tối, ảnh đăng nhập, podium Leaderboard, 10 hiệu ứng, nút giữ để xác nhận.
5. Bỏ: chữ HOA nhỏ, đậm giả 800, nút phụ viền đen, vạch màu trái tiêu đề, thẻ lồng thẻ, ký tự làm icon.

## 2. Số đo hiện tại
| Hạng mục | `<style>` index.html | Ghi chú | Đích |
|---|---|---|---|
| Cỡ chữ | 76 giá trị / 546 lần; 162 khai báo không dùng token | thêm `body` 15px | 6 bậc + số lớn đăng nhập/leaderboard |
| Đậm / line-height | 5 (800 x17) / 29 | font chỉ nạp 400–700, mono 400–500 | 4 / 3 |
| Khoảng cách | 83 giá trị px/rem/em, 1559 lần; token 156 lần (9%) | 6px x214, 10px x202, 14px x132 | chỉ `--sp-*` |
| Bo góc / bóng | 27 / 38 | 9, 10, 14, 18, 22px | 4+pill / 3+ring |
| Hex ngoài `:root` | 85 lần, 24 màu (58 là đăng nhập/leaderboard); 64 `rgb()` | | chỉ giữ màu cố ý |
| Thẻ | ~106 selector viền+nền+bo; 29 kiểu padding thẻ | | 1 thẻ + 3 biến thể |
| Nút | ~113 selector; 12 kiểu nút icon | | 5 kiểu |
| Bảng / tab / trống | 12 class bảng / 8 kiểu tab / 6 kiểu trống + `p.saved` x73 | 245 `style=""` | `.tbl` / 3 / `.state` |

## 3. (A) Bộ chuẩn
**Chữ**: `--fs-xs .75rem` · `--fs-sm .875` · `--fs-md 1` (body) · `--fs-lg 1.25` · `--fs-xl 1.5` (mới) · `--fs-2xl 2rem` (mới). `--lh-tight 1.25 · --lh-ui 1.45 · --lh-read 1.65`. Đậm 400/500/600/700.
**Tiêu đề**: trang `h1` xl/700 · khối `h2` lg/700 · trong thẻ `h3` md/600.
**Thẻ**: surface, 1px `--line`, `--r-md`, padding `--sp-4` (≥1024: `--sp-5`), `--sh-1`; `.click` (hover `--sh-2`) `.sel` `.dashed`. Trong thẻ tách khối bằng đường kẻ 1px `--line`, khối lõm dùng `--bg` (sáng `--surface-2` trùng `--surface`).
**Nút**: `.btn` (viền `--line-2`, 3:1) · `.btn.pri` (1/vùng) · `.btn.bad(.hold)` · `.btn.good` · `.btn.sm`, cùng `.linkish`, `.iconbtn`. Cao 40, cảm ứng 44.
**Tab**: `.subtabs` (chia phần trang) · `.seg` (lọc/chế độ) · `.chips` (nút rời).
**Form**: nhãn chữ thường sm/600 `--muted`; ô cao 44, `--line-2`, `--r-sm`; điện thoại chữ 16px.
**Cỡ ngoại lệ**: chữ bài đọc `calc(var(--fs-md) * var(--rmfs,1))`; từ flashcard, từ của câu Daily, điểm số = `--fs-2xl`; đăng nhập, Leaderboard giữ cỡ riêng.
**Trạng thái**: tải = `.ux-skel`; trống/lỗi = `.state` (mới, tên chưa dùng): 1 tiêu đề + 1 câu + 1 `.btn`.

| Cũ | Mới |
|---|---|
| .62–.72rem, 10–12px, `--fs-xs` | `--fs-xs` |
| .8–.95rem, 13–14px, `--fs-sm`, `--fs-body` | `--fs-sm` (`--fs-body` thành alias rồi bỏ) |
| 15–17px, 1.05–1.12rem | `--fs-md` |
| 1.15–1.45rem / 1.5–1.8rem / 1.9–3.2rem | `--fs-lg` / `--fs-xl` / `--fs-2xl` |
| 4–5 / 6–9 / 10–12 / 13–18 / 20–26 / 28–40px | `--sp-1` / `-2` / `-3` (trong nhóm: `-2`) / `-4` / `-5` / `-6` |
| bo 2–6 / 8–10 / 12–14 / 16–22px | `--r-xs` / `-sm` / `-md` / `-lg` |
| bóng viết tay | `--sh-1`, `--sh-2`, `--elev-shadow`, ring |
| `.btn.sec` `.btn.more` / `.btn.done` | `.btn` / `.btn.good` |
| `.ib .spk .vx .sbx .mab .rmsetx .wccd .x`, ký tự ☰ × ⎋ ▶ | `.iconbtn` + SVG nét |
| `.ptabs .ltabs .spmx .mode` / `.ctab .lustep` | `.seg` / `.chips` |
| `.empty .lmempty .lbempty .rs-empty .wcempty`, `p.saved` dùng làm trống | `.state` |

### Mẫu dùng chung cho màn làm bài và màn nhân viên (tên class chưa dùng, hoặc class sẵn có)
| Mẫu | Class | Quy tắc |
|---|---|---|
| Đầu màn con | `.pagehd` + `.pgback` `.pgmeta` (bài làm: `.pagehd.exhd`) | 1 hàng: "← nơi về" (`.linkish`, thay crumbs khi làm bài) · `h1` (`--fs-lg` khi làm bài) · meta `--fs-sm --muted` bên phải; 390: meta xuống dòng; bỏ `.chip` và nền tô, giữ icon kỹ năng |
| Thanh hành động | `.exdock` (gộp `.rmdock`, `.ls>.actions`, `.rm>.actions`) | dính đáy: `.rmdprog` · `.rmpal` (nếu có) · nút phụ · 1 `.btn.pri` phải; padding `--sp-3` + safe-area; nhả dính khi đang gõ (điện thoại) và sau khi nộp; 390: tiến độ 1 hàng riêng |
| Thanh bước | `.stepbar` > `.stepbtn` (thay `.lsbar .lusteps`, `.rmstepsel`) | đang ở: nền `--ink` chữ `--bg` + `aria-current="step"`; xong: "✓ "; khoá: disabled + lý do; cao 40/44; 390: cuộn ngang, bước hiện tại trong tầm nhìn; không pill lướt. `.dyst` (chấm tiến độ Daily, không bấm) giữ, thêm ✓/✗ |
| Kết quả | `.result` (`resultStateHTML`; `.dlsum` nằm trong) | thẻ r-md: `.score b` mono `--fs-2xl` · `.pill` "✓ Passed" / "✗ Not passed" · 1 câu luật · chi tiết là hàng số không hộp · 1 `.btn.pri` (đạt: Next; chưa: Try again) + `.btn` phụ; bỏ viền trên 2px; giữ `showResult` |
| Đúng/sai | sẵn có | ✓/✗ + `--good(-bg)` / `--bad(-bg)`, ngay cạnh câu |
| Bảng | `.scroll>.tbl` (`.cards` `.matrix`) | `--fs-sm`, `--lh-ui`; th `--fs-xs` 600 `--muted` chữ thường; th/td `--sp-2 --sp-3`, viền dưới 1px `--line`; `.num` mono tabular canh phải; `.cards` ≤640: tr thành khối `--sp-3`, `td[data-l]` làm nhãn, thead ẩn kiểu `.sr`, nút góc phải 44; `.matrix`: cột đầu dính, tiêu đề cột ≤140px 2 dòng |
| Thanh lọc | `.filters` (gộp `.hwa-bar .adtool`) + `.fcount` | gap `--sp-3 --sp-2`, ô cao 44, cách nội dung `--sp-4`; ≤640: tìm + 1 lọc hiện, còn lại trong `details.fmore` |
| Form dài | `.afform` + `.formfoot` (= `.affoot`) | max 720px, gap `--sp-4`; chân dính: trạng thái trái, nút phải |
| Đếm việc chờ | `.pill.ncount` | `--fs-xs` 700, `--accent` / `--accent-ink`, cao 20; 0 thì ẩn; tên truy cập "Marking, 7 to mark"; rail thu: góc icon |
| Trạng thái | `.pill` `.ok .pend .bad` | luôn có chữ; ok = Done, Marked · pend = Late, Incomplete, To mark · bad = Missing, Not counted · mặc định = Not yet, In progress, Not sent (màn nhân viên; riêng "Not sent yet" của bài học sinh đang chờ gửi giữ `.pend`). Menu nhóm `.adnav` giữ nguyên (không thuộc 3 kiểu tab) |
| Hộp chấm | `.modal>.mbox.wide` + `.mfoot` | `min(1100px,94vw)` x `min(88vh,…)`, 390 toàn màn; foot dính: trạng thái · `.btn` · 1 `.btn.pri` đổi Save → Next submission (chỉ sau khi server xác nhận) |
| Việc cần làm | `.card.todocard` | số mono `--fs-2xl` · nhãn sm · 1 `.btn.sm`; lưới `minmax(200px,1fr)` cao bằng nhau; 0: "✓ Nothing to mark", không nút |

## 4. (A) Phát hiện
`ID | màn/vai | chỗ (dòng) | vấn đề | lăng kính | đề xuất | tác động | công | rủi ro`
- A01 | mọi vai | `h4.tk.sect .bk b .lgart h2`; link Google Fonts | 800 và mono 600 bị trình duyệt giả đậm, chữ nhòe | 2,9 | 800→700, mono 600→500 | 3 | S | thấp
- A02 | mọi vai | `body` 15px, `:root` | 76 cỡ, hai "cỡ thân bài" lệch 1px, không thấy bậc | 1,2 | thang mục 3 | 4 | L | vừa: chữ xuống dòng khác
- A03 | mọi vai | `.btn` (131) | mọi nút phụ viền `--ink` đậm, tranh với nút chính | 1,4 | viền `--line-2` | 4 | S | thấp
- A04 | mọi vai | `.sechead h2 .lock .daily h2 .dyhd h2 .lbtop h2` | ≥5 kiểu tiêu đề trang, không có `h1` | 1,3 | `.pagehd h1` một kiểu | 4 | M | test dò chuỗi
- A05 | mọi vai | `.empty…`, `p.saved/p.muted` | trống/lỗi mỗi nơi một kiểu, thường không có việc làm tiếp | 4,6 | hàm `stateHTML(title,line,btn)` | 4 | M | thấp
- A06 | HS, GV | `.chip` (137), `.field` (135), `.ens span` | VIẾT HOA 27 chỗ, kể cả tên bài giáo viên đặt | 2,9 | bỏ `uppercase` + `letter-spacing` | 3 | S | thấp
- A07 | HS | `.rs .sq.sk-*` (766–769), `.tb.t2/.t4` (1085) | chữ trắng 3.5:1 (Reading), 4.1 (Speaking), 3.2 (tier 4), 4.3 (tier 2) | 2 | #0b7a55 (5.3), #b1500d (5.2), #b45309 (5.0), #0f766e (5.5) | 3 | S | màu đã chốt: hỏi
- A08 | mọi vai | `.brand b` 2rem (65) | header cao, đẩy nội dung, nhất là 390px | 5 | `--fs-lg`, header 1 hàng | 3 | S | thấp
- A09 | mọi vai | khoảng cách toàn CSS, 245 `style=""` | nhịp không đều, sửa một chỗ lệch chỗ khác | 1 | chuyển theo từng màn, không thay hàng loạt | 3 | L | vừa
- A10 | mọi vai | thẻ, bo, bóng | viền trong viền, mỗi màn một kiểu khối | 1,9 | `.card` chuẩn, gộp dần | 3 | L | vừa
- A11 | mọi vai | `☰ × ⎋ ▶ ⏸`, 12 kiểu nút icon | icon lệch cỡ/nét giữa máy | 4,5 | `.iconbtn` + SVG | 2 | M | thấp
- A12 | GV, admin | 12 class bảng, 8 kiểu tab | học lại cách dùng ở mỗi màn | 5,8 | `.tbl`, 3 loại tab | 2 | M | vừa

## 5. (B) Học sinh
- B01 | Home | `hwCardHTML`, `actionsHTML` (2649, 2718) | không có CTA "làm tiếp"; nút nổi nhất là "I need more time" màu cam | 3,9 | thẻ đầu có 1 `.btn.pri` "Start next: <tên bài>" (dùng `data-act="nav"` sẵn có); "I need more time" → `.linkish` | 5 | S | thấp
- B02 | Home | `renderLib` (3617) | một trang gồm Homework + Daily + Library + Recent, 4 tiêu đề, cuộn dài | 3,9 | tách Library thành mục menu (cần quyết) | 5 | M | vừa: điều hướng, test
- B03 | Home | `rsCell`, `.rs` (2795, 1481) | học sinh mới thấy 4 thẻ rỗng cao ≥220px | 1,9 | chỉ vẽ kỹ năng có kết quả; chưa có thì 1 `.state` | 4 | S | thấp
- B04 | Home | `dailyHTML`, `.dstat` 3.2rem (1476) | số streak to hơn mọi tiêu đề, không có đơn vị; không biết còn bao nhiêu XP lên hạng | 1,6 | `--fs-2xl`, "N-day streak", "120 XP to Explorer II" | 4 | S | thấp
- B05 | Library › Learning Materials | `lmSkillLocked` (2899) | học sinh thường thấy cả 4 kỹ năng "Coming soon" | 3,9 | ẩn tab khi không có bài mở được (cần quyết) | 4 | S | thấp
- B06 | Flashcards, Error Notebook | `.cstats div` (866), `.ens` (871) | hai dãy hộp giống hệt nhau, một dãy bấm được, một dãy không | 4 | lọc lỗi = `.seg` kèm số; số Flashcards = hàng số không hộp | 4 | M | thấp
- B07 | Flashcards | `renderCards` (7407) | mức nhớ chỉ là chấm màu; "Review due cards (0)" mờ không nói lý do; hướng dẫn lặp 2 nơi | 4,6 | thêm "2/3"; dòng "Next review: tomorrow"; một chỗ hướng dẫn | 3 | S | thấp
- B08 | Error Notebook | `renderErrors` (7610) | 3 tầng khung lồng nhau; trạng thái trống không có nút | 1,3 | Grammar/Vocabulary là `h2` không khung; nhóm là 1 thẻ có đường kẻ; nút "Go to Home" | 3 | M | vừa: giữ `details`
- B09 | Leaderboard | `renderRanks` (8072) | huy hiệu vô địch 260px đẩy danh sách; "Top of the leaderboard" + "Champion" + "Ranked by" lặp | 3,9 | điện thoại 180px; bỏ 2 dòng lặp, giữ chip | 3 | S | thấp
- B10 | Inventory, Wheel | `bag-use`, `claimItem`, `wh-spinxp` (8579) | một chạm là mất quà / trừ 300 XP, không lùi được | 4,6 | dùng `.btn.hold` (cần quyết) | 3 | S | thấp
- B11 | Lucky Wheel (tester) | `renderWheel` (8215) | hai nút mờ không nói vì sao | 4 | "No spins left. Earn one below." | 2 | S | thấp
- B12 | Settings | `renderSettings` (8418) | hồ sơ, mật khẩu, khung hạng, mùa giải dồn một cột; ảnh lưu ngay, ô khác phải bấm Save | 3,4 | `h2` Profile / Account / Rank; ghi "Photo saves right away" | 2 | S | thấp
- B13 | mọi trang HS | `updMarq`, `PZ` emoji | dải chữ tiếng Việt, nghiêng, chạy ngang trong app tiếng Anh; emoji làm icon quà | 6,7 | banner đứng yên; icon SVG (cần quyết) | 2 | S | thấp
- B14 | Library (HS) | `.tiles>.tile:nth-child` (1801) | 6 màu kỹ năng xoay vòng trên sách, màu mất nghĩa | 1,7 | thẻ trung tính, tiến độ `--accent` (cần quyết) | 2 | S | thấp
- B15 | Đăng nhập | `.lgform` (179–194) | bố cục ổn, một CTA; chỉ lệch token (13px, 34px, 800) | 2 | dùng token, giữ nguyên ảnh | 1 | S | thấp
- B16 | menu bên, mọi vai | `TABI`, `tabIco` (~6872) | icon mỗi mục một màu `--sk-*` dù không nói về kỹ năng | 1,7 | icon `--muted`, mục đang mở `--accent` (cần quyết; ngược CHANGELOG 128) | 2 | S | thấp

Flashcards/Inventory/Settings: bảng Flashcards đã xếp thẻ ở 390px; giữ.

### Wireframe Home (đề xuất, khi còn bài)
```
>=1280                                         390
[Mini Drills]               [status][theme]    [☰ Mini Drills][•][theme]
h1 Let's lock in                               h1 Let's lock in
[Week 12        Due Sun · 2 days] [Daily]      [Week 12     2 days]
[▌Start next: Cam 18 T1 Reading ] [3-day ]     [ Start next: … (pri) ]
[ row  R  …………… 0% ] [ row L … ]  [XP ▓░ ]     [ row … ] [ row … ]
[ I need more time (link)       ] [tasks ]     [ I need more time ]
h2 Recent results (chỉ kỹ năng có dữ liệu)     [ Daily ] [ Recent ]
```
Trống: `.state` "You are all caught up" + nút "Practise in Library". Tải: `.ux-skel`. Lỗi: `.state` + "Try again".

## 6. Lát cắt (làm lần lượt, mỗi lát qua QA)
1. Token mới + A01, A03, A06, A08 (CSS, ít rủi ro, thấy ngay).
2. Home: B01, B03, B04. Giả thuyết: HS tìm ra việc tiếp theo trong 3 giây; đo: hỏi 3–5 HS, tỉ lệ nộp đúng hạn 2 tuần trước/sau.
3. `.state` + tiêu đề (A04, A05). 4. B06–B12. 5. Di trú thang chữ/khoảng cách/thẻ theo từng màn (A02, A09–A12); đếm lại bằng grep.

## 7. Cần chủ dự án quyết
Q1 body 15→16px và thang chữ mới (sửa DESIGN.md). Q2 tách Library khỏi Home. Q3 ẩn tab Learning Materials với HS. Q4 đậm hơn huy hiệu L/R/W/S và nhãn tier. Q5 sách ở Home hết 6 màu (ngược CHANGELOG 128). Q6 giữ để Use/Claim/Spin XP. Q7 emoji quà + dải chúc mừng tiếng Việt. Q8 bỏ Sign out ở header điện thoại (đã có trong menu). Q9 icon menu bên hết màu theo mục (B16).

## 8. Chỉ xác nhận được trên trình duyệt
Xuống dòng khi body 16px (390/1280, màn làm bài); header 390px; viền `--line-2` ở dark có quá sáng; độ nét sau khi bỏ 800; thứ tự 2 cột Home; chiều cao thẻ Recent/Leaderboard; chữ trên vòng quay; mở sách có cuộn tới bảng test.
