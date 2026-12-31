# Làm mới 3 màn học sinh: Flashcards, Inventory, Settings
Làm **sau khi nhánh font-size đã vào main** (dùng token, không thu nhỏ chữ). Số dòng đang lệch giữa 2 nhánh: định vị bằng tên hàm. CSS ở `<style>` của `index.html`, ES5, `esc()` mọi dữ liệu.
Ảnh hiện trạng (nhánh font-size, có dữ liệu mẫu): `scratchpad/ui3/out` và `ui3/bag`, 390/1280, sáng/tối. Cả 3 màn chỉ **học sinh** thấy (`tabsFor`); không mở thêm cho vai khác.
Căn cứ: ux "luôn hiện tiến độ nhiều bước", "đổi trạng thái không phụ thuộc animationend"; taste "1 tâm điểm, bỏ chữ lặp". Giữ font, màu, `.state`, 1 `.btn.pri` mỗi vùng.

## 0. Chỗ đang nhạt / rối
| Màn | Vấn đề thấy trên ảnh |
|---|---|
| Flashcards | 390 cao >3000px: bảng 18 từ lặp 16 lần "Due now"; việc chính (ôn) chỉ là 1 nút nhỏ. Màn ôn là hộp phẳng, không lật, không thấy còn bao xa; viền focus quanh nghĩa trông như ô nhập |
| Inventory | Thẻ dùng được, đã dùng, hết hạn trộn lẫn; nút lệch hàng; cao thấp lộn xộn. Thẻ tài liệu **không có chỗ mở file** (url đã lưu nhưng không hiển thị) |
| Settings | Form rời rạc nép trái, nửa phải 1280 trống; không có điểm nhấn; không thấy còn bao nhiêu XP tới bậc sau |

Dùng chung: `.xcard{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-md);padding:var(--sp-4);box-shadow:var(--sh-1),var(--edge)}` (≥1024: `padding:var(--sp-5)`). Không thêm biến màu.

## 1. Flashcards (`renderCards`, `reviewHTML`, `rvRate`)
Tâm điểm: **chồng thẻ**. Nút chính: `Review due cards (N)`.
```
1280                                                   390
Flashcards                                             Flashcards
Double-click (or long-press) any word…                 ┌──▁▁ chồng thẻ ▁▁──┐
┌ .deck ──────────────────────┬ .mbar ─────────────┐   │        16          │
│  ╔═══════╗  16 cards due    │ Your 18 words      │   │     cards due      │
│  ║  16   ║╗ [Review due     │ ▰▰▰▰▰▱▱▱▱▱▱▱▱▱▱▱▱▱ │   │ [Review due (16)]  │
│  ╚═══════╝║  cards (16)]    │ New 5 · Learning 4 │   └────────────────────┘
│   ╚═══════╝  Reviews come…  │ Almost 4 · Known 5 │   ▰▰▰▰▱▱▱  New 5 · …
└─────────────────────────────┴────────────────────┘   Due now (16)
Due now (16)                                           [borrow /ˈbɒrəʊ/  ●●○ 2/3]
[tile][tile][tile][tile]   …                           [mượn                   ✕ ]
Later (2)   [tile][tile]
```
- `.deck`: số đến hạn `--fs-2xl` mono trên mặt thẻ, 2 lớp `::before/::after` lệch `--sp-2`; nền `color-mix(in srgb,var(--sk-y) var(--tn-1),var(--surface))`, viền `--line-strong`. Lưới `.phero{display:grid;gap:var(--sp-5)}`, ≥1024 `grid-template-columns:2fr 1fr`.
- `.mbar` thay 3 số `.cstats`: thanh cao 10px chia 4 đoạn theo `c.box` 0 / 1 / 2 / ≥3 (màu `--line-2`, `--sk-y`, `--sk-l`, `--good`), chú thích có chữ và số (`New`, `Learning`, `Almost`, `Well known`); thanh `aria-hidden`.
- Bảng `.cardt` → `<h3>Due now (n)</h3><ul class="wlist">` và `<h3>Later (n)</h3><ul class="wlist">`. `.wlist{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:var(--sp-3)}`. Mỗi `li.wtile`: từ (đậm) + ipa, vi, en (tối đa 2 dòng), `.cdots` + ` n/3` như cũ, Later thêm "In 3 days"; `Remove` là `.linkish` cao ≥44px (giữ `card-del`).
- Không còn thẻ đến hạn: mặt chồng thẻ hiện `✓`, tiêu đề `All caught up`, nút disabled giữ nguyên chuỗi, `<span class="saved">Next review: …</span>`.

