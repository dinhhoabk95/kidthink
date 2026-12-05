import {
  ACTION_CORRECT,
  ACTION_IGNORED,
  ACTION_QUIET_OK,
  ACTION_RETRY,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import {
  absoluteFacing,
  type CommandItem,
  type CommandQueueConfig,
  CommandQueueSystem,
  type CommandType,
  type ExecutionResult,
  findShortestSolution,
  MAX_CODE_COMMANDS,
  type RobotState,
} from "@mindkid/play-rules/systems/command-queue-system";
import { z } from "zod";
import type { SequenceRules } from "./sequence-rules.js";

/** Một nhịp chạy chương trình (ms), cùng `GT035_STEP_MS` của legacy. */
export const COMMAND_STEP_MS = 600;

const COMMANDS = [
  "forward",
  "turn_left",
  "turn_right",
  "loop",
  "go_up",
  "go_right",
  "go_down",
  "go_left",
] as const satisfies readonly CommandType[];

const commandSchema = z.enum(COMMANDS);
const cellSchema = z.object({
  col: z.number().int().min(0).max(5),
  row: z.number().int().min(0).max(5),
});

const RELATIVE: ReadonlySet<CommandType> = new Set([
  "forward",
  "turn_left",
  "turn_right",
  "loop",
]);

/**
 * Biến thể `command` (GT-035): xếp hàng thẻ lệnh rồi bấm chạy, robot đi từng nhịp trên lưới có
 * vật cản và vật nhặt; thắng khi chương trình đưa robot tới đích và nhặt đủ. `palette` là bộ lệnh
 * đang có trên khay (adapter đã lọc `loop` và xáo thứ tự); hợp đồng đòi tồn tại một chương trình
 * thắng được trong `maxCommands` lệnh bằng chính bộ lệnh đó, nên màn không thắng được bị từ chối.
 */
export const CommandSchema = z
  .object({
    variant: z.literal("command"),
    grid: z.object({
      rows: z.number().int().min(2).max(6),
      cols: z.number().int().min(2).max(6),
    }),
    start: cellSchema.extend({
      facing: z.enum(["up", "right", "down", "left"]),
    }),
    goal: cellSchema,
    obstacles: z.array(cellSchema).max(8).default([]),
    collectibles: z
      .array(cellSchema.extend({ id: z.string().min(1) }))
      .max(4)
      .default([]),
    palette: z.array(commandSchema).min(1),
    maxCommands: z.number().int().min(1).max(MAX_CODE_COMMANDS).default(8),
    /** `false`: một lần chạy hỏng đóng màn (khớp `allow_retry` của template legacy). */
    allowRetry: z.boolean().default(true),
    /** Thời gian một nhịp robot đi (ms). */
    stepMs: z.number().positive().default(COMMAND_STEP_MS),
  })
  .superRefine((params, ctx) => {
    const { rows, cols } = params.grid;
    const inside = (c: { col: number; row: number }): boolean =>
      c.col < cols && c.row < rows;
    const same = (
      a: { col: number; row: number },
      b: { col: number; row: number }
    ): boolean => a.col === b.col && a.row === b.row;
    if (!(inside(params.start) && inside(params.goal))) {
      ctx.addIssue({
        code: "custom",
        path: ["grid"],
        message: "Ô đầu và ô đích phải nằm trong lưới.",
      });
      return;
    }
    if (same(params.start, params.goal)) {
      ctx.addIssue({
        code: "custom",
        path: ["goal"],
        message: "Ô đầu và ô đích phải khác nhau.",
      });
      return;
    }
    const badObstacle = params.obstacles.some(
      (o) => !inside(o) || same(o, params.start) || same(o, params.goal)
    );
    const badCollectible = params.collectibles.some(
      (c) => !inside(c) || same(c, params.goal)
    );
    if (badObstacle || badCollectible) {
      ctx.addIssue({
        code: "custom",
        path: ["obstacles"],
        message:
          "Vật cản không được đè ô đầu/đích, vật nhặt không được đè ô đích, mọi ô phải nằm trong lưới.",
      });
      return;
    }
    const hasAbsolute = params.palette.some((c) => absoluteFacing(c) !== null);
    if (hasAbsolute && params.palette.some((c) => RELATIVE.has(c))) {
      ctx.addIssue({
        code: "custom",
        path: ["palette"],
        message:
          "BR-E035-15: lệnh tuyệt đối (go_*) không đi cùng lệnh tương đối hay loop.",
      });
      return;
    }
    if (findShortestSolution(toQueueConfig(params), params.palette) === null) {
      ctx.addIssue({
        code: "custom",
        path: ["palette"],
        message:
          "Không có chương trình thắng được (tới đích, nhặt đủ, không đâm vật cản) trong maxCommands lệnh bằng bộ lệnh này: màn không thắng được.",
      });
    }
  });

export type CommandParams = z.output<typeof CommandSchema>;

function toQueueConfig(
  params: Pick<
    CommandParams,
    "grid" | "start" | "goal" | "obstacles" | "collectibles" | "maxCommands"
  >
): CommandQueueConfig {
  return {
    rows: params.grid.rows,
    cols: params.grid.cols,
    start: { ...params.start },
    goal: { ...params.goal },
    obstacles: params.obstacles.map((o) => ({ ...o })),
    collectibles: params.collectibles.map((c) => ({ ...c })),
    maxCommands: params.maxCommands,
  };
}

type ExecutionStep = ExecutionResult["steps"][number];

const ADD_ACTIONS: ReadonlySet<string> = new Set([
  "add_command",
  "tap_command",
  "command",
]);
const REMOVE_ACTIONS: ReadonlySet<string> = new Set(["remove_command", "undo"]);
const CLEAR_ACTIONS: ReadonlySet<string> = new Set(["clear_commands", "reset"]);
const RUN_ACTIONS: ReadonlySet<string> = new Set(["run_program", "run"]);

function isCommandType(value: string): value is CommandType {
  return (COMMANDS as readonly string[]).includes(value);
}

interface Payload {
  readonly command: CommandType | undefined;
  readonly index: number | undefined;
}

function readPayload(action: GameAction): Payload {
  const data = action.data;
  if (typeof data !== "object" || data === null) {
    return { command: undefined, index: undefined };
  }
  const rawCommand = Reflect.get(data, "command");
  const rawIndex = Reflect.get(data, "index");
  return {
    command:
      typeof rawCommand === "string" && isCommandType(rawCommand)
        ? rawCommand
        : undefined,
    index: typeof rawIndex === "number" ? rawIndex : undefined,
  };
}

export class CommandRules implements SequenceRules {
  private readonly params: CommandParams;
  private readonly queueSystem: CommandQueueSystem;
  private robot: RobotState;
  private executing = false;
  private result: ExecutionResult | null = null;
  private steps: readonly ExecutionStep[] = [];
  private owners: readonly number[] = [];
  private cursor = 0;
  private clockMs = 0;
  private phase: "running" | "bump" = "running";
  private collected: string[] = [];
  private activeIndex: number | null = null;
  private won = false;
  private closed = false;
  private wrongCount = 0;

  constructor(params: CommandParams) {
    this.params = params;
    this.queueSystem = new CommandQueueSystem(toQueueConfig(params));
    this.robot = { ...params.start };
  }

  get isWon(): boolean {
    return this.won;
  }

  get isClosed(): boolean {
    return this.closed;
  }

  /** Số lần chạy hỏng. Chỉ có ở primitive (legacy chỉ ghi telemetry `program_failed`). */
  get wrongAttempts(): number {
    return this.wrongCount;
  }

  /** Hàng lệnh hiện tại. */
  get queue(): readonly CommandItem[] {
    return this.queueSystem.queue;
  }

  get robotState(): RobotState {
    return this.robot;
  }

  get isExecuting(): boolean {
    return this.executing;
  }

  get collectedIds(): readonly string[] {
    return this.collected;
  }

  /** Lệnh trong hàng đang được tô sáng lúc chạy (`null` khi không chạy). */
  get activeCommandIndex(): number | null {
    return this.activeIndex;
  }

  reset(): void {
    this.queueSystem.clear();
    this.robot = { ...this.params.start };
    this.executing = false;
    this.result = null;
    this.steps = [];
    this.owners = [];
    this.cursor = 0;
    this.clockMs = 0;
    this.phase = "running";
    this.collected = [];
    this.activeIndex = null;
    this.won = false;
    this.closed = false;
    this.wrongCount = 0;
  }

  isAcceptingInput(): boolean {
    return !(this.won || this.closed);
  }

  checkWin(): boolean {
    return this.won;
  }

  private get count(): number {
    return this.queueSystem.commandCount;
  }

  validate(action: GameAction): ActionResult {
    if (!this.isAcceptingInput()) {
      return ACTION_IGNORED;
    }
    const { type } = action;
    const { command } = readPayload(action);
    if (ADD_ACTIONS.has(type)) {
      return this.executing ||
        command === undefined ||
        !this.params.palette.includes(command) ||
        this.count >= this.params.maxCommands
        ? ACTION_IGNORED
        : ACTION_QUIET_OK;
    }
    if (REMOVE_ACTIONS.has(type)) {
      return this.executing || this.count === 0
        ? ACTION_IGNORED
        : ACTION_QUIET_OK;
    }
    if (CLEAR_ACTIONS.has(type)) {
      return this.executing ? ACTION_IGNORED : ACTION_QUIET_OK;
    }
    if (RUN_ACTIONS.has(type)) {
      return this.executing || this.count === 0
        ? ACTION_IGNORED
        : ACTION_QUIET_OK;
    }
    if (type === "stop_program") {
      return this.executing ? ACTION_QUIET_OK : ACTION_IGNORED;
    }
    return ACTION_IGNORED;
  }

  commit(action: GameAction): void {
    if (!this.isAcceptingInput()) {
      return;
    }
    const { type } = action;
    const { command, index } = readPayload(action);
    if (ADD_ACTIONS.has(type)) {
      this.addCommand(command);
    } else if (REMOVE_ACTIONS.has(type)) {
      this.removeCommand(index);
    } else if (CLEAR_ACTIONS.has(type)) {
      if (!this.executing) {
        this.queueSystem.clear();
        this.robot = { ...this.params.start };
      }
    } else if (RUN_ACTIONS.has(type)) {
      this.run();
    } else if (type === "stop_program") {
      this.stop();
    }
  }

  private addCommand(command: CommandType | undefined): void {
    if (
      command === undefined ||
      this.executing ||
      !this.params.palette.includes(command)
    ) {
      return;
    }
    this.queueSystem.addCommand({ type: command });
  }

  private removeCommand(index: number | undefined): void {
    if (this.executing || this.count === 0) {
      return;
    }
    const at = typeof index === "number" && index >= 0 ? index : this.count - 1;
    this.queueSystem.removeCommand(at);
  }

  /** Mỗi lệnh mở ra bao nhiêu bước: `loop` lặp lại lệnh trước nó `count - 1` lần. */
  private ownersOfExpandedSteps(): number[] {
    const owners: number[] = [];
    this.queueSystem.queue.forEach((cmd, i) => {
      const repeats =
        cmd.type === "loop" ? Math.max(1, (cmd.count ?? 2) - 1) : 1;
      for (let r = 0; r < repeats; r++) {
        owners.push(i);
      }
    });
    return owners;
  }

  private run(): void {
    if (this.executing || this.count === 0) {
      return;
    }
    const result = this.queueSystem.run();
    this.result = result;
    this.steps = result.steps;
    this.owners = this.ownersOfExpandedSteps();
    this.cursor = 0;
    this.clockMs = 0;
    this.phase = "running";
    this.robot = { ...this.params.start };
    this.collected = [];
    this.activeIndex = null;
    this.executing = true;
  }

  private stop(): void {
    if (!this.executing) {
      return;
    }
    this.robot = { ...this.params.start };
    this.collected = [];
    this.activeIndex = null;
    this.executing = false;
    this.result = null;
    this.steps = [];
    this.owners = [];
    this.cursor = 0;
    this.clockMs = 0;
    this.phase = "running";
  }

  /** Mỗi `stepMs` robot đi một bước; hết bước thì chốt thắng/hỏng (trả phán quyết). */
  tick(deltaMs: number): ActionResult | null {
    if (!(this.executing && this.result)) {
      return null;
    }
    this.clockMs += deltaMs;
    while (this.clockMs >= this.params.stepMs) {
      this.clockMs -= this.params.stepMs;
      const verdict = this.advance(this.result);
      if (verdict) {
        return verdict;
      }
      if (!this.executing) {
        return null;
      }
    }
    return null;
  }

  private advance(result: ExecutionResult): ActionResult | null {
    if (this.phase === "bump") {
      this.executing = false;
      this.activeIndex = null;
      if (this.params.allowRetry) {
        this.robot = { ...this.params.start };
        this.collected = [];
      } else {
        this.closed = true;
      }
      return null;
    }
    const step = this.steps[this.cursor];
    if (step) {
      this.robot = { ...step.toState };
      if (step.collectedId && !this.collected.includes(step.collectedId)) {
        this.collected = [...this.collected, step.collectedId];
      }
      this.activeIndex = this.owners[step.stepIndex] ?? null;
      this.cursor += 1;
      return null;
    }
    return this.finish(result);
  }

  private finish(result: ExecutionResult): ActionResult {
    if (result.success) {
      this.executing = false;
      this.activeIndex = null;
      this.won = true;
      return ACTION_CORRECT;
    }
    this.wrongCount += 1;
    this.robot = { ...result.finalState };
    this.activeIndex =
      result.failedAtStep === undefined
        ? null
        : (this.owners[result.failedAtStep] ?? null);
    this.phase = "bump";
    return ACTION_RETRY;
  }
}
