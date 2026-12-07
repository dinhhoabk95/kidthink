# Issue tracker: Local Markdown

Các issue làm việc, spec nháp và bản đồ wayfinding của repo này được lưu dưới dạng file Markdown trong `docs/tasks/scratch/` (đã nằm trong `.gitignore`).

## Quy ước

- Mỗi tính năng một thư mục riêng: `docs/tasks/scratch/<feature-slug>/`
- Spec làm việc: `docs/tasks/scratch/<feature-slug>/spec.md`
- Ticket triển khai: mỗi ticket một file riêng tại `docs/tasks/scratch/<feature-slug>/issues/<NN>-<slug>.md`, đánh số từ `01`, không gộp chung nhiều ticket vào một file
- Trạng thái triage ghi bằng dòng `Status:` ở gần đầu mỗi file issue (xem `docs/agents/triage-labels.md` để biết bộ nhãn chuẩn)
- Trao đổi và lịch sử bình luận nối thêm vào cuối file dưới heading `## Comments`

> **Lưu ý phân biệt với tài liệu chính thức của repo:**
> - Kế hoạch task dài hạn có số thứ tự vẫn đặt tại `docs/tasks/NN-<slug>-plan.md` và `docs/tasks/NN-<slug>-todo.md`.
> - Contract sản phẩm chính thức (schema, API, quyền, business rule `BR-*`, quyết định `D*`) vẫn đặt tại `docs/SPEC.md` và `docs/specs/`.

## Khi skill yêu cầu "publish to the issue tracker"

Tạo file mới trong `docs/tasks/scratch/<feature-slug>/` (tự tạo thư mục nếu chưa có).

## Khi skill yêu cầu "fetch the relevant ticket"

Đọc file tại đường dẫn được tham chiếu. Người dùng thường truyền trực tiếp đường dẫn hoặc số thứ tự issue.

## Thao tác Wayfinding

Dùng cho `/wayfinder`. **Map** là một file tổng hợp kèm mỗi **child ticket** là một file riêng.

- **Map**: `docs/tasks/scratch/<effort>/map.md` (gồm các phần Notes / Decisions-so-far / Fog).
- **Child ticket**: `docs/tasks/scratch/<effort>/issues/NN-<slug>.md`, đánh số từ `01`, nội dung câu hỏi nằm trong phần thân. Dòng `Type:` ghi loại ticket (`research`/`prototype`/`grilling`/`task`); dòng `Status:` ghi `claimed`/`resolved`.
- **Blocking**: dòng `Blocked by: NN, NN` gần đầu file. Một ticket được coi là hết block khi mọi file liệt kê trong đó đã có `Status: resolved`.
- **Frontier**: quét `docs/tasks/scratch/<effort>/issues/` tìm các file đang mở, hết block và chưa được nhận; ưu tiên file có số thứ tự nhỏ nhất.
- **Claim**: đặt `Status: claimed` và lưu file trước khi bắt đầu làm.
- **Resolve**: nối câu trả lời dưới heading `## Answer`, đặt `Status: resolved`, sau đó thêm một context pointer (tóm tắt ngắn + link) vào mục Decisions-so-far của `map.md`.
