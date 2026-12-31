# Kiểm kê "tạo nội dung" và "giao bài" (Teacher / Admin / Homework Assistant) — 31/12/2026

Chỉ kiểm kê và đề xuất, chưa sửa code. Số dòng theo cây làm việc hiện tại (`index.html` md5 `e5b72745`, chưa commit). Mọi nhận định đến từ **đọc code, chưa chạy thử trong trình duyệt**. Vai: **A** = Admin, **T** = Teacher (gồm A trừ khi ghi khác), **H** = Homework Assistant. Speaking đang ẩn trong Create là chủ ý (CHANGELOG 113), không tính là lỗi.

## 0. Lỗi cần sửa trước, không đợi thiết kế lại

Logic và dữ liệu xem `2026-12-31-create-assign-logic.md` (architect, mã L1–L19). U1 = L1 + L2 ở file đó (giáo viên cũng mất bài nếu lưu khi `exercises` chưa tải xong); cách sửa theo file logic. U4 = L18, U5/U6 = L5, U3 gồm L15; U2 = L19.

| # | Lỗi | Dẫn chứng | Mức |
|---|---|---|---|
| U1 | **Trợ lý (H) sửa bài giao sẽ làm rơi mọi bài do admin thêm** (`c_*`). App trợ lý thoát trước khi nghe `exercises`; `hwa/data` không gửi danh sách bài; bài không tìm thấy bị lọc khỏi bản lưu. Chỉ đổi hạn cũng bị. Ô chọn bài của H chỉ có bài mẫu trong code; danh sách của H đếm thiếu bài. | index.html 10818 (thoát), 10825 (nghe), 5149 `agSel`, 5419 `saveAsg`; `[[path]].js` `hwaData` (`return json` không có exercises), `hwaAsg` 785–821 chỉ lọc bằng regex | Mất dữ liệu (đã báo architect đối chiếu) |
| U2 | Create ở chế độ **Dictation** vẫn vẽ nút "Add to Part N" của 5-stage. Nếu trước đó đã tạo một bài 5-stage, nút này bật và thêm **bài 5-stage**, không phải Dictation. | 6133–6143 (`cpResHTML` trả rỗng khi `dl`, `renderAddTop` vẫn vẽ thanh Add), 6226 `cpLType` | Cao |
| U3 | Sau khi Add thành công, nút chính đổi ngay thành **"Replace Part N"** (bài vừa thêm chiếm ô, JSON vẫn còn). Ở Extra practice, bấm lần nữa tạo bản trùng. | 6744–6756 `fin`, 6078–6086 `cpSlotInfo` | Cao |
| U4 | Library: **bút chì** trên bài Dictation mở trình sửa không lưu được (báo "Missing material"). | 8751, 2353 `exJSON` (không có nhánh dictation), 8712 `xSave` | Trung bình |
| U5 | Library: **xóa** bài Dictation xóa thẳng `exercises/dl-*`, bỏ qua Unpublish; bên Lessons vẫn ghi "In Library". | 8752–8758; `dictation-server.js` publish/unpublish 132–146 | Trung bình |
| U6 | Xóa bài trong Library không báo bài đang nằm trong bài giao nào. | 8752–8758 (không kiểm `assignments`) | Trung bình |

## A. Bảng kiểm kê

### A1. Giao bài

