# CODEMAP — bản đồ code Mini Drills IELTS

> Tạo 12/2026 từ 5 scout (Haiku) + kiểm tay. Số dòng **xấp xỉ**, lệch dần khi sửa: luôn `grep -n` trước khi Read.
> `grep -n "/\* ----------" index.html` liệt kê ranh giới khối. Chi tiết lịch sử từng hàm: docs/CHANGELOG.md.

## Thứ tự nạp script (cuối index.html)
`md-config.js` → `md-backend.js` → `md-chart.js` → `md-hw.js` → `md-ntf.js` → `lm-content.js` → `lm-engine.js` → `lm-unit2.js` → `lm-unit0.js` → `<script>` inline (IIFE `'use strict'`). Mọi `src` có `?v=<phiên bản>`. Dictation nạp động `dictation/bridge.js` (ES module) khi cần.

## index.html (9434 dòng)

| Dòng | Nội dung |
|---|---|
| 1–2 | `<head>` icon/manifest, reset CSS |
| 22–50 | biến màu `:root` + 2 khối dark (docs/DESIGN.md) |
| ~50–1721 | CSS từng khu vực; 1547–1554 biến phụ (LM, Leaderboard, Error Notebook) |
| 1722–1859 | CSS "UI/UX baseline" + khung HTML: sidebar `#sideNav`, header, `#v-login`, các `<section id="v-*">` |
| 1860–9433 | `<script>` app |

### Khối JS

Hàm thêm ở đợt 122 (xem CHANGELOG 122):
- Trạng thái tải/lỗi: `liveState(ks)`, `liveHTML(ks, empty)`; biến `LIVE`; `snap(key, next)` và `SNAPOPT` (~2181) bọc mọi `onSnapshot` ở Boot (~9564–9581). `pendSnap` (~2207) cho hwdone/attempts; `netWatch/netDraw` (~2224–2226) vẽ `#netBar`. Ghi âm Speaking giữ trên máy: `keepOpen` (~3591), `keepAll`, `keepPurge` (~3667).
- Hiệu ứng vào màn hình: `uxStop()`, `uxEnter(id, key)` (đặt trước `showTab`).
- Focus hộp thoại: `dlgTop()`, `dlgList(el)`, `dlgSync()` (MutationObserver, cuối khối Shell).
- Gửi bài: `sendSub(key, rec, cb)` (dùng bởi `submitWriting`, `submitSpeaking`).
- Ghi có báo (25/12): `saveDoc(write, done)` (~4895) chỉ báo xong khi ghi được; `agDrop(t)` (~4767) hỏi trước khi bỏ form giao bài; `workDraft()` (~4000) hỏi trước khi rời bài làm dở; `HOMEY` (~3928) nhớ vị trí cuộn.
- Đăng nhập: `run(btn, fn)` ở `md-backend.js`.
- Server: `fsCommitNew(env, first, rest)` ở `functions/api/[[path]].js`, dùng bởi `dictation-server.js`.

