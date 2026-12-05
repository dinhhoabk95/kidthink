## Context

Taxonomy hiện tại có 5 tầng `Competency → Strand → Skill → LO → Lesson` với 6 competency tư duy (C1-C6), 76 strand, 443 skill (số đếm thực tế từ `packages/content/src/skills`; một số tài liệu ghi 444), 100 học phần Koguma (`packages/taxonomy`, `packages/content/src/skills`).
`AGE_BANDS = 3-4 | 4-5 | 5-6` ở `packages/shared/src/age-bands.ts`; sàn chạm ở `touch-floors.ts`; `child_profiles` chỉ nhận tuổi 3-6 (spec `child-profile-crud`, BR-CPC-08 suy age band từ `birth_year`).
Nội dung hiện chủ yếu ở các nhóm tư duy, toán, ngôn ngữ, khám phá; thiếu `physical`, `arts`, `life-skills`, và rất ít `social-emotional` (7 skill).

## Goals / Non-Goals

**Goals:**
- Khung sư phạm và cây kiến thức dùng chung cho engine, zone, nội dung, báo cáo.
- Khóa slug tiếng Anh phân cấp, không mã số; mã cũ chỉ còn trong bảng truy vết.
- Phủ tuổi 2-3 và tám domain.

**Non-Goals:**
- Viết nội dung bài học chi tiết (chỉ định nghĩa khung và cổng độ phủ).
- Thay engine hoặc UI chơi.
- Định giá hay gói bán.

## Decisions

- **Khóa slug phân cấp bằng dấu chấm** (`domain.strand.skill`) thay cho mã `C3.S12`. Lý do: tự mô tả, ổn định khi thêm/bớt, thân thiện AI soạn nội dung. Cân nhắc khóa số tự tăng: bị loại vì khó đọc và phải tra bảng.
- **Tám domain** hợp từ EYFS, Head Start ELOF, HighScope, Singapore NEL, GDMN Việt Nam; `learning-approaches` là trục chéo (tag) như ELOF `approaches-to-learning`, không phải domain. Đối chiếu nguồn được ghi trong `docs/` ở task kiểm chứng.
- **Hồ sơ tuổi tách khỏi khóa skill:** skill giữ `age_min/age_max` gợi ý; hồ sơ tuổi chỉ là mặc định. Cân nhắc khóa nội dung theo tuổi: bị loại vì trái nguyên tắc chơi tự do.
- **`legacy` mapping** là dữ liệu tĩnh một lần (JSON trong `packages/taxonomy`) kèm gate kiểm "mỗi skill cũ đúng một khóa mới". Không dùng ở runtime.
- **Giữ năm cấp** (domain → strand → skill → objective → lesson) để tái dùng bảng `skills`, `learning_objectives`, `content_skill_map`; đổi tên cột/khóa bằng codemod.
- **Chưa có người dùng thật:** đổi khóa và schema trực tiếp, không viết migration dữ liệu (memory dự án `no-real-users-yet`).

Phần tái dùng từ hệ cũ: `packages/taxonomy` (Koguma-100), `skills` seed (444 skill), pipeline gate nội dung. Phần viết lại: khóa, danh sách domain/strand, gate `age-band-fit` (thêm `toddler`), `thinking-coverage` (đổi thành độ phủ domain × hồ sơ tuổi).

## Risks / Trade-offs

- Đổi khóa chạm nhiều gate nội dung (`skill-quota`, `thinking-coverage`, `age-band-fit`, `roadmap-seed-gate`) → codemod + chạy lại từng workspace, so sánh `trạng-thái | tên-test` trước/sau.
- Khung quốc tế lấy từ kiến thức khung đã biết → đối chiếu nguồn gốc và nhờ giáo viên mầm non xem lại strand trước khi khóa spec.
- Độ dài phiên theo tuổi chỉ là ước lượng kinh nghiệm, không phải chuẩn khoa học → để phụ huynh chỉnh được.
- Ô trống domain × hồ sơ tuổi lúc đầu rất nhiều (chưa có nội dung `physical`, `arts`...) → cổng độ phủ ở dạng cảnh báo cho tới khi phát hành, rồi chuyển thành lỗi.

## Open Questions

- Tên hiển thị tiếng Việt của từng domain/strand (cần chuyên gia giáo dục duyệt).
- Có tách `second-language-intro` thành strand bắt buộc hay tùy chọn.
- Ngưỡng tối thiểu số lesson mỗi ô (domain, hồ sơ tuổi) khi phát hành.

## Ghi chú đợt 1 (ánh xạ legacy, `packages/taxonomy/src/domains/legacy-map.json`)

Bảng sinh bằng script, gồm 6 competency, 76 strand, 443 skill, 100 học phần Koguma (qua skill chính). Quy ước: khóa skill = `<strand mới>.<tiền tố strand cũ>-<ý>`, không chữ số (số viết bằng chữ: `five`, `ten`).
Các quyết định ánh xạ cần chuyên gia duyệt (task 1.2):
- C4 theo spec là `discovery`, nhưng strand chú ý/trí nhớ/giác quan (`VIS`, `DET`, `MEM`, `SEN`, `AUD`, `TAC`) hiện nằm ở `discovery.science`; có thể hợp hơn ở `cognition.attention-memory`.
- `C4.SAF` (an toàn, giao thông) sang `social-emotional.safety-boundaries`; `C4.SOC.01`, `C4.SOC.07` sang `social-emotional.identity-belonging`; phần còn lại của `C4.SOC` sang `discovery.community-culture`.
- Không có strand cũ tên "nhịp"; chỉ `C5.RHY.03` (đọc đồng dao có vần) sang `arts.music`. `C5.RHY` còn lại vào `language.phonological-awareness`.
- C2 toàn bộ vào `mathematics.shapes-space`; `cognition.spatial` chưa có skill.