| Màn hình | Nhãn nguyên văn | data-act | Vẽ / xử lý | Vai | Kết quả thật |
|---|---|---|---|---|---|
| Classes | thẻ lớp | `cls-open` | 5296 / 7269 | T | mở trang lớp |
| Classes | bánh răng "Class settings" | `cls-set` | 5296 / 7271 | T | form lớp (không phải giao bài) |
| Classes, trang lớp | "Class settings" | `cls-set` | 5410 / 7271 | T | như trên |
| Trang lớp | "Create assignment" | `asg-new` | 5410 / 7287 | T | mở form, chưa ghi |
| Trang lớp | hàng bài giao | `asg-open` | 5285 / 7290 | T | mở ma trận nộp bài |
| Trang lớp | bút chì "Edit assignment" | `asg-edit` | 5285 / 7288 | T | mở form sửa |
| Classes, thẻ/hàng | "Copy missing list" | `asg-copy` | 5280 / 7289 | T | chép chữ, không ghi |
| Form | "Add exercises" / "Add or change exercises" / "Hide the list" | `pk-toggle` | 5185 / 7295 | T, H | mở/đóng ô chọn |
| Form | "Select all N shown" / "Unselect N shown" | `pk-all` / `pk-none` | 5135 / 7304 | T, H | chọn/bỏ |
| Form | × trên chip; "Remove all selected" | `pk-rm`; `pk-clear` | 5131; 5186 / 7303; 7295 | T, H | bỏ chọn |
| Form | "Add external task" / "Remove" | `ax-add` / `ax-rm` | 5189–5191 / 7295 | T, H | thêm/bớt link ngoài |
| Form | "Save assignment" | `save-asg` | 5196 / 7306 → 5419 | T, H | T: `assignments/{id}.set`; H: `/api/hwa/asg` op `save` |
| Form | "Cancel" | `asg-cancel` | 5196 / 7291 | T, H | đóng form (hỏi nếu có thay đổi) |
| HA › Assignments | "New assignment for" + "Create assignment" | `hwa-new` | 10450 / 10501 | H | mở form |
| HA › Assignments | bút chì | `hwa-edit` | 10454 / 10502 | H | mở form sửa |
| HA, dưới form sửa | "Cancel assignment" | `hwa-cancel` | 10451 / 10503 | H | **xóa** `assignments/{id}` |
| Dashboard (GV/A) | ô bài giao | `dasg` | 5082 / 7251 | T | nhảy sang Classes, mở đúng bài |

Không có: xóa/gỡ bài giao cho T; nhân bản / giao lại; giao nhiều lớp; giao một học sinh (bản ghi chỉ có `cls`, 5419); nút "đổi hạn" riêng (đổi qua form sửa); nút Assign ở Library, Create, Dashboard, Learning Materials.

### A2. Tạo / nhập / sửa / xóa nội dung

| Màn hình | Nhãn | data-act | Dòng | Vai | Kết quả thật |
|---|---|---|---|---|---|
| Create | tab kỹ năng, Book, Test, ô Part | `cp-skill`, `cp-test`, `cp-slot` | 6229, 6099–6113 | A | chọn chỗ đặt |
| Create › Extra | "+ Add category" / × "Remove category" | `cp-xcat` / `cp-xdel` | 6112–6113 / 7312, 7317 | A | thêm nhóm (tạm) / **xóa mọi `exercises` trong nhóm** (giữ 2 s) |
| Create › Listening | "5-stage lesson" / "Dictation" | `cp-ltype` | 6224 | A | đổi trình soạn |
| 5-stage | "Transcribe from audio (AI)" / "Generate 5-stage lesson" | `al-trn` / `al-gen` | 6278–6281 | A | `ai/transcribe`, `ai/lesson`; chưa lưu |
| Reading | "Generate reading lesson", "Copy prompt (3 versions)", "Upload JSON file", "Check JSON" | `rd-gen`, `rd-copy`, `rd-file`, `rd-check` | 6333–6337 | A | tạo/kiểm JSON; chưa lưu |
| Reading review | "Approve Medium", "Generate Easy & Hard", "Generate again", "Keep this version", "Apply feedback with AI", "Accept revision", "Reject", "Undo · restore previous version" | `rd-*` | 6595–6625 | A | duyệt trong máy; chưa lưu |
| Writing | "Check and preview" / "Fill in a line-chart example" | `ws-check` / `ws-ex` | 6238 | A | chưa lưu |
| Create | "Preview" | `cp-pv-open` | 6129 | A | popup xem thử |
| Create (thanh trên, dưới ô JSON, chân popup, panel Reading) | "Add to Part N" / "Replace Part N" / "Add to <nhóm>" | `add-ex` | 6153, 6625 / 7340 → 6744 | A | `exercises.add` hoặc `.set` |
| Create | "Pick a slot to add it ↑" | `cp-goadd` | 6625 / 7337 | A | cuộn lên |
| Dictation soạn | "Fill in a sample", "Choose audio file" / "Change audio", "Check (preview)", "Preview", "Save lesson" / "Save new version", "Start new" | (nút trong `dictation/ui.js`) | ui.js 249–362 | A | Save: `/api/dictation/staff` op `save` (nháp, **chưa vào Library**) |
| Dictation › Lessons | "Approve for practice", "Approve for homework", "Publish", "Edit", "Unpublish", "Delete" | — | ui.js 326–338; server 132–151 | A | `/api/admin/dictation`; chỉ Publish mới tạo `exercises/dl-*`; chỗ đặt lấy từ ô Part đang chọn ở **đầu** trang (4221) |
| Library | "+ Add exercise" (ô trống) | `tab` | 2913 | A | sang Create, **mất** sách/test/kỹ năng đang xem |
| Library | bút chì "Edit exercise" | `ex-edit` | 2918 / 8751 | T | trình sửa; "Save changes" → `exercises/{id}.set` |
| Library | thùng rác "Delete exercise" → "Hold to delete" | `ex-del` | 2919 / 8752 | T | `exercises/{id}.delete` |
| Trình sửa | "Save changes", "Cancel", "+ Add", "✕" | `xed-*` | 8700–8710 / 8747–8750 | T | như trên |
| Learning Materials | chỉ mở/đóng | `lm-tg`, `lm-open` | 2950 | tất cả | không ghi, không giao (nội dung nằm trong code) |

