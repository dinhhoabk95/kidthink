import { and, desc, eq, gte, sql } from "drizzle-orm";
import type { DbExecutor } from "#src/client";
import {
  AI_CREDIT_REASON,
  type AiCreditReason,
} from "#src/constants/billing-ops-enums";
import { BaseRepository } from "#src/repositories/base-repository";
import {
  type PaginatedResult,
  requireFirst,
  runOffsetPagination,
} from "#src/repositories/utils";
import { aiCreditBalance, aiCreditLedger, aiUsageLog } from "#src/schema/index";

export type AiCreditLedgerEntity = typeof aiCreditLedger.$inferSelect;
export type AiCreditBalanceEntity = typeof aiCreditBalance.$inferSelect;
export type AiUsageLogEntity = typeof aiUsageLog.$inferSelect;

export interface CreateAiCreditLedgerInput {
  readonly userId: number;
  readonly delta: number;
  readonly reason: AiCreditReason;
  readonly refType?: string | null;
  readonly refId?: string | null;
  readonly feature?: string | null;
  readonly grantedByManagerId?: number | null;
  readonly grantReason?: string | null;
  readonly idempotencyKey?: string | null;
  readonly createdAt?: Date;
}

export interface CreateAiUsageLogInput {
  readonly userId: number;
  readonly feature: string;
  readonly creditsSpent: number;
  readonly model: string;
  readonly promptVersion: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly costUsdMicros: number;
  readonly moderationPassed: boolean;
  readonly createdAt?: Date;
}

export type AiDebitResult =
  | {
      readonly ok: true;
      readonly alreadyProcessed: boolean;
      readonly prevBalance: number;
      readonly newBalance: number;
      readonly totalGranted: number;
      readonly ledgerEntry: AiCreditLedgerEntity;
    }
  | { readonly ok: false; readonly currentBalance: number };

const COUNT_SQL = sql<number>`COUNT(*)`;

export class AiCreditsRepository extends BaseRepository {
  async getBalance(userId: number): Promise<AiCreditBalanceEntity | null> {
    return (
      (await this.db.query.aiCreditBalance.findFirst({
        where: { userId },
      })) ?? null
    );
  }

  async sumLedgerDeltaForUser(userId: number): Promise<number> {
    const [row] = await this.db
      .select({
        total: sql<number>`COALESCE(SUM(${aiCreditLedger.delta}), 0)`,
      })
      .from(aiCreditLedger)
      .where(eq(aiCreditLedger.userId, userId));
    return Number(row?.total ?? 0);
  }

  async listLedgerByUser(
    userId: number,
    opts: {
      readonly page?: number;
      readonly limit?: number;
      readonly offset?: number;
    } = {}
  ): Promise<PaginatedResult<AiCreditLedgerEntity>> {
    const whereClause = eq(aiCreditLedger.userId, userId);
    const safeOffset =
      opts.offset === undefined
        ? undefined
        : Math.max(0, Math.trunc(opts.offset));
    return await runOffsetPagination({
      page: opts.page,
      limit: opts.limit,
      defaultLimit: 20,
      maxLimit: 100,
      countQuery: async () => {
        const [row] = await this.db
          .select({ total: COUNT_SQL })
          .from(aiCreditLedger)
          .where(whereClause);
        return Number(row?.total ?? 0);
      },
      rowsQuery: async (limit, offset) =>
        await this.db
          .select()
          .from(aiCreditLedger)
          .where(whereClause)
          .orderBy(desc(aiCreditLedger.createdAt), desc(aiCreditLedger.id))
          .limit(limit)
          .offset(safeOffset ?? offset),
    });
  }

  private async findSnap(
    tx: DbExecutor,
    userId: number,
    key?: string | null
  ): Promise<{
    readonly ledgerEntry: AiCreditLedgerEntity;
    readonly balance: number;
    readonly totalGranted: number;
  } | null> {
    if (!key) {
      return null;
    }
    const existing = await tx.query.aiCreditLedger.findFirst({
      where: { idempotencyKey: key },
    });
    if (!existing) {
      return null;
    }
    const bal = await tx.query.aiCreditBalance.findFirst({
      columns: { balance: true, totalGranted: true },
      where: { userId },
    });
    return {
      ledgerEntry: existing,
      balance: bal?.balance ?? 0,
      totalGranted: bal?.totalGranted ?? 0,
    };
  }

  private async insertLedgerInTx(
    tx: DbExecutor,
    input: CreateAiCreditLedgerInput,
    now: Date
  ): Promise<AiCreditLedgerEntity> {
    return await requireFirst(
      tx
        .insert(aiCreditLedger)
        .values({
          userId: input.userId,
          delta: input.delta,
          reason: input.reason,
          refType: input.refType ?? null,
          refId: input.refId ?? null,
          feature: input.feature ?? null,
          grantedByManagerId: input.grantedByManagerId ?? null,
          grantReason: input.grantReason ?? null,
          idempotencyKey: input.idempotencyKey ?? null,
          createdAt: now,
          updatedAt: now,
        })
        .returning(),
      "Insert AI ledger failed"
    );
  }

