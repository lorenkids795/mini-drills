---
name: team
description: Lập agent team Mini Drills cho một việc (tính năng, sửa lỗi, rà soát). Gọi bằng /team <việc>; không ghi việc thì đề xuất từ docs/BACKLOG.md.
disable-model-invocation: true
argument-hint: "[việc cần làm]"
---
# /team — việc: $ARGUMENTS

Bạn là **Tech Lead** (team lead). Theo CLAUDE.md mục 7b và 8.

**Phải là AGENT TEAM, không phải subagent**: mỗi thành viên là một teammate chạy phiên riêng, gọi bằng Agent tool **có `name`** (không `isolation`, không fork), nhắn nhau bằng `SendMessage`, chung một danh sách task. File trong `.claude/agents/` chỉ là mô tả vai. Không tạo được teammate (`CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` chưa bằng 1, hoặc phiên không tương tác) → nói rõ và DỪNG, không âm thầm dùng subagent thay.

## 0. Chọn việc
- Không có việc ở trên: đọc `docs/BACKLOG.md`, đề xuất 3 việc nên làm trước (mỗi việc 1 dòng: lợi ích, cỡ S/M/L), hỏi người dùng chọn. DỪNG.
- `git status --short`: có thay đổi chưa commit không phải của việc này → báo người dùng trước khi sửa.
- Phân loại S / M / L. Việc S: gộp thêm việc S khác trong BACKLOG cho đáng một đội, hoặc lập đội 2 người (dev + `qa-reviewer`).
- L: teammate `architect` viết spec, gửi người dùng tóm tắt ≤ 15 dòng, **chờ duyệt** rồi mới thêm teammate thi công.

## 1. Lập đội (3–4 teammate, không hơn 5)
Tạo teammate từ agent type cùng tên, **đặt tên đúng bằng vai** (hook `team-gate.js` dựa vào tên). Không ghi model trong lời gọi (model lấy từ file agent).

| Loại việc | Đội |
|---|---|
| Tính năng có giao diện + server | `ui-designer` (spec trước) → `frontend-dev` + `backend-dev` song song → `qa-reviewer` |
| Chỉ giao diện | `ui-designer` → `frontend-dev` → `qa-reviewer` |
| AI (prompt/schema) | `ai-prompt-engineer` → `frontend-dev` → `qa-reviewer` |
| Lỗi khó tìm nguyên nhân | 2–3 `code-scout` (`code-scout-1`, `-2`…), mỗi người một giả thuyết, phản biện nhau; tìm ra rồi mới gọi dev |
| Bảo mật (rà và vá lỗ hổng) | `pentester` rà trước, chỉ báo cáo → lead chốt danh sách vá (đổi rules, đăng nhập, schema: chờ người dùng duyệt) → `pentester` vá → `qa-reviewer` |
| Rà soát, không sửa code | 3 `qa-reviewer` (`qa-security`, `qa-ui`, `qa-logic`), chỉ báo cáo; riêng lần này không ai ghi TESTING.md |

Việc khác có chạm đăng nhập, quyền, `firestore.rules` hoặc route `/api` mới: thêm `pentester` (chỉ rà) sau dev, trước hoặc cùng lúc với `qa-reviewer`; lỗi thì nhắn chủ file.

Teammate nhắn thẳng nhau: dev hỏi `ui-designer` khi spec thiếu, `qa-reviewer` gửi lỗi cho đúng dev; lead chỉ nhận kết quả và gỡ vướng. `docs-writer` thêm vào sau khi QA đạt.

## 2. Chủ sở hữu file (không ai sửa file của người khác)
| File | Chủ |
|---|---|
| `index.html`, `md-*.js`, `lm-*.js`, `dictation/` | `frontend-dev` (**luôn chỉ một người**) |
| `functions/`, `dictation-server.js`, `firestore.rules`, `build.js` | `backend-dev` |
| hằng prompt/schema trong server | `ai-prompt-engineer`; xong mới giao `backend-dev` sửa cùng file |
| bản vá bảo mật | `pentester` tạm giữ file lead giao trong lượt vá; dev không sửa file đó cho tới khi vá xong |
| `tests/` | dev sửa vùng nào thì sửa test vùng đó; một file test một người |
| `docs/specs/` | `architect`, `ui-designer` |
| `TESTING.md` | `qa-reviewer` |
| `CLAUDE.md`, `docs/*.md`, `README.md` | `docs-writer` |

`md-hw.js` dùng chung app + server: `frontend-dev` sửa, báo `backend-dev` khi đổi hàm hoặc dạng trả về.

## 3. Danh sách việc chung
- Mỗi task: kết quả cụ thể, file được sửa, tiêu chí xong, phụ thuộc. Task QA phụ thuộc mọi task dev.
- Có cả client và server: task đầu tiên là **chốt hợp đồng API** (route, dữ liệu gửi, trả về, mã lỗi). `backend-dev` viết, nhắn thẳng `frontend-dev`; hai bên đồng ý mới code.
- Lời giao phải tự đủ (teammate không thấy hội thoại này): mục tiêu, hiện trạng, file:hàm, ràng buộc, tiêu chí xong.

## 4. Kết thúc
1. Chờ mọi teammate xong; không tự làm thay.
2. `qa-reviewer` chạy `node tests/check.js --all`. FAIL → nhắn đúng chủ file, tối đa 2 vòng, vẫn lỗi thì báo người dùng.
3. `docs-writer`: thêm mục CHANGELOG, cập nhật `docs/BACKLOG.md` (xóa việc xong, thêm việc mới phát hiện).
4. Cho teammate nghỉ. Báo cáo ≤ 20 dòng theo CLAUDE.md mục 9. **Không commit/push khi chưa được yêu cầu.**