Ngoài phạm vi (quản lý, không phải nội dung/giao bài): Admin "Import list" CSV, Google Sheet, cài đặt lớp (`cs-*`), Prizes.

## B. Nhóm trùng, mơ hồ, đường cụt

**B1. Cùng chữ, khác kết quả**
- "Cancel" (đóng form) nằm ngay trên "Cancel assignment" (xóa bài giao) ở H: 5196 và 10451.
- "Add exercise" (Library: **tạo** bài mới, 2913) và "Add exercises" (form giao: **chọn** bài có sẵn, 5185); thêm "+ Add category", "Add external task", "+ Add" (8700), "Add to Part 1".
- "Approve": "Approve Medium" chỉ duyệt trong máy; "Approve for practice/homework" ghi server nhưng bài vẫn chưa hiện.
- "Preview" và "Check (preview)" trong cùng hộp Dictation làm hai việc khác nhau (xem thử bài / chấm thử một câu trả lời).
- "Save": "Save lesson" (nháp), "Save changes" (bài đang chạy, học sinh thấy ngay), "Save assignment".

**B2. Khác chữ, cùng kết quả**
- "Add to Part N" và "Publish" đều là đưa bài vào Library.
- "Check JSON" (Reading) và "Check and preview" (Writing).

**B3. Một việc nhiều nút cùng lúc**
- Panel duyệt Reading có nút Add riêng (6625) trong khi thanh trên vẫn vẽ Add (6133–6143): hai nút cùng tên trên một trang.
- Ghi chú code 6122 nói "chỉ một nút Add", thực tế có 4 chỗ vẽ.

**B4. Sửa/xóa hai nơi**
- Dictation sửa thật ở Create › Lessons, nhưng Library vẫn đưa bút chì và thùng rác (U4, U5).
- Bài mẫu trong code vẫn hiện 2 nút xám không bấm được trên mỗi hàng (2918–2919): nhiễu.

**B5. Đường cụt**
1. Add xong chỉ có câu "Added … to …" (6756), không có "Assign": phải tự sang Classes và tìm lại đúng sách/test/bài.
2. Library không có "Assign".
3. "+ Add exercise" không mang theo ô đang xem; giáo viên thường không có nút này và không có tab Create (7043).
4. Dictation chỉ duyệt "for practice" bị ẩn lặng lẽ khỏi ô chọn bài (5128), không nói lý do.
5. Ô chọn bài luôn mở ở sách đầu tiên có bài, không phải sách vừa thêm (5136–5141).
6. T không gỡ được bài giao nhầm (chủ dự án từng quyết chưa thêm).
7. Learning Materials không giao được (5122 `pickBooks` chỉ có Cambridge và Extra practice).

Không thấy `data-act` nào trong phạm vi này bị mất đường tới (đã dò các tên ở bảng A; không rà toàn bộ app).

## C. Đếm bước (mỗi bước = một lần bấm hoặc chọn; không tính gõ chữ, dán, chờ AI)

