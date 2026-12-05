import { describe, expect, it } from "vitest";
import {
  celebrateAll,
  createRoster,
  filterPersistentTelemetry,
  MAX_SESSION_PLAYERS,
  persistsProgress,
  type SessionPlayer,
  selectPlayMode,
  TurnManager,
} from "#src/index";

const child: SessionPlayer = { playerId: "c1", role: "child", profileId: "k1" };
const parent: SessionPlayer = { playerId: "p1", role: "parent" };
const guest: SessionPlayer = { playerId: "g1", role: "guest" };

describe("danh sách người chơi (engine-kernel 4.3)", () => {
  it("bé và phụ huynh: hai người chơi với playerId khác nhau", () => {
    const roster = createRoster([child, parent]);
    expect(roster.map((p) => p.playerId)).toEqual(["c1", "p1"]);
  });

  it("nhận 1 đến 4 người, ngoài khoảng đó thì ném lỗi", () => {
    const four: SessionPlayer[] = [1, 2, 3, 4].map((n) => ({
      playerId: `p${n}`,
      role: "child",
    }));
    expect(createRoster(four)).toHaveLength(MAX_SESSION_PLAYERS);
    expect(() => createRoster([])).toThrow();
    expect(() =>
      createRoster([...four, { playerId: "p5", role: "guest" }])
    ).toThrow();
  });

  it("trùng playerId bị từ chối", () => {
    expect(() =>
      createRoster([child, { ...parent, playerId: "c1" }])
    ).toThrow();
  });

  it("khách không lưu dữ liệu lâu dài, telemetry của khách bị lọc", () => {
    expect(persistsProgress(guest)).toBe(false);
    expect(persistsProgress(child)).toBe(true);
    const kept = filterPersistentTelemetry(
      [
        { event_name: "a", timestamp_ms: 1, player_id: "c1" },
        { event_name: "b", timestamp_ms: 2, player_id: "g1" },
        { event_name: "c", timestamp_ms: 3 },
      ],
      [child, guest]
    );
    expect(kept.map((e) => e.event_name)).toEqual(["a", "c"]);
  });
});

describe("chế độ chơi chung", () => {
  it("chế độ không hỗ trợ thì không cho chọn và đề xuất chế độ hỗ trợ", () => {
    expect(selectPlayMode(["turn"], "versus")).toEqual({
      ok: false,
      suggested: ["turn"],
    });
    expect(selectPlayMode(["turn", "versus"], "versus")).toEqual({
      ok: true,
      mode: "versus",
    });
  });
});

describe("TurnManager", () => {
  it("turn: chạm ngoài lượt bị bỏ qua, đến lượt thì nhận", () => {
    const turns = new TurnManager([child, parent], "turn");
    expect(turns.currentPlayerId).toBe("c1");
    expect(turns.acceptsInput("c1")).toBe(true);
    expect(turns.acceptsInput("p1")).toBe(false);
    expect(turns.currentCue()).toEqual({
      playerId: "c1",
      visual: true,
      voice: true,
    });
    expect(turns.advance()?.playerId).toBe("p1");
    expect(turns.acceptsInput("p1")).toBe(true);
    expect(turns.acceptsInput("c1")).toBe(false);
    expect(turns.advance()?.playerId).toBe("c1");
  });

  it("co-op và versus: mọi người chơi nhận input, không có lượt", () => {
    for (const mode of ["co-op", "versus"] as const) {
      const turns = new TurnManager([child, parent], mode);
      expect(turns.currentPlayerId).toBeNull();
      expect(turns.advance()).toBeNull();
      expect(turns.acceptsInput("c1")).toBe(true);
      expect(turns.acceptsInput("p1")).toBe(true);
    }
  });

  it("người lạ khỏi danh sách không có input ở mọi chế độ", () => {
    expect(new TurnManager([child], "co-op").acceptsInput("x")).toBe(false);
  });
});

describe("màn kết thúc không xếp hạng", () => {
  it("versus: ăn mừng mọi người, không có thứ hạng hay điểm", () => {
    const summary = celebrateAll([child, parent, guest], "versus");
    expect(summary.celebrated).toHaveLength(3);
    for (const entry of summary.celebrated) {
      expect(Object.keys(entry).sort()).toEqual([
        "persistsProgress",
        "playerId",
      ]);
    }
    expect(Object.keys(summary).sort()).toEqual(["celebrated", "mode"]);
  });
});
