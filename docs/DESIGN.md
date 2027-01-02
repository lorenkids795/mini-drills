# DESIGN — màu, token, component, dark mode

> Nguồn thật là `<style>` trong `index.html` (dòng ~22–50: `:root`, dark media, `[data-theme=dark]`; dòng ~1547–1554: biến phụ). Lịch sử đổi màu: docs/CHANGELOG.md mục 32, 33, 47, 60.

## Biến màu chính (sáng → tối)

| Biến | Sáng | Tối | Dùng cho |
|---|---|---|---|
| `--bg` | #f2f4f8 | #11121b | nền trang |
| `--surface` / `--surface-2` | #fff / #fff | #1b1d2a / #242738 | thẻ / khối lồng trong khối |
| `--elev` | #fff | #2c3044 | popover, bottom sheet, menu |
| `--ink` / `--muted` | #14213d / #535e74 | #eef0f8 / #b2b6ca | chữ / chữ phụ |
| `--line` / `--line-2` / `--line-strong` | #d8dee8 / #858fa3 / #c5ccd9 | #353950 / #7b81a1 / #686f93 | viền / viền ô nhập (3:1) / viền rõ |
| `--accent` / `--accent-ink` | #2347d6 / #fff | #a3b0ff / #11121b | nút chính, focus |
| `--hl` / `--hl-soft` | #ffe45c / #fff3b0 | #ffd84d / #40361a | highlight (logo dùng `#ffe928` cố định) |
| `--good` `--good-bg` `--bad` `--bad-bg` `--bad-ink` `--warn` | | | đúng / sai / cảnh báo |
| `--fill-bg` `--fill-line` | hl-soft + ink | surface-2 + accent | ô điền chỗ trống (không nền vàng ở dark) |
| `--dis-op` | .5 | .72 | nút disabled |
| `--ch0…3` | | | 4 đường biểu đồ |
| `--ta/--tal`, `--cc/--ccl` | | | nhận xét Writing TA / CC |
| `--mk-y/g/p/b` | | | bút tô Reading |
| `--gold-* --silv-* --brz-*` | | | huy chương (màu riêng đã chốt) |
| `--sk-l/r/w/s/p/y` | #2563eb #0b7a55 #7442c8 #b1500d #bf2670 #866000 | #74b8ff #54dfa8 #c4a4ff #ffa866 #ff8fc0 #ffd84d | họ màu: Listening, Reading, Writing, Speaking, hồng, vàng nắng. Chỉ cho icon nhỏ, nền nhạt (`color-mix` 6–15%), tiến độ, số thống kê; không dùng cho đoạn chữ hay nút chính. `--lm-w/l/r/s` trỏ về đây |
| `--tn-1` / `--tn-2` / `--tn-b` | 7% / 14% / 28% | 13% / 22% / 40% | độ đậm nền nhạt có màu: thẻ / icon, số câu / viền; dùng trong `color-mix`, không viết số % riêng |
| `--ex` / `--exk` | | | màu kỹ năng của màn làm bài / cùng màu làm chữ nhỏ (CHANGELOG 136) |
| `--lm-w/l/r/s`, `--lm-amber`, `--you-bg`, `--track`, `--nav`, `--nav-ink` | | | Learning Materials, Leaderboard |
| `--star`, `--done`, `--more` | | | sao chấm Speaking, nút Done / More time |

**Thêm màu mới**: khai báo đủ 3 chỗ (`:root`, `@media (prefers-color-scheme: dark){:root:not([data-theme="light"])}`, `:root[data-theme="dark"]`), tương phản chữ ≥ 4.5:1 cả sáng và tối (`node tests/contrast.js`, `tests/contrast-rules.js`).

**Màu viết cứng có chủ đích** (không đổi nếu không được yêu cầu): logo/nền `--hl` với chữ `#14213d`, nền `#ffe928` của logo đăng nhập, gradient tím hero Leaderboard + trang đăng nhập, chữ trắng trên ô kỹ năng L/R/W/S, tier quà, bìa sách `hsl(số sách × 47)`, avatar chữ.