| Luồng | Đường đi hiện tại | Bước | Chỗ vướng |
|---|---|---|---|
| C1 Tạo bài Writing rồi giao (A) | Create → Writing → Book → Test → Task → Check and preview → Add → Classes → lớp → Create assignment → Book → Test → tick → Save | 14 | 3 bước chọn lại đúng thứ vừa chọn; sau Add nút đổi thành Replace |
| C2 Tạo bài Reading rồi giao | như C1, thêm Generate → Approve Medium → Generate Easy & Hard | 17 | hai nút Add |
| C3 5-stage rồi giao | … → tải audio → Transcribe → Generate → Add → … | 16 | |
| C4 Dictation rồi giao | Create → Dictation → ô Part (đầu trang) → Choose audio → tick xác nhận → Save lesson → Approve for homework → xác nhận → Publish → xác nhận → Classes → lớp → Create assignment → Book → Test → tick → Save | ~17 | chọn chỗ ở trên, bấm Publish ở dưới cùng |
| C5 Giao bài có sẵn cho 1 lớp | Classes → lớp → Create assignment → Book → Test → tick → Save | 7 | phải nhớ bài ở sách/test nào |
| C6 Giao cho N lớp | lặp C5, thêm "← All classes" | ~8N | 3 lớp = 23 bước |
| C7 Giao cho 1 học sinh | không làm được | — | |
| C8 Từ Library | không có; quay về C5 | 7+ | |
| C9 Từ Dashboard | bấm ô → sang Classes; muốn tạo mới phải bấm tiếp "Create assignment" | +2 | |
| C10 Từ HA | Assignments → chọn lớp → Create assignment → Book → Test → tick → Save | 6–7 | chỉ thấy bài mẫu (U1) |
| C11 Sửa bài đã giao | Classes → lớp → bút chì → đổi → Save | 4+ | ổn (H: U1) |
| C12 Đổi hạn | Classes → lớp → bút chì → Deadline → Save | 5 | ổn (H: U1) |
| C13 Giao lại tuần sau / lớp khác | dựng lại từ đầu như C5 | 7+ | không có nhân bản |
| C14 Learning Materials | không giao được | — | |

## D. Đề xuất

Nguyên tắc: **tạo** ở Create, **quản lý** ở Library, **giao** bằng đúng một form, mở được từ ba nơi.

### D1. Một lối giao, ba cửa vào (không đổi schema, route, rules)
1. Trang lớp: nút "New assignment" (đổi từ "Create assignment", khớp tiêu đề form).
2. Library: mỗi hàng bài có nút "Assign" (`.btn.sm`, data-act mới `asg-from`).
3. Create, sau khi Add: nút chính "Assign it".

Cả ba mở `formHTML` với bài đã tick sẵn và ô chọn mở đúng sách/test của bài (`AS.pk`).

Form thêm hàng **Classes** dạng chip chọn nhiều (mặc định lớp đang đứng; chỉ lớp active mà vai đó được giao). Lưu = mỗi lớp một bản ghi như hiện nay (cùng cấu trúc; H gọi `hwa/asg` từng lớp). Lỗi giữa chừng: nói rõ lớp nào đã lưu, giữ form với các lớp còn lại. Khi **sửa** bài: không hiện chip (một bản ghi = một lớp).

Trong bài giao đang mở thêm "Assign again" (`.btn.sm`): mở form mới với cùng bài và link ngoài, ngày mặc định mới. Giải quyết C13.

### D2. Create: một nút chính theo trạng thái

| Trạng thái | Nút chính | Phụ |
|---|---|---|
| Chưa có bài | "Generate …" / "Check and preview" | — |
| Có bài, chưa thêm | "Add to Part N" | Preview |
| Vừa thêm xong | **"Assign it"** | "Make another" (xóa JSON, bỏ trạng thái Replace) |
| Cố ý chọn ô đã có bài, có bài mới | "Replace Part N" (như cũ, có hỏi) | Preview |
| Dictation | chỉ nút của hộp Dictation; ẩn thanh Add | — |

Panel Reading có nút Add thì thanh trên không vẽ nữa.

### D3. Giữ / gộp / bỏ / đổi tên

