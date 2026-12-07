import type { GameAction } from "@mindkid/kernel";
import { z } from "zod";
import type { IntroVoice } from "./intro-voice.js";

const MAX_STEPS = 96;
export const MAX_REPLAYS = 3;
/** Số lần chọn sai cùng một vật mà `requiresReintro` thì hoãn vật đó và đi tiếp. */
export const MISS_LIMIT = 3;

const idSchema = z.string().min(1);

const presentStep = z.object({
  action: z.literal("present"),
  targetId: idSchema,
  /** Lời dẫn riêng của thẻ (chỉ đi vào yêu cầu đọc, không đổi luật). */
  narrationLine: z.string().optional(),
});

const echoStep = z.object({
  action: z.literal("echo"),
  targetId: idSchema,
  /** Số lần nghe lại tối đa. */
  repeatCount: z.number().int().min(1).max(MAX_REPLAYS).default(1),
  /** Lời mời nói theo (chỉ đi vào yêu cầu đọc). */
  promptLine: z.string().optional(),
});

const recogniseStep = z.object({
  action: z.literal("recognise"),
  targetId: idSchema,
  distractorIds: z.array(idSchema).min(1).max(3),
  /** Câu hỏi của bước: có câu hỏi (hoặc lời dẫn mở bài) thì bước đọc và khoá input tới khi đọc xong. */
  promptLine: z.string().optional(),
});

const linkStep = z.object({
  action: z.literal("link"),
  sourceId: idSchema,
  targetId: idSchema,
  promptLine: z.string().optional(),
});

const recallStep = z.object({
  action: z.literal("recall"),
  targetId: idSchema,
  optionIds: z.array(idSchema).min(2).max(4),
  /** Đáp án đúng nếu khác `targetId`. */
  correctId: idSchema.optional(),
  promptLine: z.string().optional(),
});

export const ConceptStepSchema = z.discriminatedUnion("action", [
  presentStep,
  echoStep,
  recogniseStep,
  linkStep,
  recallStep,
]);

export type ConceptStep = z.output<typeof ConceptStepSchema>;

export function recallCorrectId(
  step: Extract<ConceptStep, { action: "recall" }>
): string {
  return step.correctId ?? step.targetId;
}

function stepIssue(step: ConceptStep): string | null {
  switch (step.action) {
    case "recognise":
      return step.distractorIds.includes(step.targetId) ||
        new Set(step.distractorIds).size !== step.distractorIds.length
        ? "Vật gây nhiễu lặp hoặc trùng vật đích: đáp án mơ hồ."
        : null;
    case "link":
      return step.sourceId === step.targetId ? "Hai đầu nối trùng nhau." : null;
    case "recall":
      return !step.optionIds.includes(recallCorrectId(step)) ||
        new Set(step.optionIds).size !== step.optionIds.length
        ? "Phương án recall lặp hoặc không chứa đáp án đúng: màn không thắng được."
        : null;
    default:
      return null;
  }
}

const MAX_SEGMENTS = 8;

const segmentSchema = z.object({
  id: idSchema,
  steps: z.array(ConceptStepSchema).min(1).max(MAX_STEPS),
  isReview: z.boolean().default(false),
  /** Lời dẫn cảnh, đọc một lần ở bước đầu của phân đoạn (cắt khoảng trắng). */
  sceneCue: z.string().optional(),
  /** Lời mốc, đọc trước bước đầu của phân đoạn KẾ TIẾP khi xong phân đoạn này. */
  milestoneLine: z.string().optional(),
  /** Số chất liệu của phân đoạn (chỉ để ghi sự kiện `segment_started`). */
  assetCount: z.number().int().min(0).optional(),
});

export type ConceptSegment = z.output<typeof segmentSchema>;

/**
 * Biến thể `concept`: làm quen khái niệm theo chuỗi bước (GT-000).
 */
export const ConceptSchema = z
  .object({
    variant: z.literal("concept"),
    steps: z.array(ConceptStepSchema).max(MAX_STEPS).default([]),
    segments: z.array(segmentSchema).min(1).max(MAX_SEGMENTS).optional(),
    /** Chọn sai cùng một vật `MISS_LIMIT` lần thì hoãn vật đó và đi tiếp. */
    requiresReintro: z.boolean().default(false),
    /** Bước bắt đầu (tiếp tục bài dở, chỉ với `steps` phẳng); nếu ngoài chuỗi thì màn thắng sẵn. */
    startStep: z.number().int().min(0).default(0),
    /**
     * Phân đoạn tiếp tục bài dở (chỉ với `segments`). Như legacy: giá trị không nguyên, bằng 0 hoặc
     * ngoài chuỗi phân đoạn thì rơi về phân đoạn đầu.
     */
    resumeSegment: z.number().optional(),
    /** Khung chuyện đọc một lần ở bước đầu của bài (không đọc khi bài bắt đầu giữa chừng). */
    storyLine: z.string().min(1).optional(),
  })
  .superRefine((params, ctx) => {
    const hasSteps = params.steps.length > 0;
    if (hasSteps === (params.segments !== undefined)) {
      ctx.addIssue({
        code: "custom",
        path: ["steps"],
        message: "Khai đúng một trong `steps` (không rỗng) hoặc `segments`.",
      });
      return;
    }
    if (params.segments) {
      if (params.startStep !== 0) {
        ctx.addIssue({
          code: "custom",
          path: ["startStep"],
          message:
            "`startStep` chỉ dùng với `steps` phẳng; dùng `resumeSegment`.",
        });
      }
      const ids = params.segments.map((seg) => seg.id);
      if (new Set(ids).size !== ids.length) {
        ctx.addIssue({
          code: "custom",
          path: ["segments"],
          message: "id phân đoạn trùng nhau.",
        });
      }
    } else if (params.startStep >= params.steps.length) {
      ctx.addIssue({
        code: "custom",
        path: ["startStep"],
        message: "Bước bắt đầu nằm ngoài chuỗi bước: màn thắng sẵn.",
      });
    }
    const all = params.segments
      ? params.segments.flatMap((seg) => seg.steps)
      : params.steps;
    for (const [index, step] of all.entries()) {
      const message = stepIssue(step);
      if (message) {
        ctx.addIssue({ code: "custom", path: ["steps", index], message });
      }
    }
  });

