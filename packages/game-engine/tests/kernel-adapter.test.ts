import {
  createManualClock,
  RoundRunner as KernelRoundRunner,
} from "@mindkid/kernel";
import { beforeAll, describe, expect, it } from "vitest";
import {
  ALL_TEMPLATE_CODES,
  createGameSessionSync,
  type EngineConfig,
  preloadGameSession,
} from "#src/index";
import { type RoundConfig, RoundRunner } from "#src/round-runner";
import { FIXTURES_BY_CODE } from "./fixtures-map.js";

function buildConfig(code: string): EngineConfig {
  const fixture = FIXTURES_BY_CODE[code]?.[0];
  if (!fixture) {
    throw new Error(`thiếu fixture ${code}`);
  }
  return {
    level_code: `ADAPTER-${code}`,
    content_version: 1,
    template_code: code,
    content_pack: fixture.content,
    difficulty_params: fixture.difficulty,
    theme_id: "default",
    age_band: "4-5",
    reduced_motion: false,
    audio_enabled: false,
    layout_seed: 3,
  };
}

function runOnKernel(code: string): string {
  const clock = createManualClock(10_000);
  const cfg = buildConfig(code);
  const round: RoundConfig = {
    round_index: 0,
    instruction: "Adapter",
    content_pack: cfg.content_pack,
    difficulty_params: cfg.difficulty_params,
  };
  const runner = new RoundRunner({
    rounds: [round],
    clock,
    sessionId: `s-${code}`,
    playerId: "p1",
    ageBand: "4-5",
    sessionFactory: (content, difficulty, layoutSeed) =>
      createGameSessionSync(code, {
        ...cfg,
        content_pack: content,
        difficulty_params: difficulty,
        layout_seed: layoutSeed,
      }),
  });
  try {
    runner.startFirstRound();
    clock.advance(250);
    const completed = runner.completeCurrentRound();
    expect(completed).toBe(false);
    return JSON.stringify(runner.getAllTelemetry());
  } finally {
    runner.destroy();
  }
}

describe("adapter legacy → kernel (engine-kernel 2.4)", () => {
  beforeAll(async () => {
    for (const code of ALL_TEMPLATE_CODES) {
      await preloadGameSession(code);
    }
  });

  it("RoundRunner của game-engine là một RoundRunner của kernel", () => {
    const runner = new RoundRunner({
      rounds: [
        {
          round_index: 0,
          content_pack: {},
          difficulty_params: { item_count: 1 },
        },
      ],
      sessionFactory: () => {
        throw new Error("không dựng session ở test này");
      },
    });
    expect(runner).toBeInstanceOf(KernelRoundRunner);
    runner.destroy();
  });

  for (const code of ALL_TEMPLATE_CODES) {
    it(`${code}: chạy trên kernel với đồng hồ giả, telemetry có định danh và phát lại giống hệt`, () => {
      const first = runOnKernel(code);
      const second = runOnKernel(code);
      expect(second).toBe(first);
      const events: {
        event_name: string;
        seq?: number;
        session_id?: string;
        player_id?: string;
        timestamp_ms: number;
      }[] = JSON.parse(first);
      expect(events.length).toBeGreaterThanOrEqual(2);
      events.forEach((event, index) => {
        expect(event.session_id).toBe(`s-${code}`);
        expect(event.player_id).toBe("p1");
        expect(event.seq).toBe(index + 1);
      });
      const names = events.map((e) => e.event_name);
      expect(names).toContain("round_started");
      expect(names).toContain("round_completed");
      const completedEvent = events.find(
        (e) => e.event_name === "round_completed"
      );
      expect(completedEvent?.timestamp_ms).toBe(10_250);
    });
  }
});
