# CLAUDE.md — Mini Drills IELTS

> **Luôn trả lời người dùng bằng tiếng Việt.** Tên hàm, biến, CSS, thông báo commit giữ tiếng Anh.
> File này giữ ngắn (≤ 150 dòng). Chi tiết: `docs/CODEMAP.md` (bản đồ code, route), `docs/DATA.md` (API, KV, Firestore, schema, giới hạn), `docs/DESIGN.md` (màu, token, component, nguyên tắc UI/UX), `docs/CHANGELOG.md` (lịch sử — "mục N" trong code/tài liệu = mục N ở đây), `docs/BACKLOG.md` (việc còn lại), `docs/REQUIREMENTS.md` (yêu cầu FR/NFR và trạng thái), `docs/specs/` (spec theo việc). Chỉ mở khi cần.

## 1. Dự án
SPA giao và làm **bài tập về nhà IELTS** (giao diện tiếng Anh). Vai trò: **Student** (bài về nhà theo tuần — hạn Chủ nhật 22:00, Library Cambridge 7–21 + Extra practice + Learning Materials, Daily practice, flashcard, Error Notebook, XP/rank/season, Leaderboard), **Teacher** (Classes/bài giao, Marking Writing/Speaking, Dashboard, Library), **Admin** (`adm`: thêm Create, Prizes, Admin), **Homework Assistant** (`assistant`: chỉ giao bài/theo dõi/báo cáo qua `/api/hwa/*`), **Tester** (học sinh có `roster.tester`). Site: Cloudflare Pages, push `main` = tự deploy.

## 2. Tech stack — KHÔNG đổi
| Lớp | Công nghệ |
|---|---|
| Frontend | HTML + CSS + **JS thuần ES5**, không framework/bundler/package.json. `dictation/` là ES module |
| Font | Be Vietnam Pro (`--font`), IBM Plex Mono (`--mono`) |
| CSDL | Firebase Firestore, SDK v10.12.2 **compat**, nạp trong `md-backend.js` |
| Xác thực | Firebase Auth **Custom Token**, claims `{em, role, nm, adm?}` |
| API | Cloudflare Pages Functions `functions/api/[[path]].js` (+ `dictation-server.js`), WebCrypto, Firestore REST bằng JWT RS256 tự ký |
| Mật khẩu | Cloudflare KV `MD_KV`, PBKDF2-SHA256 100k vòng |
| Build | `node build.js` → `dist/` (chỉ file công khai); nhánh khác `main` = staging (STAGING.md) |

## 3. Cấu trúc thư mục
```
index.html          ~9400 dòng: toàn bộ app (CSS + HTML + JS IIFE). Đa số thay đổi ở đây
md-config.js        MD_CONFIG {demo:false, teachers[], api, firebase}
md-backend.js       adapter Firebase, UI đăng nhập, whoami/status/env
md-hw.js            luật bài về nhà dùng chung app + server (attState/asgEval)
md-ntf.js           luật chuông thông báo, không DOM (student/staff/hwa, unseen)
md-chart.js         phân tích biểu đồ đường (fact đã kiểm)
lm-*.js             Learning Materials (metadata, engine, Unit 0, Unit 2)
dictation/          Dictation (ES module): ui.js (khung tạo bài + player), script.js (chấm), bridge.js
dictation-server.js phần server Dictation (không xuất bản)
dictation-lab/      gói nguồn R3 + test (không xuất bản)
functions/api/[[path]].js  mọi route /api
firestore.rules     dán tay vào Firebase Console
build.js, build-info.js, _headers (CSP), site.webmanifest, assets/
tests/              test Node không cần package (*.test.js), app-harness.js (chạy script thật với DOM giả), rules.emu.js (emulator, ngoài bộ chính)
docs/               tài liệu chi tiết (xem đầu file)
.claude/agents, skills (md-conventions, team; ui-ux-pro-max + design-taste-frontend cho `ui-designer`), hooks   "phòng ban" agent (mục 7, 7b)
README.md (deploy), TESTING.md (checklist test tay), STAGING.md
ai-worker.js        DEPRECATED, chưa xóa vì chưa được đồng ý
```
Thứ tự nạp script: `md-config` → `md-backend` → `md-chart` → `md-hw` → `md-ntf` → `lm-content` → `lm-engine` → `lm-unit2` → `lm-unit0` → script inline (mọi `src` có `?v=`).

## 4. Kiến trúc tóm tắt (chi tiết: docs/DATA.md)
- Đăng nhập: `/api/login` → custom token → `signInWithCustomToken` → `/api/whoami` so vai trò → `window.MD_USER`. Vai trò server `roleOf`: `ADMIN_EMAIL` → staff (KV) / `TEACHERS` → `assist` → `roster`.
- Realtime: Boot mở `onSnapshot`; GV đọc tất cả (bài làm 60 ngày + mọi bài nộp W/S), HS `where('email','==',me)`. Snapshot → mảng `xxxDocs` → `refreshLive()`.
- Ghi: `if(dbh)dbh.collection('x').add(rec).then(ok,fallback);else fallback();` (dự phòng `local*`).
- Demo (`MD_CONFIG.demo !== false`): dữ liệu mẫu cục bộ, không Firebase.
- **Thêm collection mới = 3 việc**: rule trong `firestore.rules` (nhắc dán Console), `onSnapshot` ở Boot (nếu client đọc), dự phòng cục bộ. Collection chỉ server: không rule.

