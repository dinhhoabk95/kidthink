import { describe, expect, it } from "vitest";
import { resolveContentPack } from "#src/content-pack";
import { type EngineConfig, GameEngine } from "#src/index";
import { GT012_FIXTURES } from "#src/templates/GT-012/fixtures.js";
import { GT012Session } from "#src/templates/GT-012/session.js";

type Pack = NonNullable<EngineConfig["content_pack"]>;

/** Nội dung GT-012 thiếu `arrangement` (contract khai `.default("dice")`). */
function packWithoutArrangement(): Pack {
  const fixture = GT012_FIXTURES[0];
  if (!fixture) {
    throw new Error("thiếu fixture GT-012");
  }
  const { arrangement: _dropped, ...rest } = fixture.content;
  return { ...rest, arrangement: undefined };
}

describe("hợp đồng nội dung được dùng sau khi parse (engine-kernel 2.3)", () => {
  it("giá trị mặc định của hợp đồng được điền khi nội dung thiếu trường", () => {
    const raw = packWithoutArrangement();
    expect(raw.arrangement).toBeUndefined();
    const resolved = resolveContentPack("GT-012", raw);
    expect(resolved?.arrangement).toBe("dice");
  });

  it("khoá hợp đồng không khai (vd. nhãn) KHÔNG bị Zod xoá — hợp nhất giữ bản gốc", () => {
    const raw = packWithoutArrangement();
    const options = raw.options;
    if (!Array.isArray(options)) {
      throw new Error("options phải là mảng");
    }
    const withExtra: Pack = {
      ...raw,
      options: options.map((o: Pack) => ({ ...o, label: "nhãn riêng" })),
      scaffolding: { tip: "giữ" },
    };
    const resolved = resolveContentPack("GT-012", withExtra);
    expect(resolved?.arrangement).toBe("dice");
    expect(resolved?.scaffolding).toEqual({ tip: "giữ" });
    const resolvedOptions = resolved?.options;
    expect(Array.isArray(resolvedOptions)).toBe(true);
    if (Array.isArray(resolvedOptions)) {
      for (const o of resolvedOptions) {
        expect(o.label).toBe("nhãn riêng");
      }
    }
  });

  it("nội dung không qua hợp đồng trả nguyên bản gốc (không che lỗi, không ném)", () => {
    const bad: Pack = { prompt: "x" };
    expect(resolveContentPack("GT-012", bad)).toBe(bad);
    expect(resolveContentPack("GT-012", null)).toBeNull();
  });

  it("idempotent: resolve hai lần cho cùng kết quả", () => {
    const once = resolveContentPack("GT-012", packWithoutArrangement());
    const twice = resolveContentPack("GT-012", once);
    expect(twice).toEqual(once);
  });

  it("GameEngine.load đưa nội dung đã parse (default) cho sessionFactory", () => {
    const fixture = GT012_FIXTURES[0];
    if (!fixture) {
      throw new Error("thiếu fixture GT-012");
    }
    const engine = new GameEngine();
    let seen: EngineConfig["content_pack"];
    engine.load(
      {
        level_code: "LVL-DEFAULT",
        content_version: 1,
        template_code: "GT-012",
        content_pack: packWithoutArrangement(),
        difficulty_params: fixture.difficulty,
        theme_id: "default",
        age_band: "4-5",
        reduced_motion: false,
        audio_enabled: false,
      },
      (cfg) => {
        seen = cfg.content_pack;
        return new GT012Session(fixture.content, fixture.difficulty, 1);
      }
    );
    expect(seen?.arrangement).toBe("dice");
    engine.destroy();
  });
});
