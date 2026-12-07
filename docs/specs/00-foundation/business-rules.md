---
spec: BUSINESS-RULES
title: Registry business rule
area: foundation
status: implemented
mvp: true
phase: P0
reviewed: 2026-10-18
owns:
  - Bản đồ prefix BR → spec sở hữu
  - Danh sách rule không bao giờ được vi phạm
depends_on:
  - CONVENTIONS
---

# Registry business rule

## 1. Objective

Corpus có **2107 business rule** khai ở mục 6 của 193 spec module và 38 phiếu engine (đếm
2026-10-18, §7.2). Registry này **không** liệt kê lại từng rule —
nó ánh xạ **prefix → spec sở hữu**, để tra ngược từ một ID trong code hoặc test về nơi định
nghĩa.

Cộng thêm §7.3: **danh sách rule không bao giờ được vi phạm**, bất kể áp lực lịch trình.

4 rule `BR-REG2-01` đến `BR-REG2-04` **không còn cổng máy nào đo**. Cổng cũ
(`packages/gates`) đã bị gỡ vì trùng việc với Biome và `vue-tsc`; xem §11 câu 2.
Từ đây chúng được giữ bằng **lượt đọc của reviewer** theo mục 11.6 của
[`CONVENTIONS.md`](../CONVENTIONS.md) — nghĩa là chúng có thể trôi mà không ai
biết, và người review là hàng phòng thủ duy nhất.

## 2. Actors

Dev · reviewer · test.

## 3. Entry points

Mọi `BR-*` trong code, test, và PR. Tính duy nhất, tính bất biến, và BR không được
tham chiếu — cấm — NEVER còn lệnh nào đo tự động; reviewer tra tay theo §7.1.

## 4. Main flow

1. Gặp `BR-XXX-nn` trong code hoặc test.
2. Tra prefix ở §7.1 → mở spec sở hữu.
3. Đọc rule kèm **lý do** — cột "vì sao" là bắt buộc, theo mục 5 của
   [`CONVENTIONS.md`](../CONVENTIONS.md).

## 5. Alternative flows

| Nhánh | Hành vi |
|---|---|
| Prefix không có trong §7.1 | Spec mới chưa đăng ký — cập nhật file này |
| Hai spec cùng prefix | Vi phạm quy ước; một trong hai phải đổi |

## 6. Business rules

| ID | Rule | Vì sao |
|---|---|---|
| `BR-REG2-01` | Prefix BR **duy nhất toàn corpus** | Trùng prefix làm tra ngược sai spec |
| `BR-REG2-02` | ID rule **bất biến**. Không đổi, không tái dùng số của rule đã xoá. | Test và code tham chiếu bằng ID |
| `BR-REG2-03` | Mọi rule có cột **"vì sao"** | Rule không có lý do sẽ bị xoá sai bởi người sau |
| `BR-REG2-04` | Rule ở §7.3 **không bao giờ được nới**, kể cả tạm thời | Chúng bảo vệ trẻ em, tiền, và dữ liệu không sửa ngược được |

## 7. Data

### 7.1 Bản đồ prefix → spec

**Foundation**

| Prefix | Spec |
|---|---|
| `BR-GLOS` | [`glossary.md`](glossary.md) |
| `BR-ID` | [`id-conventions.md`](id-conventions.md) |
| `BR-ACT` | [`actors.md`](actors.md) |
| `BR-CDC` | [`child-data-compliance.md`](child-data-compliance.md) |
| `BR-LAD` | [`access-ladder.md`](access-ladder.md) |
| `BR-CFO` | [`config-ownership.md`](config-ownership.md) |
| `BR-ENT` | [`entitlement-model.md`](entitlement-model.md) |
| `BR-PKG` | [`package-catalog.md`](package-catalog.md) |
| `BR-PAY` | [`payment-flow.md`](payment-flow.md) |
| `BR-CLC` | [`content-lifecycle.md`](content-lifecycle.md) |
| `BR-VER` | [`content-versioning.md`](content-versioning.md) |
| `BR-ERR` | [`error-codes.md`](error-codes.md) |
| `BR-AEC` | [`api-error-client.md`](api-error-client.md) |
| `BR-EVT` | [`event-catalog.md`](event-catalog.md) |
| `BR-MVP` | [`mvp-scope.md`](mvp-scope.md) |
| `BR-REG2` | [`business-rules.md`](business-rules.md) (file này) |
| `BR-RBS` | [`repo-bootstrap.md`](repo-bootstrap.md) |
| `BR-MPA` | [`monorepo-package-architecture.md`](monorepo-package-architecture.md) |
| `BR-ARB` | [`app-runtime-boundary.md`](app-runtime-boundary.md) |
| `BR-DM` | [`data-model-overview.md`](data-model-overview.md) |

