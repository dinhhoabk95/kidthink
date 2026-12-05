import {
  type CreateTelemetryEventInput,
  getOwnerDb,
  PLAY_COMPLETION_STATUS,
  type PlaySessionEntity,
} from "@mindkid/db";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { IngestEventItem } from "#src/events/validate";
import { insertIngestedEventsBatch } from "#src/ingest";

const mockInsertBatchReturningSeqs = vi.fn(
  async (rows: readonly CreateTelemetryEventInput[]): Promise<number[]> =>
    rows.map((row) => row.seq)
);

vi.mock("@mindkid/db/repositories", () => ({
  createRepositories: () => ({
    telemetry: {
      insertBatchReturningSeqs: mockInsertBatchReturningSeqs,
    },
  }),
}));

function makeSession(): PlaySessionEntity {
  const now = new Date("2026-01-01T00:00:00.000Z");
  return {
    id: 1,
    sessionUuid: "11111111-1111-4111-8111-111111111111",
    childProfileId: 20,
    guestDeviceId: null,
    gameLevelId: 30,
    templateCode: "GT-001",
    isPreview: false,
    completionStatus: PLAY_COMPLETION_STATUS.IN_PROGRESS,
    accessTierAtStart: null,
    layoutSeed: null,
    starsEarned: 0,
    score: 0,
    durationSeconds: 0,
    startedAt: now,
    completedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

describe("guest telemetry filter (engine-kernel 4.3)", () => {
  beforeEach(() => {
    mockInsertBatchReturningSeqs.mockClear();
  });

  it("phiên nhiều người (1 bé thật + 1 khách): ghi sự kiện của bé thật và lọc bỏ hoàn toàn sự kiện của khách", async () => {
    const db = getOwnerDb();
    const session = makeSession();
    const existingSeqs = new Set<number>();

    const events: readonly IngestEventItem[] = [
      {
        seq: 1,
        event_name: "game_started",
        occurred_at_ms: 100,
        player_kind: "child",
      },
      {
        seq: 2,
        event_name: "item_dropped",
        occurred_at_ms: 200,
        player_kind: "guest",
      },
      {
        seq: 3,
        event_name: "item_dropped",
        occurred_at_ms: 300,
        payload: { player_kind: "guest" },
      },
      {
        seq: 4,
        event_name: "item_dropped",
        occurred_at_ms: 400,
        payload: { is_guest: true },
      },
      {
        seq: 5,
        event_name: "game_completed",
        occurred_at_ms: 500,
        player_kind: "child",
      },
    ];

    const result = await insertIngestedEventsBatch(
      db,
      session.sessionUuid,
      session,
      "22222222-2222-4222-8222-222222222222",
      events,
      existingSeqs,
      0
    );

    expect(result).toEqual({
      accepted: 2,
      skipped: 3,
      newMaxSeq: 5,
    });
    expect(mockInsertBatchReturningSeqs).toHaveBeenCalledTimes(1);
    const insertedRows = mockInsertBatchReturningSeqs.mock.calls[0]?.[0] ?? [];
    expect(insertedRows.map((row) => row.seq)).toEqual([1, 5]);
    expect(existingSeqs.has(2)).toBe(false);
    expect(existingSeqs.has(3)).toBe(false);
    expect(existingSeqs.has(4)).toBe(false);
  });

  it("lô chỉ toàn sự kiện khách: không gọi insertBatchReturningSeqs và tính toàn bộ vào skipped", async () => {
    const db = getOwnerDb();
    const session = makeSession();
    const existingSeqs = new Set<number>();

    const events: readonly IngestEventItem[] = [
      {
        seq: 1,
        event_name: "game_started",
        occurred_at_ms: 100,
        player_kind: "guest",
      },
      {
        seq: 2,
        event_name: "game_completed",
        occurred_at_ms: 200,
        payload: { is_guest: true },
      },
    ];

    const result = await insertIngestedEventsBatch(
      db,
      session.sessionUuid,
      session,
      null,
      events,
      existingSeqs,
      0
    );

    expect(result).toEqual({
      accepted: 0,
      skipped: 2,
      newMaxSeq: 0,
    });
    expect(mockInsertBatchReturningSeqs).not.toHaveBeenCalled();
  });
});