## Token cỡ chữ / bo góc
Thang chữ (31/12/2026, CHANGELOG 147; khai báo trong `:root`): `--fs-xs .8125rem (13px) · --fs-sm .9375rem (15) · --fs-body 1rem (16, chữ trang) · --fs-md 1.0625rem (17, chữ làm bài) · --fs-lg 1.3125rem (21) · --fs-xl 1.625rem (26) · --fs-2xl 2rem`. Không có chữ đọc dưới 13px (tests/font-size.test.js; ngoại lệ tối thiểu 12px). Dòng: `--lh-tight 1.25` (tiêu đề h1–h4) · `--lh-ui 1.45` (nút, ô nhập, bảng, pill) · `--lh-read 1.65` (body, đoạn văn). Body 16px (`--fs-body`); chữ làm bài 17px (`--fs-md`).
`--r-xs 4 · --r-sm 8 · --r-md 12 · --r-lg 16px · --r-pill`. Không thêm cỡ lẻ.
**Ngoại lệ, không đổi theo thang**: `.fcard .big` `clamp(2rem,5.5vw,3.6rem)`; `.dyqt` và `.dyqt b` giữ clamp; `.rm #rmBody` `calc(1rem*var(--rmfs,1))`; số điểm lớn; trang đăng nhập; Leaderboard; chữ bài đọc, biểu đồ. Font: `--font` Be Vietnam Pro, `--mono` IBM Plex Mono (wght 400/500/600; không dùng 800, dùng 700).

## Spacing (12/2026)
Thang `--sp-1 4px · --sp-2 8px · --sp-3 12px · --sp-4 16px · --sp-5 24px · --sp-6 32px` (khai báo trong `:root` index.html; `dictation/ui.js` dùng `var(--sp-*, <px>)` có dự phòng). Quy tắc:
- Trong nhóm (nhãn↔ô, chip, nút cạnh nhau) `--sp-2`; giữa phần tử trong thẻ `--sp-3`; padding thẻ `--sp-4` (điện thoại) / `--sp-5` (≥ 1024px).
- **Giữa các khối/section `--sp-5`**; tiêu đề section: trên `--sp-5`, dưới `--sp-2`. Khoảng giữa nhóm luôn ≥ 2× khoảng trong nhóm.
- Container dùng `gap` (flex/grid), tránh margin rải rác; không khối/nút dính nhau.
- Độ rộng: `.app` ≤ 1600px; màn làm bài 1 cột ≤ 1080px giữa trang, màn 2 cột (Reading, Writing) hết chiều rộng; văn bản đọc ≤ 72ch; form tạo bài ≤ 720px; popup lớn `min(1100px,94vw)` × `min(88vh,…)`, 390px = toàn màn hình.
- Nút: tối đa 1 nút nền đặc (CTA) mỗi vùng; phụ = viền `.btn.sm`; xóa/gỡ = `.btn.bad`/link, đặt xa CTA.

## Chuyển động và bóng (12/2026, spec docs/specs/2026-12-24-ui-polish.md)
Token: `--t-fast .12s · --t-med .18s · --t-slow .24s`, `--ease cubic-bezier(.2,.7,.2,1)`, `--sh-1` (thẻ đứng yên), `--sh-2` (hover, toast), `--edge` (viền sáng 1px ở tối), `--ring` (quầng ô nhập), `--brand-a/--brand-b` (chỉ trang trí). Khai báo ở `:root`, dark media và `:root[data-theme="dark"]`.
Quy tắc:
1. **Mọi lần đổi màn đều có hiệu ứng, nhưng chỉ ở phần nội dung mới** (yêu cầu người dùng, CHANGELOG 139): nút đổi màn phải có tên trong `SCR_ACT`; `scrWatch/scrPlay` cho phần mới hiện dần 170ms. Thanh tab/bước (`SCR_BAR`) đứng yên nhưng **dấu chọn trượt sang tab mới** (pill lướt, `glPlay`, `GL_BAR`, 220ms); chip rời có viền chỉ đổi màu. Không hòa cả trang, không giữ hình màn cũ. Thêm thanh tab mới → thêm vào `SCR_BAR` và `GL_BAR`.
2. Trong lúc làm bài, nội dung đứng yên: chọn đáp án, gõ, hiện đúng/sai không animate; chỉ sang câu / bước / bài khác mới có hiệu ứng.
3. Mọi chuyển động nằm trong `@media (prefers-reduced-motion:no-preference)`; keyframe dùng `backwards`, không `forwards`/`both`, và không phần tử nào có `opacity:0` sẵn.
4. Đổi sáng/tối: `themeFade()` hòa màu cả trang .45s (View Transitions, dự phòng `html.thfade`); không gọi thẳng `applyTheme` từ nút bấm.