**Platform**

| Prefix | Spec | | Prefix | Spec |
|---|---|---|---|---|
| `BR-SIB` | [`schema-identity-billing.md`](../01-platform/schema-identity-billing.md) | | `BR-SCT` | [`schema-content-taxonomy.md`](../01-platform/schema-content-taxonomy.md) |
| `BR-SPT` | [`schema-play-telemetry.md`](../01-platform/schema-play-telemetry.md) | | | |
| `BR-TAX` | [`taxonomy-service.md`](../01-platform/taxonomy-service.md) | | `BR-GTC` | [`game-template-contract.md`](../01-platform/game-template-contract.md) |
| `BR-ENG` | [`game-engine-runtime.md`](../01-platform/game-engine-runtime.md) | | `BR-ADP` | [`adaptive-engine.md`](../01-platform/adaptive-engine.md) |
| `BR-TLM` | [`telemetry-pipeline.md`](../01-platform/telemetry-pipeline.md) | | `BR-AUD` | [`audit-log.md`](../01-platform/audit-log.md) |
| `BR-AUT` | [`auth-tokens-sessions.md`](../01-platform/auth-tokens-sessions.md) | | `BR-IMG` | [`image-storage.md`](../01-platform/image-storage.md) |
| `BR-EMJ` | [`emoji-registry.md`](../01-platform/emoji-registry.md) | | | |
| `BR-SRC` | [`content-search.md`](../01-platform/content-search.md) | | `BR-JOB` | [`job-queue.md`](../01-platform/job-queue.md) |
| `BR-NOT` | [`notification-service.md`](../01-platform/notification-service.md) | | `BR-HLT` | [`health-check.md`](../01-platform/health-check.md) |
| `BR-BAK` | [`backup-and-restore.md`](../01-platform/backup-and-restore.md) | | `BR-MON` | [`monitoring-and-alerting.md`](../01-platform/monitoring-and-alerting.md) |
| `BR-OFF` | [`offline-play.md`](../01-platform/offline-play.md) | | `BR-PWA` | [`pwa-install.md`](../01-platform/pwa-install.md) |
| `BR-RTL` | [`rate-limiting.md`](../01-platform/rate-limiting.md) | | `BR-FLG` | [`feature-flag-service.md`](../01-platform/feature-flag-service.md) |
| `BR-CSA` | [`content-seed-authoring.md`](../01-platform/content-seed-authoring.md) | | `BR-AIG` | [`ai-codegen-pipeline.md`](../01-platform/ai-codegen-pipeline.md) |
| `BR-OAP` | [`oauth-provider-registry.md`](../01-platform/oauth-provider-registry.md) | | `BR-BPS` | [`browser-push.md`](../01-platform/browser-push.md) |
| `BR-APM` | [`automated-payment.md`](../01-platform/automated-payment.md) | | | |
| `BR-AST` | [`audio-storage.md`](../01-platform/audio-storage.md) | | `BR-LAY` | [`game-layout-engine.md`](../01-platform/game-layout-engine.md) |
| `BR-RNG` | [`deterministic-randomness.md`](../01-platform/deterministic-randomness.md) | | `BR-TAK` | [`template-authoring-kit.md`](../01-platform/template-authoring-kit.md) |
| `BR-ENV` | [`env-contract.md`](../01-platform/env-contract.md) | | `BR-DEP` | [`release-deploy.md`](../01-platform/release-deploy.md) |
| `BR-RBK` | [`release-rollback.md`](../01-platform/release-rollback.md) | | | |
| `BR-ESS` | [`engine-spec-sheet.md`](../01-platform/engine-spec-sheet.md) | | `BR-LGK` | [`level-generator-kit.md`](../01-platform/level-generator-kit.md) |
| `BR-ERC` | [`engine-render-contract.md`](../01-platform/engine-render-contract.md) | | `BR-EPL` | [`engine-play-language.md`](../01-platform/engine-play-language.md) |
| `BR-EIC` | [`engine-input-contract.md`](../01-platform/engine-input-contract.md) | | `BR-EBD` | [`engine-behavior-domain.md`](../01-platform/engine-behavior-domain.md) |
| `BR-ETS` | [`engine-turn-script.md`](../01-platform/engine-turn-script.md) | | `BR-PSZ` | [`play-stage-zones.md`](../01-platform/play-stage-zones.md) |
| `BR-E000`…`BR-E037` | [`engines/index.md`](../01-platform/engines/index.md) (38 phiếu engine, khớp 38 mã trong registry; prefix `BR-E<3 số mã GT>`) | | | |

**Public**

