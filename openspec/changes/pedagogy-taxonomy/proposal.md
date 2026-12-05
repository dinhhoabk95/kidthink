## Why

MindKid hiện chỉ có taxonomy "năng lực tư duy" (C1-C6) và 38 game tư duy trên màn hình. Mục tiêu mới là nền tảng phát triển toàn diện cho trẻ 2-6 tuổi:
thể chất, nhận thức, toán, ngôn ngữ, nghệ thuật, khám phá, cảm xúc-xã hội, kỹ năng sống. Cần một khung sư phạm và cấu trúc kiến thức mới làm nền
cho mọi change sau (engine, zone, nội dung, gói). Làm trước vì mọi thứ khác (thẻ kỹ năng, đề xuất theo tuổi, báo cáo phụ huynh) đều tham chiếu khung này.

## What Changes

- Thêm khung nguyên tắc sư phạm bắt buộc cho mọi hoạt động (playful learning, child-led, đánh giá bằng quan sát, cân bằng động-tĩnh, bản sắc Việt, inclusive).
- Thêm taxonomy 5 cấp `domain → strand → skill → objective → lesson`, khóa là slug tiếng Anh phân cấp bằng dấu chấm, **không đánh mã số**.
  8 domain: `physical`, `cognition`, `mathematics`, `language`, `arts`, `discovery`, `social-emotional`, `life-skills`.
- Thêm trục chéo `learning-approaches` (tag) và trục tuổi `age-profile` (`toddler`, `young-preschool`, `middle-preschool`, `pre-k`), chỉ là đề xuất, không khóa.
- Thêm 3 kiểu lesson: `activity`, `studio`, `offscreen`.
- Thêm cơ chế quan sát mốc (`milestone`) mô tả, không chấm điểm bé.
- Bảng ánh xạ truy vết `legacy`: C1-C6 và Koguma-100 sang domain/strand mới.
- **BREAKING**: tuổi hợp lệ của hồ sơ bé đổi từ 3-6 sang 2-6; mã competency C1-C6 bị thay bằng slug domain (không cần migration dữ liệu vì chưa có người dùng thật). Trạng thái: phần đổi tuổi đã áp dụng; phần thay mã mới ở bước cộng thêm `taxonomy_key`, chưa thay hẳn (task 4.2, `design.md` mục "Ghi chú review").

## Capabilities

### New Capabilities
- `pedagogy-principles`: nguyên tắc sư phạm bắt buộc cho mọi hoạt động.
- `taxonomy-domains`: cây domain → strand → skill → objective → lesson, quy tắc khóa slug, độ phủ, ánh xạ legacy.
- `learning-approaches`: trục chéo gắn nhiều tag cho skill/lesson.
- `age-profiles`: bốn hồ sơ tuổi, cách suy ra từ năm sinh, mặc định theo hồ sơ, tính chất gợi ý không khóa.
- `lesson-kinds`: hợp đồng ba kiểu lesson `activity`, `studio`, `offscreen`.
- `milestone-observation`: quan sát mốc phát triển dạng mô tả cho phụ huynh/giáo viên.

### Modified Capabilities
<!-- Spec hiện có nằm ở docs/specs (chưa chuyển sang openspec/specs). Các luật liên quan được dẫn chiếu trong design.md, chưa sửa ở change này. -->

## Impact

- Code: `packages/taxonomy`, `packages/shared` (`AGE_BANDS`, `touch-floors`, `taxonomy-types`), `packages/db` (`child_profiles`, bảng `skills`, `strands`, `competencies`, `learning_objectives`), `packages/content`, `packages/content-build` (gate `age-band-fit`, `skill-quota`, `thinking-coverage`).
- Spec hiện có chịu ảnh hưởng: `docs/specs/05-content/skill-age-progression.md`, `preschool-age-bands.md`, `docs/specs/03-account/child-profile-crud.md` (BR-CPC-08 suy age band từ `birth_year`).
- Không đổi runtime chơi trong change này; engine được xử lý ở change `engine-kernel`.

## Out of scope

- Bất kỳ thay đổi engine, UI, camera, giọng nói (các change riêng).
- Viết nội dung bài học chi tiết cho domain mới (chỉ định nghĩa khung và độ phủ tối thiểu).
- Định giá và gói bán (change `commerce-entitlements`).