### Màn ôn (cả tab và Daily Review)
```
← Back to my cards                 ▰▰▰▱▱▱▱▱  Card 3 of 16 · 2 remembered
            ┌────────────────────────────┐            390: như trên, thẻ rộng 100%,
            │          borrow            │            hai nút chia đôi hàng
            │        /ˈbɒrəʊ/  (loa)     │
            │   mặt sau: EN · VI · ví dụ │
            └┬──────────────────────────┬┘  ← lớp chồng (còn ≥2 thẻ: 2 lớp; còn 1: 1; cuối: 0)
             [ Forgot · tomorrow ] [ Got it · in 3 days ]
```
- `.fcard` thành khung ngoài trong suốt (`background:none;border:0;max-width:640px`), thêm `div.fface.xcard` (min-height 320px, viền trên 4px `--sk-y`) chứa chữ. Cỡ chữ `.big` giữ. **Nút vẫn nằm trong `.fcard`** (`bsPress`, `rerenderReview` đang dò).
- Chưa lật: `.fface` có `data-act="rv-flip"` (bấm thẻ cũng lật); nút `Show answer` giữ.
- Nhãn phụ nút: `<small>` = `INTV` đúng như `rateCard`: Forgot → `tomorrow`; Got it → `in N days`, N=`INTV[min(box+1,2)]`. Không đổi lịch.
- `.fcard .back:focus{outline:none}` (vẫn focus + `srSay`).
- Thanh tiến độ: dùng `.prog`, `role="progressbar"`, rộng `i/N`.
- Tổng kết: `.ring` lớn (120px, `--p` = % nhớ, `--c:var(--good)`) giữa thẻ, dưới là "You remembered X of N cards.", chip các từ đã quên (`Comes back tomorrow`), câu giải thích cũ, `Done` (pri). JS: thêm `CV.miss` và đẩy id trong `rvRate` khi Forgot.
- Trống: `stateHTML('No cards yet',…,Go to Home)` giữ. Tải/lỗi: `liveHTML(['cards'],…)` giữ.
- Chuyển động (mỗi cái 1 ý, chỉ trong `prefers-reduced-motion:no-preference`, fill `backwards`): lật `.fface.flip{animation:fcFlip var(--t-slow) var(--ease) backwards}` `@keyframes fcFlip{from{transform:perspective(900px) rotateY(-90deg)}}` (= đây là đáp án); thẻ mới `.fface.in` trượt từ `translateY(8px)` (= đã sang thẻ); tổng kết vòng `.ring` quét một lần. Gỡ `rv-flip/rv-yes/rv-no` khỏi `SCR_ACT` để không chồng hai hiệu ứng.