| Hiện tại | Đề xuất | Lý do |
|---|---|---|
| "Create assignment" (2 chỗ) | đổi "New assignment" | khớp tiêu đề form |
| "Add exercise" ở Library | đổi "Create an exercise", mang theo sách/test/kỹ năng | tránh trùng "Add exercises" |
| "Add exercises" / "Add or change exercises" | "Choose exercises" / "Change exercises" | là chọn, không phải thêm mới |
| "Cancel assignment" (H) | "Delete assignment", một nút chung cho mọi staff được hủy, `data-act="asg-del"`, đặt cuối form, xa nút chính | tách khỏi "Cancel"; logic L8 |
| "Publish" / "Unpublish" (Dictation) | "Add to Library" / "Remove from Library" | cùng chữ với các loại bài khác |
| "Publish" khi chưa chọn ô | nhãn ghi luôn chỗ đặt: "Add to Library · Cam 19 Test 1 Part 2"; chưa chọn thì khóa kèm một dòng lý do; ô đã có bài thì không cho đặt, chặn ở app và server (hiện cả hai không kiểm: logic L14). Ngoại lệ: chính bài Dictation đó đang ở ô ấy (đưa bản mới lên: server so `exercises/dl-<lid>` với bài đang chiếm ô); Extra practice không có ô cố định, không chặn | bớt chạy lên đầu trang |
| "Check (preview)" | "Try an answer" | khác "Preview" |
| "Check JSON" | "Check and preview" | một chữ cho một việc |
| Bút chì, thùng rác trên hàng Dictation | ẩn cả hai; admin có link "Manage in Create" (mở Create › Dictation) | sửa U4, U5; thống nhất với file logic (đợt 1) |
| Sửa/xóa xám trên bài mẫu | ẩn (giữ một chữ "Built-in") | bớt nhiễu |
| Xóa, Replace, Edit, Unpublish bài đang được giao | một mẫu hộp chung (E6): nêu tên lớp, giữ 2 s | sửa U6; logic L5, L10 |
| Ô Listening đang là Dictation | khóa Replace, chữ "Remove the Dictation lesson from Library first" | logic L3 |
| Dictation chỉ luyện tập trong ô chọn | hiện dạng khóa, chữ "Practice only" | hết "biến mất" |
| Dashboard `dasg`, Copy missing list, Transcribe/Generate, các nút duyệt Reading | giữ nguyên | đúng chỗ |

### D4. Chữ màn hình

390px, Library:
```
[L] Test 1 · Part 2                [Assign]
    Library tour              [sửa] [xóa]
```
([sửa] [xóa] là hai nút icon SVG có sẵn `ICO_EDIT`/`ICO_DEL`.)

Màn form giao bài: xem mục E (bố cục và phác thảo trước/sau).

Create sau khi thêm (390 xếp dọc, 1280 một hàng):
```
✓ Added “Library tour” to Cam 19 · Test 1 · Listening · Part 2.
[Assign it]   [Make another]
```
Số bước sau đề xuất: C1 14 → 10; C5 7 → 3 nếu bắt đầu từ Library (Assign → chọn lớp → Save); C6 3 lớp 23 → 5; C13 7+ → 5 (lớp → mở bài → Assign again → Save, kể cả vào Classes).

### D5. Chủ dự án quyết (không tự làm)
1. Cho giáo viên **xóa bài giao** (rules đã cho phép; trước đây quyết chưa thêm).
2. Giao cho **một học sinh**: phải thêm trường vào bài giao và sửa luật tính thiếu (`md-hw.js`) — việc L.
3. Giao **Learning Materials** — việc L.
4. Giáo viên thường có được **tạo** bài không (hiện chỉ admin).
5. Bỏ hẳn "Copy prompt (3 versions)" / "Upload JSON file" nếu đã chỉ dùng AI tự động. Mặc định giữ.

### D6. Thứ tự làm gợi ý
Theo ba đợt của file logic. Phần giao diện ghép vào: đợt 1 = chip "Exercise not available", khóa Replace ô Dictation, đổi "Publish"/"Unpublish" thành "Add to Library"/"Remove from Library" (để chữ ở ô bị khóa chỉ đúng nút), ẩn Edit/Delete Dictation, U2 (logic L19), U3; đợt 2 = mẫu hộp cảnh báo, "Delete assignment", các nhãn D3 còn lại; đợt 3 = màn giao bài mới (mục E) và các nút Assign (D1).

