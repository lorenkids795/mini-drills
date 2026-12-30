# Spec: 10 chuyển động nhỏ (rà bản đầu, chưa xem trên trình duyệt)

Phạm vi: CSS/JS trong `index.html` (khối "ten small transitions"), `dictation/ui.js css()`. Không đổi dữ liệu, chấm điểm, quyền.
**Căn cứ**: ui-ux-pro-max ux (reduced motion; chỉ animate transform/opacity; async không làm nhảy bố cục) áp dụng. design-taste-frontend (motion): một chuyển động trên một phần tử, không nảy; bỏ thời lượng reveal 600–900ms và hiệu ứng cuộn vì trái DESIGN.md.

## Bảng 10 hiệu ứng
| # | Hiệu ứng | Đặt ở đâu | Thời lượng | Quy tắc |
|---|---|---|---|---|
| 1 | Công tắc nén | `#themeBtn` (công tắc duy nhất của app) | .24s | checkbox chọn danh sách không phải công tắc |
| 2 | Giữ để xác nhận | `.btn.bad.hold` trong hộp xác nhận | giữ .9s, nhả .2s | MỌI xác nhận (hộp có hành động, AD.modal xác nhận, bước xác nhận cuối trong trang); 2s cho: delete class/category/lesson/data, season, MOVE, RETIRE, kick, remove teacher. Không hold: hộp chỉ thông báo (nút OK), form (Edit class, Change password), dialog gốc của trình duyệt. Không còn ô gõ chữ. Nút không nguy hiểm tô màu `--accent`. Phạm vi này thay mục 5 và 20 bên dưới |
| 3 | Nút từ tính | CTA trang đăng nhập + thẻ homework, chỉ chuột, ≤ 6px | .12s | không dùng trong bài làm |
| 4 | Pill lướt | dải có khung chung hoặc gạch chân (`GL_BAR`), gồm sidebar | 220ms | chip rời có viền (`.ctab .lusteps .ens .chips .adnav`) chỉ đổi màu |
| 5 | Khung chờ → nội dung | `skHTML` / `skHand` | shimmer 1.5s, hiện 170ms | chỉ phần mới hiện dần, thanh tab đứng yên |
| 6 | Nút → thanh tiến độ | nộp ảnh, ghi âm | .24s | không đổi chiều cao hàng |
| 7 | Menu mọc từ nút | `.admenu .adngm .fxpop` (+ `.rmfsm .rmtip`) | .18s | `.vpop` cố định ở đáy: không áp dụng |
| 8 | Ô tìm nở ra | `#adQ`, `#rstQ` (hết ô tìm trong app) | .24s, ≥ 641px | không đẩy phần tử bên cạnh |
| 9 | Bong bóng nghiêng | thanh chấm điểm, khung rank, zoom bìa | 90ms, tắt sau .9s | không gắn thanh tua audio |
| 10 | Tim đầy dần | mọi nút lưu từ | .8s, một lần sau khi lưu | trạng thái = tim đầy + chữ "✓" |

Hợp lý, giữ nguyên: pill trong sidebar (bị `.side` cắt gọn khi thu, không đổi bố cục); nhãn "Hold to …" + câu nhắc khi nhả sớm đủ rõ; `--ink` trên nền đã tô ≈ 8:1 sáng, 6.4:1 tối.