## Ghi chú đợt 2 (áp dụng)

- **Hồ sơ tuổi** (`packages/shared/src/age-bands.ts`, `age-profile-defaults.ts`, `touch-floors.ts`): thêm `AgeProfile`, `deriveAgeProfile`, bảng mặc định; `AgeBand` legacy (`3-4|4-5|5-6`) được GIỮ NGUYÊN vì engine và nội dung còn dùng, nối với hồ sơ mới qua `AGE_PROFILE_TO_LEGACY_BAND`. `toddler` dùng chung band legacy `3-4` ở tầng engine (lệch spec, xử lý ở change `engine-kernel`).
- **Khóa slug (4.2) làm theo hướng CỘNG THÊM**, chưa thay thế: `taxonomy_key` cạnh mã legacy ở `SkillIdentity` (443), `STRANDS_CATALOG` (76), `COMPETENCY_CATALOG` (6) và `primary_skill_key` ở học phần Koguma (100). Mã C1-C6 vẫn là khóa chạy ở engine, DB seed và API; thay hoàn toàn cần đổi `SkillCode` trên toàn engine/DB và không giữ được parity test. Cột DB chưa đổi.
- **Lesson corpus mới** nằm ở `packages/content/src/lessons/<kind>/*.json` (chưa có file nào); cổng quét thư mục này, ca âm dùng fixture `packages/shared/tests/fixtures/lessons/`.
- **Skill khung (6.1)** ở `packages/taxonomy/src/domains/foundation-skills.ts`: 33 skill cho 16 strand bắt buộc trước đó chưa có skill (gồm cả `cognition.attention-memory`, `cognition.spatial`).
- **Mốc quan sát (5.3)**: kiểu, ba trạng thái, purge qua kho trừu tượng; chưa có bảng DB nên chưa nối vào `purge-scope`.


## Ghi chú review đợt 1-2

- **4.2 cộng thêm có chấp nhận được không**: chấp nhận như bước trung gian, KHÔNG coi là xong. Lý do: đổi `SkillCode` sang slug chạm engine (dispatch theo mã), seed DB, API, URL và hàng nghìn test parity; làm một lần trong change taxonomy sẽ không giữ được snapshot `trạng-thái | tên-test`. Hệ quả: (1) hai khóa song song, nguồn thật để chạy vẫn là mã legacy, `taxonomy_key` chỉ là nhãn được cổng `legacy-keys-wired` ghim khớp `legacy-map.json`; (2) yêu cầu "khóa không chứa chữ số, mã cũ chỉ còn trong bảng truy vết" của spec `taxonomy-domains` CHƯA thỏa; (3) mục BREAKING "mã C1-C6 bị thay" ở `proposal.md` chưa xảy ra. Task 4.2 giữ chưa tick cho tới khi codemod thay hẳn.
- **Tag `learning-approaches` của skill legacy**: spec đòi mỗi skill 1-3 tag. 443 skill legacy chưa khai tag riêng nên tag SUY từ bảng mặc định theo strand mới (`packages/taxonomy/src/domains/strand-approaches.ts`, tag đầu là tag chủ đạo); không ghi vào 443 file để quy tắc nằm một chỗ. Cổng `tests/gates/learning-approaches.test.ts` quét skill thật và có ca âm fixture. Skill khung và lesson khai tag riêng. Bảng chờ chuyên gia duyệt cùng task 1.2.
- **Độ phủ domain × hồ sơ tuổi**: ma trận hiện đếm cả skill lẫn lesson (corpus lesson mới rỗng). Spec đòi lesson; trước khi bật mức lỗi phải bỏ phần đếm skill.
- **Khóa lesson nằm dưới skill**: cổng `pedagogy-principles` kiểm ba segment đầu của khóa lesson phải là một khóa trong `skill_keys` (giữ cây năm cấp, tránh lesson khai domain lệch skill làm sai ma trận phủ).
- **Yêu cầu spec chưa có task ở change này** (thuộc runtime/UI, làm ở change sau): phụ huynh ghi đè hồ sơ tuổi theo bé và chỉnh thời lượng phiên (`age-profiles`); bộ ba gợi ý hằng ngày, nhắc nhẹ giới hạn thời lượng, chế độ `sensory-friendly` (`pedagogy-principles`); đa dạng gợi ý theo tag chủ đạo (`learning-approaches`); gợi ý theo mốc và quyền xem mốc (`milestone-observation`); ghi sự kiện studio, nút "bé đã làm xong" của thẻ offscreen (`lesson-kinds`). Hiện chỉ có kiểu dữ liệu và cổng nội dung.


## Ghi chú triển khai & Review đợt J (2026-12-04)

- **1.1 Đối chiếu sư phạm:** Tạo `docs/pedagogy/domain-framework-alignment.md` đối chiếu đủ 8 domain × 7 khung chuẩn (EYFS, ELOF, HighScope, Te Whāriki, Singapore NEL, CASEL, GDMN VN) và toàn bộ 38 strand trong `required-strands.ts`.
- **5.3 Bảng `milestone_observations`:** Thêm schema Drizzle `packages/db/src/schema/milestone.ts`, đồng bộ `migration.sql` + `.d1-ddl/core.sql`, phân loại `"delete"` trong `purge-scope.ts`, viết `MilestoneRepository` (`packages/db/src/repositories/milestone-repository.ts`) với `asAsyncObservationStore()`, và kiểm chứng `hardPurgeChildProfile` / `hardPurgeUser` trong `purge.test.ts` (46/46 files `packages/db` xanh sau khi cập nhật 66 → 67 bảng). Review đã bỏ adapter fire-and-forget `asObservationStore()` để tránh nuốt lỗi async.