**10 chuyển động nhỏ (31/12/2026, spec docs/specs/2026-12-31-transitions.md, CHANGELOG 145).** Đều nằm trong `no-preference`; reduced motion tắt hết, trừ phần nền giữ nút (xem ghi chú dưới bảng).

| # | Hiệu ứng | Class / hàm | Đặt ở đâu | Quy tắc |
|---|---|---|---|---|
| 1 | Công tắc nén | `.thsw` (`#themeBtn`) | Đổi sáng/tối | Chỉ công tắc này; 390px hiện trăng, không bóng đôi |
| 2 | Giữ để xác nhận | `.btn.hold`, `.btn.bad.hold` (xóa) | Xác nhận và nút trong trang | Xem mục "Giữ để xác nhận" dưới bảng |
| 3 | Nút từ tính | (JS chỉ chuột) | CTA đăng nhập, thẻ homework | ≤ 6px, .12s; không dùng trong bài làm |
| 4 | Pill lướt | `glPlay`, `GL_BAR` | Thanh tab/tab con, sidebar | 220ms; chip có viền chỉ đổi màu |
| 5 | Khung chờ → nội dung | `skHTML`, `skHand`, `.ux-skel` | Tải dữ liệu | Shimmer 1.5s, phần mới hiện 170ms; thanh tab đứng yên |
| 6 | Nút → thanh tiến độ | `upBarHTML`, `.upb` | Nộp ảnh, ghi âm, upload audio | .24s; không đổi chiều cao hàng |
| 7 | Menu mọc từ nút | `.admenu`, `.adngm`, `.fxpop`, `.rmfsm`, `.rmtip` (`.new`) | Menu, popover | .18s; `.vpop` ở đáy không áp dụng |
| 8 | Ô tìm nở ra | `.sxw`, `#adQ`, `#rstQ` | Ô tìm | .24s, ≥ 641px; không đẩy phần tử bên cạnh |
| 9 | Bong bóng nghiêng | (keyframe) | Thanh chấm điểm, khung rank, zoom bìa | 90ms, tắt sau .9s; không gắn thanh tua audio |
| 10 | Tim đầy dần | `heartHTML` | Nút lưu từ | .8s một lần; đã lưu: tim đầy + "✓", nút khóa |

Nền giữ nút (`.btn.hold`, reduced motion): không chạy thanh trượt mà đậm dần theo `--hold` (0,9s hoặc 2s, `background-color`), để người dùng vẫn thấy đang giữ.

## Component dùng chung
Menu bên (`.side`): ≥ 1024px là dải icon cố định 64px (`--rail`) sát mép trái cửa sổ, rê chuột / focus bàn phím / ☰ thì mở rộng 232px **đè lên trang, không bao giờ đổi bố cục trang**; < 1024px là ngăn kéo. Không khối đen; mục đang mở = nền nhạt màu của chính nó (13%) + icon tô đặc; mọi trạng thái cùng độ đậm chữ để không xê dịch. `tabsDraw` chỉ đổi `aria-selected` khi danh sách tab không đổi.
**Chuông và bảng thông báo (170, CHANGELOG 170).** Chuông `#bellBtn` (`.iconbtn` 44px, trong `.top .right` sau `#status`) có `aria-label` "Notifications" hoặc "Notifications, N new"; số chưa xem là `.bellbdg` (9+ khi quá 9). Lắc một lần chỉ khi số tăng (`ntfRing`), không lắc khi đang làm bài (`uxBusy()`).
- Bảng `#ntfBox.ntfbox`: ≥ 641px là bảng nổi dưới chuông, không modal, `Tab` ra khỏi bảng thì đóng (`ntfLeft`). ≤ 640px là tấm từ đáy, nền `.ntfshade`, `Esc`/× /bấm ngoài đóng và focus về chuông.
- Mỗi mục là một nút `.ntfm` (`data-act="ntf-go"`), có nhãn `.ntfnew` cho mục mới, icon tròn `.ntfico` theo loại (`NTF_KIND`).
- Mở bảng = đã xem hết (`ntfOpen`, `ntfMark`); nhãn New còn tới khi đóng.
- Cài đặt thông báo: học sinh ở Settings (`#stNtf`, thẻ "Notifications"); GV/Admin bấm "Notification settings" trong bảng. Công tắc `.ntfpref[role="switch"]` dùng `.thsw`, bật/tắt áp ngay, không có nút Save. Nhóm tắt thì mục thuộc nhóm đó ẩn (lọc trong `md-ntf.js`, hàm `finish`).
- Quy tắc: chữ lấy từ dữ liệu qua `esc()`; không mở được mục (bài đang làm, quyền không đủ) thì nút chỉ đưa tới nơi hợp lệ, không bấm thay người dùng.
- Mục `hwa`, `hw_*`, `asg_*` không có dòng giờ phụ (đã có hạn trong chữ).

