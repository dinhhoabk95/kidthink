import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { PairingMechanic } from "@mindkid/play-rules/mechanics/pairing-mechanic";
import { z } from "zod";
import { readDataString } from "../shared.js";
import type { PairRules } from "./pair-rules.js";

const matchPairSchema = z.object({
  id: z.string().min(1),
  leftId: z.string().min(1),
  rightId: z.string().min(1),
  /**
   * Hai vật cùng phía có cùng `*Key` nhìn giống hệt nhau nên ghép đổi chỗ được: ghép trái A
   * với phải của cặp B vẫn đúng khi hai vế phải (hoặc hai vế trái) giống nhau (GT-005).
   */
  leftKey: z.string().min(1).optional(),
  rightKey: z.string().min(1).optional(),
});

/** Biến thể `match`: nối từng vật bên trái với vật bên phải (GT-005). */
export const MatchSchema = z.object({
  variant: z.literal("match"),
  pairs: z.array(matchPairSchema).min(2),
  allowRetry: z.boolean().default(true),
});

export type MatchParams = z.output<typeof MatchSchema>;

interface ActivePair {
  readonly id: string;
  readonly leftId: string;
  readonly rightId: string;
}

interface Resolution {
  readonly next: readonly ActivePair[];
}

const MATCH_ACTION = "match_pair";

export class MatchRules implements PairRules {
  private readonly mechanic = new PairingMechanic();
  private readonly leftKeys: ReadonlyMap<string, string>;
  private readonly rightKeys: ReadonlyMap<string, string>;
  private active: readonly ActivePair[] = [];
  private won = false;
  private closed = false;
  private wrongCount = 0;

  private readonly params: MatchParams;

  constructor(params: MatchParams) {
    this.params = params;
    this.leftKeys = new Map(
      params.pairs.flatMap((p) =>
        p.leftKey === undefined ? [] : [[p.leftId, p.leftKey] as const]
      )
    );
    this.rightKeys = new Map(
      params.pairs.flatMap((p) =>
        p.rightKey === undefined ? [] : [[p.rightId, p.rightKey] as const]
      )
    );
    this.reset();
  }

  get isWon(): boolean {
    return this.won;
  }

  get isClosed(): boolean {
    return this.closed;
  }

  get wrongAttempts(): number {
    return this.wrongCount;
  }

  isAcceptingInput(): boolean {
    return !(this.won || this.closed);
  }

  getMatchCount(): number {
    return this.mechanic.countMatched();
  }

  /** Vật trái đã ghép -> vật phải. */
  getMatchedPairs(): ReadonlyMap<string, string> {
    return this.mechanic.getMatchedPairs();
  }

  reset(): void {
    this.mechanic.reset();
    this.active = this.params.pairs.map((p) => ({
      id: p.id,
      leftId: p.leftId,
      rightId: p.rightId,
    }));
    this.won = false;
    this.closed = false;
    this.wrongCount = 0;
  }

  tick(_deltaMs: number): void {
    // `match` không có thời gian.
  }

  private sameKey(
    keys: ReadonlyMap<string, string>,
    a: string,
    b: string
  ): boolean {
    const keyA = keys.get(a);
    return keyA !== undefined && keyA === keys.get(b);
  }

  /** Cặp (trái, phải) có ghép được không; `null` = không. Cùng `resolveEquivalentMatch` của GT-005. */
  private resolve(leftId: string, rightId: string): Resolution | null {
    if (
      this.mechanic.isLeftMatched(leftId) ||
      this.mechanic.isRightMatched(rightId)
    ) {
      return null;
    }
    const pairA = this.active.find(
      (p) => p.leftId === leftId && !this.mechanic.isLeftMatched(p.leftId)
    );
    const pairB = this.active.find(
      (p) => p.rightId === rightId && !this.mechanic.isRightMatched(p.rightId)
    );
    if (!(pairA && pairB)) {
      return null;
    }
    if (pairA.id === pairB.id) {
      return { next: this.active };
    }
    const interchangeable =
      this.sameKey(this.rightKeys, pairA.rightId, pairB.rightId) ||
      this.sameKey(this.leftKeys, pairA.leftId, pairB.leftId);
    if (!interchangeable) {
      return null;
    }
    return {
      next: this.active.map((p) => {
        if (p.id === pairA.id) {
          return { ...pairA, rightId: pairB.rightId };
        }
        return p.id === pairB.id ? { ...pairB, rightId: pairA.rightId } : p;
      }),
    };
  }

  private payload(
    action: GameAction
  ): { readonly leftId: string; readonly rightId: string } | null {
    if (action.type !== MATCH_ACTION) {
      return null;
    }
    const leftId = readDataString(action, "left_item_id");
    const rightId = readDataString(action, "right_item_id");
    return leftId && rightId ? { leftId, rightId } : null;
  }

  validate(action: GameAction): ActionResult {
    const target = this.payload(action);
    if (
      !target ||
      this.mechanic.isLeftMatched(target.leftId) ||
      this.mechanic.isRightMatched(target.rightId)
    ) {
      return ACTION_IGNORED;
    }
    return this.resolve(target.leftId, target.rightId)
      ? ACTION_CORRECT
      : ACTION_RETRY;
  }

  commit(action: GameAction): void {
    const target = this.payload(action);
    if (
      !target ||
      this.mechanic.isLeftMatched(target.leftId) ||
      this.mechanic.isRightMatched(target.rightId)
    ) {
      return;
    }
    const resolution = this.resolve(target.leftId, target.rightId);
    if (resolution) {
      this.active = resolution.next;
      this.mechanic.match(target.leftId, target.rightId);
      if (this.isComplete()) {
        this.won = true;
      }
      return;
    }
    this.wrongCount += 1;
    if (!this.params.allowRetry) {
      this.closed = true;
    }
  }

  private isComplete(): boolean {
    return this.mechanic.isPairingComplete(
      this.active.map((p) => ({ leftId: p.leftId, rightId: p.rightId }))
    );
  }
}
