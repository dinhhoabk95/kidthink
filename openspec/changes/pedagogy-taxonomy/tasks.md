## 1. Đối chiếu sư phạm và chốt khung

- [x] 1.1 Đối chiếu nguồn các khung (EYFS, ELOF, HighScope, Te Whāriki, NEL, CASEL, GDMN) và ghi vào `docs/` bảng "domain × khung"; kiểm tra: bảng có đủ tám domain, mỗi domain nêu khung nguồn (`docs/pedagogy/domain-framework-alignment.md`: đủ 8 domain × 7 khung chuẩn, 38 strand đối chiếu, trục chéo `learning-approaches` và nguyên tắc LEGO/Montessori/Reggio/CDC)
- [ ] 1.2 Chuyên gia/giáo viên mầm non duyệt danh sách strand và tên hiển thị tiếng Việt; kiểm tra: ghi nhận phản hồi trong `design.md` mục Open Questions đã đóng

## 2. Kiểu dữ liệu và cổng taxonomy

- [x] 2.1 Thêm kiểu `Domain`, `StrandKey`, `SkillKey` (slug phân cấp) vào `packages/taxonomy`; kiểm tra: test đơn vị cho khóa hợp lệ/không hợp lệ (`c3.s12` bị từ chối)
- [x] 2.2 Cổng `tests/gates/taxonomy-keys.test.ts` có quét nguồn thật và ca âm bằng fixture trong `tests/**/fixtures/`; kiểm tra: `rtk proxy npx vitest run --reporter=dot; echo EXIT=$?` trong workspace taxonomy
- [x] 2.3 Cổng độ phủ domain × hồ sơ tuổi (cảnh báo giai đoạn đầu); kiểm tra: test báo đúng các ô trống hiện có
  - Hiện trạng: ma trận đếm cả skill (legacy + khung) lẫn lesson, vì corpus lesson mới còn rỗng. Spec đòi "ít nhất một **lesson**" mỗi ô; trước khi đổi `COVERAGE_SEVERITY` sang `"error"` phải chỉ đếm lesson, nếu không cổng xanh giả.

## 3. Tuổi 2-6 và hồ sơ tuổi

- [x] 3.1 Thêm hồ sơ `toddler` vào `packages/shared` (`age-bands`, `touch-floors`) và suy hồ sơ từ `birth_year`; kiểm tra: test suy hồ sơ cho tuổi 2, 3, 4, 5, 6 và từ chối tuổi 1, 7
- [x] 3.2 Sửa `child_profiles` nhận tuổi 2-6 và cập nhật `docs/specs/03-account/child-profile-crud.md`; kiểm tra: test API tạo hồ sơ bé tuổi 2 thành công, tuổi 1 trả 422
- [x] 3.3 Cập nhật gate `age-band-fit` và `thresholds/preschool-age-bands.json` cho `toddler`; kiểm tra: vitest workspace `content-build` xanh
  - Ghi chú: `tests/gates/preschool-age-bands.test.ts` xanh; workspace còn 4 test đỏ có sẵn trước change (`integration/game`, `gates/level-allocation`, `gates/level-generator-kit`, `gates/skill-quota`), không do change này.

## 4. Ánh xạ legacy và codemod

- [x] 4.1 Tạo bảng ánh xạ legacy (JSON) từ C1-C6, strand cũ và Koguma-100 sang khóa mới; kiểm tra: gate xác nhận mỗi skill cũ đúng một khóa mới, không trùng
- [ ] 4.2 Codemod đổi khóa competency/strand/skill trong `packages/content` và seed; kiểm tra: snapshot `trạng-thái | tên-test` trước/sau trùng khít
  - Đã làm (bước cộng thêm): `taxonomy_key` cạnh mã legacy ở 443 `SkillIdentity`, 76 `STRANDS_CATALOG`, 6 `COMPETENCY_CATALOG`, `primary_skill_key` ở 100 học phần Koguma; cổng `tests/gates/legacy-keys-wired.test.ts` ghim khớp `legacy-map.json`.
  - Còn thiếu: mã `C1`..`C6`, `C3.S12`-kiểu và `GT-*` vẫn là khóa chạy ở engine (`SkillCode`), seed DB (`skills`, `strands`, `competencies`, `learning_objectives`, `content_skill_map`), API và URL. Cột DB chưa đổi. Chưa thỏa yêu cầu "khóa không chứa chữ số; mã cũ chỉ còn trong bảng truy vết" của spec `taxonomy-domains`.
- [x] 4.3 Gắn học phần `koguma-vn` vào skill theo khóa mới; kiểm tra: gate chương trình không có học phần mồ côi

## 5. Nguyên tắc sư phạm và lesson

- [x] 5.1 Hợp đồng lesson (`activity`, `studio`, `offscreen`) và khai báo bắt buộc bằng Zod; kiểm tra: test từ chối lesson thiếu trường, kiểu sai, camera không có kênh thay thế
- [x] 5.2 Cổng `pedagogy-principles` (playfulness đủ năm đặc tính, camera có phương án thay thế, độ phủ `folk-culture`); kiểm tra: cổng có ca âm bằng fixture
- [x] 5.3 Bộ khung `milestone-observation` (kiểu dữ liệu, ba trạng thái, gắn skill + hồ sơ tuổi); kiểm tra: test đơn vị, và dữ liệu mốc bị xóa theo purge hồ sơ bé
  - Đã làm: kiểu + Zod `.strict()` (`packages/shared/src/milestone-observation.ts`), bảng DB `milestone_observations` (`packages/db/src/schema/milestone.ts`, đồng bộ `migration.sql` + `.d1-ddl/core.sql`), phân loại `"delete"` trong `purge-scope.ts`, `MilestoneRepository` (`asAsyncObservationStore`, `deleteByChildUuid`), unit test `milestone-repository.test.ts` và integration test `purge.test.ts` chứng minh `hardPurgeChildProfile` & `hardPurgeUser` xóa sạch mốc của bé bị xóa và giữ nguyên bé khác.
- [x] 5.4 Gắn tag `learning-approaches` cho skill legacy theo bảng mặc định strand (`packages/taxonomy/src/domains/strand-approaches.ts`); kiểm tra: cổng `tests/gates/learning-approaches.test.ts` quét 443 skill thật (1-3 tag hợp lệ) và có ca âm bằng fixture

## 6. Nội dung khung cho domain còn thiếu

- [x] 6.1 Soạn danh sách skill/objective tối thiểu cho `physical`, `arts`, `social-emotional`, `life-skills` (AI soạn trong repo, người merge theo D7); kiểm tra: cổng độ phủ báo ô trống giảm, mỗi strand bắt buộc có ít nhất một skill

## 7. Tích hợp

- [ ] 7.1 `rtk proxy pnpm check` xanh và vitest các workspace đã đụng xanh; kiểm tra: exit code 0 của từng lệnh