  private async applyCreditAtomic(
    input: CreateAiCreditLedgerInput,
    grantedDelta: number,
    usedReduction: number,
    now: Date
  ): Promise<{
    readonly ledgerEntry: AiCreditLedgerEntity;
    readonly balance: number;
    readonly alreadyProcessed: boolean;
  }> {
    return await this.transaction(async (tx) => {
      const snap = await this.findSnap(tx, input.userId, input.idempotencyKey);
      if (snap) {
        return {
          ledgerEntry: snap.ledgerEntry,
          balance: snap.balance,
          alreadyProcessed: true,
        };
      }
      const totalUsedExpr =
        usedReduction > 0
          ? sql`CASE WHEN ${aiCreditBalance.totalUsed} >= ${usedReduction} THEN ${aiCreditBalance.totalUsed} - ${usedReduction} ELSE 0 END`
          : aiCreditBalance.totalUsed;
      const [updated] = await tx
        .update(aiCreditBalance)
        .set({
          balance: sql`${aiCreditBalance.balance} + ${input.delta}`,
          totalGranted: sql`${aiCreditBalance.totalGranted} + ${grantedDelta}`,
          totalUsed: totalUsedExpr,
          version: sql`${aiCreditBalance.version} + 1`,
          updatedAt: now,
        })
        .where(eq(aiCreditBalance.userId, input.userId))
        .returning();
      if (!updated) {
        await tx.insert(aiCreditBalance).values({
          userId: input.userId,
          balance: input.delta,
          totalGranted: grantedDelta,
          totalUsed: 0,
          version: 1,
          createdAt: now,
          updatedAt: now,
        });
      }
      return {
        balance: updated?.balance ?? input.delta,
        ledgerEntry: await this.insertLedgerInTx(tx, input, now),
        alreadyProcessed: false,
      };
    });
  }

  async grantCreditsAtomic(input: CreateAiCreditLedgerInput) {
    return await this.applyCreditAtomic(
      input,
      input.reason === AI_CREDIT_REASON.REFUND ? 0 : input.delta,
      0,
      input.createdAt ?? new Date()
    );
  }

  async refundCreditsAtomic(params: {
    readonly userId: number;
    readonly cost: number;
    readonly debitRefId?: string | null;
    readonly reason?: string | null;
    readonly idempotencyKey?: string | null;
    readonly now?: Date;
  }) {
    const entry: CreateAiCreditLedgerInput = {
      userId: params.userId,
      delta: params.cost,
      reason: AI_CREDIT_REASON.REFUND,
      refType: "refund",
      refId: params.debitRefId,
      grantReason: params.reason ?? "Hoàn trả do lỗi hệ thống AI",
      idempotencyKey: params.idempotencyKey,
    };
    const res = await this.applyCreditAtomic(
      entry,
      0,
      params.cost,
      params.now ?? new Date()
    );
    return {
      newBalance: res.balance,
      ledgerEntry: res.ledgerEntry,
      alreadyProcessed: res.alreadyProcessed,
    };
  }

  async debitCreditsAtomic(params: {
    readonly userId: number;
    readonly cost: number;
    readonly feature: string;
    readonly refType?: string | null;
    readonly refId?: string | null;
    readonly idempotencyKey?: string | null;
    readonly now?: Date;
  }): Promise<AiDebitResult> {
    const now = params.now ?? new Date();
    return await this.transaction(async (tx) => {
      const snap = await this.findSnap(
        tx,
        params.userId,
        params.idempotencyKey
      );
      if (snap) {
        return {
          ok: true,
          alreadyProcessed: true,
          prevBalance: snap.balance,
          newBalance: snap.balance,
          totalGranted: snap.totalGranted,
          ledgerEntry: snap.ledgerEntry,
        };
      }
      const [updated] = await tx
        .update(aiCreditBalance)
        .set({
          balance: sql`${aiCreditBalance.balance} - ${params.cost}`,
          totalUsed: sql`${aiCreditBalance.totalUsed} + ${params.cost}`,
          version: sql`${aiCreditBalance.version} + 1`,
          updatedAt: now,
        })
        .where(
          and(
            eq(aiCreditBalance.userId, params.userId),
            gte(aiCreditBalance.balance, params.cost)
          )
        )
        .returning();
      if (!updated) {
        const bal = await tx.query.aiCreditBalance.findFirst({
          columns: { balance: true },
          where: { userId: params.userId },
        });
        return { ok: false, currentBalance: bal?.balance ?? 0 };
      }
      const ledgerEntry = await this.insertLedgerInTx(
        tx,
        {
          userId: params.userId,
          feature: params.feature,
          refType: params.refType,
          refId: params.refId,
          idempotencyKey: params.idempotencyKey,
          delta: -params.cost,
          reason: AI_CREDIT_REASON.USAGE,
        },
        now
      );
      return {
        ok: true,
        alreadyProcessed: false,
        prevBalance: updated.balance + params.cost,
        newBalance: updated.balance,
        totalGranted: updated.totalGranted,
        ledgerEntry,
      };
    });
  }

  async insertUsageLog(
    input: CreateAiUsageLogInput
  ): Promise<AiUsageLogEntity> {
    const now = input.createdAt ?? new Date();
    return await requireFirst(
      this.db
        .insert(aiUsageLog)
        .values({
          userId: input.userId,
          feature: input.feature,
          creditsSpent: input.creditsSpent,
          model: input.model,
          promptVersion: input.promptVersion,
          inputTokens: input.inputTokens,
          outputTokens: input.outputTokens,
          costUsdMicros: input.costUsdMicros,
          moderationPassed: input.moderationPassed,
          createdAt: now,
          updatedAt: now,
        })
        .returning(),
      "Insert AI usage log failed"
    );
  }
}