## 5. Quy ước code BẮT BUỘC (tóm tắt trong skill `md-conventions`)
1. **ES5**: `var`, `function`, nối chuỗi `+`. Không `let/const/=>`/template literal/class/async/optional chaining/lookbehind. (Server và `dictation/` được dùng JS hiện đại.)
2. Render bằng ghép chuỗi → `el.innerHTML`; hàm con `xxxHTML()`. **Mọi dữ liệu người dùng/DB qua `esc()`**, kể cả thuộc tính; ảnh `safeImg`, màu `safeColor`, link `safeLink`.
3. Sự kiện: `data-act` + listener `click` toàn cục (Shell → `extAct`). Không `onclick` inline. **Mỗi tên `data-act` chỉ một việc.**
4. CSS dùng biến `--*` (docs/DESIGN.md). Màu mới khai báo **3 chỗ**: `:root`, dark media `:root:not([data-theme="light"])`, `:root[data-theme="dark"]`. Ổn ở **390px** (`@media (max-width:640px)`).
5. A11y: nút là `<button type="button">`, nút icon có `aria-label`, thông báo `aria-live`, vùng bấm ≥ 44px, tương phản ≥ 4.5:1 sáng + tối, đúng/sai không chỉ bằng màu.
6. **Sửa nhỏ bằng Edit thay chuỗi chính xác**, không viết lại `index.html` (dòng rất dài; định vị bằng `grep -n`, Read có offset). Chú thích giữa dòng dài dùng `/* */`, không `//`.
7. Không đổi route `/api/*`, đường dẫn `functions/api/[[path]].js`, claims (`em role nm adm`), tên collection — trừ khi được yêu cầu.
8. `md-config.js` luôn `demo: false` khi commit. Không đưa secret vào repo (`apiKey` Firebase web là công khai).
9. Hỏi xác nhận bằng `uiGate(t,{title,text,ok,danger})` / `uiAsk({…})`, không `confirm/prompt/alert` (trừ các chỗ dự phòng đã ghi ở CHANGELOG mục 82). Mọi hộp xác nhận là nút giữ: 0,9s; việc lớn không hoàn tác được giữ 2s (`hold:2000`: xóa lớp, category, Dictation, season, MOVE, RETIRE, Delete account, xóa dữ liệu, gỡ giáo viên). Hộp chỉ thông báo và form (Edit class, Change password) bấm thường.
10. Cỡ chữ/bo góc dùng token `--fs-*`, `--r-*`. Không dùng lại tên class `.lt`, `.rl`, `.ic`.
11. Đổi hành vi đáng kể → tăng `APP_VERSION` (index.html) / `API_VERSION` (server).

## 5b. Nguyên tắc UI/UX (BẮT BUỘC, đầy đủ ở docs/DESIGN.md)
Một tâm điểm + **một CTA chính** mỗi màn hình; dùng component/biến có sẵn; dễ đọc (line-height ≥ 1.6, focus/hover/disabled rõ); chữ ngắn, nút nói rõ hành động; luồng hiểu → làm → feedback → sửa, feedback cạnh câu trả lời; thử 390px và ≥ 1280px, sáng/tối, trạng thái trống/lỗi/loading; bớt thao tác, sticky không che ô nhập. Tổng kết gửi người dùng nêu: nguyên tắc đã áp dụng, đã kiểm gì (tự động / chưa xem trình duyệt), giới hạn.

## 6. Kiểm tra
- Tĩnh: `node tests/check.js` (cú pháp, ES5, `demo:false`).
- Test: `node tests/<tên>.test.js` cho vùng vừa sửa (không cần package); `node tests/check.js --all` = tất cả.
- Chạy thử tay (người dùng tự làm): đặt `demo: true` (nhớ đổi lại), `python3 -m http.server 8765`; `/api/*` cần `npx wrangler pages dev .`. Checklist: TESTING.md.

## 7. Các vai và quy trình
Phiên chính = **Tech Lead** (Opus): nhận yêu cầu, hỏi khi mơ hồ, chia việc, duyệt, báo cáo. Không tự đọc file lớn / viết code dài khi giao được.

