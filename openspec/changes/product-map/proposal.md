## Why

Bề mặt hiện tại là danh sách game theo năng lực tư duy. Nền tảng toàn diện cần bản đồ sản phẩm rõ: bé đi vào các khu vực (zone) có chủ đề, mỗi khu có xưởng tự do và hoạt động có hướng dẫn;
phụ huynh và giáo viên có bề mặt riêng; tiến trình mở theo mặc định và chỉ lộ trình có chương trình mới cần nâng cấp.

## What Changes

- Thêm chín zone cho bé: `playground`, `puzzle-park`, `story-tree`, `art-studio`, `music-hall`, `discovery-lab`, `feelings-cove`, `home-helpers`, `family-room`, mỗi zone gắn domain phục vụ, một studio và các loại trải nghiệm.
- Thêm các loại trải nghiệm `studio`, `activity`, `offscreen`, `story`, `challenge` và chế độ chơi `solo`, `co-play`, `sibling`, `group`.
- Thêm tiến trình: `free-play` (mặc định), `daily-trio`, `program` (lộ trình), `milestone`, `portfolio`.
- Thêm bề mặt người lớn trong cùng một tài khoản: `parent-hub`, `teacher-hub`, `library`, `creator`, bật theo tính năng, không phân role.
- Tái dùng kid world có sẵn (sticker, mascot Gấu Con, bản đồ chủ đề tuần) làm phần thưởng sưu tập, không tiền tệ.
- **BREAKING**: điều hướng chính của bé đổi từ danh sách game/lộ trình sang bản đồ zone.

## Capabilities

### New Capabilities
- `zone-catalog`: chín zone, domain phục vụ, studio và loại trải nghiệm của từng zone.
- `progression`: free-play mặc định, bộ ba mỗi ngày, lộ trình, mốc, tủ kỷ niệm, phần thưởng sưu tập.
- `adult-surfaces`: parent-hub, teacher-hub, library, creator trong một loại tài khoản.
- `co-play`: chơi cùng bố mẹ, anh chị, nhóm trên một thiết bị.

### Modified Capabilities
<!-- Spec kid world hiện có ở docs/specs/04-play (sticker-album, sticker-diorama, mascot-playroom, child-theme-map, parent-gate, daily-adventure-flow); sửa bằng task. -->

## Impact

- Code: `apps/web` (`app/pages/play/*`, `app/components/kid/*`), API play/curricula/me, `packages/ui`.
- Spec: `docs/specs/04-play/*`, `docs/specs/03-account/*`.
- Dữ liệu: khóa entitlement mới (xem change `commerce-entitlements`).

## Out of scope

- Nội dung chi tiết từng hoạt động.
- Chơi từ xa thời gian thực.
- Giá bán.