| Prefix | Spec | | Prefix | Spec |
|---|---|---|---|---|
| `BR-LND` | [`landing-page.md`](../02-public/landing-page.md) | | `BR-GCP` | [`game-catalog-public.md`](../02-public/game-catalog-public.md) |
| `BR-GDP` | [`game-detail-public.md`](../02-public/game-detail-public.md) | | `BR-PSH` | [`program-showcase.md`](../02-public/program-showcase.md) |
| `BR-PRC` | [`pricing-page.md`](../02-public/pricing-page.md) | | `BR-SEO2` | [`seo-and-structured-data.md`](../02-public/seo-and-structured-data.md) |
| `BR-FAQ` | [`faq-and-help.md`](../02-public/faq-and-help.md) | | `BR-LGL` | [`legal-pages.md`](../02-public/legal-pages.md) |
| `BR-CKB` | [`cookie-and-consent-banner.md`](../02-public/cookie-and-consent-banner.md) | | | |

**Account**

| Prefix | Spec | | Prefix | Spec |
|---|---|---|---|---|
| `BR-REG` | [`registration.md`](../03-account/registration.md) | | `BR-LGN` | [`login-and-session.md`](../03-account/login-and-session.md) |
| `BR-EVF` | [`email-verification.md`](../03-account/email-verification.md) | | `BR-PWR` | [`password-recovery.md`](../03-account/password-recovery.md) |
| `BR-MFA` | [`mfa.md`](../03-account/mfa.md) | | `BR-ACS` | [`account-settings.md`](../03-account/account-settings.md) |
| `BR-ADL` | [`account-deletion.md`](../03-account/account-deletion.md) | | `BR-CSM` | [`consent-management.md`](../03-account/consent-management.md) |
| `BR-CPC` | [`child-profile-crud.md`](../03-account/child-profile-crud.md) | | `BR-CPS` | [`child-profile-switching.md`](../03-account/child-profile-switching.md) |
| `BR-CPR` | [`child-profile-archive.md`](../03-account/child-profile-archive.md) | | `BR-MDB` | [`member-dashboard.md`](../03-account/member-dashboard.md) |
| `BR-MLB` | [`my-library.md`](../03-account/my-library.md) | | `BR-BRP` | [`basic-report.md`](../03-account/basic-report.md) |
| `BR-ARP` | [`advanced-report.md`](../03-account/advanced-report.md) | | `BR-POC` | [`payment-order-create.md`](../03-account/payment-order-create.md) |
| `BR-PPU` | [`payment-proof-upload.md`](../03-account/payment-proof-upload.md) | | `BR-SBV` | [`subscription-view.md`](../03-account/subscription-view.md) |
| `BR-SCL` | [`social-login.md`](../03-account/social-login.md) | | `BR-SLK` | [`social-account-linking.md`](../03-account/social-account-linking.md) |
| `BR-NIB` | [`notification-inbox.md`](../03-account/notification-inbox.md) | | `BR-RBL` | [`recurring-billing.md`](../03-account/recurring-billing.md) |
| `BR-OCP` | [`offline-curriculum-pack.md`](../03-account/offline-curriculum-pack.md) | | | |

**Play**

| Prefix | Spec | | Prefix | Spec |
|---|---|---|---|---|
| `BR-PEN` | [`play-entry-and-profile-select.md`](../04-play/play-entry-and-profile-select.md) | | `BR-GAT` | [`access-gating.md`](../04-play/access-gating.md) |
| `BR-CFG` | [`game-config-delivery.md`](../04-play/game-config-delivery.md) | | `BR-PSL` | [`play-session-lifecycle.md`](../04-play/play-session-lifecycle.md) |
| `BR-ING` | [`play-event-ingestion.md`](../04-play/play-event-ingestion.md) | | `BR-SCO` | [`scoring-and-result.md`](../04-play/scoring-and-result.md) |
| `BR-SCF` | [`scaffolding-and-hints.md`](../04-play/scaffolding-and-hints.md) | | `BR-FBK` | [`feedback-and-celebration.md`](../04-play/feedback-and-celebration.md) |
| `BR-PGT` | [`parent-gate.md`](../04-play/parent-gate.md) | | `BR-HPL` | [`healthy-play-limits.md`](../04-play/healthy-play-limits.md) |
| `BR-CUR` | [`curriculum-player.md`](../04-play/curriculum-player.md) | | `BR-PRG` | [`progress-and-mastery.md`](../04-play/progress-and-mastery.md) |
| `BR-REC` | [`next-game-recommendation.md`](../04-play/next-game-recommendation.md) | | | |
| `BR-RSP` | [`round-sequence-play.md`](../04-play/round-sequence-play.md) | | `BR-CIR` | [`concept-intro-runner.md`](../04-play/concept-intro-runner.md) |
| `BR-CIG` | [`concept-intro-gate.md`](../04-play/concept-intro-gate.md) | | `BR-PNR` | [`play-narration.md`](../04-play/play-narration.md) |
| `BR-STK` | [`sticker-album.md`](../04-play/sticker-album.md) | | `BR-WTM` | [`child-theme-map.md`](../04-play/child-theme-map.md) |
| `BR-CCE` | [`child-competency-explorer.md`](../04-play/child-competency-explorer.md) | | `BR-DAV` | [`daily-adventure-flow.md`](../04-play/daily-adventure-flow.md) |
| `BR-MPR` | [`mascot-playroom.md`](../04-play/mascot-playroom.md) | | `BR-SDM` | [`sticker-diorama.md`](../04-play/sticker-diorama.md) |
| `BR-TBX` | [`montessori-toybox.md`](../04-play/montessori-toybox.md) | | | |