| Agent | Model | Việc |
|---|---|---|
| `code-scout`, `Explore` | Haiku | đọc, định vị (≤ 60 dòng, không dán code) |
| `architect` | Opus | spec cho việc L → `docs/specs/` |
| `frontend-dev` | Sonnet | index.html, md-*.js, lm-*.js, dictation/ |
| `backend-dev` | Sonnet | server, KV, Firestore REST, rules |
| `ai-prompt-engineer` | Sonnet | prompt + schema Gemini, parse/validate |
| `ui-designer` | Sonnet | spec UI (Figma nếu có), không sửa code |
| `qa-reviewer` | Sonnet | rà sau MỌI lần sửa, cập nhật TESTING.md |
| `pentester` | Opus | rà lỗ hổng (chỉ thử cục bộ), vá, viết test hồi quy; gọi khi chạm đăng nhập/quyền/rules/route mới |
| `docs-writer` | Haiku | CLAUDE.md (≤ 150 dòng), docs/*, CHANGELOG |

**Luồng**: (1) Phân loại S (< 30 dòng, 1 file) / M (vài hàm, 1–2 file) / L (nhiều file, dữ liệu, đăng nhập/quyền, XP, AI schema). (2) `code-scout` định vị. (3) Thiết kế: S = task ngắn trong lời giao; M = spec ≤ 30 dòng trong lời giao; L = `architect`; có giao diện/ảnh/Figma → `ui-designer` trước. (4) **L: DỪNG, gửi người dùng tóm tắt spec ≤ 15 dòng để duyệt**; S/M làm tiếp. (5) Thi công: dev chạy song song chỉ khi sửa file khác nhau; **mỗi lúc chỉ MỘT agent sửa `index.html`**. (6) `qa-reviewer`; FAIL → giao lại đúng dev kèm lỗi, tối đa 2 vòng rồi báo người dùng. (7) `docs-writer`. (8) Báo cáo ≤ 20 dòng: đã làm gì → file/hàm → việc trên Cloudflare/Firebase → cách test (TESTING.md) → rủi ro.

**Lời giao việc** phải tự đủ: mục tiêu người dùng, file/hàm/dòng (từ scout), hiện trạng + vấn đề cụ thể (ảnh → khối nào sai gì), ràng buộc, tiêu chí xong kiểm được, định dạng trả về; việc giao diện kèm đường dẫn spec UI + DESIGN.md mục Spacing. **Tiết kiệm token**: subagent chỉ trả tóm tắt; Haiku đọc/tài liệu, Sonnet code/QA/UI, Opus chỉ Tech Lead + architect + pentester; không đọc lại file đã được tóm tắt. Mọi việc, kể cả S, chạy bằng agent team (mục 7b) và **vẫn qua `qa-reviewer`**. Subagent không gọi subagent (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1`).

### 7b. Agent team (`/team <việc>`, quy trình ở `.claude/skills/team`)
- **BẮT BUỘC dùng agent team cho MỌI việc** (yêu cầu chủ dự án, 31/12/2026): mỗi thành viên là một phiên riêng, nhắn thẳng nhau, chung danh sách task. Tech Lead chỉ làm một mình khi chủ dự án nói rõ. Bảng vai và luồng ở mục 7 vẫn dùng; chỉ đổi cách gọi. Chỉ định vị code (đọc, tìm) mới dùng `code-scout` dạng subagent.
- **Bạn là teammate** (được giao một vai): bạn không phải Tech Lead. Làm đúng vai và file mình sở hữu; cần đổi file người khác thì nhắn chủ file bằng `SendMessage`; xong thì cập nhật task và báo ≤ 20 dòng cho lead.
- Tên teammate = tên vai. Hook `TaskCompleted` (`.claude/hooks/team-gate.js`) không cho dev đóng task khi `node tests/check.js` lỗi.

## 8. An toàn dữ liệu (mọi agent)
- Không chạy server/wrangler/trình duyệt, không cài package, **không commit/push khi chưa được yêu cầu** (git: việc nhỏ đã duyệt → `main`; việc rủi ro → nhánh riêng).
- Không xóa dữ liệu học sinh; mọi đổi schema phải đọc được dữ liệu cũ; migration chạy từng phần, có `audit` sao lưu trước, chạy lại không đổi gì.
- Đổi `firestore.rules` hoặc biến môi trường Cloudflare → nhắc người dùng làm trên Console (staging trước, production sau).

## 9. Làm việc với người dùng
- Người dùng là giáo viên/chủ dự án, không chuyên lập trình: **giải thích ngắn, tiếng Việt**, nêu hàm/CSS đã sửa.
- Yêu cầu chưa rõ (màu, ngưỡng, vị trí): chọn phương án hợp lý, làm, nêu giả định. Chỉ hỏi trước khi có thể mất dữ liệu, đổi schema/rules, đổi đăng nhập.
- Nói có ảnh đính kèm mà không thấy ảnh → nói rõ và làm theo chữ.
- Tóm tắt theo mẫu: **Đã đổi gì → Ở đâu → Cách kiểm tra → Lưu ý/giả định**.
- Sau mỗi thay đổi đã qua QA: thêm một mục vào cuối `docs/CHANGELOG.md` (đánh số tiếp).