## Tiêu chí chấp nhận (cho bản làm sau)
1. H mở bài giao có bài `c_*`, chỉ đổi hạn, Save: số bài giữ nguyên.
2. Chế độ Dictation không có nút "Add to Part".
3. Sau Add không còn nút "Replace" cho đến khi người dùng tự chọn ô.
4. Mỗi lúc trang Create có tối đa một nút `add-ex` nhìn thấy (popup tính riêng).
5. Từ Library giao cho 1 lớp trong 3 bước; 3 lớp tạo 3 bản ghi.
6. Không còn "Cancel" và "Cancel assignment" cạnh nhau.
7. 390px: chip lớp xuống dòng, mọi nút ≥ 44px, sáng/tối đọc được.

**Căn cứ**: ui-ux-pro-max ux "Success Feedback" (xác nhận sau khi thêm, D2) và "Confirmation Dialogs" (nút hộp xác nhận nói rõ việc, D3). DESIGN.md: một CTA chính, chữ ngắn, bớt thao tác. Không đề xuất font, màu, thư viện hay thành phần mới ngoài chip và nút sẵn có.

## E. Màn giao bài (Add homework) — thiết kế lại

Một hàm vẽ dùng chung cho Teacher, Admin, HA (hiện đã chung `formHTML` 5176). Khác nhau chỉ ở: danh sách lớp được chọn (quyền), nơi nó nằm, và nút "Delete assignment" (nay chỉ H; giáo viên chờ chủ dự án quyết).

### E1. Vì sao đang rối (đếm từ code, chưa đo trên trình duyệt)

Trạng thái "giao bài mới", ô chọn mở sẵn (5169 `pick:true`). Không tính thanh điều hướng. N = số bài đang hiện trong ô chọn, M = số bài giao cũ của lớp.

| Khối | Điều khiển thấy cùng lúc |
|---|---|
| Đầu trang lớp (5410) | "← All classes", "Class settings", "Create assignment" = 3 |
| Assignment details | Name, Send date, Deadline, Time = 4 ô |
| Exercises from Library | "Hide the list", 3 ô chọn Book/Test/Skill, "Select all N shown", N ô tick = 5 + N |
| External tasks | "Add external task" = 1 |
| Chân form | Cancel, Save assignment = 2 |
| Danh sách bài giao cũ, nằm dưới form | (mở + bút chì) x M = 2M |

Tổng **15 + N + 2M** điều khiển trong 6 khối; ví dụ N=8, M=4 là 31. Cùng bộ đó ở 390 và 1280 (chỉ xếp chồng khác nhau).

- **Hai nút chính** cùng lúc: "Create assignment" vẫn đậm khi form đang mở (5410) và "Save assignment".
- **Thứ tự ngược**: tên và 3 ô ngày đứng trước việc chính là chọn bài. Ở ≤480px bốn ô xếp dọc (698), ước tính ô tick đầu tiên nằm dưới màn hình đầu.
- **Danh sách dài không lướt được**: không tìm theo tên; phải biết bài ở Book/Test nào; không biết bài nào đã giao; `.afsec .pklist` bỏ giới hạn cao (695) nên trang dài ra.
- Không nói đang giao cho ai ngoài một chữ nhỏ cạnh tiêu đề.

### E2. Bố cục mới

Một trang form, **không chia màn nhiều bước** (không thêm lần bấm). Ba phần đánh số theo thứ tự nghĩ: **1 What, 2 Who, 3 When**; thanh chân dính đáy là phần xem lại và nút chính duy nhất. Khi form mở, ẩn đầu trang lớp và danh sách bài cũ (H: ẩn thanh "New assignment for" và danh sách), chỉ còn "← Back".

| Phần | Hiện sẵn | Gấp lại | Mặc định |
|---|---|---|---|
| 1 What | tìm, chip kỹ năng, Book, Test, danh sách bài, chip bài đã chọn | link ngoài (nút "+ Link task") | mở đúng sách/test của bài khi vào từ Library/Create; nếu không thì sách vừa giao gần nhất cho lớp |
| 2 Who | chip lớp | — | lớp đang đứng |
| 3 When | chip "This Sunday", "Next Sunday", "Other date" (mở ô ngày) | "More options": Send date, Time, Name | gửi hôm nay, Chủ nhật 22:00 (như `openForm` 5170), tên tự sinh |