**Content**

| Prefix | Spec | | Prefix | Spec |
|---|---|---|---|---|
| `BR-GLM` | [`game-level-model.md`](../05-content/game-level-model.md) | | `BR-CRM` | [`curriculum-model.md`](../05-content/curriculum-model.md) |
| `BR-WSM` | [`worksheet-model.md`](../05-content/worksheet-model.md) | | `BR-RSM` | [`round-set-model.md`](../05-content/round-set-model.md) |
| `BR-MCM` | [`montessori-corpus-mapping.md`](../05-content/montessori-corpus-mapping.md) | | `BR-MGL` | [`montessori-corpus-mapping.md`](../05-content/montessori-corpus-mapping.md) mục 6 + 7.7–7.10 |
| `BR-TAG` | [`content-tagging.md`](../05-content/content-tagging.md) | | `BR-CTR` | [`content-theme-registry.md`](../05-content/content-theme-registry.md) |
| `BR-ECD` | [`engine-content-depth.md`](../05-content/engine-content-depth.md) | | `BR-SKQ` | [`engine-content-depth.md`](../05-content/engine-content-depth.md) mục 6.1 |
| `BR-RSD` | [`round-set-corpus-depth.md`](../05-content/round-set-corpus-depth.md) | | `BR-CIM` | [`concept-intro-model.md`](../05-content/concept-intro-model.md) |
| `BR-SDS` | [`skill-dataset-model.md`](../05-content/skill-dataset-model.md) | | `BR-STA` | [`skill-dataset-model.md`](../05-content/skill-dataset-model.md) §7.5 |
| `BR-ALC` | [`skill-dataset-model.md`](../05-content/skill-dataset-model.md) §7.4 | | `BR-PAR` | [`preschool-age-bands.md`](../05-content/preschool-age-bands.md) |
| `BR-ECA` | [`engine-competency-allocation.md`](../05-content/engine-competency-allocation.md) | | `BR-CTM` | [`concept-topic-model.md`](../05-content/concept-topic-model.md) |
| `BR-SAP` | [`skill-age-progression.md`](../05-content/skill-age-progression.md) | | `BR-LDC` | [`level-difficulty-contract.md`](../05-content/level-difficulty-contract.md) |
| `BR-SVI` | [`skill-value-inventory.md`](../05-content/skill-value-inventory.md) | | `BR-NRL` | [`numeracy-representation-ladder.md`](../05-content/numeracy-representation-ladder.md) |
| `BR-STS` | [`skill-thinking-structure.md`](../05-content/skill-thinking-structure.md) | | `BR-LRM` | [`learning-roadmap-model.md`](../05-content/learning-roadmap-model.md) |

**Prefix chia nhiều spec** — luật bền của các đợt dựng khuôn và nạp nội dung (kế hoạch đợt nằm
ở `docs/tasks/`, không là spec — mục 2 của [`CONVENTIONS.md`](../CONVENTIONS.md)). Mỗi mã giữ
số cũ; tra mã cụ thể bằng `rg` trong `docs/specs/`. Đây là ngoại lệ có chủ ý của `BR-REG2-01`:
prefix vẫn duy nhất (không hai **nhóm luật** dùng chung), chỉ có chủ sở hữu bị chia theo nội dung.

