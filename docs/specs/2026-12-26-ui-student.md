# UI/UX màn học sinh: 11 sửa đổi (2026-12-26)

Rà bằng đọc code, **chưa xem trình duyệt**. Số dòng là `index.html` hiện tại, `grep -n` lại trước khi sửa. ES5; không thêm `data-act`, biến màu, thư viện; không đổi chấm điểm, XP, rules, quyền. Không lặp S1–S24 của `2026-12-25-ui-audit-student.md` (đã có trong code). Tăng `APP_VERSION`.

Thứ tự theo lợi ích cho học sinh. P1 = học sinh bấm mà không thấy gì xảy ra hoặc hiểu sai; P2 = đọc / bàn phím / trình đọc màn hình; P3 = nhỏ.

## Phần dùng chung (làm trước, mục 1, 4, 5, 9 dùng)

HTML, cạnh `<div class="toast" id="toast">` (~2066): `<div class="sr" id="srSay" role="status" aria-atomic="true"></div>` (class `.sr` đã có, ~1290). Phần tử này nằm sẵn ngoài các vùng được vẽ lại, nên thông báo không mất khi `innerHTML` đổi.

```js
function srSay(t){var el=$('#srSay');if(!el)return;el.textContent='';setTimeout(function(){el.textContent=t},60)}
function uiFocus(el){if(el&&el.focus)try{el.focus({preventScroll:true})}catch(x){}}
function showResult(box){if(!box)return;box.setAttribute('tabindex','-1');uiFocus(box);
  if(box.scrollIntoView)box.scrollIntoView({block:'nearest',behavior:reducedMotion()?'auto':'smooth'})}
```
Kiểm tra `tests/app-harness.js` (DOM giả) không vỡ vì `setAttribute` / `focus`.

---

## 1 (P1). Reading / Listening: bấm Submit xong không thấy kết quả

- **Đã xác minh:** `gradeNow` (~4180) ghi vào `#result`, nằm **sau** thanh dính `.exdock`, không cuộn, không focus, không thông báo. Ngay khi `#submit` disabled, `.exdock:has(#submit:disabled){position:static}` (~1852) đưa thanh về cuối danh sách câu. Bấm Submit lúc đang cuộn giữa bài (đúng công dụng của thanh dính): thanh biến mất, điểm ở ngoài màn hình. Dưới 70% đáp án bị giấu, nên thay đổi duy nhất nhìn thấy là các ô bị khóa. Bài Reading 4 stage đã cuộn tới kết quả (`rmFinish`), bài thường thì chưa.
- **Ai, khi nào:** mọi học sinh, mỗi lần nộp bài Reading/Listening dài; nặng nhất trên điện thoại và khi chưa đạt.
- **Sửa:**
  - `gradeNow`, ngay sau dòng `rb.insertAdjacentHTML('afterbegin',resultStateHTML(…))` (trước `if(PV||…)return`): `showResult(rb);srSay(score+' of '+res.length+' correct. '+(passPct(score,res.length)?'Passed.':'Not passed.')+(gate?' The correct answers stay hidden until you pass.':''));`
  - `lsCheck` (~8621), sau `lsDraw()` ở cuối: nếu `st===4` thì `showResult($('#result .result'))` và `srSay` điểm tổng (đọc từ `#result .score b`).
  - CSS: `.pane .result{scroll-margin:96px 0 var(--sp-4)}` `.result:focus{outline:none}` (96px để `.abar` dính trên không che).
- **Căn cứ:** ux-pro-max §8 `submit-feedback`; DESIGN nguyên tắc 5 (feedback ngay sau thao tác).
- **Rủi ro:** thấp. `block:'nearest'` không cuộn nếu kết quả đã nằm trên màn hình. Kiểm cả Create › Preview (`#pvHost`).

## 2 (P1). Reading 4 stage: "Answer every item first." bị che sau dock

