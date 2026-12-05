import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_QUIET_OK,
  type GameAction,
  type GameActionValue,
} from "@mindkid/kernel";
import { describe, expect, it } from "vitest";
import { DialPrimitive } from "#src/primitives/dial/dial-primitive";
import { makeRand } from "./parity-fuzz";
import { act, required } from "./parity-harness";

/**
 * Test hành vi `dial/rotate` (6.2 lát 4). KHÔNG phải test tương đương: không template legacy nào
 * tương ứng (design "đợt H": ý nghĩa của `rotate` là GIẢ ĐỊNH từ spec + `rotation-system`), nên
 * không có gì để so; test khẳng định luật tự định nghĩa: xoay từng nấc 90 độ theo `rotatePiece90`,
 * lật theo `togglePieceFlip`, thắng ngay khi mọi mặt cùng khớp, không có lần sai.
 */

const rotate = (id: GameActionValue, direction?: GameActionValue): GameAction =>
  act(
    "rotate_piece",
    direction === undefined ? { piece_id: id } : { piece_id: id, direction }
  );
const flip = (id: GameActionValue, axis?: GameActionValue): GameAction =>
  act(
    "flip_piece",
    axis === undefined ? { piece_id: id } : { piece_id: id, axis }
  );

function make(
  dials: readonly {
    id: string;
    startRotation?: 0 | 90 | 180 | 270;
    targetRotation: 0 | 90 | 180 | 270;
    startFlip?: "none" | "horizontal" | "vertical";
    targetFlip?: "none" | "horizontal" | "vertical";
  }[],
  allowFlip = false
): DialPrimitive {
  return new DialPrimitive({ variant: "rotate", dials: [...dials], allowFlip });
}

