import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_QUIET_OK,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { z } from "zod";
import { readRawNumber, readRawString } from "../shared.js";
import type { PlaceRules } from "./place-rules.js";

/** Bớt `removeCount` vật khỏi nhóm rồi chọn số còn lại (GT-029). */
export const RemoveSchema = z
  .object({
    items: z.array(z.object({ id: z.string().min(1) })).min(2),
    removeCount: z.number().int().min(1),
    options: z
      .array(
        z.object({
          id: z.string().min(1),
          value: z.number().int().min(0),
          isCorrect: z.boolean(),
        })
      )
      .min(2),
  })
  .superRefine((params, ctx) => {
    if (params.removeCount >= params.items.length) {
      ctx.addIssue({
        code: "custom",
        path: ["removeCount"],
        message: "removeCount phải nhỏ hơn số vật ban đầu.",
      });
    }
    const correct = params.options.filter((o) => o.isCorrect);
    const expected = params.items.length - params.removeCount;
    if (correct.length !== 1 || correct[0]?.value !== expected) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message:
          "Phải có đúng 1 đáp án đúng và giá trị của nó bằng số vật còn lại.",
      });
    }
  });

export type RemoveParams = z.input<typeof RemoveSchema>;
type ParsedRemove = z.output<typeof RemoveSchema>;

const ITEM_ACTIONS = new Set(["remove_item", "tap_item", "select_item"]);
const OPTION_ACTIONS = new Set(["select_option", "choose_answer"]);
const REMOVED_TARGET = "removed";

export class RemoveRules implements PlaceRules {
  private readonly removed = new Set<string>();
  private won = false;
  private closed = false;
  private wrongCount = 0;

  private readonly params: ParsedRemove;
  private readonly allowRetry: boolean;

  constructor(params: ParsedRemove, allowRetry: boolean) {
    this.params = params;
    this.allowRetry = allowRetry;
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

  getPlacements(): ReadonlyMap<string, string> {
    return new Map([...this.removed].map((id) => [id, REMOVED_TARGET]));
  }

  getProgress(): number {
    return this.removed.size;
  }

  reset(): void {
    this.removed.clear();
    this.won = false;
    this.closed = false;
    this.wrongCount = 0;
  }

  private itemId(action: GameAction): string | undefined {
    return readRawString(action, "item_id") ?? readRawString(action, "id");
  }

  /** Cùng `handleOptionSelection` của GT-029: id (`option_id`/`id`/`opt_<value>`) hoặc giá trị. */
  private resolveOption(
    action: GameAction
  ): ParsedRemove["options"][number] | undefined {
    const value = readRawNumber(action, "value");
    const optionId =
      readRawString(action, "option_id") ??
      readRawString(action, "id") ??
      (value === undefined ? "" : `opt_${value}`);
    return this.params.options.find(
      (o) => o.id === optionId || (value !== undefined && o.value === value)
    );
  }

  private get removalDone(): boolean {
    return this.removed.size >= this.params.removeCount;
  }

  validate(action: GameAction): ActionResult {
    if (ITEM_ACTIONS.has(action.type)) {
      const id = this.itemId(action);
      if (!(id && this.params.items.some((item) => item.id === id))) {
        return ACTION_IGNORED;
      }
      if (this.removed.has(id)) {
        return ACTION_QUIET_OK;
      }
      return this.removalDone ? ACTION_RETRY : ACTION_QUIET_OK;
    }
    if (OPTION_ACTIONS.has(action.type)) {
      const option = this.resolveOption(action);
      if (!option) {
        return ACTION_IGNORED;
      }
      if (!this.removalDone) {
        return ACTION_QUIET_OK;
      }
      return option.isCorrect ? ACTION_CORRECT : ACTION_RETRY;
    }
    return ACTION_IGNORED;
  }

  commit(action: GameAction): void {
    if (ITEM_ACTIONS.has(action.type)) {
      const id = this.itemId(action);
      if (id !== undefined) {
        this.commitItem(id);
      }
    } else if (OPTION_ACTIONS.has(action.type)) {
      this.commitOption(action);
    }
  }

  /** Chạm vật đã bớt thì trả lại; đã đủ số bớt mà bớt thêm là sai. */
  private commitItem(id: string): void {
    if (!this.params.items.some((item) => item.id === id)) {
      return;
    }
    if (this.removed.has(id)) {
      this.removed.delete(id);
      return;
    }
    if (this.removalDone) {
      this.noteWrong();
      return;
    }
    this.removed.add(id);
  }

  private commitOption(action: GameAction): void {
    const option = this.resolveOption(action);
    if (!(option && this.removalDone)) {
      return;
    }
    if (option.isCorrect) {
      this.won = true;
      return;
    }
    this.noteWrong();
  }

  private noteWrong(): void {
    this.wrongCount += 1;
    if (!this.allowRetry) {
      this.closed = true;
    }
  }
}