- **Đã xác minh:** `rmDraw` (~9303) đặt `<p class="err" id="rmMsg">` **sau** `.rmdock` (dính đáy, ~1344). `rmCheck` (~9342) thiếu đáp án thì chỉ ghi chữ vào `#rmMsg` rồi `return`. Đang cuộn giữa stage thì dòng đó nằm dưới mép màn hình: bấm "Check answers" như không có gì xảy ra.
- **Ai, khi nào:** học sinh bỏ sót câu trong bất kỳ stage nào.
- **Sửa:**
  - Chuyển `<p class="err" id="rmMsg" role="alert"></p>` vào **trong** dock: nối vào chuỗi `act` truyền cho `rmDockHTML` (bỏ `aria-live` cũ, bỏ `<p>` ngoài).
  - Tách thân `a==='rm-qn'` (~9455–9457, gồm cả nhánh `rmPnPick`) thành `function rmGoQ(q)`; handler gọi lại nó.
  - `rmCheck`: `var miss=rmIds(RM.D,st).filter(function(id){return !rmIdAns(id)});rmGoQ(miss[0]);` rồi ghi chữ: 1 câu `Question N is not answered yet.`; nhiều câu `K questions are not answered yet. Start with question N.` (`N=rmNo(miss[0])`). Chữ cũ bỏ.
  - `rmDockSync`: nếu `rmAnswered(RM.st)` thì xóa `#rmMsg`.
  - CSS: `.rmdock #rmMsg{flex:1 0 100%;margin:0;text-align:right}` `.rmdock #rmMsg:empty{display:none}`.
- **Căn cứ:** ux-pro-max `error-placement`, `focus-management` (focus ô lỗi đầu tiên), `error-clears-on-fix`.
- **Rủi ro:** thấp-vừa. Dòng ~9442 cũng ghi vào `#rmMsg` (word bank): sau khi chuyển vào dock vẫn đúng, còn dễ thấy hơn. Preview (`RM.root`) không đổi.

## 3 (P1). Đang tải hoặc tải lỗi mà màn hình báo "chưa có gì"

- **Đã xác minh:** Home dùng `liveState`/`liveHTML` (~2589), còn `renderCards` (~7212), `renderErrors` (~7414), `renderRanks` (~7872) và câu "No Cambridge books yet." (~3574) thì không. Trước khi snapshot về (hoặc khi lỗi, `LIVE[k]=-1`), học sinh thấy "Saved words 0 · No cards yet", "No errors yet", "No one on the leaderboard yet", hoặc bảng xếp hạng toàn 0 XP khi `roster` về trước `profiles`.
- **Ai, khi nào:** mạng chậm / lỗi, nhất là điện thoại mở thẳng tab. Học sinh tưởng mất từ, mất lỗi, mất XP.
- **Sửa:**
  - `renderCards`: sau khi có `L` (và khi không ở `CV`): `if(!L.length&&liveState(['cards'])!=='ok'){el.innerHTML='<div class="pad"><div class="sechead"><h2>Flashcards</h2></div>'+liveHTML(['cards'],'')+'</div>';return}`
  - `renderErrors`: tương tự với `['errors']`, tiêu đề `Error Notebook`, đặt trước khi ghép `.enstats`.
  - `renderRanks`: trước `if(!A.length)`: `if(liveState(['roster','profiles'])!=='ok'){el.innerHTML=h+liveHTML(['roster','profiles'],'')+'</div></div>';return}`
  - `renderLib`: `h+=liveHTML(['exercises'],'<p class="lmempty">…No Cambridge books yet…</p>')` (giữ nguyên chữ cũ).
- **Căn cứ:** ux-pro-max Loading Indicators (không để trống / gây hiểu sai), Error Recovery; DESIGN nguyên tắc 6.
- **Rủi ro:** thấp. Demo / không Firebase: `DBON=false` nên luôn `'ok'`. `refreshLive` đã vẽ lại 4 nơi này khi dữ liệu về. Nếu đã có dữ liệu cục bộ thì vẫn hiện danh sách.

## 4 (P2). Daily practice: chọn đáp án xong mất focus, không đọc kết quả

