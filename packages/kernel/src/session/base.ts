import type { Clock } from "../ports/clock.js";
import type {
  ActionResult,
  GameAction,
  KernelSession,
  SessionTelemetry,
  TelemetryEventData,
} from "./contract.js";
import { type PipelineTarget, runActionPipeline } from "./pipeline.js";
import { TelemetryRecorder } from "./recorder.js";

export interface KernelBaseSessionOptions {
  readonly sessionId: string;
  readonly playerId: string;
  readonly clock: Clock;
}

/**
 * Phiên nền headless: telemetry có định danh qua `TelemetryRecorder`, đồng hồ
 * inject, `dispatch` đi qua pipeline ba bước. Lớp con cài `setupEntities`,
 * `validateAction`, và (tuỳ chọn) `toAction`/`commit`.
 */
export abstract class KernelBaseSession<TInput>
  implements KernelSession<TInput>, PipelineTarget<TInput>
{
  protected readonly telemetry: TelemetryRecorder;
  protected isWon = false;
  private completed = false;

  constructor(options: KernelBaseSessionOptions) {
    this.telemetry = new TelemetryRecorder(options);
  }

  abstract setupEntities(): void;
  abstract validateAction(a: GameAction): ActionResult;
  toAction?(input: TInput): GameAction | null;
  commit?(action: GameAction): void;

  checkWinCondition(): boolean {
    return this.isWon;
  }

  isTrialBased(): boolean {
    return false;
  }

  dispatch(input: TInput): ActionResult | undefined {
    return runActionPipeline(this, input, this.isWon);
  }

  recordEvent(eventName: string, data?: TelemetryEventData): void {
    this.telemetry.record(eventName, data);
  }

  getTelemetry(): SessionTelemetry {
    return this.telemetry.snapshot();
  }

  /** Đóng một vòng đã thắng; gọi sau khi ghi sự kiện của hành động thắng. */
  protected winSession(): void {
    this.isWon = true;
    this.completeSession();
  }

  completeSession(): void {
    if (this.completed) {
      return;
    }
    this.completed = true;
    this.telemetry.markEnded();
    this.telemetry.record("game_completed");
  }

  destroy(): void {
    this.telemetry.clear();
  }
}