| Prefix | Spec sở hữu |
|---|---|
| `BR-MTB` | [`engine-spec-sheet.md`](../01-platform/engine-spec-sheet.md) mục 6 (01–06, 08, 13, 15) · [`game-template-contract.md`](../01-platform/game-template-contract.md) mục 6 (07, 09, 10, 12, 14) · [`montessori-corpus-mapping.md`](../05-content/montessori-corpus-mapping.md) mục 6 (11) |
| `BR-LVB` | [`engine-spec-sheet.md`](../01-platform/engine-spec-sheet.md) mục 6 (01, 02, 04–08, 12) · [`game-template-contract.md`](../01-platform/game-template-contract.md) mục 6 (09, 11, 13) · [`source-game-type-coverage.md`](../08-quality/source-game-type-coverage.md) mục 6 (10, 15) |
| `BR-TGB` | [`engine-spec-sheet.md`](../01-platform/engine-spec-sheet.md) mục 6 (02, 06, 08, 09) · [`game-template-contract.md`](../01-platform/game-template-contract.md) mục 6 + 7.4 (04, 05) · [`thinking-coverage-matrix.md`](../08-quality/thinking-coverage-matrix.md) mục 6 (03) · [`engines/GT-027.md`](../01-platform/engines/GT-027.md) (07) · [`engines/GT-026.md`](../01-platform/engines/GT-026.md) (10) |
| `BR-TCL` | [`engine-content-depth.md`](../05-content/engine-content-depth.md) mục 6 (02) · [`thinking-coverage-matrix.md`](../08-quality/thinking-coverage-matrix.md) mục 6 (04, 07) · [`game-template-contract.md`](../01-platform/game-template-contract.md) mục 6 (08) |

**Admin**

| Prefix | Spec | | Prefix | Spec |
|---|---|---|---|---|
| `BR-ADA` | [`admin-auth.md`](../06-admin/admin-auth.md) | | `BR-DSH` | [`admin-dashboard.md`](../06-admin/admin-dashboard.md) |
| `BR-MME` | [`manager-mfa-enrollment.md`](../06-admin/manager-mfa-enrollment.md) | | | |
| `BR-USM` | [`user-management.md`](../06-admin/user-management.md) | | `BR-USD` | [`user-detail.md`](../06-admin/user-detail.md) |
| `BR-CPA` | [`child-profile-admin.md`](../06-admin/child-profile-admin.md) | | `BR-EGR` | [`entitlement-grant.md`](../06-admin/entitlement-grant.md) |
| `BR-PQU` | [`payment-queue.md`](../06-admin/payment-queue.md) | | `BR-PAP` | [`payment-approval.md`](../06-admin/payment-approval.md) |
| `BR-PCA` | [`package-catalog-admin.md`](../06-admin/package-catalog-admin.md) | | `BR-TXB` | [`taxonomy-browser.md`](../06-admin/taxonomy-browser.md) |
| `BR-STU` | [`game-level-studio.md`](../06-admin/game-level-studio.md) | | `BR-SDF` | [`schema-driven-form.md`](../06-admin/schema-driven-form.md) |
| `BR-LPV` | [`live-preview.md`](../06-admin/live-preview.md) | | `BR-CRQ` | [`content-review-queue.md`](../06-admin/content-review-queue.md) |
| `BR-PUB` | [`publish-and-version.md`](../06-admin/publish-and-version.md) | | `BR-CBD` | [`curriculum-builder.md`](../06-admin/curriculum-builder.md) |
| `BR-IUP` | [`image-upload.md`](../06-admin/image-upload.md) | | `BR-EPK` | [`emoji-picker.md`](../06-admin/emoji-picker.md) |
| `BR-AUT2` | [`asset-usage-tracking.md`](../06-admin/asset-usage-tracking.md) | | `BR-SEO` | [`seo-content-admin.md`](../06-admin/seo-content-admin.md) |
| `BR-NTA` | [`notification-admin.md`](../06-admin/notification-admin.md) | | `BR-ALV` | [`audit-log-viewer.md`](../06-admin/audit-log-viewer.md) |
| `BR-ELV` | [`error-log-viewer.md`](../06-admin/error-log-viewer.md) | | `BR-SYS` | [`system-activity.md`](../06-admin/system-activity.md) |
| `BR-FFA` | [`feature-flags.md`](../06-admin/feature-flags.md) | | `BR-EXP` | [`data-export.md`](../06-admin/data-export.md) |
| `BR-LCA` | [`legal-consent-admin.md`](../06-admin/legal-consent-admin.md) | | `BR-ASC` | [`admin-subscription-cancel.md`](../06-admin/admin-subscription-cancel.md) |

**Add-on**

| Prefix | Spec | | Prefix | Spec |
|---|---|---|---|---|
| `BR-CGB` | [`custom-game-builder.md`](../07-addon/custom-game-builder.md) | | `BR-PCU` | [`personal-curriculum.md`](../07-addon/personal-curriculum.md) |
| `BR-AIA` | [`ai-assistant.md`](../07-addon/ai-assistant.md) | | `BR-ACL` | [`ai-credit-ledger.md`](../07-addon/ai-credit-ledger.md) |
| `BR-PDF` | [`pdf-export.md`](../07-addon/pdf-export.md) | | `BR-SEM` | [`semantic-search.md`](../07-addon/semantic-search.md) |

