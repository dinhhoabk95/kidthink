import { MILESTONE_LEVELS, SlugKeySchema } from "@mindkid/curriculum";
import { defineEventHandler, getRouterParam, readBody } from "h3";
import { z } from "zod";
import { recordChildMilestoneObservation } from "#server/services/curriculum-v2-milestone-service";
import { throwValidationError } from "#server/utils/api-error";
import { requireWebUserSession } from "#server/utils/auth-runtime";

const ChildUuidParamsSchema = z.object({
  uuid: z.string().uuid(),
});

const RecordMilestoneObservationBodySchema = z
  .object({
    activity_key: SlugKeySchema,
    observation_key: SlugKeySchema,
    level: z.enum(MILESTONE_LEVELS),
    note: z.string().trim().max(280).optional(),
  })
  .strict();

interface RawMilestoneBody {
  readonly activity_key?: string;
  readonly observation_key?: string;
  readonly level?: string;
  readonly note?: string;
}

export default defineEventHandler(async (event) => {
  const user = await requireWebUserSession(event);
  const paramsParsed = ChildUuidParamsSchema.safeParse({
    uuid: getRouterParam(event, "uuid"),
  });
  if (!paramsParsed.success) {
    throwValidationError(paramsParsed.error);
  }

  const eventBody = (event.context as { body?: RawMilestoneBody })?.body;
  const rawBody =
    eventBody ?? (await readBody<RawMilestoneBody>(event).catch(() => ({})));
  const bodyParsed = RecordMilestoneObservationBodySchema.safeParse(rawBody);
  if (!bodyParsed.success) {
    throwValidationError(bodyParsed.error);
  }

  return await recordChildMilestoneObservation({
    event,
    userId: Number(user.user_id),
    childUuid: paramsParsed.data.uuid,
    activityKey: bodyParsed.data.activity_key,
    observationKey: bodyParsed.data.observation_key,
    level: bodyParsed.data.level,
    note: bodyParsed.data.note,
  });
});