**Micro-interactions (02/01/2027, spec docs/specs/2027-01-02-micro-interactions.md, CHANGELOG 169).** Mọi chuyển động nằm trong `prefers-reduced-motion:no-preference` (khối `/* micro-interactions */`); JS kiểm `reducedMotion()`. Chỉ `transform`/`opacity`.

| Mẫu | Class / hàm | Quy tắc |
|---|---|---|
| Toast chồng | `.toasts`, `.toast.tback`, `.tback.err`, `.tmore`; `toastPush`, `toastTick`, `toastFocus` | Tối đa 3 hiện; tin lỗi luôn hiện, không bị tin thường đè; quá 2 tin lỗi cũ thì gộp "+N more not saved". Rê/chạm/focus thì xòe (`.open`) |
| Undo đếm ngược | `.undoring`, `.undobtn` (`data-act="undo-go"`), `.undoin`; `undoToast`, `toastUndo`, `wcUndoTick` | Chỉ cho việc **ghi ngay, không hỏi** (gỡ học sinh, bỏ chọn bài, xóa nhận xét). Việc đã có hộp giữ không có Undo. Hết giờ thì tự biến |
| Chữ "Saved ✓" | `.status[data-flash]`; `setStatus` | Chớp 1.8s sau khi gửi xong; không chớp lúc mới tải |
| Chấm chờ AI | `.tdots`; `dotsHTML()` | Đặt trước chữ đang chờ, giữ nguyên chữ. Không dùng cho tải dữ liệu thường (`.ux-skel`) hay upload (`.upb`) |
| Accordion | `.xin` (gỡ sau 250ms); `xinOn(el)` | Chỉ khi người dùng bấm mở. Không animate chiều cao |
| Streak | chấm 7 ngày (`.fdots`), `.flame.lit`; `dailyHTML` | Lửa phóng một lần khi streak tăng. Hình rỗng/đặc khác nhau, không chỉ màu |
| Thanh XP | `.prog.batt`, `.batt.up`; `battHTML` | Phần đầy chạy từ mức cũ khi XP tăng; không tăng thì đứng yên |
| Sóng ghi âm | `.recwave`; `recWave(rid)` | Thay thanh mức khi đang thu; không có AudioContext hoặc reduced motion thì giữ thanh cũ. `aria-hidden` |
| Liquid tabs | `glPlay`, `GL_BAR` | Dấu chọn kéo dài rồi co lại, 260ms |
| Nghiêng thẻ | `TILT` (`.bk,.lbcard,.bhero`); `tiltOff` | Chỉ chuột; tối đa 5deg; không áp cho flashcard, thẻ homework |
| Ctrl K | `.modal.cmdk`, `.cmdi`, `.cmdin`; `cmdOpen`, `cmdItems`, `cmdDraw`, `cmdRun`, `cmdClose` | Không mở khi `uxBusy()`. Chỉ liệt kê thứ vai đó đã bấm được; không có xóa hay Sign out |
| Kéo đổi thứ tự | `.draghd`, `.dragging`; `gripHTML`, `reorder`, `dragEnd`, `dragMenu` | Tay nắm là nơi duy nhất có `touch-action:none`. Bấm tay nắm mở menu Move up / down / to top |
| Vuốt | `[data-swipe]`, `.swlab`; `swEnd` | Chỉ cảm ứng. Vuốt trái quá 72px = bấm hộ nút có sẵn; không vuốt khi bắt đầu từ ô nhập hay mép 24px |
| Giữ lâu / chuột phải | `[data-lp]`; `lpOpen`, `lpStop` | Giữ 500ms hoặc chuột phải mở `.admenu` liệt kê đúng các nút trong dòng |
| Kéo tải lại | `.ptrbar`; `ptrOk`, `ptrEnd` | Chỉ Homework Assistant, ở đầu trang, kéo ≥ 72px; bấm hộ `hwa-ref` |