## Redline: phải sửa
1. `glPlay`: pill KHÔNG chạy ở `.subtabs` (Library, Dashboard) vì `scrPlay` đang animate màu nên đọc ra màu cũ (trong suốt). Trước `getComputedStyle`: `glBtns(bar).forEach(function(b){if(b.getAnimations)b.getAnimations().forEach(function(a){a.cancel()})})`.
2. Công tắc bị View Transition hòa thành 2 núm, còn `html.thfade *` đè mất transition. Thêm (đặt sau/ trong khối `no-preference`, test cấm `animation:` đứng trước): `.thsw{view-transition-name:thsw}` `::view-transition-old(thsw){display:none}` `::view-transition-new(thsw){animation:none}` `html.thfade .thsw,html.thfade .thsw i{transition:transform var(--t-slow) var(--ease),background-color var(--t-slow) var(--ease)!important}`.
3. 390px chỉ còn công tắc trơn: trong `<i>` thêm SVG trăng 12px `fill="currentColor"` (`M21 14.5A9 9 0 119.5 3a7 7 0 0011.5 11.5z`); `.thsw i{display:flex;align-items:center;justify-content:center;color:var(--muted)}`; `@media (max-width:640px){.lt+.thsw{margin-left:0}}`.
4. Reduced motion: quy tắc chung `transition-duration:.01ms!important` làm thanh đầy ngay khi vừa nhấn. Thêm `@media (prefers-reduced-motion:reduce){.btn.bad.hold::before{transform:none;background:transparent}.btn.bad.hold.on::before{background:color-mix(in srgb,var(--bad) 32%,transparent);transition:background-color .9s linear!important}}`.
5. Thêm `hold:true` cho chỗ cùng loại: `ad-as-rm` (Homework Assistant), 4 hộp xóa nháp `lu-clear`/`u0` (đổi `ok:'OK'` → `'Clear draft'` / `'Delete old draft'`, nếu không nhãn thành "Hold to oK"). Sửa số đếm trong `tests/transitions.test.js`.
6. `#enModal` nút `en-clear-go` (xóa cả Error Notebook): class `btn bad hold`, chữ "Hold to delete all", thêm `<p class="err holdmsg" aria-live="polite"></p>`. `holdStop`: giữ `var b=HOLD.b` trước khi gán null, ghi câu nhắc vào `b.closest('.mbox').querySelector('#uiErr,#adMMsg,.holdmsg')`.
7. `.upb` làm nhảy bố cục: bỏ `from{height:40px;width:160px}` → `@keyframes uxMorph{from{transform:scaleY(4)}}`; chỉ animate `.upb.new .upt` (`upBarHTML` thêm `new` khi p=0). `.upb{min-height:40px}`; `.rec .upb{min-height:34px}`; `@media (pointer:coarse){.upb,.rec .upb{min-height:44px}}`; `.hwact .upb{flex:1 1 150px;max-width:none}`.
8. `skHand` đang làm mờ cả `section` (kể cả thanh tab), trái quy tắc Chuyển động 1: `function skHand(draw){var W=!reducedMotion()&&skSecs().length?scrSnap():null;draw();if(W)scrPlay(W)}`.
9. `ls-saveall`, `rm-saveall`: tim không bao giờ đầy. Khi mọi từ đã có trong `cardList` thì vẽ `heartHTML(id,true)+'Saved ✓'` + `disabled`; vừa lưu xong thì vẽ lại nút với `LQNOW=true`.
10. Nút `ai-card`: "Flashcard" không còn là hành động → "Add flashcard" (đã lưu: "Added ✓").
11. `MAG` thêm `#v-lib .hw .btn.done` ("I'm done!" mới là CTA chính của thẻ).
12. `GL_BAR` thêm `.dl-seg` (nút tốc độ audio trong Dictation).
13. `.adtool`: đưa ô "Students’ class" lên TRƯỚC ô tìm (đổi thứ tự trong `adUsersHTML`, không dùng `order`) để ô tìm không chừa hố giữa hai ô. Thay `.sxw input{transition:…}` bằng `.field .sxw input{transition:width var(--t-slow) var(--ease),border-color var(--t-fast) var(--ease),box-shadow var(--t-med) var(--ease)}`.

## Redline: nên sửa
14. `.rmfsm`, `.rmtip`: thêm class `new` CHỈ khi vừa mở (`rm-fs`, `rm-tipshow`; đổi cỡ chữ không chạy lại): `.rmfsm.new,.rmtip.new{transform-origin:top right;animation:uxMenu var(--t-med) var(--ease) backwards}`; ở chế độ bottom sheet `transform-origin:bottom center`.
15. Shimmer tối đang là vệt sẫm: biến `--shim` (3 chỗ: sáng `#ffffff`, tối `#4a506e`) thay `var(--surface)` trong gradient `.ux-skel i`.
16. Công tắc tắt nền `var(--line-2)` thay `var(--muted)` (núm 3.2:1 sáng, 4.4:1 tối; không trông như đang bật).
17. `srSay('Uploading…')` khi bắt đầu nộp (`recUse`, `hw-shot`) vì đã mất dòng `aria-live`.
18. Đồng bộ khung chờ: bọc `skHand` quanh lần vẽ sau tải (Admin users/Sheet, `hwaLoad`, `dlRawLoad`, Dictation payload); 2 chữ "Loading…" trong `dictation/ui.js` dùng `.ux-skel`.
19. Upload audio bài Dictation (admin): truyền `prog` qua `uploadAudio` và dùng cùng `.upb`.
20. `hold` cho `rf-del` (`rm-hlclr` bỏ: chỉ mất highlight); `ex-del` bước hai đổi thành `btn bad sm hold` "Hold to delete". Dòng "Uploaded ✓" (`recKeepHTML`) thêm class `upok`.

## Tiêu chí chấp nhận
- Library/Dashboard: pill lướt; đổi sáng/tối: một núm trượt, không bóng đôi; 390px thấy trăng.
- Bật reduced motion: giữ nút vẫn thấy màu đậm dần trong .9s, các hiệu ứng khác tắt.
- Nộp ảnh/ghi âm: hàng không nhảy; tab đứng yên khi dữ liệu về; Save all xong tim đầy.
- DESIGN.md mục Chuyển động bổ sung bảng này (docs-writer).
