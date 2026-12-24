# UI: chưa gửi, tải chậm, nhãn trạng thái, giữ bản ghi âm (2026-12-24)

CSS và JS đều trong `index.html`. Không thêm màu, không đổi chấm điểm, XP, quyền, schema server. Dùng lại `.banner.netbar`, `.btn.sm`, `.linkish`, `.recrow`, `.recerr`, `.pc`, `.pill`, `.ux-skel`, `uiGate`.

## A. D5: bài chưa được server nhận (chỉ tài khoản học sinh, bài của chính mình)
"Chưa nhận" = doc `attempts`/`hwdone` có `metadata.hasPendingWrites` (gắn `_pend` trong `toDocs`), hoặc còn `PENDSUB[subKey(ex)]`.
- `asgState` không tính phần này: không vào `dm`, `done`, `fin`, `turned`, `libSub`, nên không vào thanh %, "All done ✓", nút "I'm done!". Đã có bản được xác nhận cho cùng phần thì vẫn là done. `hwdone` đang chờ: giữ dữ liệu đã xác nhận trước đó, chỉ phần mới là chưa gửi.
- Hàng `.lrow` (và hàng task ngoài), cột phải: `<div class="pc wait">` + thanh `.prog` rỗng + icon đồng hồ SVG nét 14px `aria-hidden` + **Not sent yet**. `PENDSUB` đã lỗi (`!busy`): **Not sent** (mở bài, bấm "Send it again" như hiện có).
- Đáy thẻ, thêm một dòng `<p class="muted hwleft" role="status">`: **1 exercise not sent yet. Keep this tab open. It counts once it is sent.** (số nhiều: "2 exercises not sent yet. … They count once they are sent.").
- Pill task ngoài: **Not sent yet** (`.pill.pend`).
- CSS: `.lrow .pc.wait{color:var(--ink)}.pc.wait svg{width:14px;height:14px;margin-right:var(--sp-1);vertical-align:-2px;color:var(--warn)}` (`--warn` 5.7:1 sáng, 9.3:1 tối).
- Lưu ý dev: xác nhận của server chỉ là thay đổi metadata; `snap()` hiện bỏ qua khi `docChanges()` rỗng. Phải vẽ lại khi tập `_pend` đổi.

## B. D11: nhãn trạng thái `#status`
Nguồn: snapshot `attempts` (đọc metadata TRƯỚC lệnh return sớm của `snap`), pending của `hwdone`, và `PENDSUB` busy. Ưu tiên: local > chưa gửi > cache > saved.

| `data-s` | Chữ cạnh chấm | `title` = `aria-label` | Chấm |
|---|---|---|---|
| `wait` | (không) | Connecting… | như cũ |
| `saved` (server xác nhận, không pending) | (không) | Up to date. Your work is saved on the server. | `--good` |
| `send` (pending, không cache) | **Sending…** | Sending your work. Keep this tab open. | `--accent` |
| `unsent` (pending + fromCache) | **Not sent yet** | No connection. Keep this tab open until your work is sent. | `--more` |
| `cache` (fromCache, không pending) | **Not synced** | Showing the last data received. It may be out of date. | `--more` |
| `local` (listener bị lỗi / không có DB) | **Not saved** | Not connected. New work is not saved. | `--more` |

- Chữ bằng `::after` như `data-off` hiện có (`var(--fs-xs)`, 600, `--ink`, margin-left `--sp-2`); `data-off` chỉ còn cho `local`. Demo không hiện chữ.
- Toast chỉ khi chuyển sang `local`: **Connection lost. New work is not saved.** (thay câu "kept on this device", vốn không đúng). `cache`/`send` không toast để khỏi ồn.
- Mọi `setStatus('saved')` sau một lần ghi/snapshot phải đi qua thứ tự ưu tiên trên, không ghi đè `unsent`/`cache`.

## C. D10: tải quá 12 giây (mở rộng `netDraw`, không tạo kiểu mới)
- Đếm 12000 ms từ lúc Boot bắt đầu (trước `c.use('db')`). Hết giờ mà `dbReady` còn false, hoặc có listener đã đăng ký chưa đặt `LIVE[k]` (±1): hiện trong `#netBar`:
  `.banner.netbar role="alert"`: **Still loading. Check your internet.** + `.btn.sm data-act="ux-reload"` **Reload**.
- Ưu tiên: `NETOFF` > lỗi listener > chậm. Dữ liệu về đủ thì tự ẩn (gọi `netDraw` khi `LIVE` đổi). Không cướp focus.
- Chỉ gán `innerHTML` khi nội dung đổi (tránh đọc lại, mất focus trên Reload). Khung `.ux-skel` giữ nguyên, không thêm nút thứ hai trong đó.
- Màn đăng nhập đã có `data-wait="slow"`: không đụng. Homework Assistant (không listener): không hiện.
```
1280px  [ Still loading. Check your internet.                    [Reload] ]
        Let's lock in / [khung Loading…]
390px   [ Still loading. Check your internet. ]
        [Reload]                                  (flex-wrap sẵn, cao ≥44px khi cảm ứng)
```

