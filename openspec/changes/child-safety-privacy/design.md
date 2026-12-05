## Context

Spec hiện có cấm ảnh, sinh trắc (khuôn mặt, giọng nói) và nội dung tự do của trẻ (`child-data-compliance.md` ~dòng 119-123, BR-CDC-04); `audio-controller.ts` ghi "Zero microphone / recording"; `Permissions-Policy` chặn camera/micro ở `00-security-headers.ts` và `nuxt.config.ts`.
Nghị định 13/2023 đã được thay bằng Nghị định 356/2025 (hiệu lực 1/1/2026); COPPA sửa đổi 2025 mở rộng "thông tin cá nhân" sang sinh trắc học. Chưa có nghiên cứu công bố về độ chính xác pose/giọng cho trẻ mầm non.

## Goals / Non-Goals

**Goals:** cho phép camera/micro nhưng giữ cam kết "không thu thập, không gửi, không lưu".
**Non-Goals:** chấm phát âm tự động, AI trò chuyện, nhận diện cảm xúc, chơi từ xa.

## Decisions

- **Xử lý tức thời trên thiết bị** thay vì gửi lên máy chủ: giảm rủi ro pháp lý và độ trễ. Loại bỏ phương án dịch vụ đám mây vì dữ liệu sinh trắc của trẻ.
- **MediaPipe Tasks Vision** (Pose + Hand) chạy trong web worker, mô hình/WASM tự host. Phương án thay thế cần đo nếu độ chính xác với trẻ nhỏ thấp.
- **Offscreen là mặc định dự phòng:** mọi hoạt động có camera đều chạy được không camera; cử chỉ thô thay cho đo khớp.
- **Cổng chống upload** bằng quét nguồn + ca âm bằng fixture ở `tests/**/fixtures/` (CLAUDE.md "Cổng mới").
- **Sửa spec tuân thủ trước khi viết mã** để luật và cổng không trôi.

## Risks / Trade-offs

- Quy định dữ liệu sinh trắc có thể thay đổi: đọc toàn văn Nghị định 356/2025 và COPPA ở task đầu, nhờ tư vấn pháp lý trước khi phát hành camera.
- Mô hình pose được huấn luyện chủ yếu trên người lớn: đo trên thiết bị thật, giữ cử chỉ thô, có offscreen.
- Nhận dạng giọng trẻ tiếng Việt kém tin cậy (thanh điệu): v1 người lớn xác nhận.
- Nới `Permissions-Policy` có thể mở rộng bề mặt tấn công: chỉ route cần, kiểm thử header.

## Trạng thái duyệt

- **Chờ duyệt pháp lý:** `BR-CDC-16` và phần sửa `BR-CDC-04` trong `docs/specs/00-foundation/child-data-compliance.md` đã viết nhưng chưa có tư vấn pháp lý; không phát hành camera/micro trước khi duyệt. Tóm tắt nghiên cứu: `docs/legal/child-sensing-data-summary.md`.
- Cổng chống upload đã dựng ở `apps/web/tests/gates/sensor-upload.ts` (quét file có cả nguồn cảm biến lẫn đường mạng).

## Quyết định khi triển khai (2026-12)

- **`Permissions-Policy` một nguồn:** `apps/web/server/utils/permissions-policy.ts` sinh cả header của middleware (API) lẫn `routeRules` cho trang (vì `nuxt-security` ghi đè header middleware trên response trang). Route hoạt động = `/play/<code>` một đoạn, trừ các trang tĩnh `map`, `stickers`, `preview-sandbox`, `toybox`, `competency`; test đối chiếu danh sách này với thư mục `pages/play`. Trang xem trước (`preview-sandbox`) luôn chặn.
- **Đồng ý theo thiết bị:** trạng thái bật camera/micro nằm ở `localStorage` của thiết bị (khoá `mindkid.sensor-consent.v1`), mặc định tắt, dữ liệu hỏng coi là tắt. Không lưu ở máy chủ vì quyền trình duyệt cũng theo thiết bị; hệ quả: phụ huynh phải bật lại ở mỗi thiết bị. Tắt không cần cổng phụ huynh (an toàn hơn), bật phải qua cổng (`clientOnly`).
- **Xin quyền trình duyệt sau đồng ý:** `probeSensorPermission` chỉ gọi `getUserMedia` khi phụ huynh đã bật, rồi dừng track ngay. Trình duyệt từ chối thì giữ đồng ý nhưng kênh rơi về `offscreen`, không báo lỗi cho bé.
- **Tủ kỷ niệm:** IndexedDB qua giao diện hẹp `Idb*Like`, logic tách bằng `KeepsakeDriver`; không có `fake-indexeddb` nên test dùng bản giả tự viết trong `tests/unit/fixtures/`.
- **Cử chỉ thô:** hàm thuần, toạ độ chia cho độ dài thân; dung sai theo `AgeProfile` (toddler rộng nhất). Landmark chỉ ở bộ đệm bộ nhớ trong cửa sổ ngắn để nhận cử chỉ có chuyển động, `stop()` xoá sạch; sự kiện ra ngoài chỉ có `verb`, `name`, `confidence`.
- **Phát hiện lượt nói:** chỉ RMS trên một đệm dùng lại, không `MediaRecorder`; người lớn luôn xác nhận, không có trường điểm trong trạng thái.

## Chưa làm được trong repo

- 4.1 cần thiết bị tham chiếu và trẻ 2-6 tuổi; mọi ngưỡng cử chỉ hiện là giá trị khởi điểm chưa đo.
- 4.3 thiếu worker MediaPipe, mô hình/WASM tự host và bước kiểm tay bằng chrome-devtools.
- Pháp lý: `BR-CDC-16` vẫn chờ duyệt; chưa phát hành camera/micro cho người dùng.
- `Permissions-Policy` áp theo tài liệu đã tải, không theo route SPA: điều hướng client giữa route bị chặn và `/play/<code>` không đổi khả năng camera/micro (cả hai chiều), và trang `/me/settings/device` bị chặn nên bước xin quyền sau đồng ý luôn bị trình duyệt từ chối. Cần chọn: tải lại toàn trang khi đổi phạm vi chính sách, hay nới phạm vi.

## Open Questions

- Cần đồng ý bổ sung của cả trẻ khi trẻ từ 7 tuổi không áp dụng (dải 2-6); xác nhận lại với tư vấn pháp lý.
- Thiết bị tham chiếu để đo độ trễ và độ chính xác.
- Có cho bản thu của bé đồng bộ giữa các thiết bị của cùng gia đình hay không (hiện: không).


## Ghi chú triển khai & Review đợt J (2026-12-04)

- **3.1 Cổng phụ huynh cho cảm biến:** `ParentGateModal` hỗ trợ `requireFresh?: boolean` (mặc định `false`), `sensor-consent-card.vue` bật `:require-fresh="true"` để không đi tắt trust 5 phút khi bật camera/micro; kiểm `Number.isFinite` cho đáp án số để tránh gửi chuỗi rỗng thành `0`.
- **4.3 Cầu nối cảm biến:** Thêm `motionEventToInputEvent` (`packages/game-engine/src/input/motion-to-input.ts`) và `apps/web/app/utils/motion-worker-client.ts` (đăng ký `registerActive`, rơi về `offscreen` khi từ chối/lỗi worker, tự đóng stream mở muộn, đạt cổng `sensor-upload.test.ts`).