export type ConceptParams = z.output<typeof ConceptSchema>;

export type ConceptPayload = Record<string, string | boolean | number>;
export type ConceptRoute =
  | "prev"
  | "replay_echo"
  | "replay_present"
  | "advance"
  | "step";

/** Chỉ giữ trường nguyên thuỷ của `data` (như legacy `readGT000ActionPayload`). */
export function readConceptPayload(action: GameAction): ConceptPayload {
  const data = action.data;
  if (typeof data !== "object" || data === null) {
    return {};
  }
  const out: ConceptPayload = {};
  for (const [key, value] of Object.entries(data)) {
    if (
      typeof value === "string" ||
      typeof value === "boolean" ||
      typeof value === "number"
    ) {
      out[key] = value;
    }
  }
  return out;
}

export function routeConceptAction(
  payload: ConceptPayload,
  step: ConceptStep
): ConceptRoute {
  if (payload.intent === "prev") {
    return "prev";
  }
  if (payload.intent === "replay") {
    if (step.action === "echo") {
      return "replay_echo";
    }
    if (step.action === "present") {
      return "replay_present";
    }
  }
  if (
    payload.intent === "advance" &&
    (step.action === "present" || step.action === "echo")
  ) {
    return "advance";
  }
  return "step";
}

/** `item_id` rồi `asset_id`, chỉ nhận chuỗi; không có thì chuỗi rỗng. */
export function strictAssetId(payload: ConceptPayload): string {
  const item = payload.item_id;
  if (typeof item === "string") {
    return item;
  }
  const asset = payload.asset_id;
  return typeof asset === "string" ? asset : "";
}

/** Như `strictAssetId` nhưng ép kiểu qua `String` (đường chấm của bước `recognise`). */
export function looseAssetId(payload: ConceptPayload): string {
  return String(payload.item_id ?? payload.asset_id ?? "");
}

export function isLinkMatch(
  payload: ConceptPayload,
  step: Extract<ConceptStep, { action: "link" }>
): boolean {
  const source = String(payload.source_id ?? "");
  const target = String(payload.target_id ?? "");
  return (
    (source === step.sourceId && target === step.targetId) ||
    (source === step.targetId && target === step.sourceId)
  );
}

/** Sự kiện phân đoạn (như `intro_segment_started`/`intro_segment_completed` của legacy). */
export type IntroSegmentEvent =
  | {
      readonly kind: "segment_started";
      readonly segmentId: string;
      readonly segmentIndex: number;
      readonly assetCount: number | null;
      readonly isReview: boolean;
    }
  | {
      readonly kind: "segment_completed";
      readonly segmentId: string;
      readonly segmentIndex: number;
      readonly missCount: number;
    };

export interface ConceptRulesInit {
  /** Chuỗi phẳng (một phân đoạn ngầm `seg_1`); bỏ trống khi dùng `segments`. */
  readonly steps?: readonly ConceptStep[];
  readonly segments?: readonly ConceptSegment[];
  readonly startStep: number;
  readonly requiresReintro: boolean;
  readonly resumeSegment?: number | undefined;
  readonly storyLine?: string | undefined;
  readonly voice?: IntroVoice;
  /** Trần chờ câu hỏi đọc xong; mặc định `INTRO_PROMPT_SETTLE_TIMEOUT_MS`. */
  readonly settleTimeoutMs?: number;
}

/** Phân đoạn mà adapter/test nhìn thấy: phẳng thành một phân đoạn `seg_1`. */
const IMPLICIT_SEGMENT_ID = "seg_1";

export function pickConceptSteps(
  init: ConceptRulesInit
): readonly ConceptSegment[] {
  if (init.segments) {
    return init.segments;
  }
  return [
    {
      id: IMPLICIT_SEGMENT_ID,
      steps: [...(init.steps ?? [])],
      isReview: false,
    },
  ];
}