## D. D6: giữ bản ghi Speaking (IndexedDB)
Áp dụng: học sinh thật (không PV/demo/GV), `opts.kind==='speaking'`, không `local`. Khóa `email|rid`: chỉ tài khoản đó thấy lại. Ghi ngay khi dừng ghi / chọn file; cập nhật `saved` sau khi upload. **Chỉ xóa** khi bài nộp được server xác nhận (đúng các id đã gửi) hoặc học sinh bấm xóa. "Re-record" không xóa bản cũ cho tới khi bản mới ghi xong (ghi đè). Không tự xóa theo hạn.

| `R.st` | Dòng chữ (`.saved`, `role="status"`) | Nút |
|---|---|---|
| `done` | Kept on this device, not submitted yet. | [Use this recording] pri · Re-record · Delete |
| `up` | Uploading… 40% | (không) |
| `err` | (`.recerr` lỗi) + Kept on this device, not submitted yet. | [Try again] pri · Re-record · Delete |
| `saved` (đã upload, chưa nộp) | Uploaded ✓ Press "Submit recordings" to send it. | Re-record · Delete |

- Không lưu được (không có IndexedDB, private mode, đầy bộ nhớ): thay dòng "Kept…" bằng `.recerr role="alert"`: **⚠ This device cannot keep the recording. Do not close this tab before you submit.** Đang ghi IDB chưa xong: chưa hiện dòng nào.
- Bản khôi phục: thêm trước dòng trạng thái **Recorded {fmtDue(ts)}.** Chỉ khôi phục khi recorder còn `idle`.
- Delete: `<button type="button" class="linkish recdel" data-act="rec-del">Delete</button>`, `aria-label="Delete recording, {Part}"`; `.recdel{margin-left:auto;color:var(--bad);min-height:44px;min-width:44px}`.
  `uiGate(t,{title:'Delete this recording?',text:'It has not been submitted. You cannot get it back.',ok:'Delete recording',cancel:'Keep it',danger:true})`. Xóa xong focus vào "Record" của phần đó.
- Đang xem bài đã nộp mà còn bản giữ: `.banner` **A recording on this device is not submitted.** + `.linkish data-act="sp-new"` **Open it**. Nếu `lk` (không nộp thêm được): hiện player + Delete, không có "Open it".
- Đổi chữ: "Retry" → "Try again" (cả trong câu lỗi `recUse`/`audioUpload`); `#spHint` → `Record your answer, then press "Use this recording" to upload it.`; câu "Not sent yet. Keep this tab open." thêm " Your recording is kept on this device." khi đã giữ được.
- Hộp "Submit without…": title **Submit without one recording?**, text **One recording is not uploaded yet. It stays on this device, not submitted.** (không giữ được: "It will be lost.").
- `beforeunload`/`recUnsaved`: chỉ cảnh báo khi bản ghi CHƯA giữ được (gồm cả `saved` chưa nộp) hoặc đang `rec`/`up`.
- Sau `recRender`, nếu focus đang ở trong recorder thì trả về nút đầu tiên của recorder.
```
1280px / 390px (390: .recrow tự xuống dòng, Delete ở cuối, canh phải)
Your answer · Part 1 (max 3:00)
[▶ ───────── audio ─────────]
Recorded 24/12 19:05. Kept on this device, not submitted yet.
[Use this recording] [Re-record]                              Delete
```

## Tiêu chí kiểm
1. Tắt mạng, nộp một bài: Home ghi "Not sent yet" + icon, % và "I'm done!" không tính; có mạng lại thì tự thành done.
2. Header lần lượt đúng: Sending… / Not sent yet / Not synced / không chữ. Không bao giờ báo "Up to date" khi dữ liệu từ cache.
3. Mạng treo khi mở trang: sau 12 giây có thanh + Reload; mạng về thì thanh biến mất.
4. Ghi âm, đóng tab, mở lại bài: bản ghi còn, ghi "not submitted yet"; tài khoản khác không thấy.
5. Upload lỗi: có "Try again"; Delete hỏi xác nhận, Esc = giữ.
6. IndexedDB bị chặn: thấy cảnh báo ⚠ và trình duyệt hỏi khi đóng tab.
7. Nộp thành công: mở lại không còn bản ghi cũ trên máy.
8. 390px và 1280px, sáng/tối: không tràn ngang, nút ≥ 44px khi cảm ứng.
