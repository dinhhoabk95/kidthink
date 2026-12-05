## Why

Engine hiện tại (`packages/game-engine`) gắn chặt một người chơi, một con trỏ, Canvas 2D và 38 template toán/tư duy. Nền tảng mới cần chạy nhiều người chơi trên một thiết bị,
nhận input từ chạm, giọng, camera, có chế độ chơi tự do và chạy headless để dùng lại ở native. Phần lõi (RNG, luật chơi, layout hình học, scaffolding) đã tốt và cần giữ.

## What Changes

- Tách `kernel` thuần TS (không DOM, không Canvas) từ engine cũ: phiên chơi, pipeline `toAction → validate → commit`, round runner, layout hình học, scaffolding, RNG tất định, bộ đệm sự kiện offline, đồng hồ và vòng đời được inject.
- Thay `Gesture` 6 verb bằng sự kiện input ngữ nghĩa có `playerId`, `source`, `confidence`.
- Thêm phiên nhiều người chơi trên một thiết bị (lượt, hợp tác, thi đua) và người chơi khách.
- Thêm cờ `sandbox` cho chơi tự do không điều kiện thắng.
- Gộp 38 template legacy thành 9 primitive (`place`, `select`, `grid-rule`, `sequence`, `timing`, `dial`, `pair`, `stroke`, `intro`), mỗi primitive nạp lười; template cũ chạy qua adapter cho đến khi được thay.
- Chuyển các luật chơi độc lập (`systems/*`, `mechanics/*`) sang `play-rules`.
- **BREAKING**: hợp đồng `GameSession`/`Gesture` đổi; `GameEngine` (core.ts) và `TemplateGameSession` được viết lại; event catalog của `@mindkid/play` đổi sang khóa theo primitive.

## Capabilities

### New Capabilities
- `kernel-session`: vòng đời phiên chơi headless, tất định, đồng hồ/lifecycle inject được.
- `semantic-input`: sự kiện input đa nguồn, đa người chơi, engine cưỡng chế verb khai báo.
- `multi-player-session`: nhiều người chơi trên một thiết bị, lượt/hợp tác/thi đua, khách.
- `sandbox-free-play`: chế độ không điều kiện thắng.
- `primitive-catalog`: chín primitive và hợp đồng tương thích với template legacy.

### Modified Capabilities
<!-- Spec engine hiện có nằm ở docs/specs/01-platform (game-engine-runtime, engine-input-contract...). Chúng sẽ được gỡ/thay khi template tương ứng bị thay, theo tasks. -->

## Impact

- Code: `packages/game-engine` (tách ra `kernel`, `play-rules`, `primitives`), `packages/play`, `packages/ui` (gỡ import ngược `game-engine/tokens`), `apps/web` (composable `use-play-gesture`, play pages), `.dependency-cruiser.cjs`.
- Spec cũ chịu ảnh hưởng: `docs/specs/01-platform/{game-engine-runtime,engine-input-contract,engine-render-contract,game-layout-engine,play-stage-zones,deterministic-randomness}.md`.
- SPEC.md §0: quyết định D2 ("Template + Instance") được thay bằng "Activity + Primitive + Variant" (ghi ở design).

## Out of scope

- Camera, giọng nói (change `child-safety-privacy`).
- Nội dung và taxonomy (change `pedagogy-taxonomy`).
- Renderer native; chơi từ xa thời gian thực.
