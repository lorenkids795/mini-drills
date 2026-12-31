# Rà logic: tạo nội dung và giao bài về nhà

Ngày 31/12/2026. Chỉ đọc code, chưa chạy test hay trình duyệt. Số dòng theo cây làm việc lúc rà (dev khác đang sửa): tìm lại bằng tên hàm.
Phần nút trùng, luồng màn hình, chữ trên nút: `2026-12-31-create-assign-audit.md` (ui-designer, mã U1–U6). Đã đối chiếu, chữ trên nút theo file đó.
`idx` = `index.html`, `api` = `functions/api/[[path]].js`, `dls` = `dictation-server.js`, `dui` = `dictation/ui.js`.

## 0. Kết luận
Cảm giác "sai sai" là đúng, có 3 gốc:
1. **Lưu bài giao làm rơi phần không nhìn thấy.** Form chỉ ghi lại các bài nó "biết"; bài chưa tải hoặc không biết thì mất, không báo.
2. **Xóa / thay / gỡ bài trong Library không hỏi bài giao.** Bài đang giao bị đổi hoặc biến mất mà không ai được báo.
3. **Hai cửa làm cùng một việc nhưng luật khác nhau** (giáo viên ghi thẳng Firestore, HA qua server; Dictation và Create dùng chung ô Listening nhưng không biết nhau).

Sửa được hết mà **không đổi schema, rules, route**.

## 1. Mọi đường ghi

### 1a. Bài giao (`assignments/{id}`)
| | Teacher / Admin | Homework Assistant |
|---|---|---|
| Đường | `saveAsg` idx:5419 → Firestore `set` | cùng form → `POST hwa/asg` → `hwaAsg` api:785 |
| Trường | `cls name start due ex ext type ts` (+ `link src note` của task đầu) | như bên trái + `by` |
| Tên | không giới hạn | cắt 80 ký tự |
| Số bài Library | không giới hạn | **cắt im lặng còn 40** |
| Số external task | không giới hạn | quá 10 = báo lỗi |
| Link | `safeLink` | regex riêng, cắt 500 ký tự |
| Hạn đã qua | chặn khi tạo mới, cho khi sửa | client chặn khi tạo mới, server không kiểm |
| Bài có tồn tại, Dictation có phải homework | chỉ lọc ở danh sách chọn (`dlAssignable` 5128) | không kiểm |
| Sửa | ghi đè cả tài liệu (mất `by`) | ghi đè cả tài liệu |
| Hủy / xóa | **không có** | có (`hwa-cancel` 10503) |

Đường khác: `adminClassDel` api:1327 (xóa lớp kèm bài giao), seed staging.

Mặc định (`openForm` 5164): gửi hôm nay 00:00, hạn Chủ nhật 22:00 (sau 22:00 Chủ nhật thì tuần sau), theo giờ máy. Mỗi form một lớp. **Không có** trong code: giao một học sinh, số lần làm, bắt buộc hay không, giao nhiều lớp (BACKLOG B14). Vì vậy lỗi "giao nhiều lớp, hỏng giữa chừng" hiện chưa thể xảy ra.
Nút vào form: chỉ Classes (`asg-new`) và HA (`hwa-new`). Library và Learning Materials không giao trực tiếp được; LM cũng không có trong danh sách chọn.

### 1b. Bài tập (`exercises/{id}`)
| Đường | Ghi | Kiểm trước khi ghi |
|---|---|---|
| Create `addExercise` idx:6744 | thêm mới, hoặc `set` đè cùng id khi Replace | số lượt đã làm; không xem bài giao |
| Library `xSave` idx:8712 | `set` đè cùng id | chỉ kiểm định dạng |
| Library `ex-del` idx:8752 | xóa | không kiểm gì |
| Create `cp-xdel` idx:7317 | xóa cả category | số lượt đã làm; chặn nếu có Dictation |
| `rdcFix` idx:10174 | sửa bài Reading | theo công cụ quét |
| Dictation `publish` / `unpublish` / `delete` dls:133, 145, 112 | `exercises/dl-<lid>` | chỉ `delete` đếm bài giao còn hạn |

## 2. Lỗi đã chứng minh từ code

### Nặng: mất dữ liệu hoặc học sinh không làm được
**L1. HA không thấy bài Library và xóa mất bài giáo viên đã giao.** (U1)
HA không mở Firestore (idx:10818) nên `customDocs` rỗng, và `/api/hwa/data` không gửi danh sách bài (api:777).
- Tạo mới: danh sách chọn trống, HA chỉ giao được external task.
- Sửa bài "Library + external" (dù chỉ đổi hạn): `agSel()` (5149) bỏ id lạ, lưu `ex: []`. Học sinh mất phần Library, không ai được báo.
- Sửa bài chỉ có Library: không lưu được, báo "Add at least one exercise…".

