---
name: md-conventions
description: Quy ước code bắt buộc của Mini Drills IELTS (ES5, esc(), data-act, biến màu 3 chỗ, 390px, kiểm tra tĩnh, mẫu báo cáo). Nạp trước khi sửa hoặc rà code của dự án.
---
# Quy ước Mini Drills

## JavaScript frontend (index.html, md-*.js, lm-*.js)
- Chỉ ES5: `var`, `function`, nối chuỗi bằng `+`. KHÔNG `let`/`const`/`=>`/template literal/class/async/optional chaining/regex lookbehind `(?<=`.
- Ngoại lệ: `functions/api/[[path]].js`, `dictation-server.js`, `dictation/*.js` là code hiện đại (ES module, const/async được phép).
- Trong dòng JS rất dài, chú thích giữa dòng dùng `/* … */`, KHÔNG dùng `//`.

## Render và sự kiện
- Ghép chuỗi HTML rồi gán `el.innerHTML`; hàm con tên `xxxHTML()` trả chuỗi.
- MỌI dữ liệu người dùng/DB vào HTML phải qua `esc()`, kể cả thuộc tính (`title`, `data-*`, `src`). Ảnh qua `safeImg()`, màu qua `safeColor()`, link qua `safeLink()`.
- Sự kiện: `data-act="ten-viec"` + listener `click` toàn cục (khối Shell, `extAct`). Không `onclick` inline. Mỗi tên `data-act` chỉ một việc (tests/admin-actions.test.js).
- Hỏi xác nhận bằng `uiGate(t,{title,text,ok,danger})` / `uiAsk({…})`, không dùng `confirm/prompt/alert`.

## CSS
- Dùng biến `--*` có sẵn (docs/DESIGN.md). Màu mới khai báo đủ 3 chỗ: `:root`, `@media (prefers-color-scheme: dark){:root:not([data-theme="light"])}`, `:root[data-theme="dark"]`.
- Cỡ chữ/bo góc dùng token `--fs-*`, `--r-*`. Tương phản ≥ 4.5:1 cả sáng và tối.
- Điện thoại `@media (max-width:640px)`, phải ổn ở 390px. Vùng bấm ≥ 44px trên máy cảm ứng.
- Không dùng lại tên class `.lt`, `.rl`, `.ic`.

## Cách sửa
- Dùng Edit thay đúng chuỗi; KHÔNG viết lại cả `index.html` (9400+ dòng, nhiều dòng > 500 ký tự). Định vị bằng `grep -n`, Read có offset.
- Không đổi route `/api/*`, claims token (`em role nm adm`), tên collection, trừ khi spec yêu cầu.
- `md-config.js` giữ `demo: false`. Không đưa secret vào repo.
- Không chạy server, wrangler, trình duyệt; không cài package; không commit/push khi chưa được yêu cầu.
- Tăng `APP_VERSION` (index.html) / `API_VERSION` (server) khi đổi hành vi đáng kể.

## Kiểm tra tĩnh
```bash
# script inline của index.html
node -e "var s=require('fs').readFileSync('index.html','utf8');var m=s.match(/<script>([\s\S]*?)<\/script>/g);require('fs').writeFileSync(process.env.TEMP+'/app.js',m.map(function(x){return x.replace(/^<script>|<\/script>$/g,'')}).join('\n;\n'))" && node --check "$TEMP/app.js"
node --check "functions/api/[[path]].js"
grep -nE "\blet |\bconst |=>|\(\?<=" index.html | head   # vi phạm ES5 (lọc tay phần không phải JS)
node tests/<tên>.test.js                                  # test Node không cần package
```

## Mẫu báo cáo (≤ 20 dòng)
Đã đổi gì → File:hàm/CSS → Kết quả kiểm tra (lệnh + PASS/FAIL) → Việc người dùng làm trên Console → Rủi ro/giả định.
