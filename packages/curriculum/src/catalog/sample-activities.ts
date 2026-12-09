import { RING_1_ACTIVITIES } from "#src/catalog/ring-1/index";
import { EXPRESSIVE_SAMPLE_ACTIVITIES } from "#src/catalog/sample-activities-expressive";
import { FREE_SAMPLE_ACTIVITIES } from "#src/catalog/sample-activities-free";
import { LOCKED_SAMPLE_ACTIVITIES } from "#src/catalog/sample-activities-locked";
import { PLAYER_SAMPLE_ACTIVITIES } from "#src/catalog/sample-activities-player";
import { REFLECTIVE_SAMPLE_ACTIVITIES } from "#src/catalog/sample-activities-reflective";
import type { Activity } from "#src/schema/activity";

export const SAMPLE_ACTIVITIES: readonly Activity[] = [
  ...FREE_SAMPLE_ACTIVITIES,
  ...LOCKED_SAMPLE_ACTIVITIES,
  ...PLAYER_SAMPLE_ACTIVITIES,
  ...EXPRESSIVE_SAMPLE_ACTIVITIES,
  ...REFLECTIVE_SAMPLE_ACTIVITIES,
  ...RING_1_ACTIVITIES,
];