**Quy tắc chung:**
- Vuốt, giữ lâu, Ctrl K **chỉ bấm hộ nút thật** (`button.click()`), nên mọi hộp giữ để xác nhận vẫn chạy.
- Undo chỉ cho việc hiện không hỏi. Việc không hoàn tác được vẫn giữ 2s.
- `uxBusy()` = đang làm bài (`NAV.ex||NAV.daily`), hoặc đang mở `.modal`, `#uiDlg`, `#cpPv`, hộp trong `DLG_IDS`, hoặc chưa đăng nhập. Trong lúc đó không thêm chuyển động mới, không mở Ctrl K, không kéo tải lại.
- Mọi thao tác chạm/kéo có nút thay thế (menu hoặc nút có sẵn) để không ai bắt buộc phải kéo.

Nhãn trạng thái (`#status`, `setStatus`): chỉ "Up to date" khi server xác nhận; "Not sent yet" ở Home cho bài đang chờ gửi; "Not synced" khi đọc từ cache; thanh `#netBar` (role=alert, nút Reload) sau 12 giây chưa có dữ liệu.
`.btn` (`.sm`, `.sec`, `.bad`, `.iconbtn`; cao ≥ 40px, cảm ứng ≥ 44px) · `.pill` (`.role`, `.tst`, `.pend`) · `.seg` (nút liền) · `.lucard` · `.essay` (bài viết) · `.modal`/`.mbox` (`#pwModal` = popup đổi mật khẩu học sinh, 420px, 390px toàn màn hình) · `.banner.pwnote` (lời nhắc đổi mật khẩu ở Home, nút `.btn.sm` không `.pri`, × `.iconbtn`) · `#uiDlg` (hộp xác nhận chung `uiAsk`/`uiGate`) · `.msheet` (bottom sheet) · `.fxpop` (popover) · icon SVG nét (`ICO_EDIT`, `ICO_DEL`, `ICO_SPK`, `ICO_GEAR`, `ICO_FLAME`, `SKSVG`, `DICO`, `LM_ICO`).
Thêm (31/12/2026): `.upb` = thanh tiến độ upload (`upBarHTML(id,p)`; `.new` chỉ khi p=0 để chữ hiện dần, không đổi chiều cao; min-height 40px, 34px trong `.rec`, 44px cảm ứng) · `.ux-skel` = khung chờ shimmer, vẽ bằng `skHTML(text)` và bọc bằng `skHand(draw)` (chỉ phần mới hiện, thanh tab giữ nguyên; màu shimmer `--shim`) · `heartHTML(id,on)` = tim lưu từ (đã lưu: tim đầy + "✓", nút khóa) · `.thsw` = công tắc sáng/tối (`#themeBtn`) · `.sxw` = ô tìm có icon, nở ra từ 641px.

⚠ Tên class đã bị CSS điện thoại dùng: **không dùng lại `.lt`, `.rl`, `.ic`**. `.rmhl` chỉ dùng trong `.rmhd2`.