| Khối | Dòng | Hàm chính | Biến trạng thái | data-act |
|---|---|---|---|---|
| Helpers (không có marker) | 1860–1879 | idTok, authHdr, safeImg, safeColor, esc, lsGet/lsSet, pad, fmtD, monthKey, fmtT | CFG, $, $$, MONTHS | |
| Weeks and deadlines | 1880 | weekStartDate, iso, fromISO, dueOf, thisWk, shiftWk, fmtDue | | |
| Library data | 1894 | exName, exOf, qOf, tagOf, exSub, bookCoverHTML (bìa sách, 149) | BOOKS, TESTS, SKILLS, LIBMAP, EXS, customEx, SAMPLE_IDS | |
| Extra practice | 1976 | xKey, xCats, catName, testsOf, tName, bookOf, exIds, locOf, rebuildCustom, exJSON | XTRA, LIB_HIDE | |
| Roster | 2029 | allRoster, meFromToken, findUser, classCfg, joinNew, joinLink, coverImgHTML, clsStatus, acctMap, liveEmails, myCls, clsOk, movesOf, clsSync (156) | CLS, rosterDocs, classDocs, JOIN_RE | |
| State | 2107 | setStatus | dbh, U, F, realAttempts | |
| Sample data | 2123 | mulberry, makeSample | | |
| Attempts and progress | 2142 | attemptsOf, doneMap, prog, partLabel, doneLabel | | |
| Assignments (dữ liệu) | 2160 | asgExt, normAsg, isExt, asgSummary, safeLink, hwShots, allAsgs, hwDone, asgSib, **asgState** (→ `MDHW.asgEval`) | DEMO_ASG | |
| Library views + Home homework | 2215 | crumbs, onHome, nextStep (CTA Home, 148), LIBV (Home/Library, 148), homeworkHTML, hwCardHTML, extHwHTML, hwShotUpload, passesOf, passFor, effDue, actionsHTML, usePass, imDone | HWTODO, HWX, HWUP, PASS | nav, hw-xopen, hw-shot, imdone, needtime, pass-use/ask/cancel |
| Recent results + icon kỹ năng | 2360 | passPct, rsInfo, rsCell, recentHTML, skIco, lpvHTML, libTestHTML | PASS_PCT, SKC, SKSVG, ICO_* | fb-open, ex-edit, ex-del, lx |
| Learning Materials (cây) | 2460 | lmTester, lmSkillLocked, lmDemoOk, lmVisible, libTabsHTML, xLibHTML, lmHTML, lmCrumbHTML, lmLessonHTML | LMO, LIBT | lib-tab, lm-back, lm-open, lm-tg |
| LM Unit 2 | 2518 | luCtx, luLayout, luLearn, luControlled, luGuided, luIndependent, luReview, luUnlocked, luAutoFill, lmPrecheck, luHTML, **luAct** | LU, LU_SNAP, LU_AFD | lu-* (~40) |
| LM Unit 0 + **renderLib** | 2932 (renderLib ~3204) | u0State, u0Save, u0Learn, u0Guided, u0Review, u0AutoFill, u0HTML, **u0Act**, renderLib | U0S, U0_C, U0_I | u0-* (~25) |
| Audio (±5 s) | 3233 | makeWav, audioBar, initAudio | | aback, afwd, aplay |
| Recorder + staff password | 3255 | miniAudioHTML, **maAct**, recorderHTML, recStart/Stop/Use, recClearAll, **recAct**, audioUpload, staffApi, staffUnlock, audAct | REC, STFQ | ma-*, rec-*, stf-ok/cancel |
| Player | 3496 | gapInput, passageHTML, qHTML, exCtx, lockInfo, ctxBarHTML | PCTX | ctx-pick |
| Dictation + renderPlayer + saveAttempt | 3552 | dlLoad, dlUserApi, renderDictation, dlDraw, dlResultHTML, dlSubmit, dlRawLoad, **renderDlBox** (gắn `MD_DL.mountAuthor`), **renderPlayer**, gradeNow, blankCount, **saveAttempt** | DLW, DLB | dl-submit, dl-again |
| Demo helper | 3728 | demoOk, demoBarHTML, demoFill | DFILL | demo-fill |
| Writing/Speaking + biểu đồ T1 | 3763–4197 | chartHTML, chLineHTML, writingTask, marksHTML, correctedHTML, fxPopOpen, aiHTML, aiRun, renderWriting, submitWriting, renderSpeaking, submitSpeaking, renderSubmittedWriting | AIR, WNEW, WVER, CH_EXAMPLE | fx-tip, cx-copy, ai-card, ai-retry, w-new, w-task, w-task-x (151), w-view, sub-w, sub-s, sp-new |
| Teacher dashboard | 4198 | dRing, dCard, dLine, dRank, renderDash | DRC | dtab, stu |
| Assignments (teacher) | 4319 | pickBooks, treeHTML, syncTree (159), pkSheet (159), agCollect, agSel (157), openForm, formHTML, doneHTML (159), saveAsg (159), asgBtn (159), hwRows, hwSubCell, hwCompCell, dlAssignable; md-hw.js: liveUse, extNext, asgDiff, asgRec (157) | AG, MKI | pk-*, ax-add/rm, asg-cancel, asg-del (157), asg-from, asg-again, af-done, af-more, save-asg |
| Attempts loaded by need + Classes | 4419 | attMerge, attNeed, attCapHTML, hwMatrixHTML, classCard, shownAsg (149), saveClass, saveDoc, asgOweHTML, ceHTML, settingsHTML, clsDelete, renderAsg, saveAsg | ATT, CE | att-older, asg-open/edit, cls-*, ce-*, cs-* |
| Marking | 4604 | gradeOf, subsAll, mkCls, showFb, mkSheet, mkAct, mkTodo, tabsCount (chip đếm, 149), mkFootHTML (nút Save/Next, 149) | CRIT | mk-word, mk-close, fb-close |
| Speaking marking v4 | 4687 | spInit, spAuto, spOverall, spModalHTML, spDraw, spAct, spGrade | SP_RB, SPG | sp-*, save-grade |
| Writing marking | 4811 | wcInit, wcSel, wcDraw, wcAct, wModalHTML, modalHTML, mkList, renderMark, saveGrade | MK_TST, MK (`MK.dirty` cờ chưa lưu) | wc-*, stk-*, mclose, mk-filter, mk-next |
| Roster (CSV) | 4978 | parseCSV, importCSV (hỏi trước khi bỏ người không có trong CSV), rosterStudents, renderRoster | | |
| Create | 5028–5857 | parseAI, parseWS, renderSlotMap, renderXSlot, cpValid, renderAddTop, cpAddBarHTML, cpPvBtnHTML (167: thanh Add một nút), checkJSON, renderPrev, preview học sinh thật: PV/pvStart/pvRender/pvEnd/libHost/exFromDoc/cpDocOf (popup #cpPv; chặn ghi ở saveAttempt + caller), cpSkill, renderAudBox, renderAutoL, alGen, renderRdBox, rdBuild, rdRun, rdRvHTML, rdRevise, rdImport, **addExercise** | CP, AL, RD, RV, WSD | add-ex, cp-*, al-*, rd-*, ws-*, |
| Hộp xác nhận chung | 5858 | uiAsk, uiDraw, uiAct, **uiGate** | UIA, UIGO | ui-ok, ui-cancel, ui-box |
| Shell | 5890–6153 | applyTheme, sbSet, sbInit, **tabsFor**, wheelOn, tabsDraw, **showTab**, joinCheck, **signIn**, refreshLive; listener click (~5968, gọi `extAct` trong try), change, input, paste, keydown | SB, HWA_TABS, WHEEL_STUDENTS | tab, logout |
| Vocabulary / flashcards | 6154 | lookupWord, showPop, setCard, rateCard, reviewHTML, rvRate, renderCards, delCard (hỏi trước khi xóa) | DICT, CV, VP | vp-*, rv-*, card-del |
| Error Notebook | 6340 | errList, errDue, setErr, errRate, enPick, enFallback, renderErrors, enCheck, enStartReview, enAct, enClear (hỏi trước khi xóa hết) | EN, EP, ERR_DAYS | en-*, en-clear |
| Profile / XP / season | 6636 | xpv, xpForExercise, lvOf, seasonPatch, gainXP, myProf, **putProf**, rollStreak, **addXP**, grantSpin, markDaily, onAttemptSaved, onHwDone | XPD, RANK_START, TIERS | |
| Daily practice | 6759 | todaysTypes, dailyHTML, buildDaily, renderDailyTask, dyAct, dcardHTML | DTYPES, DKS, DY | dy-*, dback, dnext, dpick |
| Leaderboard | 6939 | lbAvHTML, lbList, renderRanks | RK, RKM, LB_PAL | rk-set, rk-mode |
| Prizes / wheel / inventory | 6989 | invCode, spinRates, pickTier, prizeOdds, wheelSVG, renderWheel, doSpin, spinApply, renderBag, giveExtPass, renderPrize | PZ, WH, PRIZE0 | wh-*, bag-*, pr-*, notif-toggle |
| Avatars / frames / settings / editor + **extAct** | 7254 | avatarHTML, rfPreviewHTML, rfSave, renderSettings, renderXps, renderEditor, xSave, **extAct** (~7394), actFail, APP_VERSION | RFV, FRD, XED | img-pick, rf-*, st-*, xp-*, xed-* |
| Listening lesson | 7489 | parseLesson, lsFix, lsGrade, renderLesson, lsCheck, lsFinish, lsAct | LPROMPT, LS, STG | ls-* |
| Reading lesson | 7772–8578 | parseReading, rlPick, renderRLesson, rmStage1–4, rmStepsHTML (thanh bước chung, 150), rmTabsHTML, rmTipHTML (tab Passage/Questions, tip trong trang, 151), rmDraw, rmKeep, rmCheck, rmFinish, hlHTML/hlFix (tô màu), rmSplitSet, rmPnPick, rmAct | RM, RMH, RMT, RFS | rm-* |
| Admin | 8579 | adminApi, adPost, adLoad, renderAdmin, adSheetHTML, adListHTML, adMenuOpen, adMenuItems, adAiTestRun, rdcScan, demoAdminRun, adUsersHTML (166, Add person, ad-role), adUnlockHTML, adModalHTML, xpsHTML, adSeasonHTML, adDiagHTML, adNavHTML (166: 4 nhóm, không menu thả) | AD, ADM, AD_GROUPS, AD_NAV | ad-*, ad-add, ad-role, ad-clear, pz-tab |
| Homework Assistant | 9017 | hwaApi, hwaLoad, hwaWatch, hwaReport, renderHwa, hwaAct | HWA | hwa-* |
| Admin › Assistants / Season / nav | 9135 | adAssistHTML, adAsAct, adSeasonHTML, adSeasonStart, adMeHTML, adNavHTML | | ad-as-*, ad-sea-*, ad-nav |
| Environment / modal Admin | 9241 | envDiagHTML, adModalHTML, adModalRoot, adModalCheck, adAct | AD.modal | ad-stg-*, ad-ok, ad-copy |
| Boot | 9382–9433 | sbInit, rebuildCustom, showTab, signIn, mọi `onSnapshot` | DEMO, ATT, *Docs | |
| Micro-interactions (02/01/2027, CHANGELOG 169) | 7705–7845 (CSS khối `/* micro-interactions */` ~2333–2412) | magOff, tiltOff (`TILT`), gripHTML, reorder, dragAt, dragCount, dragItems, dragOver, dragEnd, dragMenu, swEnd, lpOpen, lpStop, cmdItems, cmdPress, cmdRun, cmdOpen, cmdClose, cmdDraw, cmdMark, ptrOk, ptrHide, ptrEnd | `DRAG`, `DRAGGED`, `SW`, `LP`, `CMD`, `PTR`, `TL`, `MG` | cmd-open, drag-menu, undo-go |
| Toast stack + Undo + chấm chờ | 8248–8300 | toast, undoToast, toastPush, toastTick, toastUndo, toastFocus, toastFind, toastDrop, toastBtnHTML, uxBusy, dotsHTML, xinOn | `TQ` | undo-go |
| Chuông thông báo (170) | 7525–7754 | ntfMobile, ntfKeys, ntfState, ntfWritable, ntfStudentData, ntfStaffData, ntfHwaData, ntfList, ntfMark, ntfSave, ntfSoon, ntfRun, ntfRing, ntfBell, ntfAgo, ntfItemHTML, ntfGroups, ntfPrefsHTML, ntfCardHTML, ntfPanelHTML, ntfDraw, ntfPlace, ntfOpen, ntfLeft, ntfClose, ntfReset, ntfFind, ntfGo, ntfAct (~7727) | `NTF`, `NTF_KIND`, `NTF_ICO` | ntf-open, ntf-close, ntf-go, ntf-prefs, ntf-set |
| Micro-interactions (khác) | 2879–2882, 4193–4211, 5823–5830, 8968–8970 | setStatus (chớp Saved), recWaved, recWave, recStop (dừng sóng), undo khi gỡ lớp / bỏ chọn bài (trong `cs-rm`, `pk-none`), battHTML, dailyHTML (streak, lửa) | `STFL`, `R.an`, `R.wave` | |

**Ghi chú**: data-act ghép chuỗi (dòng ~2861, 6771, 8431, 8955) không thấy bằng grep chữ. Dòng > 1000 ký tự: ~2425. Chú thích `//` giữa dòng: đã kiểm, không che code (xem CHANGELOG mục 32 về rủi ro).

## Các file JS khác
| File | Vai trò |
|---|---|
| md-config.js | `window.MD_CONFIG = {demo:false, teachers[], api:'/api', firebase:{…}}` |
| md-backend.js | adapter `window.claude.use('db')`, nạp Firebase compat, UI đăng nhập (`ui()`), `onAuthStateChanged` + `/api/whoami`, `/api/status` 10 phút/lần (Bearer token), form đăng ký bằng mã lớp (`findClass`), `/api/env` (staging), join link |
| md-hw.js | luật bài về nhà dùng chung app + server: `attState`, `asgEval`, `BUILTIN`, `extAssign` (cấp id external task) |
| md-ntf.js | (170) luật chuông thông báo, không DOM: `student`, `staff`, `hwa` (dựng danh sách), `merge`, `prune`, `unseen` (đếm chưa xem), `clean`; gắn `window.MDNTF` |
| md-chart.js | phân tích biểu đồ đường, `chGetVerifiedFacts` |
| lm-content.js / lm-engine.js / lm-unit0.js / lm-unit2.js | Learning Materials: metadata, `LMX.lmCheck`, nội dung Unit 0/2 |
| dictation/ui.js | `mountAuthor` (khung tạo bài, admin; CSS trong `css()`), `audioPlayer`, `mountPractice/Homework` (cũ) |
| dictation/script.js | `compareScript` (chấm viết lại script, dùng chung server + preview) |
| dictation/bridge.js | gắn `window.MD_DL` |
| build.js | build Cloudflare → `dist/` (chỉ file công khai), staging config |

## Server: functions/api/[[path]].js (≈3000 dòng) + dictation-server.js
Dispatch ở cuối file (~2912–2999). Xác thực: **Bearer** = Firebase ID token (`idUser`, kiểm cả `off:`); **staff** = `X-Staff-Key` (`staffEmail`); **admin** = `X-Admin-Key` (`adminKeyOk`, cổng ~2970).

| Method | Path | Auth | Handler (dòng) |
|---|---|---|---|
| GET | /env | – | envPublic (~2920) |
| GET | /names | – | listNames (810) |
| GET | /join?code= | – (giới hạn IP) | joinLookup (2539) |
| GET | /status?em= | – | offState (445) + dlReapMaybe |
| GET | /audio/<id>, /image/<id> | – (id khó đoán) | audioServe (566), imageServe (610) |
| POST | /image?kind=hwshot | Bearer | imageUpload (590) |
| POST | /audio?kind=speaking / feedback, lesson | Bearer / staff | audioUpload (540) |
| POST | /whoami | Bearer | whoami (2553) |
| POST | /login, /register | mật khẩu | login (843), register (~905, cần nameId + mã lớp; `adminIdCheck` ~3052 cho `/admin/idcheck`) |
| POST | /reset | mật khẩu GV | resetPassword (919) |
| POST | /changepw | ID token học sinh | changePassword (~889); giao diện: Settings `#pwModal`, `.pwnote` ở Home, `MD_CHANGEPW` (md-backend.js) |
| POST | /admin/unlock, /staff/unlock | mật khẩu | adminUnlock (1023), staffUnlock (494) |
| POST | /ai/correct, /ai/practice | Bearer | aiCorrect (2407), aiPractice (2460) |
| POST | /spin, /pass | Bearer | spinWheel (1472), passItem (1536) |
| POST | /ai/lesson, /ai/transcribe, /ai/reading | staff | aiLesson (1931), aiTranscribe (1977), aiReading (2358) |
| POST | /dictation/staff, /dictation/raw | staff | dictation-server.js dlStaff (55), dlRaw (284) |
| POST | /dictation/practice, /check, /payload, /lock, /submit | Bearer | dlPractice (224), dlCheck (231), dlHomework (267) |
| POST | /hwa/data, /hwa/asg, /hwa/note | Bearer + vai trò assistant (`hwaScope`) | 655–657 |
| POST | /admin/* (users, password, active, teachers, assistants, sheet, class, kick, classdel, orphans, vouchers, aitest, season, tester, dictation, staging, passmarkers, extlegacy, rosterids) | admin | ~2969–2991 |

KV, collection, biến môi trường: docs/DATA.md.
