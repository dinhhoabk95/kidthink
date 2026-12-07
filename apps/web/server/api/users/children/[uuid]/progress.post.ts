import { SlugKeySchema } from "@mindkid/curriculum";
import { defineEventHandler, getRouterParam, readBody } from "h3";
import { z } from "zod";
import { recordChildActivityProgress } from "#server/services/curriculum-v2-plan-service";
import { throwValidationError } from "#server/utils/api-error";
import { requireWebUserSession } from "#server/utils/auth-runtime";

const ChildUuidParamsSchema = z.object({
  uuid: z.string().uuid(),
});

const RecordProgressBodySchema = z
  .object({
    unit_key: SlugKeySchema,
    activity_key: SlugKeySchema,
    status: z.enum(["in_progress", "completed"]),
  })
  .strict();

export default defineEventHandler(async (event) => {
  const user = await requireWebUserSession(event);
  const paramsParsed = ChildUuidParamsSchema.safeParse({
    uuid: getRouterParam(event, "uuid"),
  });
  if (!paramsParsed.success) {
    throwValidationError(paramsParsed.error);
  }

  const eventBody = (
    event.context as {
      body?: { unit_key?: string; activity_key?: string; status?: string };
    }
  )?.body;
  const rawBody =
    eventBody ??
    (await readBody<{
      unit_key?: string;
      activity_key?: string;
      status?: string;
    }>(event).catch(() => ({})));
  const bodyParsed = RecordProgressBodySchema.safeParse(rawBody);
  if (!bodyParsed.success) {
    throwValidationError(bodyParsed.error);
  }

  return await recordChildActivityProgress({
    event,
    userId: Number(user.user_id),
    childUuid: paramsParsed.data.uuid,
    unitKey: bodyParsed.data.unit_key,
    activityKey: bodyParsed.data.activity_key,
    status: bodyParsed.data.status,
  });
});