Chân: `2 exercises · 15h, 17h · due Sun 4 Jan 22:00` + `[Assign to 2 classes]`. Chưa đủ thì nút mờ, dòng tóm tắt nói thiếu gì ("Choose at least one exercise"). Sửa bài: nút là "Save changes", không có chip lớp. Không thêm hộp xác nhận khi giao mới; chỉ hỏi khi sửa gây hại (E6).

**Danh sách bài**: mỗi hàng là một `label` cao ≥ 48px: ô tick, huy hiệu L/R/W/S (màu có sẵn), tên, dòng phụ "Cam 19 · Test 1 · Part 2", bên phải "Assigned · 4 Jan" nếu các lớp đang chọn đã có bài này (lấy từ `allAsgs()`; H từ `HWA.data.assignments`), vẫn chọn được. Gõ tìm thì tìm mọi sách. Dictation chỉ luyện tập: hàng khóa, "Practice only". "Select all N shown" thành link. Chip trạng thái chọn luôn ở đầu phần 1; số đếm ở tiêu đề phần 1 và ở chân.

1280px: danh sách cuộn trong khung cao `min(52vh, 460px)`, form 720px một cột. 390px: phần 1 chỉ hiện chip đã chọn và nút "Choose exercises"; nút này mở tấm toàn màn hình (`.modal`/`.mbox` biến thể full), có nút đóng `aria-label`, Esc, khóa cuộn nền, trả focus; đáy tấm có "Done · 2 selected". Tránh cuộn lồng trên điện thoại.

### E3. Phác thảo

Trước, 390px:
```
← All classes   [Class settings] [CREATE ASSIGNMENT]
New assignment · 15h
Assignment details
 Name       [HW SUN 04.01]
 Send date  [31/12/2026]
 Deadline   [04/01/2027]
 Time       [22:00]
Exercises from Library  None  [Hide the list]
 Book [Cam 7 v]  Test [Test 1 v]
 Skill [All v]   [Select all 8 shown]
 [ ] ...   (8 hàng)
External tasks  None  [Add external task]
Nothing added yet   [Cancel] [SAVE ASSIGNMENT]
(dưới nữa: các bài giao cũ)
```
Trước, 1280px: như trên, nhưng Name một hàng, Send/Deadline/Time ba cột, ba ô lọc một hàng.

Sau, 390px:
```
← Back to 15h
New assignment

1  What
   [Choose exercises]
   [+ Link task]

2  Who
   (15h ✓) (17h) (19h)

3  When
   (This Sunday ✓) (Next Sunday) (Other date)
   > More options
──────────────────────────────
Choose at least one exercise
[          Assign            ]   (mờ)
```
Tấm chọn bài, 390px:
```
Choose exercises                  [×]
[ Search by title...              ]
(All) (L) (R) (W) (S)
[Cam 19 v] [Test 1 v]
[x] [L] Library tour
        Test 1 · Part 2    Assigned · 28 Dec
[ ] [R] Urban bees
        Test 1 · Passage 1
──────────────────────────────
[        Done · 1 selected        ]
```
Sau, 1280px:
```
← Back to 15h
New assignment
✓ What · 2 selected
  (Library tour ×) (Urban bees ×)
  [Search by title...] (All)(L)(R)(W)(S) [Cam 19 v][Test 1 v]
  ┌ khung cuộn ─────────────────────────────────────┐
  │[x][L] Library tour   Test 1 · Part 2    Assigned │
  │[x][R] Urban bees     Test 1 · Passage 1          │
  └─────────────────────────────────────────────────┘
  [+ Link task]
✓ Who    (15h ✓) (17h ✓) (19h)
✓ When   (This Sunday ✓) (Next Sunday) (Other date)   > More options
──────────────────────────────────────────────────────
2 exercises · 15h, 17h · due Sun 4 Jan 22:00
[Cancel]                          [Assign to 2 classes]
```
Giao xong (thay form):
```
✓ Assigned to 15h and 17h
  2 exercises · due Sun 4 Jan 22:00
[Done]   [Assign more]
```
Một lớp lỗi: "Saved for 15h. Could not save for 17h." + `[Try 17h again]`.

