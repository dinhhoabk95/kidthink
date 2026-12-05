import type { TelemetryEvent } from "../session/contract.js";
import {
  clampConfidence,
  type InputEvent,
  type InputSource,
  type InputVerb,
} from "./event.js";

export type InputRejectionReason =
  | "verb-not-declared"
  | "low-confidence"
  | "out-of-turn";

export type InputGateDecision =
  | { readonly accepted: true; readonly event: InputEvent }
  | {
      readonly accepted: false;
      readonly reason: InputRejectionReason;
    };

/** Kênh thay thế đề nghị khi nhận dạng kém liên tiếp. */
export type InputFallbackChannel = "touch" | "offscreen";

export interface InputFallbackSuggestion {
  readonly source: InputSource;
  readonly channels: readonly InputFallbackChannel[];
  readonly afterRejections: number;
}

export interface InputGateOptions {
  /** Verb activity khai; `null` = chưa khai (phiên dựng tay) thì nhận mọi verb. */
  readonly declaredVerbs: () => readonly InputVerb[] | null;
  /** Ngưỡng tin cậy của activity (0..1); mặc định 0 = nhận hết. */
  readonly minConfidence?: number;
  /** Ở chế độ `turn`: chỉ người đến lượt mới có input. Mặc định ai cũng được. */
  readonly isPlayerActive?: (playerId: string) => boolean;
  /** Số sự kiện kém tin cậy liên tiếp (cùng nguồn) trước khi gợi ý kênh khác. */
  readonly fallbackAfter?: number;
}

export const DEFAULT_FALLBACK_AFTER = 3;
export const MAX_INPUT_DIAGNOSTICS = 200;
export const INPUT_REJECTED_EVENT = "input_rejected";

/**
 * Cổng input của engine: cưỡng chế verb khai báo, ngưỡng tin cậy và lượt chơi.
 * Từ chối KHÔNG ném lỗi và KHÔNG phạt: chỉ ghi một sự kiện chẩn đoán
 * (`input_rejected`, tách khỏi telemetry phiên) để đo, không đụng trẻ.
 */
export class InputGate {
  private readonly options: InputGateOptions;
  private readonly fallbackAfter: number;
  private readonly diagnostics: TelemetryEvent[] = [];
  private readonly lowConfidenceStreak = new Map<InputSource, number>();
  private pendingSuggestion: InputFallbackSuggestion | null = null;

  constructor(options: InputGateOptions) {
    this.options = options;
    this.fallbackAfter = options.fallbackAfter ?? DEFAULT_FALLBACK_AFTER;
  }

  check(event: InputEvent): InputGateDecision {
    if (this.options.isPlayerActive?.(event.playerId) === false) {
      return this.reject(event, "out-of-turn");
    }
    const declared = this.options.declaredVerbs();
    if (declared !== null && !declared.includes(event.verb)) {
      return this.reject(event, "verb-not-declared");
    }
    // Kẹp trước khi so: `NaN < ngưỡng` là false nên NaN sẽ lọt qua cổng.
    if (clampConfidence(event.confidence) < (this.options.minConfidence ?? 0)) {
      this.noteLowConfidence(event.source);
      return this.reject(event, "low-confidence");
    }
    this.lowConfidenceStreak.delete(event.source);
    return { accepted: true, event };
  }

  /** Chẩn đoán đã ghi (không xoá). */
  getDiagnostics(): readonly TelemetryEvent[] {
    return this.diagnostics;
  }

  /** Lấy và xoá gợi ý đổi kênh; chỉ trả một lần cho mỗi chuỗi kém tin cậy. */
  takeFallbackSuggestion(): InputFallbackSuggestion | null {
    const suggestion = this.pendingSuggestion;
    this.pendingSuggestion = null;
    return suggestion;
  }

  private reject(
    event: InputEvent,
    reason: InputRejectionReason
  ): InputGateDecision {
    if (this.diagnostics.length < MAX_INPUT_DIAGNOSTICS) {
      this.diagnostics.push({
        event_name: INPUT_REJECTED_EVENT,
        timestamp_ms: event.timeMs,
        data: {
          verb: event.verb,
          reason,
          source: event.source,
          player_id: event.playerId,
          confidence: event.confidence,
        },
      });
    }
    return { accepted: false, reason };
  }

  private noteLowConfidence(source: InputSource): void {
    const streak = (this.lowConfidenceStreak.get(source) ?? 0) + 1;
    this.lowConfidenceStreak.set(source, streak);
    if (streak === this.fallbackAfter) {
      this.pendingSuggestion = {
        source,
        channels: ["touch", "offscreen"],
        afterRejections: streak,
      };
    }
  }
}