## Bộ chuẩn component (31/12/2026, CHANGELOG 147)
- `.btn`: viền `--line-2`, padding `--sp-2 --sp-4`, min-height 40px (44px cảm ứng). `.btn.sm`: padding `--sp-1 --sp-3`, min-height 34px. Nút phụ viền xám; chỉ CTA chính là nút đặc. Không viết hoa chữ nút.
- Thẻ `.hw`, `.daily`, `.lpanel`, `.rs`: nền `--surface`, viền `--line`, bo `--r-md`, padding `--sp-4` (≥ 1024px `--sp-5`), bóng `--sh-1,--edge`. `.hw`/`.daily` cách dưới `--sp-5`.
- Tiêu đề: `.sechead h2` = `--fs-lg`; trang: `.pagehd` (flex wrap, cách dưới `--sp-4`) chứa `h1` = `--fs-xl`, 700, không vạch xanh trái (`.lock` cùng kiểu). Tiêu đề mục không dùng chữ HOA.
- `.subtabs`: thanh tab cuộn ngang khi hẹp (`overflow-x:auto`, thanh cuộn ẩn), nút `flex:none; white-space:nowrap`, gạch chân 3px `--accent` cho mục chọn.
- `.state` (trạng thái trống/lỗi): khung nét đứt `--line-strong`, căn giữa, `h3` `--fs-md` màu `--ink`, `p` tối đa 44ch, màu `--muted`. Tạo bằng `stateHTML(title, line, btn)` (`esc` cả hai chữ), dùng lại cho các màn đợt sau.
- Nhãn `.field` và `.chip`: không HOA, không giãn chữ; `.field` chữ `--fs-sm`, ô nhập `--fs-md`, cao ≥ 44px.
- `.rmtip` ≤ 640px: ghim đáy màn (`position:fixed`, cách mép `--sp-4`), không tràn phải.
- Điểm chưa đạt không tô xanh; mục homework đang làm dở tô sọc nhạt.
- **Giữ để xác nhận**: `uiGate`/`uiAsk` nhận `hold`. Giữ 0,9s (biến `--hold`) cho mọi hộp có hành động; giữ 2s (`hold:2000`) cho việc lớn không hoàn tác được (xóa lớp, category, Dictation, season, MOVE, RETIRE, Delete account, xóa dữ liệu, gỡ giáo viên). Hộp chỉ thông báo và form (Edit class, Change password) bấm thường. Nhả sớm thì hiện câu nhắc, không thực hiện. Nút trong trang cùng kiểu: late pass, bag-extgo, bag-vipgo. Reduced motion: nền đậm dần theo `--hold`.
- **Một nút chính mỗi vùng**: `.btn.pri` đặc chỉ một cái; nút khác là viền xám; xóa/gỡ là `.btn.bad` hoặc link đỏ, đặt xa CTA.
- **Library** (`bookCoverHTML`, mọi vai): lưới bìa sách; học sinh và giáo viên chỉ thấy cuốn có bài, Admin thấy cả cuốn trống; tiến độ học sinh hiện trên bìa; bìa đã xong ghi "✓ Done". Home học sinh không có sách.
- **Màn làm bài** (Listening, Reading, Learning Materials, Writing, Speaking): đầu bài `exHeadHTML` (nút quay lại một hàng riêng, không chip, không nền); thanh bước `.stepbar` dùng chung (bước hiện tại đủ tên, bước khác chỉ số ở 390); thanh hành động `.exdock` (tiến độ trái, nút chính phải); kết quả chung `resultStateHTML`; "Review mistakes (N)" sau khi chấm; Reading dưới 900px có tab Passage / Questions; khung làm bài tối đa 1080px, Writing hai cột từ 1024px.

## Màn học sinh: Flashcards, Inventory, Settings (CHANGELOG 158)
- `.xcard`: khung thẻ chung (nền `--surface`, viền `--line`, bo `--r-md`, padding `--sp-4`, ≥1024px `--sp-5`); không thêm biến màu.
- `.deck`: chồng thẻ ở màn Flashcards (số đến hạn, hai lớp lệch phía sau). `.wtile`: thẻ từ trong danh sách Due now / Later. `.fface`: mặt thẻ ôn (min-height 320px, viền trên 4px `--sk-y`).
- `.bhero`: hàng hồ sơ đầu Inventory. `.sethero`: thẻ hồ sơ đầu Settings (sticky từ 1024px).
- `.thpick`: nút chọn sáng/tối (cao ≥88px, `aria-pressed`). Hình thu nhỏ vẽ bằng CSS, màu viết cứng có chủ đích, không theo theme: sáng `#f2f4f8/#fff/#14213d/#2347d6`, tối `#11121b/#1b1d2a/#eef0f8/#a3b0ff`.
- Hạng ở Inventory: thẻ có màu riêng (`t1`–`t4`); chữ phụ trên nền hạng ≥ 5.8:1 sáng, ≥ 7.2:1 tối.

