import { AgeStageKeySchema } from "@mindkid/curriculum";
import { defineEventHandler, getQuery, setHeader } from "h3";
import { z } from "zod";
import {
  type GuestCurriculumCatalogResponse,
  getGuestCurriculumCatalog,
} from "#server/services/curriculum-v2-service";
import { throwValidationError } from "#server/utils/api-error";

const GuestCatalogQuerySchema = z.object({
  age_stage: AgeStageKeySchema.optional(),
});

export default defineEventHandler((event): GuestCurriculumCatalogResponse => {
  const parsed = GuestCatalogQuerySchema.safeParse(getQuery(event));
  if (!parsed.success) {
    throwValidationError(parsed.error);
  }

  setHeader(event, "Cache-Control", "public, max-age=300");
  return getGuestCurriculumCatalog({
    age_stage: parsed.data.age_stage,
  });
});