**Quality**

| Prefix | Spec | | Prefix | Spec |
|---|---|---|---|---|
| `BR-TST` | [`testing-strategy.md`](../08-quality/testing-strategy.md) | | `BR-SEC` | [`security-checklist.md`](../08-quality/security-checklist.md) |
| `BR-A11` | [`accessibility.md`](../08-quality/accessibility.md) | | `BR-PRF` | [`performance-budgets.md`](../08-quality/performance-budgets.md) |
| `BR-DSC` | [`design-system-contract.md`](../08-quality/design-system-contract.md) | | `BR-PED` | [`pedagogical-evidence.md`](../08-quality/pedagogical-evidence.md) |
| `BR-TCM` | [`thinking-coverage-matrix.md`](../08-quality/thinking-coverage-matrix.md) | | `BR-TYP` | [`type-safety.md`](../08-quality/type-safety.md) |
| `BR-GLR` | [`go-live-readiness.md`](../08-quality/go-live-readiness.md) | | `BR-LVC` | [`source-game-type-coverage.md`](../08-quality/source-game-type-coverage.md) |

### 7.2 Mã ngưng và mã mới

Mã ngưng **không** bị xoá khỏi lịch sử và **không** được tái dùng số (`BR-REG2-02`). Code hay test
còn trích mã ngưng thì task ghi ở cột cuối đổi chỗ trích.

| Mã | Trạng thái | Lý do | Ngày |
|---|---|---|---|
| `BR-RBS-01`, `BR-RBS-04` | Ngưng | Luật của giai đoạn khởi tạo repo (tài sản chuyển vào repo; chặn code trước khi foundation duyệt) — giai đoạn đã qua; xem mục 6 của [`repo-bootstrap.md`](repo-bootstrap.md) | 2026-10-18 |
| `BR-PRC-07` | Ngưng | Thay bằng gia hạn tự động của [`recurring-billing.md`](../03-account/recurring-billing.md); `pricing.vue` và `payment-flow-e2e.test.ts` còn trích — Task #292 | 2026-10-18 |
| `BR-LVB-03` | Ngưng | Luật chép code nguồn không còn đối tượng; phần còn đúng trùng `BR-TAK-05` | 2026-10-18 |
| `BR-LVB-14` | Ngưng | Trùng `BR-ENG-17` (ngân sách bundle) | 2026-10-18 |
| `BR-TGB-01` | Ngưng | Luật sổ sách giữa hai đợt dựng khuôn, không còn là contract | 2026-10-18 |
| `BR-TCL-01` | Ngưng | Đạt 2026-08-29; thay bằng bậc 0 của `BR-ECD-01` | 2026-10-18 |
| `BR-TCL-03`, `BR-TCL-05` | Ngưng | Luật một lần của đợt nạp level; phần bền là `BR-GTC-10` | 2026-10-18 |
| `BR-TCL-06` | Ngưng | Trùng `BR-GLM-01` | 2026-10-18 |
| `BR-CIR-23` | Mới | Tập nói: máy không nghe, step `echo` — trước dùng nhầm số `BR-CIR-21` (số đó giữ nghĩa "tên event đã đăng ký") | 2026-10-18 |
| `BR-LVC-06` | Mới | Cấm lưu `legacy_v1_ref` trong `content_pack` — luật có từ trước, nay mới đánh số | 2026-10-18 |
| `BR-AUT-02`, `BR-AUT-29`, `BR-AUT-35`, `BR-SIB-04` | Ngưng | Chuyển sang chuẩn Better Auth 2-instance (`Task #319`): guard gọi bất đồng bộ `auth.api.getSession`, gỡ `nuxt-auth-utils` và thay 4 bảng đa hình bằng 10 bảng FK tường minh | 2026-11-21 |
| `BR-AUT-39`..`BR-AUT-45` | Mới | Quy tắc cô lập 2 instance Better Auth (`userAuth`/`managerAuth`), driver `@mindkid/auth`, Valkey `secondaryStorage` fail-closed, tắt implicit linking/signup, xoá rỗng OAuth token, bật `twoFactor` + `passkey` | 2026-11-21 |
| `BR-FBK-13`, `BR-FBK-16`, `BR-PNR-13` | Cập nhật | Hợp nhất một kênh giọng `AudioController` duy nhất (anti-overlap), tắt tự động phát `storyLine()`, lọc nhãn cấu trúc/toạ độ, tắt đọc lại L3 và thu gọn lời khích lệ tối giản | 2026-12-06 |

### 7.2a Thống kê

