## Context

Hiện có kid world (sticker-album, sticker-diorama, mascot-playroom, child-theme-map, parent-gate, daily-adventure-flow, healthy-play-limits) ở `docs/specs/04-play/`.
`BR-ACT-05` cấm cột `role`/`persona` trên `users`; năng lực suy ra từ entitlement.

## Goals / Non-Goals

**Goals:** bản đồ zone cho bé, tiến trình mở, bề mặt người lớn trong một loại tài khoản, chơi cùng.
**Non-Goals:** nội dung hoạt động, chơi từ xa, giá.

## Decisions

- **Zone là bề mặt, domain là sư phạm:** tách để đổi tên/tổ chức giao diện mà không đổi taxonomy.
- **Free-play mặc định, program là lớp kích hoạt:** trái với thiết kế lộ trình hiện tại; tái dùng bản đồ chủ đề tuần làm khung lộ trình.
- **Một loại tài khoản:** teacher-hub/creator xuất hiện theo entitlement (gate `hasEntitlement`), không role.
- **Tái dùng kid world:** sticker/mascot giữ làm phần thưởng sưu tập không tiền tệ; tọa độ chuẩn hóa `norm_x/norm_y/scale` giữ nguyên.
- **Sản phẩm của bé trên thiết bị** theo `child-safety-privacy`, thay cho lưu máy chủ.

## Risks / Trade-offs

- Bản đồ chín zone có thể quá nhiều cho bé 2 tuổi → hồ sơ `toddler` hiển thị bản rút gọn (ít zone) trong task thiết kế.
- Quản lý lớp (teacher-hub) kéo theo dữ liệu trẻ do trường quản lý, yêu cầu pháp lý khác → làm sau, chỉ chừa quota và giao hoạt động ở giai đoạn đầu.
- Hai hệ điều hướng song song trong lúc chuyển → cờ tính năng, thay dần.

## Open Questions

- Tên hiển thị tiếng Việt cuối cùng của chín zone và mascot dẫn đường từng zone.
- Hồ sơ `toddler` hiện bao nhiêu zone.

## Ghi nhận khi thực thi

Phần này ghi trung thực chỗ code khác hoặc đi xa hơn chữ trong spec; không thu hẹp spec.

**Vị trí code**
- Zone, tiến trình, bề mặt người lớn, cổng quét: `packages/taxonomy/src/product-map/` (thêm một dòng export vào `packages/taxonomy/src/index.ts`).
- Chơi cùng: `packages/game-engine/src/layout/co-play.ts` (cạnh `player-zones.ts`, thêm export vào `src/index.ts`).
- `packages/shared/package.json` thêm subpath `./age-profile-defaults`: luật `no-game-engine-to-shared-barrel` cấm game-engine import barrel `@mindkid/shared`, mà bảng mặc định theo hồ sơ tuổi chỉ có ở file này.
- `apps/web/server/utils/permissions-policy.ts`: thêm `zones` vào `NON_ACTIVITY_PLAY_SEGMENTS` (file của change child-safety-privacy). Bắt buộc: không thêm thì `/play/zones` bị coi là route hoạt động và nhận quyền camera/micro.
- Web: `app/utils/zone-map.ts`, `app/components/kid/zone-map.vue`, `app/pages/play/zones.vue`. Web import catalog zone qua subpath `@mindkid/taxonomy/zones` (thêm vào `exports` của `packages/taxonomy/package.json`), không qua barrel: đo bằng esbuild (minify, tree-shake, platform browser) thì `buildZoneMapView` qua barrel kéo ~147 KB (catalog Koguma), qua subpath ~3 KB. `zones.ts` cũng import `@mindkid/shared/age-bands` thay cho barrel `@mindkid/shared`. Chưa chạy `verify-cf-budget` trên bản build thật.

**Chỗ spec chưa nói, đã chọn tạm (cần người xác nhận)**
- `arts.pretend-drama` không thuộc zone nào trong spec `zone-catalog`; xếp vào `story-tree`. Strand `arts` ngoài danh sách bắt buộc rơi về `art-studio`. Test `zones.test.ts` kiểm 443 skill, 76 strand legacy (`legacy-map.json`) và skill khung đều thuộc một zone.
- `programCursor`: tuần chưa có lesson không tính là "đã xong"; chương trình rỗng (corpus hiện tại) thì con trỏ ở tuần đầu.
- Hợp đồng lesson chưa có trường zone: zone chính = zone của skill đầu trong `skill_keys`; lesson `players.max >= 2` còn xuất hiện ở `family-room`. Loại trải nghiệm `story`/`challenge` = lesson `activity` gắn tag cùng tên (hợp đồng lesson chỉ có ba kiểu `activity`/`studio`/`offscreen`).
- `toddler` hiện bốn zone: `playground`, `art-studio`, `music-hall`, `family-room` (đề xuất). Zone ẩn khỏi bản đồ rút gọn vẫn mở (`isZoneOpen` luôn đúng). Hồ sơ phục vụ của mỗi zone (`ZoneDefinition.profiles`) quyết định phạm vi cổng độ phủ: các zone chuyên nhận thức, ngôn ngữ, khám phá, cảm xúc, việc nhà không phục vụ `toddler`.
- Tên hiển thị tiếng Việt của chín zone là bản nháp; mascot dẫn đường từng zone chưa gán.
- Nhóm "động/tĩnh/sáng tạo" của bộ ba mỗi ngày suy ra từ domain, kênh, kiểu lesson và tag chủ đạo (`energyOf`), vì hợp đồng lesson chưa có trường.
- `entitlement_key` của lesson là slug kebab-case (`motion-play`), registry là snake_case (`motion_play`): `resolveEntitlementKey` đổi `-` thành `_`. Hai bên nên thống nhất một dạng.
- Chơi cùng gate bằng `family_multiplayer` (mọi chế độ nhiều người); thiếu thì bé vẫn chơi một mình, người lớn ngồi cạnh. Spec `co-play` không nói gate, đây là giả định.
- `library`/`parent-hub` mở cho mọi tài khoản; `teacher-hub` cần `classroom_tools`, `creator` cần `create_custom_activity`. Đọc kịch bản "Tài khoản thường: chỉ có parent-hub" là không có `teacher-hub`/`creator`.
- "Lọc không camera" của `library` = lesson không khai kênh `camera`.

