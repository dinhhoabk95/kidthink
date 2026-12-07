import {
  CONTENT_ENTITY_TYPE,
  EXPORT_JOB_KIND,
  EXPORT_JOB_STATUS,
  exportJobs,
  getOwnerDb,
  personalCurricula,
  personalCurriculumItems,
  users,
} from "@mindkid/db";
import { PayloadTooLargeError, ValidationError } from "@mindkid/errors/common";
import { storage } from "@mindkid/storage";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getExportJobByUuid,
  getUserMonthlyExportCount,
  MONTHLY_PDF_EXPORT_QUOTA,
  processPdfRenderJob,
  requestExportJob,
  runPdfCleanupJob,
} from "../src/index.js";

describe("Task P4.2 — PDF Export Lifecycle Integration Tests (BR-PDF-01..09)", () => {
  const db = getOwnerDb();
  let testUserId: number;
  let testPlanUuid: string;

  afterEach(() => {
    vi.restoreAllMocks();
  });

  beforeEach(async () => {
    const [user] = await db
      .insert(users)
      .values({
        email: `teacher-lifecycle-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`,
        passwordHash: "hash123",
        displayName: "Cô Giáo Lifecycle",
      })
      .returning();
    if (!user) {
      throw new Error("Failed to insert user");
    }
    testUserId = user.id;

    const [plan] = await db
      .insert(personalCurricula)
      .values({
        userId: testUserId,
        title: "Bài học đếm quả táo và phân loại hình",
        ageMin: 4,
        ageMax: 5,
        durationWeeks: 4,
        sessionsPerWeek: 3,
        version: 1,
      })
      .returning();
    if (!plan) {
      throw new Error("Failed to insert plan");
    }
    testPlanUuid = plan.uuid;

    await db.insert(personalCurriculumItems).values([
      {
        personalCurriculumId: plan.id,
        weekNo: 1,
        sessionNo: 1,
        position: 1,
        entityType: CONTENT_ENTITY_TYPE.GAME_LEVEL,
        entityId: 101,
      },
      {
        personalCurriculumId: plan.id,
        weekNo: 1,
        sessionNo: 2,
        position: 1,
        entityType: CONTENT_ENTITY_TYPE.GAME_LEVEL,
        entityId: 102,
      },
    ]);
  });

  it("[BR-PDF-01] Khởi tạo yêu cầu xuất PDF trả về 202 queued và ghi nhận job", async () => {
    const res = await requestExportJob(
      testUserId,
      "curriculum_plan",
      testPlanUuid,
      {
        userEntitlements: ["export_pdf", "create_custom_curriculum"],
      }
    );

    expect(res.job_uuid).toBeDefined();
    expect(res.status).toBe("queued");

    const [jobInDb] = await db
      .select()
      .from(exportJobs)
      .where(eq(exportJobs.uuid, res.job_uuid));

    expect(jobInDb).toBeDefined();
    expect(jobInDb?.status).toBe(EXPORT_JOB_STATUS.QUEUED);
    expect(jobInDb?.userId).toBe(testUserId);
    expect(jobInDb?.refId).toBe(testPlanUuid);
  });

  it("[BR-PDF-02] Từ chối khi thiếu entitlement export_pdf", async () => {
    let error: unknown;
    try {
      await requestExportJob(testUserId, "curriculum_plan", testPlanUuid, {
        userEntitlements: ["create_custom_curriculum"], // missing export_pdf
      });
    } catch (e) {
      error = e;
    }
    expect(error).toBeDefined();
    expect((error as { code?: string })?.code).toBe("ENTITLEMENT_REQUIRED");
  });

  it("[BR-PDF-02] Kiểm soát quota tối đa 20 lượt xuất trong tháng", async () => {
    // Seed 20 completed jobs in current month
    for (let i = 0; i < MONTHLY_PDF_EXPORT_QUOTA; i++) {
      await db.insert(exportJobs).values({
        userId: testUserId,
        kind: EXPORT_JOB_KIND.CURRICULUM_PLAN,
        refId: testPlanUuid,
        status: EXPORT_JOB_STATUS.DONE,
        pageCount: 2,
        createdAt: new Date(),
      });
    }

    const currentUsage = await getUserMonthlyExportCount(testUserId, db);
    expect(currentUsage).toBe(20);

    // 21st attempt must throw QUOTA_EXCEEDED
    let error: unknown;
    try {
      await requestExportJob(testUserId, "curriculum_plan", testPlanUuid, {
        userEntitlements: ["export_pdf"],
      });
    } catch (e) {
      error = e;
    }
    expect(error).toBeDefined();
    expect((error as { code?: string })?.code).toBe("QUOTA_EXCEEDED");
  });

  it("[BR-PDF-01, 03, 08] Worker render hoàn tất cập nhật status done, số trang, signed URL và hạn 7 ngày", async () => {
    const initRes = await requestExportJob(
      testUserId,
      "curriculum_plan",
      testPlanUuid,
      {
        userEntitlements: ["export_pdf"],
      }
    );

    // Run worker process
    const renderRes = await processPdfRenderJob(initRes.job_uuid);
    expect(renderRes.success).toBe(true);
    expect(renderRes.pageCount).toBeGreaterThanOrEqual(1);
    expect(renderRes.pageCount).toBeLessThanOrEqual(20);
    expect(renderRes.filePath).toContain(
      `exports/${testUserId}/${initRes.job_uuid}.pdf`
    );

    // Query status via getExportJobByUuid
    const jobStatus = await getExportJobByUuid(testUserId, initRes.job_uuid);
    expect(jobStatus.status).toBe("done");
    expect(jobStatus.page_count).toBe(renderRes.pageCount);
    expect(jobStatus.download_url).toBeDefined();
    expect(jobStatus.download_url).toContain("/private/exports%2F");
    expect(jobStatus.download_url).toContain("expires=");
    expect(jobStatus.download_url).toContain("signature=");

    // Check retention is 7 days in future (BR-PDF-08)
    const sevenDaysFromNow = Date.now() + 6.9 * 24 * 60 * 60 * 1000;
    expect(jobStatus.expires_at?.getTime()).toBeGreaterThan(sevenDaysFromNow);
  });

  it("[BR-IMG-15] Sweep pdf-cleanup xoá blob private quá hạn (CSV export) và PDF upload mang hạn 7 ngày", async () => {
    const upload = vi.spyOn(storage, "uploadPrivateAsset");
    const initRes = await requestExportJob(
      testUserId,
      "curriculum_plan",
      testPlanUuid,
      { userEntitlements: ["export_pdf"] }
    );
    await processPdfRenderJob(initRes.job_uuid);
    const pdfExpiry = upload.mock.calls[0]?.[0].expiresAt?.getTime() ?? 0;
    expect(pdfExpiry).toBeGreaterThan(Date.now() + 6.9 * 24 * 60 * 60 * 1000);

    await storage.uploadPrivateAsset({
      key: `exports/sweep-${Date.now()}.csv`,
      body: new Uint8Array([1]),
      contentType: "text/csv",
      expiresAt: new Date(Date.now() + 30),
    });
    // Chỉ giả đồng hồ `Date` (không chờ thật): tua 1 phút để blob quá hạn.
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.setSystemTime(new Date(Date.now() + 60_000));
      const result = await runPdfCleanupJob();
      expect(result.expiredBlobCount).toBeGreaterThanOrEqual(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("[BR-IMG-14] PDF vượt giới hạn lưu trữ: job failed với lỗi rõ ràng, không ném lại (không lặp retry)", async () => {
    const initRes = await requestExportJob(
      testUserId,
      "curriculum_plan",
      testPlanUuid,
      { userEntitlements: ["export_pdf"] }
    );
    const upload = vi
      .spyOn(storage, "uploadPrivateAsset")
      .mockRejectedValue(new PayloadTooLargeError("quá lớn"));

    const res = await processPdfRenderJob(initRes.job_uuid);
    expect(res.success).toBe(false);
    expect(upload).toHaveBeenCalledTimes(1);

    const [job] = await db
      .select()
      .from(exportJobs)
      .where(eq(exportJobs.uuid, initRes.job_uuid));
    expect(job?.status).toBe(EXPORT_JOB_STATUS.FAILED);
    expect(job?.error).toContain("vượt quá giới hạn lưu trữ");

    // Chạy lại: job đã failed -> không render/upload lần nữa.
    const again = await processPdfRenderJob(initRes.job_uuid);
    expect(again.success).toBe(false);
    expect(upload).toHaveBeenCalledTimes(1);
  });

  it("[BR-PDF-09] Khi render thất bại, cập nhật status failed và tự động hoàn quota", async () => {
    // Insert a job pointing to a non-existent plan refId
    const [brokenJob] = await db
      .insert(exportJobs)
      .values({
        userId: testUserId,
        kind: EXPORT_JOB_KIND.CURRICULUM_PLAN,
        refId: "99999999-9999-9999-9999-999999999999",
        status: EXPORT_JOB_STATUS.QUEUED,
      })
      .returning();

    if (!brokenJob) {
      throw new Error("Failed to insert brokenJob");
    }

    // Worker fails to process
    await expect(processPdfRenderJob(brokenJob.uuid)).rejects.toThrow();

    const [updatedJob] = await db
      .select()
      .from(exportJobs)
      .where(eq(exportJobs.id, brokenJob.id));

    expect(updatedJob?.status).toBe(EXPORT_JOB_STATUS.FAILED);
    expect(updatedJob?.error).toBeDefined();

    // Verify failed jobs do not count towards monthly quota (BR-PDF-09 / refund)
    const usage = await getUserMonthlyExportCount(testUserId, db);
    expect(usage).toBe(0);
  });

  it("[BR-PDF-08] runPdfCleanupJob dọn dẹp các file PDF đã hết hạn", async () => {
    // Insert an expired job (created 8 days ago, expired yesterday)
    const pastDate = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
    const expiredAt = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000);

    const [expiredJob] = await db
      .insert(exportJobs)
      .values({
        userId: testUserId,
        kind: EXPORT_JOB_KIND.CURRICULUM_PLAN,
        refId: testPlanUuid,
        status: EXPORT_JOB_STATUS.DONE,
        filePath: `exports/${testUserId}/expired-job.pdf`,
        pageCount: 2,
        createdAt: pastDate,
        expiresAt: expiredAt,
      })
      .returning();

    if (!expiredJob) {
      throw new Error("Failed to insert expiredJob");
    }

    const cleanupRes = await runPdfCleanupJob();
    expect(cleanupRes.cleanedCount).toBeGreaterThanOrEqual(1);

    const [cleanedJob] = await db
      .select()
      .from(exportJobs)
      .where(eq(exportJobs.id, expiredJob.id));

    expect(cleanedJob?.filePath).toBeNull();
  });

  it("từ chối loại xuất chưa hỗ trợ (worksheet) bằng ValidationError 422 thay vì 500", async () => {
    await expect(
      requestExportJob(testUserId, "worksheet", testPlanUuid, {
        userEntitlements: ["export_pdf"],
      })
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("không làm lộ thông báo lỗi hệ thống nội bộ khi render PDF gặp ngoại lệ ngoài AppError", async () => {
    const initRes = await requestExportJob(
      testUserId,
      "curriculum_plan",
      testPlanUuid,
      { userEntitlements: ["export_pdf"] }
    );
    const secretLeakMsg = "SQLITE_CANTOPEN: /var/private/internal-db-secret.db";
    vi.spyOn(storage, "uploadPrivateAsset").mockRejectedValue(
      new Error(secretLeakMsg)
    );

    await expect(processPdfRenderJob(initRes.job_uuid)).rejects.toThrow(
      secretLeakMsg
    );

    const [job] = await db
      .select()
      .from(exportJobs)
      .where(eq(exportJobs.uuid, initRes.job_uuid));
    expect(job?.status).toBe(EXPORT_JOB_STATUS.FAILED);
    expect(job?.error).not.toContain(secretLeakMsg);
    expect(job?.error).toContain("Đã xảy ra lỗi hệ thống");
  });
});