Đếm 2026-10-18 bằng script đọc mục 6 của mọi file trong `docs/specs/` (không tính
`TEMPLATE.md`, `CONVENTIONS.md`, khuôn phiếu engine). Đếm lại khi thêm spec hoặc gộp luật.

| | Số |
|---|---:|
| Spec module (theo [`../index.md`](../index.md)) | 195 |
| Spec module có bảng `BR-*` ở mục 6 | 194 |
| Phiếu engine có bảng `BR-*` | 38 |
| Prefix BR (kể cả 38 prefix `BR-E0nn`) | 241 |
| Business rule khai ở mục 6 | 2118 |

### 7.3 Rule không bao giờ được nới lỏng

Nếu chỉ đọc một mục trong toàn corpus, đọc mục này.

**Trẻ em**

| Rule | Nội dung |
|---|---|
| `BR-CDC-01` | `child_profiles` chỉ có trường trong danh sách đóng |
| `BR-CDC-02` `BR-CDC-03` | Không ngày sinh đầy đủ, không họ tên đầy đủ |
| `BR-CDC-04` | Không ảnh chụp trẻ ở bất kỳ đâu |
| `BR-CDC-05` | Không PII trong telemetry |
| `BR-CDC-06` | Không dữ liệu trẻ tới LLM |
| `BR-CDC-11` | Không credential cho trẻ |
| `BR-CDC-09` | Không quảng cáo, leaderboard công khai, hay cơ chế gây nghiện |

**Tiền**

| Rule | Nội dung |
|---|---|
| `BR-PAY-02` `BR-PAP-01` | Không duyệt thanh toán hai lần |
| `BR-PAY-03` `BR-PAP-02` | Duyệt và cấp quyền trong **một transaction** |
| `BR-PAY-05` | Upload chứng từ không tự kích hoạt gói |
| `BR-PKG-03` `BR-POC-01` | Không nhận giá từ client |
| `BR-PAY-08` | Không xoá lịch sử giao dịch |

**Quyền truy cập**

| Rule | Nội dung |
|---|---|
| `BR-LAD-02` | Content thiếu `access_tier` coi là **premium** |
| `BR-LAD-03` `BR-GAT-01` | Kiểm ở server, không kiểm ở client |
| `BR-LAD-04` `BR-GAT-03` | Response bị chặn không mang `content_pack` |
| `BR-ACT-01` | Hai guard tách biệt, không dùng guard chung kèm cờ |
| `BR-ACT-03` | Record của người khác → **404** |

**Danh tính**

| Rule | Nội dung |
|---|---|
| `BR-SCL-04` | **Cấm tự liên kết SNS vào tài khoản sẵn có vì trùng email.** Đây là đường chiếm tài khoản trực tiếp |
| `BR-OAP-08` | Email do provider trả về không được coi là đã xác minh khi họ không khẳng định |
| `BR-OAP-01` `BR-OAP-02` | Chỉ authorization code + PKCE; client secret không rời server |
| `BR-OAP-04` | `redirect_uri` từ cấu hình, không lấy từ input người dùng |
| `BR-AUT-17` `BR-MFA-09` | SNS là yếu tố **thứ nhất**. Không thay được cho MFA. |
| `BR-AUT-13` `BR-SLK-01` | Thao tác nhạy cảm cần reauth ≤5 phút. Phiên hợp lệ một mình không đủ. |
| `BR-SLK-04` | **Cấm gỡ phương thức đăng nhập cuối cùng** |
| `BR-AUT-15` | **Manager cấm đăng nhập bằng SNS** |
| `BR-AUT-25` `BR-AUT-31` `BR-AUT-38` | User/Manager auth chỉ dùng opaque Redis credential; cấm first-party JWT/`jose` và cấm fallback khi Redis lỗi |
| `BR-AUT-27` `BR-AUT-28` | Session tuyệt đối 1 giờ; remember tuyệt đối tối đa 365 ngày, không sliding |
| `BR-AUT-29` | Remember reuse thu hồi toàn bộ session/credential của account |
| `BR-AUT-34` | Manager chỉ nhận remember credential sau khi MFA thành công |
| `BR-ERR-08` | Thông báo lỗi không tiết lộ tài khoản đăng nhập bằng cách nào |

**Đồng ý pháp lý**

| Rule | Nội dung |
|---|---|
| `BR-LGL-02` `BR-LGL-09` | Tài liệu pháp lý là singleton code-owned; không policy version, lịch sử sản phẩm hay editor admin |
| `BR-CSM-01` `BR-CDC-07` | Consent log INSERT-only; đồng ý/rút là action mới, không sửa lịch sử |
| `BR-CSM-04` | Force không được chặn legal document, export, withdrawal, reauth, logout hay account deletion |
| `BR-CSM-09` | Acceptance phải đối chiếu marker User đã xem trong cùng transaction |
| `BR-LCA-03` | Force marker và audit phải commit trong cùng transaction |
| `BR-LCA-06` `BR-LCA-08` | Không auto-force từ deploy và không clear, giảm hay rollback marker |

