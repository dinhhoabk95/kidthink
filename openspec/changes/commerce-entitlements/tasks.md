## 1. Registry và gate

- [x] 1.1 Thêm khóa entitlement mới vào seed `entitlement_keys`; kiểm tra: test registry có đủ khóa, gate báo lỗi khóa không đăng ký
- [ ] 1.2 Gate tính năng bằng `hasEntitlement` cho camera, luyện đọc, nhiều người chơi, báo cáo, lộ trình; kiểm tra: test thiếu entitlement chạy phương án thay thế, không khóa cứng
  - Làm: `packages/shared/src/feature-gates.ts` (`FEATURE_GATES`, `resolveFeatureAccess`, luôn `hard_lock: false`); **Đợt J** đã thống nhất `resolveLessonAccess` và `resolveProgramState` trong `packages/taxonomy/src/product-map/progression.ts` uỷ quyền về `FEATURE_GATES` / `resolveFeatureAccess` làm nguồn sự thật duy nhất (xanh 144/144 test taxonomy).
  - Giữ `[ ]`: chưa nối `resolveFeatureAccess` vào `apps/web` và cần người quyết thời điểm/gói cấp khóa (`BR-ENT-04`).
- [ ] 1.3 Rà khóa cũ gắn game/tầng tư duy và gỡ khi gỡ template; kiểm tra: không khóa mồ côi
  - Báo cáo rà (không gỡ): các khóa gắn game/tầng (`play_free_games`, `play_login_games`, `play_standard_games`, `play_premium_games`, `access_premium_curriculum`) còn được mã nguồn ngoài catalog đọc (`access-ladder.ts`, `child-profile-quota.ts`, service ở `apps/web`...). Template game chưa bị gỡ nên chưa khóa gắn game nào mồ côi; chưa gỡ khóa nào. Làm lại khi gỡ template.
  - Ghi nhận ngoài phạm vi 1.3: `manage_children` và `use_ai_search` không gắn game nhưng hiện chỉ xuất hiện trong `entitlement-catalog.ts` (gói cấp, không mã nào gate) — báo cáo trước ghi "13 khóa đều còn được tham chiếu" là sai.

## 2. Gói

- [ ] 2.1 Package add-on `pack` (khai báo lesson thuộc gói, khóa mở) và cổng nội dung; kiểm tra: test gói thiếu lesson không công khai
  - Làm: `PackageDefinition.lesson_keys` và mã `PKG-addon_pack_<slug>` ở `packages/shared/src/entitlement-catalog.ts`; `packages/shared/src/pack-catalog.ts` (`evaluatePackReadiness`, `findPackCatalogViolations`, `isPackageSellable`); test `packages/shared/tests/pack-catalog.test.ts`.
  - Review bổ sung: cổng nay báo thêm `has-price` (luật đã khai nhưng trước đây không bao giờ phát) và `invalid-code` (mã phải khớp `PACKAGE_CODE_REGEX`, slug `[a-z_]` tối đa 13 ký tự).
  - Bỏ tick (review), cần người quyết: mọi gói `pack` cùng mở một khóa `program_access` (`package-catalog.md` §7.2, cổng bắt buộc khóa này). Vì gate theo khóa (`BR-ENT-01`), mua một gói sẽ mở nội dung của **mọi** gói, và `program_access` cũng là khóa của tính năng nâng cao `program` (`FEATURE_GATES`) nên trái scenario "mua gói khi ở tầng cơ bản → tính năng nâng cao không đổi". Cổng cũng chưa kiểm được "lesson gắn đúng khóa" vì chỉ nhận tập lesson published. Cần chốt mô hình khóa cho `pack` (khóa riêng mỗi gói hay khác) trước khi tick.
  - Lệch: catalog chưa có gói `pack` cụ thể vì danh sách gói đầu tiên chờ chốt (`package-catalog.md` §11 Q5); test chạy trên fixture và kiểm catalog thật không có vi phạm. Chưa có registry lesson `published` thật nên cổng nhận tập lesson published do bên gọi cấp.