**L2. Giáo viên cũng mất bài kiểu đó khi `exercises` chưa tải xong hoặc tải lỗi.** (U1)
Mở Edit rồi Save trong lúc đó → `agSel()` lọc bớt → `set` đè. Cùng chỗ sửa với L1.

**L3. "Replace" trong Create đè lên bài Dictation → kết quả học sinh không lưu được.**
Ô Listening đang là Dictation vẫn cho Replace: `cpSlotInfo` 6080 chỉ chặn bài có sẵn. `addExercise` 6763 ghi bài thường vào `exercises/dl-…`, id vẫn là `c_dl-…`. Rules (dòng 91) từ chối mọi bài làm có id đó; `saveAttempt` 4381 rơi về bản trên máy. Học sinh thấy điểm nhưng giáo viên không nhận được. Lessons vẫn ghi "In Library".

**L4. Nút "Approve for practice" làm hỏng bài homework đang giao, kể cả khi chưa Publish.**
Nút hiện khi bản mới nhất đã duyệt homework (dui:332). Bấm → đổi `approvedMode` ngay trên bản đang dùng (dls:128) → `sitting()` (dls:285) trả "not approved for homework" cho cả lớp. Publish tiếp thì trả `not_homework` (dls:274). Hai kiểm này chạy **trước** bước tìm bài đã nộp, nên học sinh nộp rồi cũng không xem lại được kết quả. Hộp xác nhận không nhắc gì.

**L5. Xóa hoặc gỡ bài đang giao mà không cảnh báo.** (U5, U6)
`ex-del`, `cp-xdel`, Dictation `unpublish` đều không xem bài giao. Phần đó biến khỏi bài giao (`liveEx`), nên bài đang thiếu có thể thành "Done", bài chỉ có một phần thì thành "No exercises". `ex-del` còn xóa được mục Dictation từ Library, trong khi Lessons vẫn ghi "In Library".

### Vừa: sai kết quả hoặc dễ nhầm
**L6. External task mới nhận ảnh của task cũ.** Task mới có id = số lớn nhất còn lại + 1 (5167). Xóa `x2`, lưu, mở lại, thêm task → lại là `x2`. Ảnh cũ trong `hwdone.shots.x2` làm task mới thành "Done". `extPart` (md-hw.js:86) cũng không kiểm ảnh có sau ngày gửi.

**L7. Sửa bài giao khi học sinh đã làm: không cảnh báo.** Dời ngày gửi về sau → bài làm trước đó không tính (`linkOf` md-hw.js:58). Rút hạn về quá khứ vẫn lưu được. Bỏ một bài hay một task cũng không hỏi. Giáo viên và HA cùng sửa: người lưu sau thắng.

**L8. Teacher / Admin không hủy được bài giao nhầm.** Chỉ HA có "Cancel assignment". Nút `asg-cancel` của giáo viên chỉ đóng form.

**L9. Giao trùng một bài cho cùng lớp: không cảnh báo.** Bài làm từ Library (không mở từ thẻ bài) được gắn cho bài giao có hạn gần nhất (`exCtx` 4102); bài kia vẫn thiếu. Bài làm cũ không có `asg` thì cả hai thành "Unverified".

**L10. Replace / Edit bài đang giao: cùng id, nội dung khác.** Create chỉ nói về lượt đã làm (6749), không nói đang giao cho lớp nào. `xSave` không cảnh báo gì; với Reading còn giữ bản Easy / Hard cũ (8715) trong khi Medium đã đổi.

**L11. Bài Listening nhận nhầm audio của bài trước.** `CP.aud` lưu trong `localStorage` và không xóa sau khi Add (6755). Bài kế tiếp không có `audio_url` tự lấy audio cũ (`checkJSON` 6157); `alGen` 6307 luôn lấy. Chỉ có một dòng chữ nhỏ nhắc.

**L12. Listening không có audio vẫn thêm và giao được.** `parseAI` 6030 không đòi `audio_url`, không kiểm có phải link. Học sinh thấy "No recording yet: show the transcript" (4254), tức là đọc transcript rồi trả lời.

**L13. Dictation không audio vẫn duyệt homework và Publish được.** `saveScript` dls:91 nhận audio rỗng; ô "Script checked against the audio" vẫn tick được. Khi Edit rồi đổi audio hoặc script, ô này giữ nguyên dấu tick cũ (dui:344).

