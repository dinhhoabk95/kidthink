import type { AgeProfile } from "./age-bands.js";
import { TOUCH_FLOOR_BY_AGE_PROFILE } from "./touch-floors.js";

/** Mức giọng đọc đề: `full` đọc mọi lời đề và phản hồi; `prompt-only` chỉ đọc đề bài. */
export type VoiceReadingLevel = "full" | "prompt-only";

/** Mặc định theo hồ sơ tuổi (spec `age-profiles`); chỉ là giá trị khởi đầu, phụ huynh chỉnh được. */
export interface AgeProfileDefaults {
  /** Số lựa chọn tối đa mỗi màn. */
  readonly maxChoicesPerScreen: number;
  /** Thời lượng một phiên mặc định, đơn vị phút (ước lượng kinh nghiệm, không phải chuẩn khoa học). */
  readonly sessionMinutes: number;
  readonly touchFloorPx: number;
  readonly voiceReading: VoiceReadingLevel;
}

export const AGE_PROFILE_DEFAULTS: Readonly<
  Record<AgeProfile, AgeProfileDefaults>
> = {
  toddler: {
    maxChoicesPerScreen: 3,
    sessionMinutes: 8,
    touchFloorPx: TOUCH_FLOOR_BY_AGE_PROFILE.toddler,
    voiceReading: "full",
  },
  "young-preschool": {
    maxChoicesPerScreen: 4,
    sessionMinutes: 12,
    touchFloorPx: TOUCH_FLOOR_BY_AGE_PROFILE["young-preschool"],
    voiceReading: "full",
  },
  "middle-preschool": {
    maxChoicesPerScreen: 6,
    sessionMinutes: 18,
    touchFloorPx: TOUCH_FLOOR_BY_AGE_PROFILE["middle-preschool"],
    voiceReading: "prompt-only",
  },
  "pre-k": {
    maxChoicesPerScreen: 8,
    sessionMinutes: 25,
    touchFloorPx: TOUCH_FLOOR_BY_AGE_PROFILE["pre-k"],
    voiceReading: "prompt-only",
  },
};
