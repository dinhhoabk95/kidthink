import {
  type LearningApproach,
  type Lesson,
  type LessonChannel,
  type LessonKind,
  parseLesson,
} from "@mindkid/shared";

export interface LessonSpec {
  readonly key: string;
  readonly kind: LessonKind;
  readonly skill: string;
  readonly age?: { readonly min: number; readonly max: number };
  readonly channels?: readonly LessonChannel[];
  readonly players?: { readonly min: number; readonly max: number };
  readonly entitlement_key?: string | null;
  readonly approaches?: readonly LearningApproach[];
  readonly tags?: readonly string[];
  readonly sensory_friendly?: boolean;
  readonly alternative_channels?: readonly ("touch" | "offscreen")[];
}

const PLAYFULNESS = {
  joyful: "Bé vui khi chơi",
  meaningful: "Gắn với việc quen thuộc",
  "actively-engaging": "Bé tự thao tác",
  iterative: "Bé thử lại nhiều lần",
  "socially-interactive": "Bé chơi cùng người lớn",
} as const;

function rawFor(kind: LessonKind, base: object): object {
  if (kind === "activity") {
    return {
      ...base,
      kind,
      playfulness: PLAYFULNESS,
      primitive: { id: "tap-select", params: {} },
    };
  }
  if (kind === "studio") {
    return {
      ...base,
      kind,
      playfulness: PLAYFULNESS,
      usage_events: ["stroke-drawn"],
    };
  }
  return {
    ...base,
    kind,
    channels: [],
    parent_steps: ["Làm mẫu", "Để bé tự thử"],
    dialogic_prompts: ["Con thấy gì?"],
    child_read_aloud: "Nào, mình cùng chơi nhé!",
  };
}

/** Dựng lesson hợp lệ theo hợp đồng thật (`parseLesson`); sai hợp đồng thì ném lỗi ngay. */
export function makeLesson(spec: LessonSpec): Lesson {
  const age = spec.age ?? { min: 2, max: 6 };
  const base = {
    key: spec.key,
    title_vi: "Hoạt động thử",
    skill_keys: [spec.skill],
    age,
    channels: [...(spec.channels ?? ["touch"])],
    alternative_channels: [...(spec.alternative_channels ?? [])],
    sensory_friendly: spec.sensory_friendly ?? false,
    players: spec.players ?? { min: 1, max: 1 },
    suggested_minutes: 8,
    entitlement_key: spec.entitlement_key ?? null,
    approaches: [...(spec.approaches ?? ["curiosity"])],
    tags: [...(spec.tags ?? [])],
  };
  const parsed = parseLesson(rawFor(spec.kind, base));
  if (!parsed.ok) {
    throw new Error(
      `Lesson thử không hợp lệ: ${parsed.issues.map((i) => `${i.path} ${i.message}`).join("; ")}`
    );
  }
  return parsed.lesson;
}

export const NO_ENTITLEMENT = (): boolean => false;
export const ALL_ENTITLEMENTS = (): boolean => true;
