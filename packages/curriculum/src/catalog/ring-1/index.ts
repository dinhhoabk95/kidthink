import {
  ANIMALS_AROUND_ACTIVITIES,
  ANIMALS_AROUND_UNITS,
} from "#src/catalog/ring-1/animals-around";
import {
  FAMILY_HOME_ACTIVITIES,
  FAMILY_HOME_UNITS,
} from "#src/catalog/ring-1/family-home";
import {
  FOOD_NUTRITION_SHOKUIKU_ACTIVITIES,
  FOOD_NUTRITION_SHOKUIKU_UNITS,
} from "#src/catalog/ring-1/food-nutrition-shokuiku";
import {
  ME_BODY_HEALTH_ACTIVITIES,
  ME_BODY_HEALTH_UNITS,
} from "#src/catalog/ring-1/me-body-health";
import {
  PLANTS_GARDEN_ACTIVITIES,
  PLANTS_GARDEN_UNITS,
} from "#src/catalog/ring-1/plants-garden";
import {
  SCHOOL_FRIENDS_TOKKATSU_ACTIVITIES,
  SCHOOL_FRIENDS_TOKKATSU_UNITS,
} from "#src/catalog/ring-1/school-friends-tokkatsu";
import type { Activity, LearningUnit } from "#src/schema/activity";

export const RING_1_ACTIVITIES: readonly Activity[] = [
  ...ME_BODY_HEALTH_ACTIVITIES,
  ...FAMILY_HOME_ACTIVITIES,
  ...SCHOOL_FRIENDS_TOKKATSU_ACTIVITIES,
  ...ANIMALS_AROUND_ACTIVITIES,
  ...PLANTS_GARDEN_ACTIVITIES,
  ...FOOD_NUTRITION_SHOKUIKU_ACTIVITIES,
];

export const RING_1_UNITS: readonly LearningUnit[] = [
  ...ME_BODY_HEALTH_UNITS,
  ...FAMILY_HOME_UNITS,
  ...SCHOOL_FRIENDS_TOKKATSU_UNITS,
  ...ANIMALS_AROUND_UNITS,
  ...PLANTS_GARDEN_UNITS,
  ...FOOD_NUTRITION_SHOKUIKU_UNITS,
];