## Màn giao bài (159)
- `.afform`: khung form giao bài (What / Who / When). Hộp chọn lớp là `.chip`; trên 390px chọn lớp mở tấm chọn `pkSheet`.
- Màn xong (`doneHTML`) dùng `.afform`, có "Assign again" và "Done".
- Khi chưa tải xong bài: khung chờ (`skHTML`), không có nút giao.

## Bộ component chung: Admin và Create (31/12/2026, CHANGELOG 166)
Một định nghĩa duy nhất, dùng cho Admin và màn Create: `.pagehd` (tiêu đề trang), `.sechead`, `.subtabs` (nhóm), `.seg` (trang con, nút đang mở `aria-pressed="true"`), `.xfold` (`details` chữ dài, luôn nằm trong `.xcard`), `.actions.xacts`, `.xcard`, `.cardhd` (tiêu đề thẻ + một nút), `.fgrid` (form, một cột ở 390px), `.rowlist`, `.tcards` (bảng thành thẻ ở 390px), `.dockbar` (thanh nút cuối mục). CSS chỉ khai báo một lần trong `<style>`.
- Mỗi vùng một `.btn.pri`; nút nguy hiểm `.btn.bad` đặt cuối, sau vạch ngăn; "Start new season" là nút giữ 2 giây.
- Trạng thái: tải `skHTML`; lỗi, trống `stateHTML`.
- Admin: `.adbody` rộng tối đa 960px; menu "Add person" dùng `.admenu` (`uxMenu`).

## Create, Dictation, Look up (167)
- Create: bốn ô chọn loại bài (`cp-skill`), các bước đánh số, một thanh Add dưới cùng (`cpAddBarHTML`). Chỉ một nút Add trên trang.
- Dictation: một nút Add làm đủ lưu, duyệt, xuất bản; khóa khi đang lưu.
- Thanh chọn chữ "Look up" (`rm-look`) mở thẻ nghĩa (`openVocab`). Trang học sinh dùng chung component bài tập: Traps, Try again khi chưa đạt 70%, kết quả Dictation (`dlResultHTML`).

## Responsive
Điện thoại `@media (max-width:640px)`, thử 390px; máy tính ≥ 1280px. Sidebar ≥ 1024px cột 208px, < 1024px drawer. Sticky ở đáy điện thoại không được che ô nhập (`:has(…:focus)`).

## Quy tắc dùng lại (25/12/2026, CHANGELOG 126)
1. **Chỉ báo "đã lưu / xong" sau khi ghi được.** Lỗi thì giữ nội dung trên màn hình, hiện toast lỗi và cho bấm lại (mẫu: `saveDoc(write, done)`, `saveGrade`). Không đổi bản cục bộ rồi báo xong trước khi server xác nhận.
2. **Hỏi trước khi mất nội dung chưa lưu** bằng `uiGate` (`danger:true`, nút hủy là "Stay"/"Cancel"): đóng hộp chấm có chỉnh sửa (`MK.dirty`), bỏ form giao bài (`agDrop`), rời bài làm dở (`workDraft`), xóa thẻ/quà. Form trống hoặc chưa đổi thì đóng ngay, không hỏi.
3. **Thanh dính nhả khi gõ trên điện thoại.** Khi ô nhập có focus, thanh dính (Dictation `.dlaud`, Reading `.rmdock`, nút hành động) chuyển `position:static` để không che ô nhập khi bàn phím mở.
4. **Mở bài về đầu trang, quay lại đúng chỗ cũ.** Từ danh sách mở bài thì cuộn lên đầu; về danh sách thì trả lại vị trí đã nhớ (`HOMEY`). "Try again" đưa người dùng về đầu khung bài (`pvTop()`), không để nút ở đáy trang.

## Nguyên tắc UI/UX (nguyên văn CLAUDE.md 5b cũ)

Áp dụng mặc định mỗi khi tạo mới hoặc sửa trang, component hay tương tác, không chỉ cho một task, ở **mọi vai trò**: học sinh, giáo viên, admin, tester, Homework Assistant (và trang đăng nhập). Sticky control, animation, hiệu ứng chỉ dùng khi thật sự giúp việc học, không áp dụng máy móc từ trang thương mại điện tử. Nguồn: ghi chú "15 Product Page Mistakes + 3 Advanced Improvements" (10/2026); chỉ lấy **nguyên lý**, không chép mô-típ trang bán hàng vào web học tập.