**Nội dung**

| Rule | Nội dung |
|---|---|
| `BR-CLC-01` `BR-VER-02` `BR-CSA-01` | Nội dung `published` bất biến; đúng một bản published mỗi mã. Seed **chỉ INSERT** |
| `BR-CLC-04` `BR-CSA-07` | **Cấm** để một tiến trình máy phát hành nội dung. AI soạn file, **người** merge |
| `BR-CLC-02` | Không có đường tắt `draft → published` |
| `BR-CLC-11` `BR-CSA-04` | Hàng seed ở `published` vẫn qua **đủ** checklist publish ở tầng service |
| `BR-VER-03` | Phiên chơi ghim `content_version` |
| `BR-GTC-02` | `content_pack` parse được ở server trước khi ghi |

**Bề mặt trẻ**

| Rule | Nội dung |
|---|---|
| `BR-ENG-07` `BR-FBK-01` `BR-FBK-02` | Sai có phản hồi, không trừng phạt — và im lặng cũng là defect |
| `BR-ENG-05` `BR-A11-04` | Sàn chạm theo band tuổi |
| `BR-ENG-19` | Kéo thả dễ dãi: thả lệch tâm đích 0,4 × sàn chạm vẫn được nhận như thả tâm; luật cần căn thì engine tự căn. Cổng `packages/game-engine/tests/gates/drop-snap-tolerance.test.ts` |
| `BR-ENG-11` | Không đếm ngược, không hiện điểm lúc chơi, không đặt nút thoát ở chỗ dễ tap trúng |
| `BR-PGT-01` | Nút thoát không đặt ở chỗ dễ tap trúng |
| `BR-DSC-06` `BR-DSC-07` | Không dùng `dark:`, không dùng màu đỏ trên bề mặt trẻ |
| `BR-HPL-02` `BR-LAD-08` | Không cắt phiên đang chạy |

**Vận hành**

| Rule | Nội dung |
|---|---|
| `BR-AUD-01` `BR-AUD-02` | Audit INSERT-only, ghi trong cùng transaction |
| `BR-BAK-01` `BR-BAK-06` | Verify restore hàng tuần; không go-live khi chưa verify lần nào |
| `BR-HLT-01` | Health check không trả 200 cứng |
| `BR-MON-01` `BR-MON-03` | Alert tới người; không tắt alert để giảm ồn |

## 8. API contract

Không có.

## 9. Acceptance criteria

```gherkin
Scenario: BR-REG2-01 — prefix duy nhất
  When quét frontmatter và nội dung mọi spec
  Then không prefix BR nào xuất hiện ở hai spec khác nhau

Scenario: BR-REG2-03 — mọi rule có lý do
  When quét mọi bảng business rule trong corpus
  Then mỗi hàng có cột thứ ba không rỗng

Scenario: mọi BR trong code tra được về spec
  When quét mọi tham chiếu BR trong source và test
  Then mỗi prefix có mặt trong §7.1

Scenario: BR-REG2-02 — ID không tái dùng
  Given một rule bị xoá khỏi spec
  When thêm rule mới vào spec đó
  Then số mới lớn hơn mọi số đã dùng
```

## 10. Boundaries

**Always**
- Cập nhật §7.1 khi thêm spec mới.
- Giữ cột "vì sao" cho mọi rule.

**Ask first**
- Đổi hoặc xoá một rule đã có test tham chiếu.
- Thêm prefix mới.

**Never**
- Nới bất kỳ rule nào ở §7.3.
- Tái dùng ID của rule đã xoá.
- Hai spec dùng chung prefix.

## 11. Open questions

| # | Câu hỏi | Chặn gì | Chặn phase | Chủ |
|---|---|---|---|---|
| 1 | Có tự sinh registry này từ corpus không, thay vì duy trì tay? `gen:spec-index` làm được | [`ai-codegen-pipeline.md`](../01-platform/ai-codegen-pipeline.md) | Hoãn, chặn phase P1 tooling | hoãn — bước dựng cổng corpus ở Task #2 đã bị gỡ cùng `packages/gates` |
| 2 | `status: implemented` của spec này còn đúng không, khi 4 rule `BR-REG2-*` không còn cổng nào đo? | Ý nghĩa của chính từ `implemented` trong corpus | Chưa chặn phase nào | mở — người dùng quyết xoá cổng 2026-08-29, chưa quyết hạ status |
