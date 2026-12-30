# Redline đợt 6 (màn học sinh) và đợt 7 (dọn CSS)

Đối chiếu `index.html` hiện tại và ảnh `shots/after4` (10–13). Số dòng có thể lệch vì đang sửa, `grep -n` lại. Sửa rule tại chỗ; dùng lại `.state`/`stateHTML`, token đợt 2.
**Căn cứ**: ui-ux-pro-max ux (empty state có hành động, trạng thái không chỉ bằng màu); design-taste-frontend (bỏ chữ lặp, bỏ hộp cho số không bấm). **Giữ**: podium, ảnh và hiệu ứng đăng nhập, 10 hiệu ứng, chữ flashcard lớn, màu icon menu, emoji quà, dải chúc mừng, Sign out, `.kh`.

## A. ĐỢT 6 học sinh
**1. Số bấm được khác số không bấm** (Flashcards, Inventory dùng `.cstats`; Error Notebook dùng `.ens`)
| Selector | Giá trị |
|---|---|
| `.cstats` (882) | `display:flex;flex-wrap:wrap;gap:var(--sp-3) var(--sp-6);margin:var(--sp-2) 0 var(--sp-4)` |
| `.cstats div` (883) | `display:flex;flex-direction:column`; bỏ nền, viền, bo, padding; bỏ `.cstats div` khỏi rule nền màu (1831). Giữ màu số (1832) |
| `.cstats b` / `span` | `font-size:var(--fs-xl);line-height:var(--lh-tight)` / giữ |
| `.ens` (888) | giữ hộp + nền; thêm `cursor:pointer;min-height:44px`, `.ens:hover{box-shadow:var(--sh-2)}`; `.ens span` `font-size:var(--fs-xs)` |

**2. Flashcards** (`renderCards`)
- Mức nhớ: sau `.cdots` thêm `<span class="mono"> n/3</span>` (n = `Math.min(c.box,3)`), `.cdots` thêm `aria-hidden="true"`. `.cdots i{background:var(--line-2)}` (983; chấm trống hiện 1.3:1).
- `due===0` và có thẻ: chữ cạnh nút đổi thành "Next review: tomorrow" / "in N days" (thẻ có `c.due` nhỏ nhất). Còn thẻ đến hạn: giữ câu cũ.
- Trống: `.lbempty` → `stateHTML('No cards yet', …cùng câu, nút cũ "Go to Home")` (test dò hai chuỗi). Bảng và hộp ôn giữ.

**3. Error Notebook** (`renderErrors`, ~7748)
- **W15**: `EN.rv` đang chạy thì chỉ vẽ `h2` + `#enRv` rồi `return`: không vẽ 3 số, nút "Review all due", danh sách, "Delete all errors". `enStartReview` lưu `EN.y=window.pageYOffset`; `enEndReview` vẽ lại rồi `scrollTo(0,EN.y||0)`.
- Không có lỗi nào: không vẽ 3 hộp số 0; `stateHTML('No errors yet','Submit a Writing task and AI will collect your mistakes here.','')`.
- "Delete all errors": thêm class `endel` với `.linkish.endel{color:var(--bad)}` (link đỏ, không trông như điều hướng).
- "Nothing here with this filter." giữ; `.enrvbox`, `.eng1` giữ.

**4. Leaderboard** (`renderRanks`)
- Bỏ `<span class="lbby">Ranked by …</span>` (nút XP/Streak đã nói) và rule `.lbby`; bỏ " · Top of the leaderboard" trong `.lbhl` (đã có chip "Champion").
- Trống: `stateHTML` thay `.lbempty`. Podium, avatar, hàng "You" giữ nguyên.

**5. Settings** (`renderSettings`)
- Thứ tự: avatar + `<small class="saved">Photo saves right away.</small>` → `.stform` → hàng Save → `h3 Account` + 3 hàng Email/Password/Class → Ranks → Seasons. (Save chỉ lưu form nên nằm ngay dưới form.)
- Thẻ rank: `<small>` "0 XP" → "from 0 XP" (đang dễ hiểu là XP của mình).
- Khoảng: mỗi `.sec` `margin-top:var(--sp-5)`, bỏ `style="margin-top:26px|22px"`.

**6. Quà / XP** (`renderBag`, `renderWheel`)
- `.item.used` (1101): bỏ `opacity:.6` (chữ phụ còn ~2.8:1), thay `background:var(--bg);box-shadow:none`; chữ "Used"/"Claimed" đã có.
- `.tb` (1102) `font-size:var(--fs-xs)`.
- Kho trống: `stateHTML('Nothing here yet', wheelOn()?'Win prizes on the Lucky Wheel.':'Prizes you receive show up here.','')`.
- Vòng quay (tester): dưới hai nút thêm một dòng `.saved` khi bị khoá: `p.spins<1` → "No spins left. Earn one below."; thiếu XP → "You need N more XP to buy a spin."

**7. Đăng nhập** (chỉ token, ảnh và bố cục giữ)
`.lgform .login h1` `font-size:var(--fs-2xl)` (cả 201) · `.lgform .field` `font-size:var(--fs-sm);font-weight:600` · `.lgbtn` `font-size:var(--fs-md)` · `.lgalt` `font-size:var(--fs-md);border-color:var(--line-2)` (viền hiện 1.35:1) · `.lglink` `font-size:var(--fs-sm);min-height:44px`.

