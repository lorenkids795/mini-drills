# UI: học sinh tự đổi mật khẩu (chỉ `U.role==='student'`; CSS ở index.html `<style>`, không màu mới)
Kiểm kê: Sign out và menu giữ nguyên (không thêm mục). Settings (`renderSettings`) thêm một `.srow` giữa Email và Class. Home gốc (`renderLib`) thêm lời nhắc trên cùng, trên bài về nhà/Daily.
```
Settings:  Email an@x.com / Password .......... [Change password] / Class IELTS A / [Save]
Home:      [Your teacher set your password. Change it to one only you know. (Change password) ×]
390px:     chữ 1 hàng, dưới là [Change password] ....... [×]
| Change password (popup 420px; 390px toàn màn hình) × |
| CURRENT PASSWORD [______]  Forgot it? Ask your teacher to set a new one.
| NEW PASSWORD     [______]  At least 6 characters.
| TYPE IT AGAIN    [______]
| (lỗi chung)                 [Cancel] [Change password]
```
## Lời nhắc
- Hiện khi `stu && U.tmpPw && sessionStorage['md-pwlater']!==U.email`: `div.banner.pwnote`, nút `.btn.sm` `data-act="pw-open"` (không `.pri`), `×` `.iconbtn` `data-act="pw-later"` `aria-label="Hide password reminder"`.
- `pw-later` ghi email vào `md-pwlater`, gỡ lời nhắc; phiên mới nhắc lại tới khi đổi xong. Không tự bật popup, không chặn bài.
## Popup (theo mẫu `stfModal`)
- `#pwModal.modal[role=dialog][aria-modal=true][aria-labelledby=pwT]` > `.mbox`, gắn vào `<body>`; thêm `'pwModal'` vào `DLG_IDS` (focus ô đầu, giữ Tab, trả focus).
- `<input type="text" autocomplete="username" value="esc(email)" hidden>`; `#pwCur` (`current-password`), `#pwN1`, `#pwN2` (`new-password`), `type=password`, nhãn `.field`. Dự án chưa có mẫu hiện/ẩn mật khẩu nên không thêm.
- Mỗi ô bọc một `div`: label, gợi ý `p.saved`, lỗi `p.err#…Err aria-live="polite"` (ngoài label, `aria-describedby`); có lỗi thì `aria-invalid="true"`, gõ lại thì xóa. Lỗi chung `p.err#pwMsg aria-live="polite"`.
- `pw-ok`/Enter gửi; `pw-close` (×`aria-label="Close"`, Cancel)/Esc đóng; bấm nền không đóng. Lỗi thì không vẽ lại form.
- Đang gửi: nút `disabled` "Saving…", ô `readOnly`, chặn gửi đôi; vẫn đóng được, kết quả về sau báo bằng toast ("Your password was not changed." / mất mạng: "The password change is not confirmed.").
- Thành công: đóng, `toast('Password changed. Use the new one next time you sign in.')`, `U.tmpPw=false`, gỡ `.pwnote`.
## Lỗi (`MD_CHANGEPW` reject `{status,code,message}`)
| Trường hợp | Chỗ hiện + focus | Chữ |
|---|---|---|
| trống / mới < 6 | `#pwCur` / `#pwN1` | Enter your current password. / Use at least 6 characters. |
| mới = cũ / hai ô khác nhau | `#pwN1` / `#pwN2` | Choose a password different from your current one. / The two new passwords are not the same. |
| sai mật khẩu hiện tại (HTTP 403, `code:'oldpw'`) | `#pwCur`, bôi chọn | Your current password is wrong. |
| 429 | `#pwMsg`, nút gửi | `message`, dự phòng: Too many tries. Wait 15 minutes and try again. |
| status 0 | `#pwMsg`, nút gửi | No answer from the server, so the change is not confirmed. Check your internet and try again. |
| 401 | `#pwMsg` | Your session ended. Sign out, sign in again, then change your password. |
| còn lại | `#pwMsg` | `message`, dự phòng: Your password was not changed. Try again. |
## Redline
| Selector | Giá trị |
|---|---|
| `.pwnote` | `display:flex;flex-wrap:wrap;align-items:center;gap:var(--sp-2) var(--sp-3);padding:var(--sp-3) var(--sp-4);margin:0 0 var(--sp-5);font-size:var(--fs-body);line-height:1.6` |
| `.pwnote p` / `.pwnote [data-act="pw-later"]` | `flex:1 1 220px;margin:0` / `margin-left:auto;min-width:44px;min-height:44px` |
| `#v-set .srow` | `max-width:640px`; nút `.btn.sm` |
| `#pwModal .mbox` (CSS, không inline) | `width:min(420px,100%);display:flex;flex-direction:column;gap:var(--sp-3);padding:var(--sp-4)`; ≥1024px `var(--sp-5)` |
| `#pwModal h3`, hàng tiêu đề | `margin:0;font-size:var(--fs-lg)`; `justify-content:space-between`; × 44×44 |
| `#pwModal .field input` | `width:100%;min-height:44px;font-size:var(--fs-md)` |
| `#pwModal p` (kể cả `.err` trống, giữ trong DOM) | `margin:var(--sp-1) 0 0;line-height:1.6`; `.err:empty{margin:0}` |
| `#pwModal .actions` | `margin:0;justify-content:flex-end;gap:var(--sp-2)`; nút `min-height:44px` |
| `body:has(#pwModal)` | `overflow:hidden` |
| `@media (max-width:640px)` `#pwModal` / `.mbox` | `padding:0;place-items:stretch` / `width:100%;max-height:none;border:0;border-radius:0` |
## Tiêu chí chấp nhận
1. HS thấy "Change password" trong Settings ở 390px và 1280px; GV/admin/assistant không thấy dòng này và lời nhắc.
2. Lời nhắc chỉ ở Home gốc khi `tmpPw`; × ẩn trong phiên, phiên mới hiện lại, đổi xong mất hẳn.
3. Popup: focus ô Current khi mở; Tab ở trong; Esc/×/Cancel đóng và trả focus; nền không cuộn; 390px phủ màn hình, không tràn ngang.
4. Lỗi hiện đúng chỗ theo bảng, chữ đã gõ còn nguyên, trình đọc màn hình đọc được; bấm gửi hai lần chỉ một yêu cầu. Sáng/tối đọc rõ (chữ trên `--hl-soft` khoảng 14:1 sáng, 11:1 tối).
