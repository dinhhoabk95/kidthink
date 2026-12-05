# Task #322: MindKid 2.0, refactor và tái cấu trúc thành nền tảng phát triển toàn diện 2-6 tuổi

Kế hoạch gốc: `/Users/macbook/.claude/plans/sorted-sprouting-naur.md` (đã duyệt). Spec nằm ở `openspec/changes/*` (OpenSpec, `openspec init` đã chạy, schema `spec-driven`, tiếng Việt).

## Chiến lược

Refactor, không xóa sạch: tách `kernel` và `play-rules` từ `packages/game-engine`, gộp 38 template legacy thành 9 primitive (strangler), tái cấu trúc taxonomy
sang `domain → strand → skill → objective → lesson` bằng từ khóa tiếng Anh (không mã số), dựng bản đồ chín zone, thêm camera/giọng nói chạy trên thiết bị.

## Bộ change OpenSpec (phase `spec`)

| Change | Capability |
|---|---|
| `pedagogy-taxonomy` | pedagogy-principles, taxonomy-domains, learning-approaches, age-profiles, lesson-kinds, milestone-observation |
| `engine-kernel` | kernel-session, semantic-input, multi-player-session, sandbox-free-play, primitive-catalog |
| `child-safety-privacy` | child-safety-privacy, input-motion, input-voice-pronunciation |
| `product-map` | zone-catalog, progression, adult-surfaces, co-play |
| `commerce-entitlements` | feature-entitlements, addon-packs, educator-pack, healthy-play-limits |

## Thứ tự phase

`spec` → `kernel` → `taxonomy` → `input` → `primitives` → `slice` → `sensing` → `content` → `later`. Chi tiết ở kế hoạch gốc.

## Ràng buộc

- Một loại tài khoản, không role (BR-ACT-05); gate theo `hasEntitlement` (BR-ENT-01/02).
- Camera/micro xử lý tức thời trên thiết bị, không lưu hay gửi; sửa `child-data-compliance.md` trước khi viết mã camera.
- Không migration dữ liệu (chưa có người dùng thật).
- Quy ước spec: `openspec/` cho nền tảng mới; `docs/specs/` giữ cho phần không đổi (auth, billing, compliance) và gỡ dần spec game cũ khi template bị thay.
