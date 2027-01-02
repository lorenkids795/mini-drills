# Spec UI: 20 micro-interactions (theo video mẫu)

Code gốc: commit `e17e157` (`C:\Users\Admin\mini-drills-adminui`). Chưa xem trên trình duyệt. Mọi thay đổi ở `index.html` (`<style>` + script inline); `dictation/ui.js` chỉ đụng nếu toast/chấm chờ cần dùng chung (không bắt buộc).

## 0. Nguyên tắc chung (áp cho cả 4 đợt)
- Nút **giữ để xác nhận** (`.btn.hold`, `uiGate`) giữ nguyên ở mọi chỗ. Vuốt, menu giữ lâu, command palette chỉ **bấm hộ nút thật** (`button.click()`), nên vẫn qua hộp giữ. Undo chỉ cho việc hiện không hỏi.
- CSS mới gom một khối `/* micro-interactions */` trong `<style>`; mọi `animation`/`transition` nằm trong `@media (prefers-reduced-motion:no-preference)`. Chuyển động bằng JS phải kiểm `reducedMotion()`.
- Chỉ `transform`/`opacity` (ngoại lệ có ghi). Keyframe dùng `backwards`, không phần tử nào có `opacity:0` sẵn. Token `--t-fast/.12s`, `--t-med/.18s`, `--t-slow/.24s`, `--ease`.
- Trong lúc làm bài: không thêm chuyển động vào câu hỏi, đáp án, ô gõ; không rung chuông; không mở command palette.
- Không thêm biến màu, không thêm thư viện. ES5. Vùng bấm ≥ 44px trên máy cảm ứng.
- "Màn đang làm bài" = `NAV.ex||NAV.daily` (học sinh). Dùng một hàm chung `uxBusy()` trả true khi màn đang làm bài, hoặc có `.modal`, `#uiDlg`, `#cpPv` đang mở, hoặc chưa đăng nhập.

## 1. Kiểm kê 20 mẫu