describe("dial/rotate", () => {
  it("xoay thuận kim đồng hồ 0 -> 90 -> 180 -> 270 -> 0, ngược kim 0 -> 270 -> 180", () => {
    const p = make([
      { id: "a", targetRotation: 270 },
      { id: "b", targetRotation: 90 },
    ]);
    const rot = () =>
      required(p.rotate, "luật xoay").getTransform("a")?.rotation;
    expect(rot()).toBe(0);
    for (const expected of [90, 180, 270, 0]) {
      p.dispatch(rotate("a"));
      expect(rot()).toBe(expected);
    }
    for (const expected of [270, 180, 90, 0]) {
      p.dispatch(rotate("a", "ccw"));
      expect(rot()).toBe(expected);
    }
    p.dispatch(rotate("a", "kim-la"));
    expect(rot()).toBe(90);
  });

  it("nấc chưa đủ thì QUIET_OK, nấc làm mọi mặt khớp thì CORRECT và thắng", () => {
    const p = make([
      { id: "a", targetRotation: 180 },
      { id: "b", targetRotation: 90 },
    ]);
    expect(p.dispatch(rotate("a"))).toEqual(ACTION_QUIET_OK);
    expect(p.dispatch(rotate("a"))).toEqual(ACTION_QUIET_OK);
    expect(p.checkWinCondition()).toBe(false);
    expect(p.dispatch(rotate("b"))).toEqual(ACTION_CORRECT);
    expect(p.checkWinCondition()).toBe(true);
    expect(p.isWon).toBe(true);
    expect(p.isAcceptingInput()).toBe(false);
  });

  it("mặt đã khớp xoay đi thì không còn khớp (không khoá), phải khớp đồng thời", () => {
    const p = make([
      { id: "a", startRotation: 90, targetRotation: 90 },
      { id: "b", targetRotation: 90 },
    ]);
    expect(p.dispatch(rotate("a"))).toEqual(ACTION_QUIET_OK);
    expect(p.dispatch(rotate("b"))).toEqual(ACTION_QUIET_OK);
    expect(p.checkWinCondition()).toBe(false);
    expect(p.dispatch(rotate("a", "ccw"))).toEqual(ACTION_CORRECT);
    expect(p.checkWinCondition()).toBe(true);
  });

  it("sau khi thắng mọi action bị bỏ qua và trạng thái đứng yên", () => {
    const p = make([{ id: "a", targetRotation: 90 }]);
    expect(p.dispatch(rotate("a"))).toEqual(ACTION_CORRECT);
    for (const action of [rotate("a"), rotate("a", "ccw"), flip("a")]) {
      expect(p.dispatch(action)).toEqual(ACTION_IGNORED);
      expect(p.validateAction(action)).toEqual(ACTION_IGNORED);
    }
    expect(required(p.rotate, "luật xoay").getTransform("a")?.rotation).toBe(
      90
    );
  });

  it("id lạ, thiếu id, kiểu sai, loại action lạ đều bị bỏ qua và không đổi gì", () => {
    const p = make([{ id: "a", targetRotation: 90 }]);
    for (const action of [
      rotate("khong-co"),
      rotate(undefined),
      rotate(5),
      rotate(null),
      rotate(""),
      act("rotate_piece", null),
      act("rotate_piece", undefined),
      act("khong_biet", { piece_id: "a" }),
      act("select_option", { piece_id: "a" }),
    ]) {
      expect(p.dispatch(action)).toEqual(ACTION_IGNORED);
    }
    expect(required(p.rotate, "luật xoay").getTransform("a")).toEqual({
      rotation: 0,
      flip: "none",
    });
  });

  it("không cho lật thì flip_piece bị bỏ qua; cho lật thì bật/tắt theo trục như togglePieceFlip", () => {
    const off = make([{ id: "a", targetRotation: 90 }]);
    expect(off.dispatch(flip("a"))).toEqual(ACTION_IGNORED);
    expect(required(off.rotate, "luật xoay").getTransform("a")?.flip).toBe(
      "none"
    );

    const on = make(
      [{ id: "a", targetRotation: 0, targetFlip: "vertical" }],
      true
    );
    const state = () =>
      required(on.rotate, "luật xoay").getTransform("a")?.flip;
    expect(on.dispatch(flip("a"))).toEqual(ACTION_QUIET_OK);
    expect(state()).toBe("horizontal");
    on.dispatch(flip("a"));
    expect(state()).toBe("none");
    on.dispatch(flip("a", "vertical"));
    expect(state()).toBe("vertical");
    expect(on.checkWinCondition()).toBe(true);
  });

  it("không có lần sai và không bao giờ đóng màn", () => {
    const p = make([{ id: "a", targetRotation: 90 }]);
    for (let i = 0; i < 20; i++) {
      p.dispatch(rotate("a", i % 2 === 0 ? "ccw" : "cw"));
      p.dispatch(rotate("khong-co"));
    }
    expect(p.wrongAttempts).toBe(0);
    expect(p.isClosed).toBe(false);
    expect(p.tick(1000)).toBeNull();
    expect(p.tick(-5)).toBeNull();
  });

  it("reset đưa mọi mặt về hướng ban đầu và mở lại màn", () => {
    const p = make([{ id: "a", startRotation: 180, targetRotation: 90 }]);
    p.dispatch(rotate("a", "ccw"));
    expect(p.isWon).toBe(true);
    p.reset();
    expect(p.isWon).toBe(false);
    expect(required(p.rotate, "luật xoay").getTransform("a")?.rotation).toBe(
      180
    );
  });

  it("mọi màn hợp đồng nhận đều thắng được: giải bằng đúng số nấc cần (tính chất, 300 màn ngẫu nhiên)", () => {
    const angles = [0, 90, 180, 270] as const;
    const flips = ["none", "horizontal", "vertical"] as const;
    for (let seed = 1; seed <= 300; seed++) {
      const r = makeRand(seed * 104_729);
      const allowFlip = r.chance(0.5);
      const dials = Array.from({ length: 1 + r.int(4) }, (_, i) => {
        const startFlip = allowFlip ? r.pick(flips) : "none";
        return {
          id: `d${i}`,
          startRotation: r.pick(angles),
          targetRotation: r.pick(angles),
          startFlip,
          targetFlip: allowFlip ? r.pick(flips) : startFlip,
        };
      });
      const parsed = DialPrimitiveOrNull(dials, allowFlip);
      if (parsed === null) {
        continue; // màn đã khớp sẵn mọi mặt: hợp đồng từ chối
      }
      const rules = required(parsed.rotate, "luật xoay");
      for (const dial of dials) {
        // Xoay thuận cho tới khi khớp, lật theo trục đích; thứ tự các mặt không quan trọng.
        for (let guard = 0; guard < 4; guard++) {
          if (rules.getTransform(dial.id)?.rotation === dial.targetRotation) {
            break;
          }
          parsed.dispatch(rotate(dial.id));
        }
        const flipNow = rules.getTransform(dial.id)?.flip ?? "none";
        if (flipNow !== dial.targetFlip) {
          // togglePieceFlip: trục trùng hướng hiện tại thì tắt, khác thì bật theo trục đó.
          parsed.dispatch(
            flip(
              dial.id,
              dial.targetFlip === "none" ? flipNow : dial.targetFlip
            )
          );
        }
      }
      expect(parsed.isWon, `seed ${seed}`).toBe(true);
    }
  });
});

function DialPrimitiveOrNull(
  dials: readonly {
    id: string;
    startRotation: 0 | 90 | 180 | 270;
    targetRotation: 0 | 90 | 180 | 270;
    startFlip: "none" | "horizontal" | "vertical";
    targetFlip: "none" | "horizontal" | "vertical";
  }[],
  allowFlip: boolean
): DialPrimitive | null {
  const trivial = dials.every(
    (d) => d.startRotation === d.targetRotation && d.startFlip === d.targetFlip
  );
  if (trivial) {
    expect(() => make(dials, allowFlip)).toThrow();
    return null;
  }
  return make(dials, allowFlip);
}
