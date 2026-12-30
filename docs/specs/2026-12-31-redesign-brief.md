# Brief: thiết kế lại toàn bộ giao diện theo 9 bộ nguyên tắc UI/UX

Yêu cầu chủ dự án (31/12/2026): áp dụng 9 bộ nguyên tắc dưới đây để refactor giao diện TOÀN BỘ website. Giai đoạn 1 chỉ rà và lập kế hoạch, chưa sửa code.

## 9 lăng kính (diễn đạt lại, không trích sách)
| Nhóm | Lăng kính | Câu hỏi khi rà |
|---|---|---|
| Thị giác | 1. Refactoring UI | Thứ bậc rõ bằng cỡ/đậm/màu chưa? Khoảng cách theo thang, nhóm gần nhau hơn khác nhóm? Bớt viền, bớt nền lồng nhau? Màu có hệ thống? |
| | 2. Web typography | Thang chữ ít bậc, độ dài dòng 45–75 ký tự cho văn bản đọc, line-height hợp cỡ, số thẳng cột? |
| Dễ dùng | 3. Không bắt suy nghĩ (Krug) | Nhìn 3 giây biết đang ở đâu, làm gì tiếp? Chữ thừa? Nhãn mơ hồ? |
| | 4. Design of Everyday Things | Thứ bấm được trông bấm được? Phản hồi ngay, ngăn lỗi, quay lại được, tên khớp cách nghĩ người dùng? |
| | 5. Human Interface Guidelines | Nội dung trước khung; vùng chạm ≥ 44px, tầm ngón cái, safe area, thành phần nhất quán? |
| Nổi bật | 6. Microinteractions | Có tín hiệu bắt đầu, luật, phản hồi, trạng thái? Có chuyển động thừa? |
| | 7. Top design | Có một nét riêng đáng nhớ, bố cục có chủ ý, không giống mẫu AI chung chung? Không đánh đổi tốc độ và độ dễ đọc |
| Cải thiện | 8. Lean UX | Vấn đề nào ảnh hưởng nhiều người nhất? Giả thuyết + cách biết đã tốt hơn; làm lát nhỏ trước |
| | 9. Design review khắt khe | Bỏ được gì? Mỗi màn có đúng một việc chính? Chi tiết nào cẩu thả? |

## Ràng buộc
- Không đổi stack, dữ liệu, rules, route, chấm điểm, XP, quyền, đăng nhập. Không bỏ chức năng: muốn ẩn/gộp thì ghi vào "Cần chủ dự án quyết".
- Giữ: Be Vietnam Pro + IBM Plex Mono, họ màu `--sk-*`, sáng/tối, 390px và ≥ 1280px, tương phản ≥ 4.5:1, reduced motion.
- Giữ những gì chủ dự án vừa yêu cầu: 10 hiệu ứng, mọi hộp xác nhận là nút giữ (`2026-12-31-transitions.md`). Lúc làm bài nội dung đứng yên.
- Refactor = dùng lại và gộp component/token, giảm CSS riêng lẻ; không viết lại `index.html` từ đầu.

## Dạng phát hiện (mỗi mục một dòng)
`ID | màn / vai trò | hàm hoặc selector (dòng) | vấn đề người dùng gặp | lăng kính | đề xuất cụ thể (giá trị/token) | tác động 1–5 | công S/M/L | rủi ro`
