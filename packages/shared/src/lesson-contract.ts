import { z } from "zod";

/**
 * Hợp đồng lesson (specs `lesson-kinds`, `pedagogy-principles`, `learning-approaches`,
 * change `pedagogy-taxonomy`). Đây là hợp đồng khai báo; lesson thật nằm ở
 * `packages/content/src/lessons/<kind>/*.json` và được cổng `pedagogy-principles`
 * (`packages/taxonomy/tests/gates/pedagogy-principles.test.ts`) quét.
 *
 * Khóa lesson/skill là slug kebab-case nối bằng dấu chấm, KHÔNG chữ số định danh
 * (`taxonomy-domains`). Việc kiểm domain/strand hợp lệ do `@mindkid/taxonomy` đảm nhiệm
 * (shared không phụ thuộc taxonomy); ở đây chỉ kiểm hình dạng.
 */

export const LESSON_KINDS = ["activity", "studio", "offscreen"] as const;
export type LessonKind = (typeof LESSON_KINDS)[number];

/** Kênh hỗ trợ của lesson. */
export const LESSON_CHANNELS = [
  "touch",
  "draw",
  "voice",
  "camera",
  "sound",
] as const;
export type LessonChannel = (typeof LESSON_CHANNELS)[number];

/** Kênh thay thế hợp lệ cho lesson dùng camera. */
export const CAMERA_ALTERNATIVES = ["touch", "offscreen"] as const;
export type CameraAlternative = (typeof CAMERA_ALTERNATIVES)[number];

/** Năm đặc tính playful learning (`pedagogy-principles`). */
export const PLAYFULNESS_TRAITS = [
  "joyful",
  "meaningful",
  "actively-engaging",
  "iterative",
  "socially-interactive",
] as const;
export type PlayfulnessTrait = (typeof PLAYFULNESS_TRAITS)[number];

/** Trục chéo `learning-approaches`: tag, không phải domain. */
export const LEARNING_APPROACHES = [
  "curiosity",
  "persistence",
  "creativity",
  "initiative",
  "collaboration",
  "playfulness",
] as const;
export type LearningApproach = (typeof LEARNING_APPROACHES)[number];

/** Thẻ văn hóa dân gian: mỗi domain language/arts/physical/discovery cần ít nhất một lesson. */
export const FOLK_CULTURE_TAG = "folk-culture";
export const FOLK_CULTURE_DOMAINS = [
  "language",
  "arts",
  "physical",
  "discovery",
] as const;

/** Một segment slug: chữ thường a-z nối bằng một gạch ngang, không chữ số. */
const SEGMENT = "[a-z]+(?:-[a-z]+)*";
const SLUG = new RegExp(`^${SEGMENT}$`);
const SKILL_KEY_PATTERN = new RegExp(`^${SEGMENT}(?:\\.${SEGMENT}){2}$`);
const LESSON_KEY_PATTERN = new RegExp(`^${SEGMENT}(?:\\.${SEGMENT}){3}$`);

const slugSchema = z
  .string()
  .regex(SLUG, "phải là slug kebab-case, không chữ số");
const skillKeySchema = z
  .string()
  .regex(
    SKILL_KEY_PATTERN,
    "khóa skill phải là domain.strand.skill, không chữ số"
  );
const lessonKeySchema = z
  .string()
  .regex(
    LESSON_KEY_PATTERN,
    "khóa lesson phải là domain.strand.skill.lesson, không chữ số"
  );

const nonEmpty = z.string().trim().min(1);

const ageSchema = z
  .object({
    min: z.number().int().min(2).max(6),
    max: z.number().int().min(2).max(6),
  })
  .strict()
  .refine((a) => a.min <= a.max, { message: "age.min phải <= age.max" });

const playersSchema = z
  .object({
    min: z.number().int().min(1).max(8),
    max: z.number().int().min(1).max(8),
  })
  .strict()
  .refine((p) => p.min <= p.max, {
    message: "players.min phải <= players.max",
  });