- **Đã xác minh:** `dyAct` (~7820) → `dyAnswer` → `renderLib` → `renderDailyTask` thay toàn bộ `innerHTML`; nút vừa bấm bị xóa nên focus về `body`; không có `aria-live` nào trong `.dyq`.
- **Ai, khi nào:** học sinh dùng bàn phím (mỗi câu phải Tab lại từ đầu) và trình đọc màn hình (không biết đúng hay sai).
- **Sửa** (trong `dyAct`, sau khi vẽ):
  - `dpick`: `uiFocus($('#libBody [data-act="dnext"]'));srSay(ok?'Correct.':'Not correct. The answer is '+it.opts[it.ans]+'.')`
  - `dy-dcheck`: focus `[data-act="dy-fin"]`; say `DY.pct+'% of words correct.'`
  - `dy-gcheck`: focus `[data-act="dy-fin"]`; say `n+' of '+g.gaps.length+' gaps correct.'`
  - `dnext` (còn câu): `var q=$('#libBody .dyqt');if(q){q.setAttribute('tabindex','-1');uiFocus(q)}` (focus câu hỏi, **không** focus đáp án để Enter giữ lâu không tự trả lời).
  - `finishDY`, sau `renderLib()`: focus `#libBody .result [data-act="dback"]`; say nội dung `.result` (điểm + câu XP).
  - CSS: `.dyqt:focus{outline:none}`.
- **Căn cứ:** góp ý (c); ux-pro-max `contextual-live-badge-updates`, `focus-on-route-change`.
- **Rủi ro:** thấp. `preventScroll` giữ màn đứng yên; không thêm chuyển động khi đang làm bài.

## 5 (P2). Lesson nhiều stage: "Check answers" xong mất focus, điểm không được đọc

- **Đã xác minh:** `lsCheck` → `lsDraw` thay cả `libHost().innerHTML`; `rmCheck` → `rmKeep(rmDraw)` giữ cuộn nhưng không giữ focus. Điểm `.pill.lsscore` và câu "You need at least 70%…" không nằm trong vùng live.
- **Ai, khi nào:** bàn phím / trình đọc màn hình, ở mỗi stage.
- **Sửa:** cuối `lsCheck` (stage 1–4, cả nhánh fail) và cuối `rmCheck`:
  - focus nút kế: `uiFocus(libHost().querySelector('.ls>.actions [data-act="ls-next"],.ls>.actions [data-act="ls-retry"]'))`; Reading: `.rm [data-act="rm-next"],.rm [data-act="rm-retry"],#rmFin:not([disabled])` (trong `RM.root` nếu là preview).
  - `srSay('Stage '+(st+1)+': '+sc+' of '+n+' correct.'+(fail?' You need at least 70% to move on.':''))`.
- **Căn cứ:** như mục 4.
- **Rủi ro:** thấp. Không đổi vị trí cuộn.

## 6 (P2). Đáp án còn lại sau khi trả lời mờ, khó đọc ở nền sáng

- **Đã xác minh:** `.opt.dim{opacity:.6}` (~992), chỉ Daily dùng (~7798). Tính được: chữ đáp án 4.31:1 trên trắng (4.45:1 trên nền trang); chữ A/B/C/D trong huy hiệu chỉ **2.6:1**. Tối: chữ 5.6:1, đạt. Đây là lúc học sinh đọc lại các phương án sai.
- **Sửa:**
  - Cũ: `.opt.dim{opacity:.6}` → mới: `.opt.dim{color:var(--muted)}`
  - `.dyq .opt.dim{background:var(--surface)}`
  - `.dyq .opt.dim::before{color:var(--muted);background:color-mix(in srgb,var(--muted) var(--tn-1),var(--surface))}`
  - `button.opt:disabled{cursor:default}` và thêm `:not(:disabled)` vào `.opt:hover:not(.good):not(.bad)` (~1840; hiện đáp án đã khóa vẫn đổi viền và hiện con trỏ bấm).