1. **Visual hierarchy**: mỗi màn hình/bước chỉ một tâm điểm và **một CTA chính** (Start / Check / Submit / Revise / Next); phân cấp bằng cỡ, độ đậm, màu. Tiêu đề nổi nhưng không "hét" (không ALL CAPS, không chiếm nửa màn hình).
2. **Consistency**: dùng biến màu có sẵn (mục 5.4) và component có sẵn (`.btn`, `.pill`, `.seg`, `.lucard`…) trước khi tạo cái mới; một font (`--font`, `--mono` cho số/mã), icon SVG **nét** cùng stroke/cỡ (không trộn filled/outline, không emoji làm icon chức năng); radius, shadow, divider mảnh, spacing và lề trái theo cùng một hệ.
3. **Readability & accessibility**: tương phản chữ ≥ 4.5:1 (chữ lớn/icon ≥ 3:1) ở **cả sáng và tối**, kể cả icon nằm trên ảnh/biểu đồ (cho nền hoặc viền); line-height đoạn văn ≥ 1.6; vùng bấm ≥ 44px; có focus-visible / hover / disabled rõ; đúng/sai không chỉ bằng màu (thêm ✓/✗ hoặc chữ); control có tên truy cập được (`aria-label`/`<label>`), bỏ nhãn thừa ngoài màn hình nhưng **không** bỏ nhãn cho trình đọc màn hình; tôn trọng `prefers-reduced-motion`.
4. **Clarity & concision**: label, badge, hướng dẫn, CTA ngắn và đúng nghĩa, không lặp ("20% off", không "20% OFF DISCOUNT"); nút ghi rõ hành động và hệ quả (vd. "Submit test · 20 questions", không "Continue" mơ hồ khi thực ra là nộp bài); tên bài cố định, thông tin thay đổi (độ khó, số câu, mức, trạng thái) đặt riêng, không nhét vào tiêu đề.
5. **Proximity & information flow**: sắp theo luồng **hiểu nhiệm vụ → làm → nhận feedback → sửa/tiếp tục**; metadata cần để quyết định (mục tiêu, độ khó, thời gian, tiến độ) nằm sát tên bài; feedback nằm **ngay cạnh** câu/ô trả lời; control cùng tác vụ đặt cạnh nhau; khoảng cách trong nhóm nhỏ hơn khoảng cách giữa các nhóm.
6. **Responsive & real-content robustness**: thử 390px và ≥ 1280px, sáng/tối, nội dung dài/ngắn, tiếng Anh/Việt, biểu đồ/ảnh sáng-tối, trạng thái trống / lỗi / loading / disabled; không tràn ngang, không che nội dung, biểu đồ vẫn đọc đúng số, đơn vị, trục.
7. **Reduce friction**: bớt thao tác thừa, giữ ngữ cảnh và tiến độ (vd. biểu đồ dính bên cạnh khi viết, thanh stage dính). Sticky bar, animation, preset chỉ thêm khi thật sự giảm thao tác; sticky ở đáy điện thoại không được che ô nhập/lựa chọn/bàn phím; không để "Next" thay "Revise" khi người học còn cần sửa.

**Quy trình**
- *Trước khi code*: nêu mục tiêu người dùng, vấn đề UI/UX cụ thể (màn hình → vị trí → bằng chứng → ảnh hưởng tới học sinh), component và biến màu đang có.
- *Khi code*: giải pháp tối giản, nhất quán; không đổi logic chấm điểm, dữ liệu câu hỏi, quyền hay giao diện ngoài phạm vi task.
- *Sau khi code*: tự rà 7 nguyên tắc, các trạng thái tương tác, mobile/desktop, sáng/tối; sửa lỗi tìm thấy. Phần tổng kết gửi người dùng nêu ngắn: **đã áp dụng nguyên tắc nào, đã kiểm tra gì (tự động / chưa xem trên trình duyệt), còn giới hạn gì**.
- Xung đột với yêu cầu cụ thể: giải thích trade-off, chọn phương án giữ chức năng, dễ dùng và nhất quán; **không** ưu tiên "đẹp" nếu làm giảm hiệu quả học tập.

