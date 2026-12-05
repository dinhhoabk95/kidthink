## Why

Camera và micro là kênh tương tác cốt lõi của nền tảng mới (vận động, cử chỉ, luyện phát âm) nhưng spec tuân thủ hiện tại cấm lưu ảnh, sinh trắc (khuôn mặt, giọng nói) và nội dung tự do của trẻ,
và `Permissions-Policy` đang chặn camera/micro. Cần một hợp đồng an toàn rõ ràng cho phép xử lý tức thời trên thiết bị nhưng vẫn giữ nguyên tắc không thu thập dữ liệu sinh trắc của trẻ.

## What Changes

- Thêm hợp đồng `child-safety-privacy`: cảm biến chỉ xử lý tức thời trên thiết bị; không upload, không lưu khung hình/âm thanh/landmark; sản phẩm sáng tạo của bé (tranh, bản thu) chỉ nằm trên thiết bị; phụ huynh bật rõ ràng.
- Thêm `input-motion`: nhận dạng tư thế và cử chỉ tay chạy trên thiết bị, ánh xạ sang verb `pose`, `gesture`, `step`, luôn có phương án không camera.
- Thêm `input-voice-pronunciation`: luyện nghe-nói theo kịch bản cố định; v1 phụ huynh xác nhận kết quả, chưa chấm điểm tự động; không trò chuyện AI tự do.
- Nới `Permissions-Policy` theo từng route cần camera/micro (không nới toàn site).
- **BREAKING**: sửa `docs/specs/00-foundation/child-data-compliance.md` (BR-CDC-04 và danh mục cấm) và ghi chú `audio-controller` "Zero microphone / recording".

## Capabilities

### New Capabilities
- `child-safety-privacy`: quy tắc xử lý cảm biến, lưu trữ trên thiết bị, đồng ý của phụ huynh, kiểm soát quyền.
- `input-motion`: input vận động bằng camera trên thiết bị.
- `input-voice-pronunciation`: luyện phát âm và dạy đọc theo kịch bản.

### Modified Capabilities
<!-- Luật hiện có nằm ở docs/specs/00-foundation/child-data-compliance.md; sửa bằng task trong change này, chưa chuyển sang openspec/specs. -->

## Impact

- Spec: `docs/specs/00-foundation/child-data-compliance.md` (BR-CDC-04, dòng ~119-123), `docs/specs/04-play/healthy-play-limits.md`.
- Code: `apps/web/server/middleware/00-security-headers.ts` và `nuxt.config.ts` (Permissions-Policy), `packages/game-engine/src/systems/audio-controller.ts`, gate mới cấm upload.
- Pháp lý: Nghị định 356/2025/NĐ-CP (thay Nghị định 13/2023), COPPA sửa đổi 2025; cần đọc toàn văn trước khi khóa spec.

## Out of scope

- Chấm điểm phát âm tự động; nhận dạng giọng tiếng Việt cho trẻ nhỏ (nghiên cứu sau).
- AI trò chuyện tự do với trẻ.
- Chơi từ xa qua video.
- Nhận diện cảm xúc bằng nét mặt (dữ liệu sinh trắc, không làm).
