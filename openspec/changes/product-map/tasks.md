## 1. Zone và điều hướng

- [x] 1.1 Định nghĩa dữ liệu zone (khóa, domain phục vụ, studio, tên tiếng Việt) trong code-owned catalog; kiểm tra: cổng kiểm mỗi zone có studio và hoạt động, ca âm bằng fixture
  - Làm: `packages/taxonomy/src/product-map/zones.ts` (chín zone, ánh xạ strand/skill/lesson sang zone, zone chính, `checkZoneCatalog`, `checkZoneCoverage`); cổng `packages/taxonomy/tests/gates/zone-coverage.test.ts` (quét `packages/content/src/lessons`, ca âm `fixtures/zone-coverage/music-hall-no-studio.json`).
  - Lệch/ghi nhận: corpus lesson thật đang RỖNG nên mọi zone đều thiếu studio và activity; cổng ghim danh sách đó thành bậc thang (đỏ khi một ô được lấp mà danh sách chưa cập nhật), không thu hẹp luật. Xem `design.md` mục "Ghi nhận khi thực thi".
- [ ] 1.2 Bản đồ zone trên `apps/web` với hồ sơ `toddler` rút gọn; kiểm tra: test render và vùng chạm theo hồ sơ tuổi, chạy tay bằng chrome-devtools
  - Đã có: `app/utils/zone-map.ts`, `app/components/kid/zone-map.vue`, trang `app/pages/play/zones.vue`, test `tests/component/kid-zone-map.test.ts` (render, toddler rút gọn, vùng chạm theo hồ sơ). Web import catalog qua subpath `@mindkid/taxonomy/zones` (~3 KB thay vì ~147 KB qua barrel, xem `design.md`).
  - CHƯA tick vì: (1) số zone của `toddler` (đang đề xuất 4) và tên tiếng Việt cuối là quyết định sản phẩm (Open Questions); (2) chưa chạy tay bằng chrome-devtools (cần dev server + đăng nhập + hồ sơ bé); (3) chạm vào zone mới chuyển tới `/play?zone=<khóa>`, chưa có trang zone; bản đồ chưa thay điều hướng chính (BREAKING chờ cờ tính năng).

## 2. Tiến trình

- [ ] 2.1 Free-play mặc định, bỏ khóa theo lộ trình trong điều hướng; kiểm tra: test chọn hoạt động ngoài lộ trình mở được
  - Đã có: `resolveLessonAccess` (`progression.ts`) không nhận lộ trình, thiếu entitlement thì có phương án thay thế; test `tests/product-map/progression.test.ts`.
  - CHƯA tick vì: điều hướng hiện hành vẫn khóa theo thứ tự tuần ở `apps/web/server/api/users/children/[uuid]/curriculum/progress.get.ts` (`isWeekUnlocked = w === 1 || previousWeekCompleted`). Gỡ khóa này đổi hành vi API hiện có và test cũ, cần quyết định/spec riêng (sửa `docs/specs/04-play/curriculum-player.md`).
- [ ] 2.2 Bộ ba mỗi ngày (động, tĩnh, sáng tạo) theo hồ sơ tuổi và tag; kiểm tra: test đa dạng gợi ý theo tag
  - Đã có: `pickDailyTrio`, `energyOf`, `blockedApproach`, `dailyTrioProgress` + test đa dạng tag, xác định theo ngày/bé, không phạt.
  - CHƯA tick vì: chưa nối API/UI (không có endpoint trả bộ ba cho bé), corpus lesson rỗng nên chưa có gì để gợi ý, và cách phân nhóm động/tĩnh/sáng tạo đang là quy tắc suy ra (hợp đồng lesson chưa có trường) cần product owner xác nhận.
- [ ] 2.3 Gắn bản đồ chủ đề tuần làm khung `program`, kích hoạt theo entitlement; kiểm tra: test chưa kích hoạt chỉ hiện bản xem trước
  - Đã có: `buildThemeProgram` (khung từ `MOET_PRESCHOOL_THEMES`), `resolveProgramState` (preview khi thiếu `program_access`), `programCursor` (bỏ qua/quay lại/chơi ngoài) + test.
  - CHƯA tick vì: chưa nối vào trang chương trình/`/play/map` và API; lesson của từng chủ đề chưa có (`lesson_keys` rỗng cho tới khi có corpus).
- [x] 2.4 Giữ sticker/mascot làm phần thưởng không tiền tệ; kiểm tra: test không có số dư/giá
  - Làm: cổng `packages/taxonomy/tests/gates/product-map-source-gates.test.ts` (quét nguồn thật `mascot-gear.ts`, `kid-world.ts`, `progression.ts`, schema `child_stickers`/kid-world; ca âm bằng `fixtures/reward-gate/*.txt`); `rewardForCompletion` chỉ trả `{kind, theme_code}`. Sticker/mascot hiện hành giữ nguyên (mở khóa bằng huy hiệu, không điểm).