- **Tương phản mới:** chữ 6.5:1 sáng / 7.3:1 tối; huy hiệu 5.9:1 sáng / 6.4:1 tối.
- **Căn cứ:** góp ý (a); ux-pro-max `color-contrast`.
- **Rủi ro:** rất thấp. `.good` / `.bad` vẫn nổi bật nhờ nền màu + ✓ ✗.

## 7 (P2). "Save this word anyway": bấm xong nút không đổi

- **Đã xác minh:** (~7803) điều kiện chỉ là `ty==='wotd'&&!DY.res[0]`; `dy-save` gọi `saveCard` rồi `renderLib`, nút y như cũ; bấm lại chỉ ra toast "Already in your flashcards.".
- **Sửa** (`renderDailyTask`):
  `var had=cardList(U.email).some(function(c){return c.word===it.learn.w});` (chỉ khi `it.learn`) rồi
  `had?'<button class="btn" type="button" disabled>Saved ✓</button>':'<button class="btn" data-act="dy-save" type="button">Save to flashcards</button>'`.
  Sau `dy-save` focus `[data-act="dnext"]`.
- **Chữ:** `Save this word anyway` → `Save to flashcards` → `Saved ✓`.
- **Căn cứ:** góp ý (b); taste writing "Name the action and object", "Say what changed".
- **Rủi ro:** thấp. Preview / giáo viên: `saveCard` trả false, nút không đổi. Ghi thẻ hiện là ghi lạc quan (xem "Cần chủ dự án quyết" 3).

## 8 (P2). Settings báo "Saved." trước khi ghi được

- **Đã xác minh:** `saveSettings` (~8233) gọi `putProf(p);toast('Saved.')` ngay; `putProf` (~7591) nuốt lỗi (`function(){}`). Mất mạng vẫn báo đã lưu. `#stMsg` có sẵn nhưng không dùng. Trái DESIGN "Quy tắc dùng lại" 1.
- **Ai, khi nào:** học sinh đổi tên / ngày thi khi mạng yếu; giáo viên không thấy thay đổi.
- **Sửa:**
  - `putProf(p,done)` (tham số tùy chọn, mọi chỗ gọi cũ giữ nguyên): thành công `done(r!=='season')`, lỗi `done(false)`; nhánh return sớm do đổi season `done(false)`; không có `dbh`: `done(!DBON)`.
  - `saveSettings`: nút `disabled`, `#stMsg` = `Saving…` (class `saved`). Xong: `toast('Saved.')`, chỉ `showTab('set')` khi `TAB==='set'` và 4 ô chưa bị gõ thêm. Lỗi: `#stMsg` class `err`, `role="alert"`, `Not saved. Check your internet and press Save again.`, bật lại nút, **không vẽ lại form**.
- **Căn cứ:** DESIGN quy tắc dùng lại 1; ux-pro-max `loading-buttons`, `keep-input-on-error`.
- **Rủi ro:** vừa nhất trong đợt: `putProf` dùng chung cho XP. Chỉ thêm callback, không đổi nội dung transaction. Chạy test hồ sơ / XP.

## 9 (P3). Flashcards và Daily Review: lật / chấm thẻ xong mất focus

- **Đã xác minh:** `rv-flip`, `rv-yes`, `rv-no` → `rerenderReview` (~7194) thay `innerHTML`, không đặt focus; mặt sau không được đọc.
- **Sửa:** `reviewHTML`: thêm `tabindex="-1"` vào `<div class="back">`. Cuối `rerenderReview`:
  `var b=$('.fcard .back');if(b){uiFocus(b);srSay(b.textContent)}else uiFocus($('.fcard [data-act="rv-flip"]')||$('.fcard [data-act="rv-end"]'));`
  CSS `.fcard .back:focus{outline:none}`. Không focus "Got it" (Enter giữ lâu sẽ tự chấm).
- **Căn cứ:** ux-pro-max `keyboard-nav`, `voiceover-sr`.
- **Rủi ro:** thấp. Phím Space / Backspace giữ nguyên vì đích focus không phải ô nhập.