/** Mỗi đặc tính playful learning phải nêu cách lesson thỏa đặc tính đó. */
const playfulnessSchema = z
  .object({
    joyful: nonEmpty,
    meaningful: nonEmpty,
    "actively-engaging": nonEmpty,
    iterative: nonEmpty,
    "socially-interactive": nonEmpty,
  })
  .strict();

const primitiveSchema = z
  .object({
    id: slugSchema,
    params: z.record(
      z.string(),
      z.union([z.string(), z.number(), z.boolean()])
    ),
  })
  .strict();

const baseShape = {
  key: lessonKeySchema,
  title_vi: nonEmpty,
  skill_keys: z.array(skillKeySchema).min(1),
  age: ageSchema,
  channels: z.array(z.enum(LESSON_CHANNELS)).max(LESSON_CHANNELS.length),
  alternative_channels: z.array(z.enum(CAMERA_ALTERNATIVES)).default([]),
  sensory_friendly: z.boolean(),
  players: playersSchema,
  suggested_minutes: z.number().int().min(1).max(60),
  /** Khóa entitlement cần có; `null` nghĩa là miễn phí. Phải khai tường minh. */
  entitlement_key: z.union([slugSchema, z.null()]),
  approaches: z.array(z.enum(LEARNING_APPROACHES)).min(1).max(3),
  tags: z.array(slugSchema).default([]),
};

const activitySchema = z
  .object({
    ...baseShape,
    kind: z.literal("activity"),
    playfulness: playfulnessSchema,
    primitive: primitiveSchema,
  })
  .strict();

/** Studio: KHÔNG có điều kiện thắng, điểm số hay đích cố định (`.strict()` chặn `score`, `win_condition`...). */
const studioSchema = z
  .object({
    ...baseShape,
    kind: z.literal("studio"),
    playfulness: playfulnessSchema,
    usage_events: z.array(slugSchema).min(1),
  })
  .strict();

/** Offscreen: tối đa năm bước, câu hỏi gợi mở, lời đọc cho bé; không camera, không micro. */
const offscreenSchema = z
  .object({
    ...baseShape,
    kind: z.literal("offscreen"),
    parent_steps: z.array(nonEmpty).min(1).max(5),
    dialogic_prompts: z.array(nonEmpty).min(1),
    child_read_aloud: nonEmpty,
  })
  .strict();

export const lessonSchema = z
  .discriminatedUnion("kind", [activitySchema, studioSchema, offscreenSchema])
  .superRefine((lesson, ctx) => {
    const hasCamera = lesson.channels.includes("camera");
    if (lesson.kind !== "offscreen" && lesson.channels.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["channels"],
        message: "lesson activity/studio phải khai ít nhất một kênh hỗ trợ",
      });
    }
    if (hasCamera && lesson.alternative_channels.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["alternative_channels"],
        message:
          "lesson dùng camera phải khai kênh thay thế touch hoặc offscreen",
      });
    }
    if (
      (hasCamera || lesson.channels.includes("sound")) &&
      !lesson.sensory_friendly
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["sensory_friendly"],
        message:
          "lesson có camera hoặc âm thanh phải có chế độ giảm kích thích (sensory_friendly)",
      });
    }
    if (lesson.kind === "offscreen") {
      for (const forbidden of ["camera", "voice"] as const) {
        if (lesson.channels.includes(forbidden)) {
          ctx.addIssue({
            code: "custom",
            path: ["channels"],
            message: `lesson offscreen không được yêu cầu kênh ${forbidden}`,
          });
        }
      }
    }
  });

export type Lesson = z.infer<typeof lessonSchema>;

export interface LessonIssue {
  readonly path: string;
  readonly message: string;
}

export type LessonParseResult =
  | { readonly ok: true; readonly lesson: Lesson }
  | { readonly ok: false; readonly issues: readonly LessonIssue[] };

/** Phân tích một lesson thô; trả danh sách lỗi có đường dẫn trường (không ném). */
export function parseLesson(raw: object): LessonParseResult {
  const result = lessonSchema.safeParse(raw);
  if (result.success) {
    return { ok: true, lesson: result.data };
  }
  return {
    ok: false,
    issues: result.error.issues.map((issue) => ({
      path: issue.path.map(String).join("."),
      message: issue.message,
    })),
  };
}
