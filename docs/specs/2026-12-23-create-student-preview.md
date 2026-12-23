# Spec: Create › Preview = đúng màn hình học sinh (2026-12-23)

Loại: L (index.html nhiều vùng, đường ghi dữ liệu, test). Không đổi schema, rules, API, claims.

## 1. Mục tiêu và phạm vi
- Nút **Preview** (#cpPv) mở popup vẽ bằng **chính renderer của học sinh** (renderPlayer → renderLesson / renderRLesson / renderWriting / qHTML…), cùng HTML, cùng CSS, cùng luật chấm. Bài nháp chưa có trong Library.
- **Không lưu gì**: không attempts, XP, spin, Error Notebook, flashcard, nháp localStorage, upload audio, gọi AI chấm Writing. Đúng cả khi vai trò là student/tester.
- Bỏ hẳn **Summary View** (tab #cpView, CP.view) và bộ preview mô phỏng (pvHTML, pvStage, pvCheck…).
- Trong phạm vi: Reading/Listening **list** (Quick questions, Extra practice), Listening **lesson** 5 giai đoạn, Reading **reading-ms** 4 giai đoạn (+ Easy/Medium/Hard), **Writing** (kể cả Task 1 bảng/biểu đồ).
- KHÔNG làm: Speaking (Create còn "coming soon", renderPlayer vẫn hỗ trợ nhưng popup báo "chưa hỗ trợ preview"); Dictation (giữ popup riêng trong dictation/ui.js); không đổi server, firestore.rules, giao diện trang Library; không đổi bố cục khung Create ngoài popup và vị trí bảng duyệt Reading (D2).

## 2. Dữ liệu
- Không đổi Firestore/KV/schema. Bản ghi `exercises` do addExercise tạo phải **giống hệt trước** (test so sánh).
- Bài nháp chỉ ở bộ nhớ: `PV.ex` id cố định `c_pv` (không trùng id thật: id thật là `c_<docId>` / `c_l<ts>`).
- Dữ liệu cũ không bị ảnh hưởng; localStorage `md-draft-*-c_pv` không bao giờ được ghi.

## 3. Việc theo file → hàm (dòng xấp xỉ, định vị lại bằng grep)
index.html
1. **rebuildCustom 2029–2048**: tách thân vòng lặp thành `exFromDoc(d)` (trả object Library, `null` cho dictation); rebuildCustom gọi lại. Không đổi kết quả.
2. **exOf 1985**: `EXS[id]||customMap[id]||(PV&&PV.ex&&PV.ex.id===id?PV.ex:null)||null`.
3. **addExercise 5869–5875**: tách phần nội dung bản ghi thành `cpDocOf(p)` (skill,title,material,qs,lesson,rlesson,rlevels,exExtra,audio); addExercise = `Object.assign({bookId,testId,part,ts,cat?}, cpDocOf(parsed))`. Preview dùng cùng hàm → không lệch dữ liệu.
4. Mới, cạnh cpPvOpen 5221: `var PV=null;` `pvStart()`, `pvRender()`, `pvEnd()` (pseudocode mục 4).
5. **cpPvOpen 5221 / cpPvClose 5222**: open gọi `pvStart()` sau khi hiện popup; close gọi `pvEnd()` trước khi ẩn. showTab 5955 đã gọi cpPvClose khi rời Create → đủ.
6. **renderPrev 5236–5250**: bỏ nhánh CP.view; chỉ vẽ vào #createPrev: lỗi định dạng (giữ khối .cperr), `cpLvHTML()` nếu reading-ms, thanh "Student view · preview only, nothing is saved" + `<div id="pvHost" class="pvhost"></div>`. Nếu popup đang mở (`!$('#cpPv').hidden`) và không lỗi → `pvRender()`. Bỏ chèn rdRvHTML vào đây (D2).
7. **renderPlayer 3675–3698**: thêm `function libHost(){return PV?document.getElementById('pvHost'):$('#libBody')}`; thay `$('#libBody')` ở 3680/3693/3696 bằng `libHost()`; khi PV: `ban=''`; reading-ms → `renderRLesson(ex,head,ban,PV?'pvHost':null)`; kind speaking/dictation khi PV → không gọi (pvRender chặn trước).
8. **renderWriting 4120–4133**: `libHost()` thay #libBody (4129); khi PV: `draft=''`, `lock=false`. Input listener **6165**: `if(!PV)lsSet('md-draft-…')`. 4076 (xóa nháp) cũng `if(!PV)`.
9. **lsDraw 7746**: `libHost()`. **renderLesson 7753**: `student:!!PV||(U&&U.role==='student')` (để hiện nút "Save these words…" như HS).
10. **renderRLesson 8094–8105**: 8097 đổi `#pvRm` → `#pvHost`; 8102 `student:!!PV||…`; giữ `RM.root` cho host. rmDraw 8431–8438: luật preview hiện tại (`pv=!!RM.root`: nhảy giai đoạn, không chặn 70%) đổi theo **D1**; rmCheck 8482/8485 tương tự. **rmPreview 8460**: còn là lối gọi `pvRender()` (hoặc xóa, cp-lv 6122 gọi `renderPrev()` vẫn chạy). rm-lv 8592: `RM.pv` bỏ.
11. **nextBtns 3738**: khi PV chỉ trả nút "Try again" (nếu !noRetry), không "Next"/"Back to list" (exIds không chứa c_pv → indexOf −1 sẽ trỏ bài đầu tiên).
12. **gradeNow 3719**: khi PV áp luật HS theo D1 nhưng **không gọi peekUse** (`gate=PV?!passPct(...):U.role==='student'&&!passPct(...)&&!peekUse()`).
13. Chốt ghi (mục 4 bảng). **ls-next 7806**, `next`: thay `window.scrollTo(0,0)` bằng `pvTop()` (cuộn `.cpPvBody` khi PV, không thì window).
14. Xóa: previewHTML 5141–5149, wsPreview 5856–5860, pvMat/pvAudio/pvRadios/pvGap/pvBlanks/pvStage/pvHTML/pvMark/pvCheck/pvSubmit 5774–5855, lessonPreview 7596–7612, rlessonPreview ~8612–8682 (kiểm biên), addBarHTML 5211 (không còn ai gọi), handler `cp-view`/`pv-stage`/`pv-check`/`pv-submit` 6123–6126, `CP.view`/`CP.pvSt` (5150, 5235, 5645, 5691), tab #cpView ở HTML 1859, CSS .pvaud .pvtrack .pvmsg .pvpane .pvrm nếu hết dùng (622–632). Giữ `.pvframe .pvbar .pvdot .cpanim`.
15. **rdRvHTML 5645 / rd-open 5691**: theo D2. Mặc định: bảng duyệt đầy đủ ở trang Create (ô mới `#rdRvBox` ngay sau #rdBox 1854, vẽ trong renderRdBox/renderPrev), popup chỉ có hành động chính ở footer #cpPvFt (Approve Medium hoặc Add). `compact` = "đang vẽ trong popup", không còn dựa CP.view. rd-open = đóng popup + cuộn tới #rdRvBox.
16. `APP_VERSION` +1.

tests/: `app-harness.js` thêm tùy chọn `opt.rand` (thay Math.random bằng LCG có seed, mặc định giữ nguyên) để so HTML có xáo trộn; test mới `tests/create-preview.test.js`; sửa test cũ (mục 6).

## 4. Pseudocode
```
pvStart(): r=CP.last; if(!r||r.errs.length) return renderPrev()
  PV={ex:exFromDoc(Object.assign({id:'pv',bookId:CP.book,testId:CP.test,part:0},cpDocOf(parsed))),
      nav:NAV, pane:PANE, done:done, libHtml:null}
  stopAudio(); clearTimer(); recClearAll(); $('#libBody').innerHTML=''   // không trùng id (#submit #result #aud q-ids)
  NAV={book:CP.book,test:CP.test,skill:CP.skill,ex:'c_pv',asg:null}; PANE='q'; renderPrev()
pvRender(): if(!PV) return; k=PV.ex.kind
  if(k==='speaking'||k==='dictation') host.innerHTML='<p class="muted">Preview is not available for this type yet.</p>'
  else try{ renderPlayer() }catch(e){ host = khối .cperr "could not be drawn" + nút Try again (data-act="cp-pv-retry") }
pvEnd(): if(!PV) return; stopAudio(); clearTimer(); recClearAll(); if(RM&&RM.root){rmTStop();rmSheetClose();RM=null}
  if(LS&&LS.ex===PV.ex) LS=null; DLW=null?(không đụng); NAV=PV.nav; PANE=PV.pane; done=PV.done; PV=null
  host.innerHTML=''   // Library vẽ lại khi showTab('library') → renderLib
```
Chốt ghi (PV ≠ null = không ghi, **không phụ thuộc vai trò**):
| Hàm (dòng) | Chốt |
|---|---|
| saveAttempt 3745 | dòng đầu `if(PV)return Promise.resolve('pv');` (phòng thủ cuối) |
| gradeNow 3733, submitWriting 4143, submitSpeaking 4215, lsFinish 7774, rmFinish 8495 | `if(PV||!U||U.role==='teacher')return;` (→ không saveAttempt, onAttemptSaved, autoFix/AI) |
| onAttemptSaved 6780, addXP 6759, grantSpin 6763, onHwDone 6793, imDone 2366 | `if(PV)return;` |
| saveCard 6257 | `if(PV){toast('Preview: flashcards are not saved.');return false}` |
| errAddLocal 6428, autoFix 4054, aiRun 4040 | `if(PV)return 0` / `return` |
| audioUpload 3459 | `if(PV)return Promise.reject(new Error('Preview: nothing is uploaded.'))` |
| lsSet nháp Writing (4076, 6165), md-wl (4141) | `if(!PV)` |
Không chốt putProf (myProf→rollStreak ghi hợp lệ có thể chạy lúc popup mở); mọi đường vào putProf từ preview đã chặn ở trên.

## 5. Rủi ro và cách giảm
- **Ghi dữ liệu HS từ preview** (cao): chốt 2 lớp (caller + saveAttempt), test chạy với user student/tester + fake Firestore đếm add/set/update/runTransaction = 0, W.calls không có ai/correct, audio.
- **Rò trạng thái sang Library** (NAV, LS, RM, REC, timer, audio, done): pvEnd khôi phục; test mở/đóng rồi renderLib vẫn đúng bài cũ.
- **Trùng id** giữa #libBody và #pvHost (renderer dùng $('#submit'), [data-id]): pvStart xóa #libBody; Library tự vẽ lại khi vào tab.
- **Mất bài nháp tác giả**: preview không sửa CP.raw/parsed/RD; Add trong popup vẫn qua addExercise cũ (bản ghi so sánh bằng test).
- **Đăng nhập/quyền**: không đổi. Create chỉ cho adm; chốt không dựa vai trò nên tester/student cũng an toàn.
- **AI quota**: Writing không gọi AI trong preview (D3). Tra từ (aiLookup) giữ như GV ở Library.
- Focus trap/Escape popup (5223) vẫn tôn trọng #rmSheet, #uiDlg; renderer mới trong popup không đổi điều đó.

## 6. Nghiệm thu (test tay, 1280px và 390px, sáng/tối)
- [ ] Mỗi loại (Reading list, Listening list, Listening lesson, Reading 4 giai đoạn, Writing Task 1/Task 2): Preview giống hệt khi HS mở bài đó trong Library (tiêu đề, chip, hint, audio, câu hỏi, nút, kết quả).
- [ ] Không còn tab Summary View; popup có: tiêu đề, (Reading) Easy/Medium/Hard, khung HS, footer 1 nút chính.
- [ ] Làm hết bài, Submit/Finish: kết quả hiện, không toast XP/spin, Network không có Firestore write, /api/ai/correct, /api/audio.
- [ ] "Save these words to Flashcards" → toast preview, Flashcards không đổi. Writing: đóng/mở lại → ô viết trống.
- [ ] Đóng popup (✕, Esc, rời tab) → audio/timer dừng; vào Library → đúng màn hình trước đó.
- [ ] Lỗi định dạng → popup chỉ hiện danh sách lỗi; Speaking → câu "not available yet".
- [ ] Add/Replace/Save changes từ footer popup vẫn lưu như trước.
Tự động: `tests/create-preview.test.js` — (a) với `opt.rand` cố định, HTML #pvHost sau cp-pv-open == HTML #libBody khi HS mở cùng bài đã lưu (thay `c_pv`↔id thật) cho 5 mẫu; (b) user student + fake db: làm và nộp từng loại → 0 write, localAttempts/localErr/localCards/store `md-draft-` không đổi, không fetch ai/correct; (c) đóng popup → NAV/PANE khôi phục, #pvHost rỗng; (d) tĩnh: không còn `cp-view`, `previewHTML(`, `Summary View`. Sửa: create-reading-ui.test.js 29–36, 41 (`cp-view`→`cp-pv-open`, `pvRm`→`pvHost`), 57–61 (compact theo D2); data-cleanup.test.js 135 (bỏ assert addBarHTML), 140 (regex cp-lv nếu đổi); extra-practice.test.js 41–51 chạy lại (checkJSON/addExercise không đổi kết quả). Chạy toàn bộ tests/*.test.js.

## 7. Chia việc (thứ tự)
1. **ui-designer** (trước): bố cục popup chỉ-HS (header: tiêu đề + level switch + ✕; footer: một CTA Add/Approve), vị trí bảng duyệt Reading trên trang (D2), 390px. Không code.
2. **frontend-dev** (sau 1, một mình sửa index.html): mục 3.1–3.16 theo thứ tự 1–3 (tách hàm, chạy test cũ PASS) → 4–13 → 14–15 (xóa); rồi test mới + sửa test + harness `opt.rand`.
3. backend-dev, ai-prompt-engineer: không có việc.
4. **qa-reviewer**: rà chốt ghi (grep mọi `saveAttempt|putProf|dbh\.|lsSet|adPost|audioUpload` gọi được từ renderer), chạy tests, cập nhật TESTING.md. 5. **docs-writer**: CHANGELOG, CODEMAP (PV, exFromDoc, cpDocOf, libHost).

## Quyết định cần khách hàng chốt
- **D1** Luật trong preview: (a) đúng luật HS (phải trả lời hết, chặn 70%, không nhảy giai đoạn) + giữ thanh Demo helper "All correct / Half wrong" để thử nhanh — đề xuất; (b) giữ lối tắt tác giả như Reading preview hiện nay.
- **D2** Bảng duyệt Reading (Approve Medium, góp ý AI): đặt trên trang Create, popup chỉ có nút chính ở footer — đề xuất; hay giữ trong popup phía trên khung HS.
- **D3** Writing preview không chạy AI chấm (tiết kiệm quota, hiện "Submitted" như HS) — đề xuất; hay cho chạy AI nhưng không lưu (cần route server mới).
- **D4** Speaking và Dictation để sau (Speaking Create chưa có; Dictation có preview riêng).
- **D5** Writing không khóa "rời trang 3 lần" trong preview.

## Quyết định của khách (23/12/2026) — ĐÃ DUYỆT
- D1 = (b) **lối tắt cho tác giả**: preview dùng renderer học sinh nhưng tác giả được nhảy giai đoạn / qua bước không cần đạt 70% (như Reading preview hiện nay). Giữ thanh Demo helper nếu có sẵn. Không ghi gì.
- D2 = bảng duyệt Reading (Approve Medium, góp ý AI) **đưa lên trang Create**; popup chỉ còn màn hình học sinh + 1 nút Add ở footer.
- D3 = Writing preview **không gọi AI**; Submit chỉ hiện trạng thái "Submitted" như học sinh.
- D4 = Speaking và Dictation để sau (popup ghi "Preview is not available for this type yet"; Dictation dùng popup riêng trong khung Dictation).
- D5 = Writing preview không áp luật "rời trang 3 lần".
- Bỏ Summary View (mục 7 của spec).