## 10 (P3). Writing / Speaking: lỗi trước khi nộp không được đọc

- **Đã xác minh:** `<p class="err" id="spErr"></p>` (~4744) và `<span class="saved" id="saveMsg">` của Writing (~4634) không có `role` / `aria-live`; "Write something before you submit." hiện bằng màu chữ "saved".
- **Sửa:** `#spErr` thêm `role="alert"`. Writing: `#saveMsg` thêm `role="status"`; trong `submitWriting` khi 0 từ đặt `className='err'` và `uiFocus($('#wText'))`; trước khi gửi đặt lại `className='saved'`.
- **Căn cứ:** ux-pro-max `aria-live-errors`, `error-recovery`.
- **Rủi ro:** rất thấp.

## 11 (P3). Flashcards trống: chỉ dẫn sai trên điện thoại, CTA là nút tắt

- **Đã xác minh:** (~7212–7228) khi chưa có thẻ vẫn hiện 3 ô "0", nút disabled "Review due cards (0)", dòng nhịp ôn, và "Double-click a word while you read to save it." (điện thoại phải nhấn giữ; dòng meta phía trên lại ghi cả hai: trùng).
- **Sửa:** `!L.length` (đã tải xong) chỉ hiện: `h2 Flashcards` + `<div class="lbempty"><b>No cards yet.</b><span>Double-click (or long-press) a word in an exercise to save it.</span><button class="btn pri" data-act="tab" data-tab="library" type="button">Go to Home</button></div>`. Bỏ meta, `.cstats`, hàng nút ở trạng thái này. Có thẻ thì giữ nguyên.
- **Chữ:** `No cards yet. Double-click a word while you read to save it.` → như trên.
- **Căn cứ:** ux-pro-max `empty-states` (thông điệp + hành động); DESIGN nguyên tắc 4.
- **Rủi ro:** rất thấp. `.lbempty` (~1011) không bị bó trong `.lb`, dùng được ở đây.

---

## Kiểm kê (chỉ khối bị đụng; còn lại giữ)

| Màn | Kết luận |
|---|---|
| Đăng nhập (`md-backend.js`) | Giữ. Đã có busy, timeout, `aria-live`, focus chọn tên. Không đề xuất |
| Home / Library | Giữ. Chỉ thêm loading cho câu trống Cambridge (3). Learning Materials: **chưa rà sâu** |
| Daily practice | 4, 6, 7 |
| Làm bài Reading/Listening, lesson | 1, 2, 5 |
| Writing / Speaking | 10. Recorder đã giữ focus, lỗi có `role=alert` |
| Flashcards | 3, 9, 11 |
| Error Notebook | 3. Focus và `aria-live` đã tốt |
| Leaderboard | 3; xem quyết định 1 |
| Settings | 8 |
| Sidebar / thanh trên | Giữ, không đề xuất. Vùng bấm cảm ứng ≥ 44px đã phủ (`pointer:coarse`) |

## Wireframe trạng thái đổi

```
1) Sau Submit (bài thường)        Desktop                      390px
                                  | câu 8 ✓                  |   | câu 8 ✓        |
                                  | [8/10 answered] [Submit] |   | [==] [Submit]  |
                                  | 7/10  70%   <- cuộn tới  |   | 7/10  70%      |
                                  | [Completed] [Passed]     |   | [Completed]    |
                                  | [Try again] [■ Next …]   |   | [■ Next …]     |

2) Reading stage, thiếu đáp án    | ...câu 4 (được cuộn tới, focus)...          |
                                  |-- dock ------------------------------------|
                                  | 8/10 answered ▮▮▮  1 2 3 4 …  [■ Check]    |
                                  |      2 questions are not answered yet. …   |

4) Daily sau khi chọn             | [A ✓ đúng]   [B ✗ bạn chọn]                |
                                  | [C mờ chữ]   [D mờ chữ]                    |
                                  |   [Save to flashcards]  [■ Next] <- focus  |
   390px: 4 đáp án 1 cột, 2 nút xếp dọc full width (đã có).

3) Đang tải                       h2 + "Loading…" + 2 khung   |  lỗi: chữ + [Try again]
11) Flashcards trống              h2 / "No cards yet." / 1 câu / [■ Go to Home]
```

