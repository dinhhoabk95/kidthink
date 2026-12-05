import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import {
  type TracePoint,
  TraceSystem,
} from "@mindkid/play-rules/systems/trace-system";
import { z } from "zod";
import type { StrokeRules } from "./stroke-rules.js";

const STAGE_WIDTH = 960;
const STAGE_HEIGHT = 540;

const waypointSchema = z.object({
  id: z.string().min(1),
  x: z.number().int().min(0).max(STAGE_WIDTH),
  y: z.number().int().min(0).max(STAGE_HEIGHT),
  /** Thứ tự phải đi qua (nhỏ trước); không trùng giữa hai điểm. */
  order: z.number().int().min(0),
});

/**
 * Biến thể `trace`: nối các điểm neo theo thứ tự bằng nét vẽ (GT-024). Một điểm chạm (hoặc điểm
 * trên nét) trong dung sai của điểm đích hiện tại thì đi tiếp; thắng khi qua hết các điểm.
 */
export const TraceSchema = z
  .object({
    variant: z.literal("trace"),
    waypoints: z.array(waypointSchema).min(2).max(12),
    /** Dung sai (px logic) quanh điểm đích. */
    tolerancePx: z.number().int().min(16).max(80).default(40),
    /** `false`: một lần chạm nhầm điểm đóng màn (khớp `allow_retry` của template legacy). */
    allowRetry: z.boolean().default(true),
  })
  .superRefine((params, ctx) => {
    const ids = params.waypoints.map((w) => w.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: "custom",
        path: ["waypoints"],
        message: "id điểm trùng nhau.",
      });
    }
    const orders = params.waypoints.map((w) => w.order);
    if (new Set(orders).size !== orders.length) {
      ctx.addIssue({
        code: "custom",
        path: ["waypoints"],
        message: "Thứ tự điểm trùng nhau: không rõ điểm nào đi trước.",
      });
    }
  });

export type TraceParams = z.output<typeof TraceSchema>;

function readNum(data: GameAction["data"], key: string): number | null {
  if (typeof data !== "object" || data === null) {
    return null;
  }
  const value = Reflect.get(data, key);
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readPoints(data: GameAction["data"], key: string): TracePoint[] {
  if (typeof data !== "object" || data === null) {
    return [];
  }
  const raw = Reflect.get(data, key);
  if (!Array.isArray(raw)) {
    return [];
  }
  const out: TracePoint[] = [];
  for (const item of raw) {
    if (typeof item === "object" && item !== null) {
      const x = Reflect.get(item, "x");
      const y = Reflect.get(item, "y");
      if (typeof x === "number" && typeof y === "number") {
        out.push({ x, y });
      }
    }
  }
  return out;
}

const POINT_ACTIONS: ReadonlySet<string> = new Set([
  "trace_point",
  "point_touched",
]);

export class TraceRules implements StrokeRules {
  private readonly params: TraceParams;
  private readonly system = new TraceSystem();
  private won = false;
  private closed = false;
  private wrongCount = 0;

  constructor(params: TraceParams) {
    this.params = params;
    this.reset();
  }

  reset(): void {
    this.system.init(this.params.waypoints, this.params.tolerancePx);
    this.won = false;
    this.closed = false;
    this.wrongCount = 0;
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

  /** Chỉ số điểm đích hiện tại (số điểm đã qua). */
  get currentIndex(): number {
    return this.system.getCurrentOrderIndex();
  }

  get totalWaypoints(): number {
    return this.system.getTotalWaypoints();
  }

  isAcceptingInput(): boolean {
    return !(this.won || this.closed);
  }

  checkWin(): boolean {
    return !this.closed && this.system.isComplete();
  }

  validate(action: GameAction): ActionResult {
    if (!this.isAcceptingInput()) {
      return ACTION_IGNORED;
    }
    if (action.type === "tap_waypoint") {
      const hit = readNum(action.data, "index");
      const stroke = readPoints(action.data, "strokePoints");
      const expected = this.system.getCurrentOrderIndex();
      return hit !== null &&
        hit >= 0 &&
        (hit !== expected || stroke.length >= 2)
        ? ACTION_RETRY
        : ACTION_IGNORED;
    }
    if (POINT_ACTIONS.has(action.type)) {
      const x = readNum(action.data, "x");
      const y = readNum(action.data, "y");
      const target = this.system.getCurrentTargetWaypoint();
      if (x === null || y === null || !target) {
        return ACTION_IGNORED;
      }
      return Math.hypot(target.x - x, target.y - y) <= this.params.tolerancePx
        ? ACTION_CORRECT
        : ACTION_RETRY;
    }
    if (action.type === "trace_multi") {
      return readPoints(action.data, "points").length >= 2
        ? ACTION_CORRECT
        : ACTION_IGNORED;
    }
    return ACTION_IGNORED;
  }

  private onPoint(point: TracePoint): void {
    if (!this.isAcceptingInput()) {
      return;
    }
    const result = this.system.checkPoint(point);
    if (result.valid && result.reachedWaypointId && result.isComplete) {
      this.won = true;
    }
  }

  commit(action: GameAction): void {
    if (!this.isAcceptingInput()) {
      return;
    }
    if (action.type === "tap_waypoint") {
      this.wrongCount += 1;
      if (!this.params.allowRetry) {
        this.closed = true;
      }
      return;
    }
    if (action.type === "trace_multi") {
      for (const point of readPoints(action.data, "points")) {
        this.onPoint(point);
      }
      return;
    }
    if (POINT_ACTIONS.has(action.type)) {
      const x = readNum(action.data, "x");
      const y = readNum(action.data, "y");
      if (x !== null && y !== null) {
        this.onPoint({ x, y });
      }
    }
  }

  /** Không có luật theo thời gian: legacy `update` chỉ chạy hiệu ứng nháy và bước chân kiến. */
  tick(_deltaMs: number): void {
    // Không có gì để làm.
  }
}