### E4. Cỡ chữ và khoảng cách
Chỉ dùng token, nên tự theo thang mới (`mini-drills-font/docs/specs/2026-12-31-font-size.md`): tiêu đề form `--fs-lg` (21px), tiêu đề phần `--fs-md` 700 (17), tên bài và nút `--fs-body` (16), dòng phụ và tóm tắt `--fs-sm` (15), "Assigned"/"Practice only" `--fs-xs` (13). Ô tìm và ô nhập ≥ 16px.
Khoảng: giữa ba phần `--sp-5`; trong phần `--sp-3`; giữa chip `--sp-2`; padding form `--sp-4` (390) / `--sp-5` (≥1024). Thay 18px, 10px, 14px đang viết cứng ở 662, 696, 741.

### E5. Hiệu ứng (chỉ dùng bộ có sẵn, DESIGN.md "Chuyển động")

| Lúc | Báo điều gì | Dùng lại | Thời gian |
|---|---|---|---|
| Mở form | đã sang màn giao bài | `uxRise` qua `.ux-in` (thêm `asg-new`, `asg-edit`, `hwa-new`, `hwa-edit`, `asg-from` vào `SCR_ACT` 6996) | `--t-slow` |
| Mở tấm chọn (390) | tấm trượt từ đáy | `uxSheet` | `--t-slow` |
| Tick một bài / lớp | đã chọn | chip mới `.new` chạy `uxPop`; số đếm `uxPop`; nền hàng đổi ngay | `--t-fast`–`--t-slow` |
| Phần đủ điều kiện | xong bước | số 1/2/3 đổi thành ✓ với `uxPop` | `--t-slow` |
| Bấm Assign | đang lưu | chữ "Assigning…" + `.ux-load` | đến khi xong |
| Lưu xong | giao xong | khối kết quả `uxRise`, dấu ✓ `uxPop`, kèm toast | `--t-slow` |

Không thêm keyframe. Tất cả trong `@media (prefers-reduced-motion:no-preference)`; dùng `backwards`, không chặn bấm, không trễ. Vẽ lại do lọc/gõ tìm thì **không** chạy lại (chỉ phần tử `.new`). Trạng thái luôn có chữ hoặc ✓, không dựa vào chuyển động hay màu.

### E6. Hai mẫu đi kèm (khớp file logic)
- **Bài không nhận ra** (logic L1, L2): chip `Exercise not available ×`, viền đứt, giữ nguyên khi lưu trừ khi bấm ×. Khi `exercises` chưa tải: phần 1 hiện khung chờ, nút chính mờ.
- **Hộp cảnh báo đang được giao** (`uiGate`, giữ 2 s): tiêu đề "Delete “Library tour”?" (hoặc Replace / Edit / Remove), chữ "It is in open homework for 15h (due Sun 4 Jan), 17h (due Sun 4 Jan). Students will no longer see it." Câu cuối đổi theo việc. Trước khi lưu bài giao có thay đổi hại: "Save these changes?" + một dòng cho mỗi thay đổi ("Send date moved later", "Deadline is earlier", "1 exercise removed").

### E7. Tiêu chí chấp nhận
1. Form mở: đúng một nút nền đặc; không thấy đầu trang lớp và danh sách bài cũ.
2. Giao 1 bài cho lớp đang đứng, hạn mặc định: mở form, tick, Assign (3 bấm ở 1280; 5 ở 390 do mở và đóng tấm chọn).
3. Số bài đã chọn thấy được ở mọi vị trí cuộn.
4. Tìm theo tên ra bài ở sách khác; lọc L/R/W/S đúng; bài đã giao cho lớp đang chọn có chữ "Assigned".
5. 390px không cuộn ngang, mọi vùng bấm ≥ 44px, tấm chọn đóng bằng × và Esc, focus về nút đã mở.
6. Bật reduced motion: không còn chuyển động, thao tác và kết quả như cũ.
7. Teacher, Admin, HA thấy cùng bố cục; H chỉ thấy lớp của mình.

**Căn cứ (mục E)**: ui-ux-pro-max ux "Progress Indicators" (ba phần đánh số), "Submit Feedback" (đang lưu → kết quả), "Form Labels". Bỏ gợi ý wizard nhiều màn vì DESIGN.md yêu cầu bớt thao tác. Không thêm thư viện, font hay màu.