- [ ] 2.2 Package add-on `educator` (`classroom_tools`, `create_custom_activity`, quota hồ sơ bé); kiểm tra: test không có cột role/persona, vượt quota bị từ chối
  - Đã làm: `PKG-addon_educator` ở catalog (`is_public = false`, không giá); `resolveChildProfileQuota` (`packages/shared/src/child-profile-quota.ts`) nâng quota theo khóa `classroom_tools`, nối vào `child-service.ts`; test `child-profile-quota.test.ts`; cổng không role đã có ở `product-map-source-gates.test.ts`.
  - Chưa tick vì số quota `child_profiles` của `educator` chưa chốt (`entitlement-model.md` §11 Q4, `package-catalog.md` §11 Q5): chưa khai số nên chưa nâng quota thật, chưa có test vượt quota trên số thật (test dùng catalog giả lập).
- [ ] 2.3 Trang xem trước gói và hoạt động dùng thử; kiểm tra: chạy tay bằng chrome-devtools
  - Chưa làm: cần UI trang gói và ít nhất một gói `pack` cụ thể (chưa chốt, §11 Q5), kiểm tra chạy tay bằng chrome-devtools.

## 3. Giới hạn lành mạnh

- [ ] 3.1 Giới hạn do phụ huynh đặt độc lập gói, nhắc nhẹ, màn nghỉ gợi ý offscreen; kiểm tra: test giới hạn phụ huynh thắng quota gói
  - Đã làm: `resolveEffectiveDailyCap`, `evaluateDailyLimit` (`packages/shared/src/healthy-play-limits.ts`). **Đợt J:** thêm danh mục `OFFSCREEN_ACTIVITY_CARDS` (`packages/shared/src/offscreen-activities.ts`) nối vào `play-limit-modal.vue` theo `ageProfile`, thêm `PlayGentleReminder` + `usePlayReminders` nối vào `apps/web/app/pages/play/[code].vue` (lấy `activeChildUuid` từ `useKidProfile().activeChild`).
  - Chưa tick: chờ nối nguồn `remainingDailySeconds` thật vào `usePlayReminders` trên `[code].vue` để kích hoạt nhánh `gentle-warning`.
- [ ] 3.2 Nhắc nghỉ mắt/vận động theo hồ sơ tuổi, tắt được; kiểm tra: test chu kỳ nhắc
  - Đã làm: `breakCycleMinutes`, `evaluateBreakReminder` (chu kỳ lấy từ `AGE_PROFILE_DEFAULTS.sessionMinutes`, `blocks_session: false`) và test chu kỳ.
  - Chưa tick: công tắc tắt của phụ huynh cần lưu theo bé (cột mới ở `child_profiles` + migration Drizzle/D1 DDL + UI cài đặt), chưa làm; cần người quyết trước khi đổi schema.

## 4. Spec hiện có

- [x] 4.1 Cập nhật `entitlement-model.md`, `package-catalog.md`, `access-ladder.md`, `04-play/healthy-play-limits.md`; kiểm tra: không mâu thuẫn với `BR-ACT-05`, `BR-ENT-*`

## 5. Tích hợp

- [ ] 5.1 `rtk proxy pnpm check` và vitest workspace đã đụng xanh; kiểm tra: exit code 0
  - Chưa tick vì chưa đủ các task trên. Đo: `lint:deps` exit 0, `typecheck` exit 0, `pnpm lint` exit 1 chỉ do `apps/web/public/audio/audition/index.html` (111 lỗi, ngoài change); vitest `packages/taxonomy`, `packages/db` xanh, `packages/shared` đỏ sẵn do `quality-rules.test.ts`, `apps/web` đỏ sẵn do gates/engine-input-dispatch; so baseline trạng-thái|tên-test không đổi trạng thái (một test shared đổi tên `3 hidden` thành `4 hidden` add-ons, vẫn xanh).