| # | Mẫu | Quyết định | Chỗ dùng thật | Đợt |
|---|---|---|---|---|
| 1 | Accordion | Nâng cấp | mọi `details` (`.xfold`, `.lufaq`, `.aisect`…), dòng External task `.hwxr/.hwxd`, dòng bài giao `.arow/.adet` | 1 |
| 2 | Bell ring | Mới | đầu trang `.top .right`, mọi vai | 2 |
| 3 | Liquid tabs | Nâng cấp `glPlay` | `GL_BAR` (gồm sidebar) | 3 |
| 4 | Dynamic island | Nâng cấp `#status` | đầu trang | 1 |
| 5 | Velocity slider | **Đã có** (`vtShow`), không làm thêm | thanh chấm, khung rank, zoom bìa; thanh tua audio không gắn (DESIGN #9) | - |
| 6 | Voice record | Nâng cấp `recInner/recTick` | mọi `recorderHTML` (Speaking, voice note của GV) | 3 |
| 7 | Reaction pick | **Bỏ** | thả cảm xúc cần trường dữ liệu và quyền ghi mới, trái ràng buộc | - |
| 8 | Toast stack | Nâng cấp `toast()` | toàn app | 1 |
| 9 | Pull to refresh | Mới, hẹp | chỉ Homework Assistant (bấm hộ `hwa-ref` có sẵn); dữ liệu vai khác đã realtime | 4 |
| 10 | Drag to reorder | Mới | form giao bài: chip bài đã chọn `#pkSel`, thẻ External task `.afxt` | 4 |
| 11 | Pattern unlock | **Bỏ** | đăng nhập bằng mật khẩu/Firebase, vẽ hình kém an toàn và phải đổi đăng nhập | - |
| 12 | Undo countdown | Mới | gỡ học sinh khỏi lớp (`cs-rm`), xóa nhận xét Writing (`wc-del`), "Unselect N shown" (`pk-none`) | 1 |
| 13 | Slide to confirm | **Bỏ** | trùng vai trò nút giữ đã chốt; chỗ chưa có xác nhận thì không cần thêm rào | - |
| 14 | Typing bubble | Mới | mọi chỗ chờ AI | 1 |
| 15 | Tilt card | Mới, chỉ chuột | bìa sách `.bk`, thẻ hạng 2–3 `.lbcard`, thẻ hồ sơ Inventory `.bhero` | 3 |
| 16 | Long-press menu | Mới, dùng lại `.admenu` | thẻ lớp `.ccard`, dòng bài giao `.arow` | 4 |
| 17 | Battery charge | Nâng cấp `.prog` | thanh XP ở Home (`.dlv .prog`) và Inventory (`.bhero .prog`) | 3 |
| 18 | Streak flame | Nâng cấp `dailyHTML` | Daily practice (`.dstat`) | 3 |
| 19 | Command palette | Mới | mọi vai | 4 |
| 20 | Swipe to delete | Mới | `.srow` (Class settings), `.wtile` (Flashcards), `.wccd` (Marking) | 4 |

Không có chữ cũ nào bị bỏ. Chữ mới: "Saved ✓", "Undo", chữ thông báo (theo spec của architect), "Search", "Move up/Move down".

---

## Đợt 1 — Phản hồi và an toàn thao tác (giá trị cao nhất, mọi vai)

### 1A. Toast stack
Hiện: một `#toast`, tin mới đè tin cũ (kể cả tin lỗi "chưa lưu"). Mới: tối đa 3; tin mới ở trước, tin cũ lùi sau; rê chuột / focus / chạm thì xòe.

- Giữ `#toast` là tin **mới nhất** (test và `app-harness` đang đọc `textContent`). Bọc: `<div class="toasts" id="toasts"><div class="toast" id="toast" role="status" hidden></div></div>`.
- Khi có tin mới mà `#toast` đang hiện: chép tin cũ thành `<div class="toast tback">` (thêm `err` nếu là lỗi), chèn ngay sau `#toast`; quá 2 `.tback` thì bỏ cái **không lỗi** cũ nhất. Tin trùng chữ: chỉ đặt lại hẹn giờ, không chồng.
- Tin thường tự tắt 3.2s (hẹn giờ riêng từng tin, dừng khi `.open`). Tin lỗi ở lại đến khi bấm ×; **tin thường không được đè tin lỗi**.
- Chỗ đang ẩn tin lỗi khi lưu lại được (dòng ~10757) phải tìm cả trong `.tback`.
- Xòe: `pointerenter` (chuột), `focusin`, hoặc chạm vào chồng → class `.open`; chạm ra ngoài, `Esc`, hay rời chuột → đóng. `.tback` không có `role` (không đọc lại).

```
Gộp:   [ Saved.                    ]      Xòe:  [ Saved.                     ]
        \__ tin trước (ló 8px) __/              [ Removed from the Library.  ]
          \__ tin trước nữa ____/               [ Could not save. Try again. x]
```
390px: rộng `calc(100% - 24px)`, cùng kiểu.

### 1B. Undo countdown
`undoToast(msg, undo, host)`: vòng đếm 5s + số giây + nút `Undo`. Rê/focus thì dừng đếm. Hết giờ thì tự biến mất. `data-act="undo-go"`.

- Thao tác **ghi ngay** như cũ, Undo là thao tác ngược (không trì hoãn ghi, đóng tab không mất gì).
- `cs-rm`: sau khi `saveClass` báo thành công → toast "<Tên> removed from the class." Undo = đúng đường của `cs-restore`.
- `wc-del`: **không dùng toast** (đang trong modal): chèn dòng `.undoin` ngay đầu danh sách nhận xét "Comment 2 deleted · Undo (5)"; Undo đưa lại object vào `MK.wc.A`, `wcDraw()`. `MK.wc.dirty` giữ như hiện tại.
- `pk-none`: toast "Unselected N exercises." Undo = trả lại bản chụp `AS.sel`.
- Không thêm Undo cho chip `pk-rm`, highlight đơn (đang làm bài, chọn lại rất nhanh) và mọi việc đã có hộp giữ.
- Nếu người dùng bấm bằng bàn phím (`e.detail===0`) và nút vừa bấm bị vẽ mất: đưa focus vào `Undo`.

```
[ (5)  Alex removed from the class.   [Undo] ]
        ^ vòng 24px rút dần
```

### 1C. Dynamic island (`#status`)
Chấm trạng thái nở thành viên thuốc khi có chữ; khi gửi xong thì chớp "Saved ✓" 1.8s rồi co về chấm.

- `setStatus`: nếu `prev` là `send|unsent` và trạng thái mới là `saved` → `data-flash="saved"`, gỡ sau 1800ms, `srSay('Saved')`. Không chớp lúc mới tải trang.
- Có chữ (`data-off`, `send`, `unsent`, `cache`, `data-flash`) → nền `--surface`, viền `--line`, bo pill. Nở: `scaleX(.4)→1`, gốc phải, `--t-slow`.
- ≤ 640px: chữ hiện thành viên thuốc **nổi dưới chấm** (absolute) để đầu trang không bị đẩy/tràn khi thêm chuông.

```
1280: Mini Drills ...................... ( ● Sending… ) [chuông] [theme] [out]
390:  ☰ Mini Drills ............. ● [chuông] [theme] [out]
                              ( Sending… )
```

### 1D. Typing bubble
`dotsHTML()` → `<span class="tdots" aria-hidden="true"><i></i><i></i><i></i></span>` đặt trước chữ đang chờ (giữ nguyên chữ):
- nút `Checking… keep this page open` (bài Writing), thẻ Look up khi `VP.busy` (`showPop`), `Generating…` / `Writing…` ở Create, `Checking…` của Check with AI (Admin).
- Khối chữ chờ phải có `role="status"` (nút đã có `aria-busy`). Không dùng cho tải dữ liệu thường (đã có `.ux-skel`) hay upload (đã có `.upb`).

### 1E. Accordion
- `.xfold>summary::before`: luôn `"▸"`, mở thì `rotate(90deg)`.
- Chỉ khi **người dùng bấm** mở: thêm class `.xin` vào `details` (listener trên `summary`), gỡ sau 250ms. Vẽ lại do dữ liệu về không chạy lại hiệu ứng. Không animate chiều cao, không ép "chỉ mở một".
- `hw-xopen`, `asg-open`: khi mở, gắn `.xin` cho `.hwxd` / `.adet` vừa vẽ.
- Bàn phím: `summary` và nút có sẵn, không đổi.

### Redline đợt 1
| Selector | Thuộc tính → giá trị |
|---|---|
| `.toasts` | `position:fixed; top:14px; left:50%; transform:translateX(-50%); z-index:80; display:flex; flex-direction:column; align-items:center; gap:var(--sp-2); width:max-content; max-width:calc(100% - 24px)` |
| `.toasts>.toast` | `position:static; transform:none; max-width:100%` (giữ màu, bo, bóng của `.toast`) |
| `.toasts:not(.open)>.tback` | `position:absolute; left:0; right:0; top:0; height:100%; overflow:hidden; z-index:-1; color:transparent; pointer-events:none; transform:translateY(8px) scale(.95)`; `.tback~.tback`: `translateY(16px) scale(.9)`. Nút bên trong `visibility:hidden` |
| `.toasts:not(.open)` | `isolation:isolate` (để `z-index:-1` không chui sau trang) |
| motion | `.tback{transition:transform var(--t-med) var(--ease)}`; `.toast{animation:uxToast ...}` giữ nguyên |
| `.toast.undo` | `display:flex; align-items:center; gap:var(--sp-3); padding:var(--sp-1) var(--sp-2) var(--sp-1) var(--sp-3)` |
| `.undoring` | `width:24px; height:24px; position:relative; flex:none; font-size:var(--fs-xs); display:grid; place-items:center`; SVG `stroke:currentColor; stroke-width:2.5; fill:none` |
| motion | `.undoring circle{animation:undoRing 5s linear forwards}` (`stroke-dashoffset`: ngoại lệ vì là nét SVG nhỏ; đây là `forwards` duy nhất, trên thuộc tính không phải opacity). Reduced motion: chỉ số giây đếm |
| `.undobtn` | `min-height:44px; min-width:44px; padding:0 var(--sp-3); border:1px solid currentColor; border-radius:var(--r-sm); background:none; color:inherit; font-weight:700` |
| `.undoin` | `display:flex; align-items:center; justify-content:space-between; gap:var(--sp-2); padding:var(--sp-1) var(--sp-3); border:1px dashed var(--line-strong); border-radius:var(--r-sm); margin-bottom:var(--sp-2); font-size:var(--fs-sm)` |
| `.status[data-off="1"], [data-s="send"], [data-s="unsent"], [data-s="cache"], .status[data-flash]` | `padding:var(--sp-1) var(--sp-3); border:1px solid var(--line); border-radius:var(--r-pill); background:var(--surface)` |
| `.status[data-flash="saved"]::after` | `content:"Saved ✓"; margin-left:var(--sp-2); font-size:var(--fs-xs); font-weight:600; color:var(--good)` |
| `@media (max-width:640px) .status` | `position:relative; padding:var(--sp-1); border:0; background:none` |
| `@media (max-width:640px) .status::after` (chỉ khi có chữ) | `position:absolute; top:calc(100% + var(--sp-1)); right:0; z-index:40; white-space:nowrap; margin:0; padding:var(--sp-1) var(--sp-3); border:1px solid var(--line); border-radius:var(--r-pill); background:var(--elev); box-shadow:var(--sh-2); pointer-events:none` |
| motion | island `::after{animation:isl var(--t-slow) var(--ease) backwards}`, `@keyframes isl{from{opacity:.3;transform:scaleX(.4)}}`, `transform-origin:right center` |
| `.tdots` | `display:inline-flex; gap:3px; margin-right:var(--sp-2); vertical-align:middle`; `i{width:6px;height:6px;border-radius:50%;background:currentColor}` |
| motion | `.tdots i{animation:tdot 1s ease-in-out infinite}`, trễ `.15s/.3s`; `@keyframes tdot{30%{transform:translateY(-3px);opacity:.5}}` |
| `.xfold>summary::before` | `display:inline-block` + motion `transition:transform var(--t-fast) var(--ease)` |
| motion | `.xin>:not(summary), .hwxd.xin, .adet.xin{animation:xinIn var(--t-med) var(--ease) backwards}`, `@keyframes xinIn{from{opacity:0;transform:translateY(-4px)}}` |

Tương phản: toast dùng `--bg` trên `--ink` (14.5:1 sáng, 16.4:1 tối), không đổi.

---

## Đợt 2 — Chuông và danh sách thông báo (phần nhìn)

Dữ liệu: `docs/specs/2027-01-02-notifications.md` + `…-notifications-bo-sung.md` (`architect`; file bổ sung thắng, gồm chữ, tên id, icon theo nhóm). Mỗi mục `{id,type,title,line,ts,read,open}`, tối đa 30, không xóa. **Mở bảng = đã xem hết** (Tech Lead chốt): không có nút `✓`, không có "Mark all as read".

### Chuông `#bellBtn`
- `.iconbtn` 44×44 trong `.top .right`, sau `#status`, trước `#themeBtn`; icon chuông nét 20px; ẩn/hiện cùng `#who`. `data-act="ntf-open"`, `aria-haspopup="dialog"`, `aria-expanded`, `aria-label` = `Notifications` / `Notifications, 3 new`.
- Số = mục chưa xem; 0 hoặc chưa tải đủ thì không vẽ; >9 ghi `9+`. Mở bảng → số về 0 ngay.
- Lắc + nảy số **chỉ khi số tăng** so với lần tính trước trong phiên (lần đầu không lắc), một lần; đang làm bài (`uxBusy()`) thì chỉ đổi số. Kèm `srSay('2 new notifications')`.

### Bảng `#ntfBox.ntfbox` (con của `<body>`, có trong `DLG_IDS`)
```
1280                               [●] [chuông 3] [theme] [out]
                      ┌────────────────────────────────────────┐
                      │ Notifications                        × │
                      ├────────────────────────────────────────┤
                      │ [icon] Your teacher marked …     [New] │  mục mới: đậm + nhãn New + nền nhạt
                      │        Band 6.5 · 2 h ago              │
                      │ [icon] New homework: Week 14           │  đã xem: thường, không giờ (có hạn rồi)
                      │        Due Sun 10 Jan, 22:00           │
                      ├────────────────────────────────────────┤
                      │ Notification settings                  │
                      └────────────────────────────────────────┘
390: tấm trượt từ đáy, nền mờ, cao tối đa 85vh; đầu và chân đứng yên, chỉ danh sách cuộn
┌────────────────────────────┐
│ Notifications            × │
│ [i] Due tomorrow: Wee… New │
│     2 of 5 parts done.     │
│     Due Sun 22:00          │
│ Notification settings      │
└────────────────────────────┘
GV/Admin bấm "Notification settings": thân bảng đổi thành
│ ← Notification settings                  × │
│ Marking                           [ ●━]    │  mỗi dòng là một công tắc, cao ≥44px
│ Homework                          [ ●━]    │
│ Late passes                       [━● ]    │
│ New students                      [ ●━]    │
│ Prizes and season   (chỉ admin)   [ ●━]    │
```
- Mỗi mục là **một nút** `.ntfm` (`data-act="ntf-go"`, `data-id`). Nhãn `New` giữ tới khi đóng bảng.
- Dòng cuối `Notification settings` (`.linkish`, `data-act="ntf-prefs"`): GV/Admin đổi thân bảng sang phần bật/tắt (`←` quay lại danh sách, focus về liên kết); học sinh đóng bảng, mở Settings, cuộn tới thẻ "Notifications". **Assistant không có tùy chọn** (mục 0 spec gốc) nên không có dòng này.
- Thẻ Settings của học sinh: `<div class="sec xcard" id="stNtf"><h3>Notifications</h3>`, đặt sau thẻ Appearance, ba dòng: `Homework` (bật, khóa, chữ "Always on"), `Marks and feedback`, `Prizes and season`.
- Công tắc (dùng lại công tắc của app, `.thsw`): cả dòng là `<button type="button" role="switch" aria-checked data-act="ntf-set" class="ntfpref">` = tên nhóm + `<span class="thsw" aria-hidden="true"><i></i></span>`. Bật/tắt thấy bằng vị trí núm (không chỉ màu). Đổi là áp ngay, không có nút Save; giữ focus sau khi vẽ lại.
- **Bắt buộc:** đổi `.thsw{view-transition-name:thsw}` thành `#themeBtn .thsw{…}` (tên view transition phải duy nhất, nhiều `.thsw` sẽ làm hỏng hiệu ứng đổi sáng/tối); sửa chuỗi tương ứng trong `tests/transitions.test.js` nếu test đọc nó.
- Trống: `stateHTML`. Đang tải: `skHTML()`. Lỗi: `stateHTML` + "Try again". Chữ: mục 4 file bổ sung.
- Focus: mở → tiêu đề `h2[tabindex="-1"]`. ≥641px **không modal** (miễn như `vpop`; `Tab` ra khỏi bảng thì đóng); ≤640px modal, giữ `Tab` trong tấm, khóa cuộn nền. `Esc`, ×, bấm ngoài → đóng, focus về chuông. Dữ liệu về khi đang mở: vẽ lại danh sách, giữ focus và vị trí cuộn.
- Mọi chữ từ dữ liệu qua `esc()`.

### Thời gian
`<time datetime="ISO" title="ngày giờ đầy đủ">`: `Just now` (<1 phút), `5 min ago`, `3 h ago`, `Yesterday`, còn lại `28 Dec` (`MONTHS` có sẵn). Cuối dòng phụ sau dấu `·`. **Không hiện** ở `hw_*`, `asg_*`, `hwa` (dòng phụ đã có hạn, thêm "3 h ago" dễ hiểu thành quá hạn).

### Icon theo loại
Hình theo bảng ở mục 1 file bổ sung (`I_LIST`, bút, `SKSVG`, quà, chuông); `aria-hidden` vì tiêu đề đã nói loại, màu chỉ phụ. SVG nét 20px trong ô tròn 36px nền `color-mix(var(--c) var(--tn-2), var(--elev))`. Màu `--c`: bài giao `--sk-r`, riêng `hw_miss`/`asg_over` `--bad`; bút `--sk-w`; bài nộp mới `--sk-l`; quà `--sk-y`; chuông `--sk-p`.

### Redline đợt 2
| Selector | Thuộc tính → giá trị |
|---|---|
| `#bellBtn` | `position:relative; min-width:44px; min-height:44px; display:inline-grid; place-items:center; padding:0` |
| `@media (max-width:420px) #who` | `display:none` (tên đã có trong ngăn kéo `.sbwho`; không thì đầu trang tràn) |
| `.bellbdg` | `position:absolute; top:2px; right:2px; min-width:18px; height:18px; padding:0 var(--sp-1); border-radius:var(--r-pill); background:var(--bad); color:var(--bad-ink); font:700 .75rem/18px var(--mono)` (ngoại lệ 12px). 5.9:1 sáng, 8.6:1 tối |
| motion | `#bellBtn.ring svg{animation:bellRing .6s var(--ease) backwards; transform-origin:50% 2px}`; `20%{rotate(14deg)} 40%{rotate(-12deg)} 60%{rotate(8deg)} 80%{rotate(-4deg)}`; `.ring .bellbdg{animation:uxPop var(--t-slow) var(--ease) backwards}` |
| `.ntfbox` | `position:fixed; z-index:70; width:min(380px,calc(100vw - 16px)); max-height:min(70vh,560px); display:flex; flex-direction:column; background:var(--elev); color:var(--ink); border:1px solid var(--line-strong); border-radius:var(--r-md); box-shadow:var(--elev-shadow)`; đặt dưới chuông, canh phải |
| `.ntfhd` | `display:flex; align-items:center; gap:var(--sp-2); padding:var(--sp-2) var(--sp-3) var(--sp-2) var(--sp-4); border-bottom:1px solid var(--line)`; `h2{font-size:var(--fs-md); margin-right:auto}`; × 44×44 |
| `.ntflist` | `overflow-y:auto; overscroll-behavior:contain; list-style:none; margin:0; padding:0; min-height:0; flex:1` |
| `.ntfm` | `width:100%; min-height:56px; display:flex; gap:var(--sp-3); padding:var(--sp-3) var(--sp-4); text-align:left; background:none; border:0; border-bottom:1px solid var(--line); color:var(--ink)`; tiêu đề `--fs-sm` tối đa 2 dòng; dòng phụ `--fs-xs` `--muted`, `line-height:var(--lh-ui)` |
| `.ntfm.new` | `background:color-mix(in srgb,var(--accent) var(--tn-1),var(--elev))`; tiêu đề `font-weight:700`. Chữ 14.3/8.8:1, chữ phụ 5.8/5.0:1 (sáng/tối) |
| `.ntfnew` (nhãn) | `.pill` có sẵn; `margin-left:auto; align-self:flex-start; color:var(--accent); border:1px solid var(--accent)` |
| `.ntfico` | `flex:none; width:36px; height:36px; border-radius:50%; display:grid; place-items:center; color:var(--c); background:color-mix(in srgb,var(--c) var(--tn-2),var(--elev))` |
| `.ntfft` | `padding:var(--sp-1) var(--sp-4); border-top:1px solid var(--line)`; liên kết cao ≥44px |
| `.ntfpref` | `width:100%; display:flex; justify-content:space-between; align-items:center; gap:var(--sp-3); min-height:44px; padding:var(--sp-1) var(--sp-4); background:none; border:0; border-bottom:1px solid var(--line); color:var(--ink); text-align:left`; trong `#stNtf` thì `padding-inline:0`; `:disabled{opacity:var(--dis-op)}` |
| `[role="switch"][aria-checked="true"] .thsw` | `background:var(--accent)`; `i{transform:translateX(16px)}` (mở rộng selector đang chỉ có `#themeBtn`) |
| `@media (max-width:640px) .ntfbox` | `left:0; right:0; top:auto; bottom:0; width:auto; max-height:85vh; border-radius:var(--r-lg) var(--r-lg) 0 0`; nền mờ `.ntfshade{position:fixed;inset:0;z-index:69;background:rgba(10,15,30,.55)}` |
| motion | ≥641 `animation:uxMenu var(--t-med) var(--ease) backwards`, gốc `top right`; ≤640 `from{transform:translateY(100%)}` `var(--t-slow)` |

---

## Đợt 3 — Động lực học sinh và cảm giác chạm

### 3A. Streak flame
- Dưới `.dstat`: 7 chấm cho 7 ngày gần nhất (`p.days`, đang giữ 14 ngày; tạo khóa bằng đúng cách của `todayKey()`). Có luyện = chấm đặc `--warn`; không = vòng rỗng (khác nhau cả hình, không chỉ màu); hôm nay có viền ngoài. `role="img"`, `aria-label="Practised 4 of the last 7 days"`.
- `.flame.on`: tô nhạt trong lửa.
- Streak **tăng** so với lần xem trước (`lsGet('md-flame:'+email)`) → lửa phóng một lần (.5s) và số đổi. Lần đầu không chạy. Chưa tải xong (`known=false`) thì không vẽ chấm.

### 3B. Battery charge (thanh XP)
- `.dlv .prog`, `.bhero .prog`: thêm class `.batt` (cao 10px). XP tăng so với lần vẽ trước (nhớ trong `localStorage`) → phần đầy kéo từ mức cũ lên mức mới bằng `scaleX` và một vệt sáng chạy 2 lần. Không tăng thì đứng yên. Không đụng thanh tiến độ bài và thanh ôn flashcard.

### 3C. Voice record
- Khi `R.st==='rec'`: thay một thanh mức bằng 24 cột sóng cuộn từ phải sang, cao theo đỉnh âm thật (`R.an`). Lấy mẫu mỗi 100ms bằng `setInterval` riêng `R.wave`, xóa trong `recRelease`. `recTick` 250ms giữ nguyên.
- Giữ id `recm_<rid>`. Không có AudioContext → giữ một thanh như cũ. Reduced motion → giữ thanh cũ.
- Phát lại: giữ `<audio>` gốc (`audioTagHTML`), không tự làm trình phát. Nút Record/Stop, quyền micro, lưu, nộp: không đổi. Cột sóng `aria-hidden`.

```
● 0:07 / 2:00  ▂▃▅▇▅▃▂▁▂▅▇▆▃▂  [■ Stop]
390: dòng 1: ● 0:07 / 2:00 [■ Stop]   dòng 2: sóng hết chiều rộng
```

### 3D. Liquid tabs (`glPlay`)
- Dấu chọn **kéo dài rồi co lại**: 3 khung `from → phủ cả hai tab (offset .5) → to`, 260ms, `--ease`. Khung giữa: `left=min`, `width=max phải - min trái` (sidebar dọc thì top/height). Hai tab khác hàng (chip xuống dòng) → giữ 2 khung như cũ.
- Vẫn chỉ với `GL_BAR`, vẫn tắt khi reduced motion. (`left/width` là cách `glPlay` đang làm, trên phần tử absolute riêng.) Không đổi màu, không thêm filter "gooey".

### 3E. Tilt card
- Chỉ `pointerType==='mouse'` và không reduced motion, viết cạnh khối `MAG`: `perspective(700px) rotateX/rotateY` tối đa 5deg theo vị trí con trỏ, `.bk` giữ `translateY(-3px)` trong cùng chuỗi transform. Rời chuột → `transform=''`. Không áp cho `.lbhero` (đã có hiệu ứng riêng), flashcard, thẻ homework.
- Cảm ứng, bàn phím: không có gì đổi (chỉ trang trí).

### Redline đợt 3
| Selector | Thuộc tính → giá trị |
|---|---|
| `.fdots` | `display:flex; gap:var(--sp-1); justify-content:center; flex:1 0 100%; margin-top:var(--sp-1)`; `i{width:8px;height:8px;border-radius:50%;border:1.5px solid var(--line-2)}`; `i.on{background:var(--warn);border-color:var(--warn)}`; `i.today{outline:2px solid var(--ink);outline-offset:1px}` |
| `.flame.on svg` | `fill:color-mix(in srgb,var(--warn) 30%,transparent)` |
| motion | `.flame.lit svg{animation:flameUp .5s var(--ease) backwards}`, `50%{transform:scale(1.25) rotate(-4deg)}` |
| `.prog.batt` | `height:10px; border-radius:var(--r-pill)`; `i{display:block;height:100%;position:relative;overflow:hidden;transform-origin:left}` |
| motion | `.prog.batt.up i{animation:battFill .8s var(--ease) backwards}` (`from{transform:scaleX(var(--from))}`); `i::after` dải `linear-gradient(90deg,transparent,color-mix(in srgb,var(--surface) 55%,transparent),transparent)` chạy `translateX(-100%→100%)` 0.9s × 2 |
| `.recwave` | `flex:1 1 120px; max-width:220px; height:28px; display:flex; align-items:center; gap:2px; overflow:hidden`; `i{flex:1;height:100%;border-radius:var(--r-xs);background:var(--bad);transform:scaleY(.12)}` |
| motion | `.recwave i{transition:transform .1s linear}` |
| `@media (max-width:640px) .recwave` | `order:3; flex-basis:100%; max-width:none` |
| motion | `.bk,.lbcard,.bhero{transition:transform var(--t-fast) var(--ease),box-shadow var(--t-med) var(--ease)}` (`.bhero` đang không sticky; nếu có thì không gắn tilt) |

---

## Đợt 4 — Thao tác nhanh (GV, Admin, HWA; một phần cho học sinh)

### 4A. Command palette
- Mở: `Ctrl+K` / `⌘K` (`preventDefault`), hoặc nút `#cmdBtn` (kính lúp, `aria-label="Search (Ctrl K)"`) cạnh chuông từ 641px; ≤ 640px là mục "Search" đầu ngăn kéo menu (không thêm nút vào đầu trang).
- Không mở khi `uxBusy()`.
- Mục (tối đa 8 đang hiện): **Go to** (`tabsFor()`), **Classes** (GV/Admin: lớp của họ, `cls-open`), **Exercises** (bài vai đó thấy trong Library), **Actions** (Dark mode). Admin thêm "Find “…” in Users" (đặt `AD.q`). Không liệt kê xóa/gỡ, không có Sign out. Không đổi quyền: chỉ thứ vai đó đã bấm được.
- Đi tới bằng đúng đường của nút thật (`tab`, `cls-open`, `nav` sau `showTab('library')`) để hiệu ứng và chốt chặn hiện có vẫn chạy.
- Bàn phím: ô `role="combobox"`, danh sách `role="listbox"`, `↑/↓`, `Enter`, `Esc`; focus trả về chỗ cũ khi đóng; kết quả báo `srSay('3 results')`.

```
1280 (giữa, cách đỉnh 12vh)              390: toàn màn hình
┌──────────────────────────────┐         ┌───────────────────┐
│ [ Search pages, classes… ] × │         │ [ Search…     ] × │
│ GO TO                        │         │ Marking           │
│ > Marking                 ↵  │         │ Cambridge 18 T2   │
│ EXERCISES                    │         │ ...               │
│   Cambridge 18 · Test 2 …    │         └───────────────────┘
└──────────────────────────────┘
Trống: "Nothing matches “xyz”."   (tiêu đề nhóm viết thường có hoa đầu, không ALL CAPS)
```

### 4B. Drag to reorder (form giao bài)
- Chip `#pkSel .xchip` (khi ≥ 2) và thẻ `.afxt` (khi ≥ 2) có tay nắm `.draghd` (icon ⠿ nét, `aria-label="Reorder <title>"`).
- Kéo (pointer): phần tử theo tay, thả vào trước/sau phần tử dưới con trỏ; phần tử khác trượt 180ms. `touch-action:none` **chỉ trên tay nắm** nên trang vẫn cuộn được.
- Thay thế: **bấm** tay nắm (chuột, chạm, Enter) → menu `.admenu` "Move up / Move down / Move to top". Sau khi chuyển: focus lại tay nắm, `srSay('Moved to position 2 of 5')`.
- Dữ liệu: dựng lại `AS.sel` theo thứ tự mới; `AF.ext` đổi chỗ (gọi `agCollect()` trước khi vẽ). Chỉ ghi khi Save như cũ; đánh dấu form đã đổi để hộp "bỏ form" vẫn hỏi. Dev kiểm: server không sắp lại `ex`, và thứ tự đó đúng là thứ tự học sinh thấy; nếu không thì bỏ phần chip.

### 4C. Swipe (chỉ cảm ứng)
- `[data-swipe]` trên `.srow` (đang trong lớp), `.wtile`, `.wccd`. Vuốt **trái** quá 72px rồi nhả = bấm hộ nút có sẵn của dòng (`cs-rm`, `card-del`, `wc-del`). Dưới ngưỡng thì bật về.
- Phía sau hiện chữ "Remove" / "Delete" (không chỉ màu).
- `card-del` vẫn mở hộp giữ; `cs-rm`, `wc-del` đi kèm Undo (đợt 1 — nếu làm đợt 4 trước thì bỏ swipe ở hai dòng này).
- Chỉ nhận khi `|dx| > 12` và `> 1.5×|dy|`; `touch-action:pan-y`; bỏ qua khi bắt đầu từ ô nhập, select, hoặc sát mép màn hình 24px (cử chỉ quay lại của hệ thống). Nút có sẵn là cách thay thế.

### 4D. Long-press menu
- `[data-lp]` trên `.ccard`, `.arow`. Giữ 500ms (nhúc nhích > 10px thì hủy) hoặc chuột phải → `.admenu` liệt kê **chính các nút đang có trong dòng** (lớp: "Open class", "Class settings"; bài giao: "Show students", "Edit assignment"). Chọn = bấm hộ nút đó. Một hàm cho cả 2 chỗ; mở rộng `adMenuShow` (nhãn + chỉ số nút), không viết menu thứ hai.
- Sau khi giữ, nuốt cú click của lần nhả (như khối `HOLD`). Không gắn lên `.btn.hold`, không gắn trong bài làm (giữ lâu vào chữ đang là lưu từ).
- Bàn phím: phím Menu / `Shift+F10` (sự kiện `contextmenu`). Nút gốc vẫn hiện, nên không ai bắt buộc phải giữ.

### 4E. Pull to refresh (chỉ Homework Assistant)
- Tab HWA trừ form giao bài; `scrollY===0`, kéo xuống ≥ 72px rồi nhả → `click()` nút `[data-act="hwa-ref"]` có sẵn (đang tải thì thôi). Vòng cung trên cùng xoay theo độ kéo; chữ "Pull to refresh" / "Release to refresh".
- `body.ptr{overscroll-behavior-y:contain}` chỉ khi đang ở tab HWA. Nút Refresh giữ nguyên là cách thay thế.

### Redline đợt 4
| Selector | Thuộc tính → giá trị |
|---|---|
| `.cmdk` | dùng `.modal`; `place-items:start center; padding-top:12vh` |
| `.cmdk .mbox` | `width:min(640px,94vw); max-height:min(70vh,560px); padding:0; display:flex; flex-direction:column; overflow:hidden` |
| `.cmdin` | `min-height:48px; flex:1; border:0; padding:0 var(--sp-4); font-size:var(--fs-md); background:transparent; color:var(--ink)`; hàng chứa có `border-bottom:1px solid var(--line)`; focus-visible viền `--accent` |
| `.cmdlist` | `overflow-y:auto; padding:var(--sp-2); min-height:0`; tiêu đề nhóm `--fs-xs` `--muted` 600, `padding:var(--sp-2) var(--sp-3) var(--sp-1)` |
| `.cmdi` | `min-height:44px; width:100%; display:flex; align-items:center; gap:var(--sp-3); padding:0 var(--sp-3); border:0; border-radius:var(--r-sm); background:none; text-align:left` |
| `.cmdi[aria-selected="true"]` | `background:color-mix(in srgb,var(--accent) var(--tn-2),var(--surface)); box-shadow:inset 3px 0 0 var(--accent)` |
| `@media (max-width:640px) .cmdk` | `padding:0`; `.mbox{width:100%;height:100%;max-height:none;border-radius:0}` |
| motion | `.cmdk .mbox{animation:uxMenu var(--t-med) var(--ease) backwards}` |
| `.draghd` | `flex:none; width:32px; height:32px; position:relative; display:inline-grid; place-items:center; border:0; background:none; color:var(--muted); cursor:grab; touch-action:none`; `::after{content:"";position:absolute;inset:-6px}` |
| `.xchip:has(.draghd)` / `.afxth` | `padding-left:var(--sp-1)` |
| `.dragging` | `position:relative; z-index:5; box-shadow:var(--sh-2); cursor:grabbing` |
| `[data-swipe]` | `position:relative; touch-action:pan-y` |
| `.swlab` | `position:absolute; top:0; bottom:0; left:100%; width:96px; display:grid; place-items:center; background:var(--bad); color:var(--bad-ink); font-weight:700`; khung cha `overflow:hidden` |
| motion | khi nhả: `transition:transform var(--t-med) var(--ease)` |
| `[data-lp]` | `@media (pointer:coarse){-webkit-touch-callout:none; -webkit-user-select:none; user-select:none}` |
| `.ptrbar` | `position:fixed; top:var(--sp-2); left:50%; z-index:60; display:flex; gap:var(--sp-2); padding:var(--sp-1) var(--sp-3); border:1px solid var(--line); border-radius:var(--r-pill); background:var(--elev); font-size:var(--fs-sm); box-shadow:var(--sh-2)` |

---

## Tiêu chí chấp nhận (soát bằng mắt, 390px và ≥1280px, sáng + tối)
1. Bắn 3 tin liền: thấy chồng 3, rê/chạm thì xòe; tin lỗi không bị tin "Saved" đè.
2. Gỡ một học sinh: có vòng đếm + Undo; bấm Undo thì học sinh trở lại; các hộp giữ vẫn y như cũ.
3. Đầu trang 390px không tràn ngang khi hiện "Not sent yet" và có chuông.
4. Chuông chỉ lắc khi có tin mới, không lắc khi đang làm bài; mở bảng thì số biến mất, nhãn New còn tới khi đóng; công tắc tắt nhóm nào thì nhóm đó mất khỏi danh sách; Esc đóng và focus về chuông.
5. Đang làm bài: gõ, chọn đáp án không có chuyển động mới; Ctrl+K không mở gì.
6. Thu âm thấy sóng theo giọng; dừng, nghe lại, nộp như cũ.
7. Kéo chip đổi thứ tự, Save, mở lại còn nguyên; làm được hoàn toàn bằng bàn phím.
8. Vuốt thẻ flashcard vẫn phải giữ nút mới xóa.
9. Bật reduced motion: không lắc, không nghiêng, không chảy, không chấm nhảy; chức năng giữ đủ.
10. `node tests/check.js` và `tests/transitions.test.js`, `screen-transition.test.js`, `ui-feedback.test.js` PASS.

## Thứ tự và phụ thuộc
Đợt 1 → 2 → 3 → 4, mỗi đợt ra được riêng. Đợt 2 chờ dữ liệu của `architect`; đợt 3 và 1 không phụ thuộc gì. Swipe ở `.srow`/`.wccd` cần Undo của đợt 1. Mỗi lúc một dev sửa `index.html`. Sau mỗi đợt: docs-writer thêm dòng vào bảng "Chuyển động" của DESIGN.md.

## Căn cứ
- ui-ux-pro-max (ux): *Undo for Reversible Actions* (áp dụng ngay rồi cho Undo, giữ xác nhận cho việc không hoàn tác); *Persistent Error Messages* (lỗi không tự tắt, không bị đè); *Dragging Movements* WCAG 2.5.7 (mọi kéo/vuốt có nút bấm thay thế); *Gesture Conflicts* (không lấy cử chỉ mép màn hình, không vuốt ngang trên nội dung chính); *Contextual Live Badge Updates* (đọc cả câu, không đọc số trơn).
- design-taste-frontend: một phần tử một chuyển động, phản hồi ngay trên vật bị tác động, reduced motion đi thẳng kết quả.
- Bỏ vì trái DESIGN.md: "big moment"/reveal theo cuộn 600–900ms (trang marketing), nảy đàn hồi, màu cam và nền gradient của video, emoji làm icon.
