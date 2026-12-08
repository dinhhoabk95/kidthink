import { FREE_SAMPLE_ACTIVITIES } from "#src/catalog/sample-activities-free";
import { LOCKED_SAMPLE_ACTIVITIES } from "#src/catalog/sample-activities-locked";
import { PLAYER_SAMPLE_ACTIVITIES } from "#src/catalog/sample-activities-player";
import type { Activity } from "#src/schema/activity";

export const SAMPLE_ACTIVITIES: readonly Activity[] = [
  ...FREE_SAMPLE_ACTIVITIES,
  ...LOCKED_SAMPLE_ACTIVITIES,
  ...PLAYER_SAMPLE_ACTIVITIES,
];