## 3. Bề mặt người lớn

- [ ] 3.1 `parent-hub` (hồ sơ tuổi áp dụng, hẹn giờ, đồng ý cảm biến, báo cáo mô tả); kiểm tra: test đổi hồ sơ tuổi không khóa nội dung
  - Đã có: `PARENT_HUB_SECTIONS`, `ageProfileSettings` (`content_locked: false`) + test đổi hồ sơ tuổi không khóa nội dung.
  - CHƯA tick vì: (1) chưa có trang `parent-hub` gom các phần đã có (hẹn giờ ở `healthy-play-limits`, đồng ý cảm biến, báo cáo); (2) "phụ huynh đổi hồ sơ tuổi áp dụng" cần lưu ghi đè, mà `BR-CPC-08` ghi hồ sơ tuổi suy tự động từ `birth_year`, không nhập: cần quyết định sản phẩm và sửa `child-profile-crud.md` trước khi thêm cột.
- [x] 3.2 Cổng phụ huynh cho chức năng người lớn; kiểm tra: test chạm nhầm bị chặn
  - Đã có: `ADULT_FUNCTIONS`, `evaluateParentGatePress`, `guardAdultFunction`, test khớp hằng số giữ 800ms (`parent-gate-hold-sync.test.ts`), và **Đợt J** bổ sung cổng quét nguồn `apps/web/tests/gates/kid-surface-parent-gate.ts` + `kid-surface-parent-gate.test.ts` (kèm ca âm `fixtures/parent-gate-bypass/leaked-settings-link.vue`), xác nhận 0 đường dẫn trần tới route người lớn trên `pages/play/**` và `components/kid/**`.
- [ ] 3.3 `library` có bộ lọc domain/tuổi/kênh; kiểm tra: test lọc không camera
  - Đã có: `filterLibrary` (`adult-surfaces.ts`) + test lọc không camera; **Đợt J** thêm `library-filter-bar.vue` (8 domain, 4 hồ sơ tuổi, nút gạt "Không cần camera") gắn vào `/me/library.vue` + test `library-filter-bar.test.ts`.
  - CHƯA tick vì: corpus lesson thật còn rỗng; tham số lọc hiện gửi lên `/api/users/library` (chờ corpus lesson và endpoint lọc đầy đủ).
- [ ] 3.4 `teacher-hub` mức đầu (nhiều bé theo quota, giao hoạt động, màn hình lớn) hiện theo entitlement; kiểm tra: test không có cột role, `teacher-hub` chỉ hiện khi có entitlement
  - Đã có: `visibleAdultSurfaces(has)` (teacher-hub chỉ khi `classroom_tools`, creator chỉ khi `create_custom_activity`), `canAddChildToGroup`, `assignedLessonKeysForChild`; cổng không-role (quét `adult-surfaces.ts` và bảng `users`, ca âm bằng `fixtures/role-gate/*.txt`); test.
  - CHƯA tick vì: không có lưu trữ nhóm/giao việc (schema, API), không có màn hình lớn, không có UI; và `docs/SPEC.md` D11 ghi classroom/B2B không có spec triển khai, `design.md` ghi quản lý lớp kéo theo dữ liệu trẻ do trường quản lý (pháp lý khác): cần người quyết định trước khi làm phần lưu trữ.

## 4. Chơi cùng

- [ ] 4.1 Chế độ chơi cùng bố mẹ, anh chị khác tuổi với hồ sơ riêng từng người; kiểm tra: test độ khó theo hồ sơ từng người, vùng chạm theo hồ sơ nhỏ nhất
  - Đã có: `packages/game-engine/src/layout/co-play.ts` + `tests/layout/co-play.test.ts`; **Đợt J** thêm `co-play-celebration-modal.vue` (kèm `useFocusTrap`).
  - CHƯA tick vì: chưa nối vào trang chơi `/play/[code].vue`.
- [ ] 4.2 Gợi ý đối thoại cho người lớn, không lộ đáp án trên màn hình bé; kiểm tra: test vùng người lớn tách khỏi vùng bé
  - Đã có: `buildCoPlayScreens`, `leakedAnswers` + test; **Đợt J** thêm `co-play-adult-strip.vue` + test.
  - CHƯA tick vì: chưa nối vào màn chơi `/play/[code].vue` và activity chưa có trường `dialogic_prompts`.

## 5. Tích hợp

- [ ] 5.1 `rtk proxy pnpm check` và vitest workspace đã đụng xanh; kiểm tra: exit code 0
  - Xem `design.md` mục "Đo cổng". Chưa tick vì `pnpm check` (`pnpm lint`) còn đỏ do lỗi biome ở `apps/web/public/audio/audition/index.html` (ngoài change); typecheck, lint:deps và vitest các workspace đụng tới không có test cũ nào đổi trạng thái (sau khi đăng ký `zones` trong `permissions-policy.ts`).