**Căng thẳng với spec/quyết định hiện hành, chưa giải quyết**
- `docs/SPEC.md` D11: classroom/B2B không có spec triển khai; `adult-surfaces` có `teacher-hub`. Chưa làm lưu trữ nhóm/giao việc cho tới khi người quyết định.
- `BR-CPC-08`: hồ sơ tuổi suy tự động từ `birth_year`, không nhập; `adult-surfaces` cho phụ huynh đổi hồ sơ tuổi áp dụng. Cần quyết định và sửa `child-profile-crud.md` trước khi thêm cột ghi đè.
- Khóa theo thứ tự tuần ở `curriculum/progress.get.ts` mâu thuẫn "Chơi tự do là mặc định"; chưa gỡ (đổi hành vi API hiện có).
- Spec `docs/specs/<nhóm>/` cho zone/tiến trình/chơi cùng chưa viết: tasks.md không yêu cầu, và chưa cấp mã `BR-*`.

**Còn thiếu hẳn**
- `creator` mới chỉ có điều kiện hiện bề mặt; không có task cho trình dựng hoạt động.
- Corpus lesson thật rỗng (nội dung nằm ngoài phạm vi), nên cổng zone chạy ở dạng bậc thang.
- Vùng chơi nhiều người chỉ hỗ trợ hai bé (`MAX_PLAYERS = 2`); nhóm 3-4 bé chờ `engine-kernel`.

## Đo cổng

Chạy ngày 2026-12-01, Node 26.13.1, qua `rtk proxy`.

| Lệnh | Exit | Ghi chú |
| --- | --- | --- |
| `tsc --noEmit` (gốc) | 0 | |
| `vue-tsc` apps/web (app, server, shared, node) | 0 | |
| `pnpm lint:deps` | 0 | |
| `pnpm typecheck` (đo lại sau review) | 0 | |
| `biome check` trên file của change | 0 | sau review: lượt đầu đỏ ở `game-engine/src/index.ts` (organizeImports khối export co-play) và format hai test, đã sửa |
| `pnpm lint` (toàn cây) | 1 | chỉ 20 lỗi ở `apps/web/public/audio/audition/index.html` (đã biết, ngoài change) |
| vitest `packages/taxonomy` | 0 | 75 -> 140 test (sau review), không test cũ đổi trạng thái |
| vitest `packages/game-engine` | 0 | 5795 -> 5815 (sau review), không test cũ đổi trạng thái |
| vitest `packages/shared` | 1 | đỏ sẵn từ trước, 536 = 536, không đổi |
| vitest `apps/web` | 1 | đỏ sẵn từ trước; test cũ duy nhất đổi trạng thái là `permissions-policy` (do thêm trang `zones`), đã sửa bằng cách đăng ký `zones` |

`pnpm check` toàn cây chưa xanh chỉ vì lỗi biome ở `audio/audition`, nên task 5.1 chưa tick.


## Ghi chú triển khai & Review đợt J (2026-12-04)

- **3.2 Cổng bảo vệ bề mặt bé:** Tạo `apps/web/tests/gates/kid-surface-parent-gate.ts` + `kid-surface-parent-gate.test.ts` + ca âm `fixtures/parent-gate-bypass/leaked-settings-link.vue`; 0 đường dẫn trần tới route người lớn trên `pages/play/**` và `components/kid/**`.
- **3.3 Bộ lọc `library`:** Thêm `library-filter-bar.vue` gắn vào `/me/library.vue` (kèm `useFocusTrap` cho modal tạo bộ sưu tập).
- **4.1–4.3 Component Kid:** Thêm `turn-cue-banner.vue`, `co-play-celebration-modal.vue` (kèm `useFocusTrap`), `play-mode-selector.vue`, `co-play-adult-strip.vue`, `sandbox-idea-chip.vue`, `sandbox-usage-summary.vue`; toàn bộ đạt cổng `kid-surface-touch-floor` và `kid-surface-vietnamese-uppercase`.
