import { SlugKeySchema } from "@mindkid/curriculum";
import { defineEventHandler, getRouterParam, setHeader } from "h3";
import { z } from "zod";
import {
  type GuestCurriculumUnitResponse,
  getGuestCurriculumUnit,
} from "#server/services/curriculum-v2-service";
import { throwValidationError } from "#server/utils/api-error";

const GuestUnitParamsSchema = z.object({
  unitKey: SlugKeySchema,
});

export default defineEventHandler((event): GuestCurriculumUnitResponse => {
  const parsed = GuestUnitParamsSchema.safeParse({
    unitKey: getRouterParam(event, "unitKey"),
  });
  if (!parsed.success) {
    throwValidationError(parsed.error);
  }

  const result = getGuestCurriculumUnit(parsed.data.unitKey);
  setHeader(
    event,
    "Cache-Control",
    result.locked ? "no-store" : "public, max-age=300"
  );
  return result;
});