## Redline CSS (tất cả trong `<style>` của `index.html`)

| Selector | Thuộc tính | Giá trị |
|---|---|---|
| `.pane .result` | scroll-margin | `96px 0 var(--sp-4)` |
| `.result:focus`, `.dyqt:focus`, `.fcard .back:focus` | outline | `none` (không phải điều khiển) |
| `.rmdock #rmMsg` | flex / margin / text-align | `1 0 100%` / `0` / `right` |
| `.rmdock #rmMsg:empty` | display | `none` |
| `.opt.dim` | color (bỏ opacity) | `var(--muted)` |
| `.dyq .opt.dim` | background | `var(--surface)` |
| `.dyq .opt.dim::before` | color / background | `var(--muted)` / `color-mix(in srgb,var(--muted) var(--tn-1),var(--surface))` |
| `button.opt:disabled` | cursor | `default` |
| `.opt:hover:not(.good):not(.bad)` | selector | thêm `:not(:disabled)` |
| `.lbempty .btn` | margin-top | `var(--sp-3)` (gap của khối chỉ 4px) |

Không thêm biến màu; spacing dùng token; không thêm animation.

## Tiêu chí chấp nhận

1. Reading 10 câu, cuộn giữa bài, Submit: thấy điểm mà không phải tự cuộn (cả khi < 70%).
2. Reading 4 stage bỏ 2 câu, Check: nhảy tới câu bỏ đầu tiên, thấy dòng báo trong dock.
3. Throttle mạng rồi mở Flashcards / Errors / Leaderboard: thấy "Loading…", không thấy "No …" hay toàn 0 XP.
4. Daily chỉ dùng bàn phím: chọn đáp án → Enter sang câu sau được ngay; NVDA đọc đúng / sai.
5. Lesson: Check xong, Enter chạy nút Next / Try again.
6. Daily nền sáng: đọc rõ cả 4 đáp án và A B C D sau khi trả lời.
7. Word of the Day trả lời sai: bấm Save to flashcards → nút thành "Saved ✓", không bấm lại được.
8. Settings khi offline bấm Save: báo "Not saved…", chữ đã gõ còn nguyên.
9. Flashcards trống ở 390px: 1 nút, không có ô "0", không tràn ngang.
10. `node tests/check.js`, `node tests/contrast-rules.js`, `node tests/check.js --all` pass; thử sáng/tối 390px và 1280px.

## Căn cứ và phần bỏ

- ux-pro-max: quick-reference §1, §2, §5, §8, §9 và tra `--domain ux` (live status, preserve input, empty state, loading, error recovery, contrast). Bỏ `--design-system` (đã có DESIGN.md); bỏ `disabled-states` "mờ 0.38–0.5" cho đáp án đã chấm vì đó là nội dung cần đọc; bỏ `error-summary` ở đầu trang vì DESIGN yêu cầu feedback cạnh câu trả lời.
- taste: `writing.md` (chữ nút, nói điều đã đổi, không bịa thành công). `interactions.md` / `layout-v4` hướng trang marketing và chuyển động: không áp dụng, giữ tối giản, không animate khi làm bài.

## Cần chủ dự án quyết (không nằm trong đợt này)

1. **Leaderboard:** học sinh hạng thấp phải cuộn dài mới thấy mình. Thêm một dòng "You · #17 · 240 XP" dưới tab? (đổi bố cục)
2. **Reading/Listening:** có muốn điểm hiện ở **đầu** khung câu hỏi thay vì cuối bài không? Mục 1 giữ vị trí cuối và chỉ cuộn tới.
3. **Lưu từ vào flashcards:** hiện báo "Saved" ngay, lỗi ghi chỉ đổi chấm trạng thái. Có muốn chờ server xác nhận mới ghi "Saved" không? (chậm hơn, đụng mọi chỗ lưu từ)