**L14. Publish Dictation vào ô đã có bài.** Thông báo nói "Pick a free slot" nhưng cả `dlSlot` idx:4221 lẫn server (dls:133) đều không kiểm ô trống. Hai bài cùng Part; sơ đồ ô ở Create đẩy bài thứ hai sang ô khác, hoặc không hiện nếu hết ô (`slotsOf` 6070).

**L19. Ở chế độ Dictation, nút "Add to Part N" thêm nhầm bài 5-stage.** (U2, ui-designer tìm ra, đã kiểm lại)
Đổi sang Dictation không xóa bài 5-stage đã tạo (`cpLType` 6226). `renderAddTop` 6138 vẫn vẽ thanh Add; `addExercise` 6745 chỉ so kỹ năng, mà cả hai đều là Listening. Bấm là thêm bài 5-stage cũ vào ô đang chọn.

### Nhẹ
**L15.** Extra practice: sau "Added", nút Add vẫn bấm được, bấm nữa tạo bản thứ hai (có cảnh báo trùng tên; U3). `part` = số bài + 1 nên bị trùng sau khi xóa bớt.
**L16.** "15H" và "15h" là hai lớp khác nhau với bài giao, nhưng chung một cài đặt lớp. Hai chỗ chưa chuẩn hóa: `importCSV` idx:5926, tạo tester api:1183.
**L17.** Bài giao kiểu cũ (`weekStart`): server tính theo giờ UTC (api:716), app theo giờ máy → lệch 7 giờ ở Việt Nam.
**L18.** Nút Edit của mục Dictation trong Library mở form trống nội dung, không lưu được (U4). Nút "Create assignment" vẫn hiện ở lớp Archived.

### Đã kiểm, không có lỗi
- Bấm đúp Save bài giao: `f.busy` và một id cho mỗi form chặn được. Bấm đúp Add: `CP.adding` chặn được.
- Chủ nhật sau 22:00: hạn mặc định nhảy sang tuần sau, đúng.
- Bài rỗng, thiếu đáp án, 5-stage hoặc Reading thiếu phần: `parseAI`, `parseLesson`, `parseReading` đều chặn.
- Dictation chỉ duyệt practice: không hiện trong danh sách chọn bài giao (nên nói lý do, xem audit D3).
- HA bị giới hạn đúng lớp được giao, kiểm ở server mỗi lần gọi.

## 3. Nghi ngờ, chưa chứng minh
- XP "homework done" trả một lần mỗi tuần theo ngày gửi (`onHwDone` idx:8041): hai bài giao cùng tuần chỉ trả một lần. Có thể là chủ ý.
- Ngày gửi mặc định 00:00 hôm nay: bài luyện tự do làm buổi sáng, trước khi giao, có thể được tính là homework (bài không gắn `asg` trong khung giờ được tính). Cần hỏi chủ dự án có muốn vậy không.
- Giáo viên ở múi giờ khác: 22:00 là 22:00 của máy giáo viên. Chỉ ảnh hưởng khi đi nước ngoài.
- Danh sách lớp của HA không chuẩn hóa tên (`adminAssistants` api:649): nếu đổi cách viết tên lớp, HA có thể mất lớp đó.

## 4. Đề xuất gộp
**Không đổi schema, rules, route.** Chỉ thêm trường vào phản hồi `/api/hwa/data`. Dữ liệu cũ (`weekStart`, `type:'external'`, bài không có `asg`) đọc như hiện nay.

Đặt trong `md-hw.js` (app và server đã dùng chung file này):
```
asgRec(inp, old)   -> {rec, err, at}   // một bộ luật: tên 80, tối đa 40 bài và 10 task (quá = báo lỗi, không cắt), link, hạn > gửi
                                        // hạn đã qua: chặn khi tạo mới, và khi sửa nếu hạn bị đổi thành quá khứ
liveUse(asgs, ids, now) -> [{id, cls, name, due}]   // bài giao dùng các id này, hạn + 7 ngày (late pass) chưa qua, gồm cả bài chưa gửi
asgDiff(old, rec)  -> {startLater, dueEarlier, exGone[], extGone[]}   // để hỏi trước khi lưu
extNext(ext, hwdones) -> số          // lớn hơn mọi id đang có và mọi id đã có ảnh
```