## 2. Inventory (`renderBag`)
Tâm điểm: **hàng "Ready to use"**. Không có nút chính chung; mỗi thẻ 1 nút.
```
1280
Inventory
┌ .xcard .phero ───────────────────────────────────────────────────────────────┐
│ (khung avatar) Minh Anh [Night Owl]      🧊 2        11         👀 1         │
│                Learner I · 860 XP ▰▰▱    Streak      Best       Answer Peek  │
│                                          Freezes     streak     ready        │
└──────────────────────────────────────────────────────────────────────────────┘
Ready to use (6)
┌ Materials ┐ ┌ Teacher ┐ ┌ Real-life ┐ ┌ Common ┐
│    📚     │ │   ⏳    │ │    🎤     │ │   💡   │   thẻ cao bằng nhau,
│ tên       │ │         │ │           │ │        │   nút dính đáy
│[Open file]│ │[Use ext]│ │  [Claim]  │ │ Auto   │
└───────────┘ └─────────┘ └───────────┘ └────────┘
With your teacher (2)   [thẻ]  [thẻ]        ▸ History (3)
390: hero xếp dọc, số 2 cột; thẻ kiểu vé: [hình 56px | hạng, tên, mô tả] rồi nút rộng 100%.
```
- Hero: `avatarHTML(U.email,72)`, tên, `.ttl`, `lv.name · XP`, `.prog` (`lv.pct`), ô Streak Freezes / Spins (chỉ `wheelOn()`) / Best streak / Answer Peek ready (chỉ khi `p.peek`; thay câu `.dsum` cuối trang).
- Nhóm (chỉ suy ra, không ghi gì): **With your teacher** = `it.used` và có bản `redDocs.concat(localRed)` cùng email, `kind`, `label===prizeName(it)`, `ts` ≤ `it.claimedTs`+60s (lấy gần nhất), `!done`; **History** = còn lại có `used||retired` (bản `done` ghi `Received`); **Ready** = chưa dùng (thẻ có nút xếp trước thẻ tự áp dụng). History là `<details>` đóng; mã voucher vẫn hiện trong thẻ. Nhóm trống thì ẩn; Ready trống mà còn nhóm khác: dòng `Nothing to use right now.`
- Lưới `.inv{grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:var(--sp-3);align-items:stretch}`. `.item{display:flex;flex-direction:column;align-items:center;text-align:center;gap:var(--sp-2)}` `.item .ii{width:72px;height:72px;font-size:2.4rem}` `.item .ia{margin-top:auto;width:100%}` `.ia .btn{width:100%;min-height:44px}`. ≤640 đổi lại lưới 2 cột `56px 1fr`, chữ trái, `.ia{grid-column:1/-1}`.
- Màu hạng: thẻ thêm class `t1..t4`, đặt `--tc` (#64748b, #0f766e, #7c3aed, #b45309); nền `linear-gradient(color-mix(in srgb,var(--tc) var(--tn-1),var(--surface)) 0 96px,var(--surface) 96px)`, viền trên 3px `--tc`. Hạng vẫn ghi chữ trong `.tb`. `--muted` trên nền này ≥5.8:1 sáng, ≥7.2:1 tối. `.item.used` giữ rule cũ (nền `--bg`, không mờ).
- Mã: `.tick{font-family:var(--mono);border:1px dashed var(--line-2);border-radius:var(--r-sm);padding:var(--sp-2)}`.
- Đang mở ô nhập/chọn (`BAG.ct/ext/vip`): thẻ thêm `.open{grid-column:1/-1}`.
- **Thêm (sửa thiếu sót)**: `mat` / `custom` có `safeLink(it.url)` → `<a class="btn" target="_blank" rel="noopener">Open file</a>`.
- Trống: `stateHTML` cũ. Tải: bọc trạng thái trống bằng `liveHTML(['profiles'],…)`. Listener `redeems` thêm `if(TAB==='bag')refreshLive()`.
- Chuyển động: thẻ vừa Equip/Use/Claim xong thêm `.new` (viền sáng 1 lần, `--t-slow`) = thao tác đã ăn.

## 3. Settings (`renderSettings`)
Tâm điểm: **thẻ hồ sơ**. Nút chính duy nhất: `Save`.
```
1280                                                390
Settings                                            Settings
┌ hero (320px, sticky) ┐ ┌ Profile ───────────────┐ ┌ (ảnh) Minh Anh      ┐
│   (ảnh + khung 112)  │ │ [Name]      [Phone]    │ │ Learner I ▰▰▱       │
│   [Choose photo]     │ │ [Target]    [Exam]     │ │ [Choose photo]      │
│   Remove             │ │ [Save]  Not saved yet. │ └─────────────────────┘
│   Minh Anh           │ ├ Appearance ────────────┤ Profile
│   Class 6.0-A        │ │ [▭ Light ✓] [▭ Dark]   │ Appearance
│   Learner I · 860 XP │ ├ Account · Ranks ·      │ Account
│   ▰▰▰▱ 150 XP to next│ │ Seasons                │ Ranks · Seasons
└──────────────────────┘ └────────────────────────┘
```
- `.setgrid{display:grid;gap:var(--sp-5);max-width:1040px}`; ≥1024 `grid-template-columns:320px minmax(0,1fr)`, hero `position:sticky;top:var(--sp-4);align-self:start`. Cột phải: các `.sec.xcard` (rule `#v-set .sec{margin-top:var(--sp-5)}` giữ, `.sec:first-child{margin-top:0}`). Thứ tự DOM: hero (kèm "Photo saves right away.") → Profile (`.stform`, Save) → **Appearance** → Account → Ranks → Seasons.
- Hero: `avatarHTML(U.email,112)` (có khung bậc), tên, lớp, `lv.name · XP`, `.prog` `lv.pct`, `N XP to the next level` (`lv.next-p.xp`; `lv.max` thì `Top level`). Hero ≤640: ảnh trái, chữ phải.
- Appearance: 2 nút `.thpick` `data-act="st-theme" data-v="light|dark"`, `aria-pressed`, cao ≥88px, mỗi nút là hình thu nhỏ vẽ bằng CSS (nền, 1 thẻ, 2 vạch chữ, 1 chấm accent) + chữ `Light`/`Dark`, nút đang chọn viền 2px `--accent` và `✓`. Màu hình viết cứng có chủ đích (không theo theme): sáng `#f2f4f8/#fff/#14213d/#2347d6`, tối `#11121b/#1b1d2a/#eef0f8/#a3b0ff` (ghi vào DESIGN.md). Bấm: nếu khác `curDark()` thì gọi `themeFade()`; `setThemeLbl` cập nhật cả `aria-pressed` (công tắc trên header đổi thì ở đây đổi theo).
- Ranks: `.rkl` giữ luật chỉ hiện bậc đã đạt; 390 thành hàng cuộn ngang.
- Gõ trong `.stform` → `#stMsg` = `Not saved yet.`; chuỗi lỗi/`Saving…`/toast cũ giữ.
- Chuyển động: thanh XP chạy đầy 1 lần khi mở (= đang ở đâu trong bậc); đổi theme dùng `themeFade` sẵn có.

## 4. Nút cũ → chỗ mới (không mất chức năng)
| Màn | data-act cũ | Chỗ mới |
|---|---|---|
| Flashcards | `rv-start` | trong `.deck` |
| | `card-del` | `.wtile` |
| | `tab`(Go to Home) | trạng thái trống |
| | `rv-end` (Back, Done), `rv-flip`, `rv-say`, `rv-yes`, `rv-no` | màn ôn, như cũ |
| Inventory | `bag-equip/unequip/ct/ctsave/use/ext/vip` | đáy thẻ ở Ready |
| | `bag-extgo` (giữ để xác nhận), `bag-vipgo`, `#vipSel`, `#ctIn` | trong thẻ `.open` |
| Settings | `st-avfile`, `st-avclr`, `#avFile` | hero |
| | `st-save`, `pw-open` | Profile, Account |
Mới: `st-theme`, link `Open file`.

## 5. Nghiệm thu (QA đo được)
1. 390 và 1280, sáng/tối: `scrollWidth` ≤ bề rộng; mọi nút/link trong 3 màn cao ≥44px.
2. Flashcards 390 với 18 thẻ: nút Review nằm trong 844px đầu; "Due now" xuất hiện đúng 1 lần; tổng 4 số của `.mbar` = số từ đã lưu.
3. Ôn: Space lật, Backspace/×2 chấm như cũ; nhãn Got it đúng 3 hoặc 7 ngày; cuối phiên liệt kê đúng từ đã bấm Forgot.
4. Inventory: mỗi món ở đúng 1 nhóm, tổng số thẻ = `p.inv.length`; món đã claim chưa `done` nằm ở With your teacher; thẻ tài liệu mở đúng url.
5. Settings: bấm Dark → cả trang và công tắc header đổi, `aria-pressed` đúng; tải lại vẫn giữ. Gõ chưa lưu có "Not saved yet.".
6. 1280: các thẻ cùng hàng cao bằng nhau; Settings không còn nửa phải trống.
7. Reduced motion: không animation nào chạy. Tab bằng bàn phím đi hết nút, focus nhìn thấy.
8. Không đổi: `rateCard`, `INTV`, XP, spin, `claimItem`, `giveExtPass`, rules, server.

## 6. Test và thứ tự làm
Sửa: `redesign-6a` (dòng ~27 `.cstats`; bảng thẻ), `ui-student` ~106 (`.cardt{min-width:0}`), `redesign-2` ~26 nếu gỡ `.cstats`; dò `SCR_ACT` trong test. Giữ nguyên chuỗi: `cdots` + `n/3`, `Review due cards (N)`, `Next review: …`, `Reviews come back after 1 day`, `No cards yet`, `Nothing here yet`, `class="inv"`, thứ tự Settings, `<small>from 0 XP</small>`.
Làm lần lượt: (1) Flashcards, (2) Inventory, (3) Settings; mỗi bước `node tests/check.js` + chụp ảnh; cuối `--all`, tăng `APP_VERSION`.