**8. Tương phản còn trượt khác**: bìa sách `.bk` (đã nhắn frontend-dev riêng: độ sáng theo hue, viên đen .3, "58% done"). Chỉ xác nhận đã sửa.

**Nghiệm thu ảnh** (390 + 1280, sáng/tối): (1) Flashcards/Inventory: số không có hộp; Error Notebook: 3 hộp bấm được; (2) mỗi thẻ có "n/3"; (3) đang ôn lỗi chỉ còn tiêu đề + hộp ôn; (4) Leaderboard không lặp chữ; (5) nút Save ngay dưới form; (6) quà đã dùng vẫn đọc rõ; (7) podium, ảnh đăng nhập không đổi.

## B. ĐỢT 7 dọn CSS (không đổi hành vi)
Đang có ~141 khai báo cỡ chữ viết số và ~1178 khai báo padding/margin/gap viết số trong `<style>`.

**Bước 1: xóa class chết** (diff ảnh phải bằng 0)
| Ứng viên | Dòng | Ghi chú |
|---|---|---|
| `.ch` `.ch text/.bar/.ln/.dot/.grid/.val`, `.cb` | 764–786 | biểu đồ cũ; biểu đồ mới dùng `chs*`, `chgrid`, `chtk` |
| `.strip*` | 515–521, và trong 1782 | không nơi nào tạo |
| `.rt*`, `button.rt`, phần `.rt .sq` | 732–743, 781–785, 828–829 | giữ phần `.rs .sq`; `tests/redesign-*` dò chuỗi thì sửa theo |
| `.tn`, `.miss` | 634, 543 | `miss` còn là tên biến JS, chỉ xóa rule CSS |
| `.lumod.det li` | 291 | kiểm tay: tên có thể ghép |
Chứng minh trước khi xóa mỗi tên X (ghi lệnh vào báo cáo), tìm ở `index.html` ngoài `<style>`, `md-*.js`, `lm-*.js`, `dictation/`, `functions/`, `tests/`:
```
grep -rnE "class=\\\\?[\"'][^\"']*\bX\b|['\" ]X['\" +]|classList\.\w+\(['\"]X|['\"]\.X\b" …
grep -rnE "['\" ](<tiền tố của X>)-?['\"]\s*\+" …      # tên ghép
```
**KHÔNG xóa** (tên ghép bằng tiền tố): `chs0–3`, `lb1–3`, `lm-*`, `lug-*`, `luopt2`, `m1–3`, `sk-*`, `t-ta/t-cc`, `t1–4`, `ex*`, `cst` + trạng thái.

**Bước 2: gộp rule bị khai báo đè** (diff 0): `.fcard` (874+1948), `.enrvbox` (951+1951), `.ens` (888+981+1783), `.cstats` (882+1830–1832), `.daily`, `.brand`, `.lock`, `.sechead`. Giữ đúng giá trị đang thắng.
**Bước 3: số trùng khít token** (diff 0): 4/8/12/16/24/32px → `--sp-*`; bo 4/8/12/16px → `--r-*`; `.75/.875/1/1.25/1.5/2rem` → `--fs-*`. Thay theo từng nhóm, không thay toàn file.
**Bước 4: số lệch** (6, 10, 14px; .76–.9rem) → token gần nhất, MỘT nhóm mỗi commit, duyệt ảnh bằng mắt, theo thứ tự rủi ro tăng dần:
| Lượt | Nhóm tiền tố (cỡ chữ / khoảng cách viết số) |
|---|---|
| 1 | `lb` 17/25 (trừ cỡ podium), `rs` 8/17, `bk` 6/6, `en` 9/39 |
| 2 | `ad` 1/63, `cs` 2/12, `st` 3/13, `af`/`pa`/`fx` |
| 3 | `cp` 1/28, `wc` 5/35, `hw` 1/45 |
| 4 | `lu` 1/74, `ls` 6/57, `lm` 2/23, `rd` 1/26 |
| 5 (cuối) | `rm` 9/104, `sp` 8/51 (màn làm bài) |
Không đụng: cỡ đăng nhập/leaderboard, chữ flashcard, câu Daily, `--rmfs`, số trong SVG.
**Bước 5**: `style="…"` lặp lại → class, theo cùng thứ tự màn.

**Chứng minh không đổi ngoài ý muốn**
1. `node tests/check.js --all` sau mỗi commit.
2. Ảnh trước/sau cùng ngày (hạn bài tính theo giờ thật): `node tests/shots.js --src <HEAD cũ> --out A`, `--src . --out B`. Thêm (qa) chế độ so: nạp 2 PNG vào canvas trong Chrome sẵn có, in số pixel khác từng màn; chụp với `prefers-reduced-motion:reduce` để sao băng/marquee không gây khác giả.
3. Bước 1–3: **0 pixel khác**. Bước 4: chỉ màn của nhóm đó được khác; màn khác đổi là lỗi.
4. Màn không có trong 20 ảnh (Inventory, Wheel, Prizes, Learning Materials, Daily, Dictation, popup): chụp thêm qua `--extra` trước khi đụng nhóm của chúng.
