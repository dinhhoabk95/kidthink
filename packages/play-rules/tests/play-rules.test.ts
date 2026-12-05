import { ACTION_CORRECT } from "@mindkid/kernel";
import { describe, expect, it } from "vitest";
import { SelectionMechanic } from "#src/mechanics/selection-mechanic";

describe("play-rules — điểm vào", () => {
  it("xuất đủ các system luật chơi độc lập", async () => {
    const playRules = await import("#src/index");
    expect(Object.keys(playRules).length).toBeGreaterThan(15);
  });

  it("mechanic chạy headless trong Node, không cần engine", () => {
    const mechanic = new SelectionMechanic({ mode: "single" });
    mechanic.select("a");
    expect(mechanic.getSelectedIds()).toEqual(["a"]);
    expect(
      mechanic.isSelectionComplete([
        { id: "a", isCorrect: true },
        { id: "b", isCorrect: false },
      ])
    ).toBe(true);
  });

  it("hằng phán quyết là của kernel", () => {
    expect(ACTION_CORRECT.valid).toBe(true);
  });
});
