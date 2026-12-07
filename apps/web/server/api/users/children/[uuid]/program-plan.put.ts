import { ProgramKeySchema } from "@mindkid/curriculum";
import { defineEventHandler, getRouterParam, readBody } from "h3";
import { z } from "zod";
import { assignChildStaticProgramPlan } from "#server/services/curriculum-v2-plan-service";
import { throwValidationError } from "#server/utils/api-error";
import { requireWebUserSession } from "#server/utils/auth-runtime";

const ChildUuidParamsSchema = z.object({
  uuid: z.string().uuid(),
});

const AssignProgramPlanBodySchema = z
  .object({
    source_type: z.literal("static").optional(),
    program_key: ProgramKeySchema,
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
      body?: { source_type?: string; program_key?: string };
    }
  )?.body;
  const rawBody =
    eventBody ??
    (await readBody<{ source_type?: string; program_key?: string }>(
      event
    ).catch(() => ({})));
  const bodyParsed = AssignProgramPlanBodySchema.safeParse(rawBody);
  if (!bodyParsed.success) {
    throwValidationError(bodyParsed.error);
  }

  return await assignChildStaticProgramPlan({
    event,
    userId: Number(user.user_id),
    childUuid: paramsParsed.data.uuid,
    programKey: bodyParsed.data.program_key,
  });
});