### Đợt 1: chặn mất dữ liệu (làm trước)
| Việc | Ai |
|---|---|
| L1, L2: `agSel()` giữ id không nhận ra; `pickedHTML()` hiện chip "Exercise not available" có nút × | frontend |
| L1: `hwaData` gửi `library:[{id,title,skill,bookId,testId,cat,part,kind,dlMode}]`, **không gửi đáp án, transcript, audio** (danh sách `exercises` đã đọc sẵn ở api:760); app nạp vào `customDocs` rồi `rebuildCustom()` | backend → frontend |
| L3: `cpSlotInfo` coi Dictation như bài không thay được, chữ "Remove the Dictation lesson from Library first". Đổi nhãn "Publish" / "Unpublish" thành "Add to Library" / "Remove from Library" **trong cùng đợt này**, để chữ hướng dẫn khớp nút | frontend |
| L4: server từ chối (409) duyệt practice khi bản đó đang là homework và còn bài giao; `sitting()` trả kết quả đã nộp trước khi kiểm chế độ | backend |
| L5, L18: `ex-del`, `cp-xdel`, `unpublish` gọi `liveUse`; còn bài giao thì nêu tên lớp trong hộp giữ 2 giây (mẫu audit E6). Library ẩn Edit / Delete của Dictation, admin có link "Manage in Create" | frontend, backend (`unpublish` thêm `dry` như `delete`) |
| L19: chế độ Dictation không vẽ thanh Add; `addExercise` cũng dừng nếu `CP.ltype` là `dl` ở tab Listening | frontend |

### Đợt 2: cảnh báo và hủy bài
| Việc | Ai |
|---|---|
| L6: `extNext`; `hwaData` gửi thêm số này cho mỗi bài giao | cả hai |
| L7, L9: hộp hỏi trước khi lưu, chỉ khi `asgDiff` có thay đổi hại hoặc lớp đang có cùng bài | frontend |
| L8 (chờ chủ dự án, mục 7.3): nút "Delete assignment", `data-act="asg-del"`, dùng chung cho staff được phép; hộp nêu số học sinh đã nộp; bài làm vẫn giữ | frontend |
| L10: Replace / Edit nêu lớp đang được giao | frontend |
| L11: xóa `CP.aud` sau khi Add. L13: đổi audio hoặc script thì bỏ tick "checked" | frontend |

### Đợt 3: gộp và dọn
`saveAsg` và `hwaAsg` cùng gọi `asgRec`; L12 và L13 (audio); L14 (kiểm ô ở app và server); L15 đến L17, nút tạo bài ở lớp Archived. Màn giao bài mới (audit mục E) làm ở đợt này. Giao nhiều lớp (B14): mỗi lớp một bản ghi, id cố định theo form, lớp nào lỗi thì chỉ lưu lại lớp đó.

Trong mỗi đợt: backend trước, frontend sau (một mình sửa `index.html`), rồi qa.

## 5. Rủi ro khi sửa
- Giữ id lạ trong `ex`: bài đã xóa vẫn nằm trong bản ghi. Vô hại, vì `liveEx` đã bỏ qua khi tính.
- Bài giao đã bị mất phần Library do L1 / L2 không tự phục hồi được: bản ghi cũ bị đè, không có `audit`. Giáo viên cần xem lại các bài HA đã sửa (có trường `by`, `type: 'external'`).
- Bài Dictation đã bị Replace (L3): tìm `exercises/dl-*` có `kind` khác `dictation`. Cách chữa: thêm lại bài đó thành bài mới, rồi Publish lại Dictation.

## 6. Nghiệm thu
- [ ] HA đổi hạn của bài "2 bài Library + 1 task": lưu xong vẫn đủ 3 phần. HA tạo được bài Library.
- [ ] Phản hồi `hwa/data` không có `qs`, `material`, `lesson`, `rlesson`, `audio` của bài.
- [ ] Giáo viên lưu khi `exercises` tải lỗi: `ex` không đổi.
- [ ] Create không cho Replace ô Dictation. Tạo bài 5-stage rồi đổi sang Dictation: không còn nút Add.
- [ ] Dictation đang giao: không chuyển sang practice được; học sinh đã nộp vẫn xem được kết quả.
- [ ] Xóa bài đang giao: hộp nêu đúng lớp. Bài không giao: hộp như cũ.
- [ ] Xóa task x2 đã có ảnh, lưu, thêm task mới: id là x3, trạng thái "chưa nộp".
- [ ] Bài giao cũ (`weekStart`, `external`) vẫn mở, sửa, tính đúng.

## 7. Cần chủ dự án quyết
1. Listening không audio: **đề xuất** vẫn cho thêm vào Library kèm cảnh báo, nhưng không cho giao về nhà.
2. Giao trùng bài cho cùng lớp: **đề xuất** cảnh báo, vẫn cho lưu (có khi muốn ôn lại).
3. Teacher / Admin xóa bài giao: theo audit (B5), chủ dự án từng quyết **chưa thêm**. **Đề xuất** xem lại, vì HA đang làm được còn giáo viên thì không.
