import { ProgramKeySchema } from "@mindkid/curriculum";
import { defineEventHandler, getRouterParam, readBody } from "h3";
import { z } from "zod";
import {
  assignChildStaticProgramPlan,
  assignChildUserProgramPlan,
} from "#server/services/curriculum-v2-plan-service";
import { throwValidationError } from "#server/utils/api-error";
import { requireWebUserSession } from "#server/utils/auth-runtime";

interface AssignProgramPlanRawBody {
  readonly source_type?: string;
  readonly program_key?: string;
  readonly user_program_uuid?: string;
}

const ChildUuidParamsSchema = z
  .object({
    uuid: z.string().uuid(),
  })
  .strict();

const StaticProgramPlanBodySchema = z
  .object({
    source_type: z.literal("static").optional(),
    program_key: ProgramKeySchema,
  })
  .strict();

const UserProgramPlanBodySchema = z
  .object({
    source_type: z.literal("user_program"),
    user_program_uuid: z.string().uuid(),
  })
  .strict();

const AssignProgramPlanBodySchema = z.union([
  StaticProgramPlanBodySchema,
  UserProgramPlanBodySchema,
]);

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
      body?: AssignProgramPlanRawBody;
    }
  )?.body;
  const rawBody =
    eventBody ??
    (await readBody<AssignProgramPlanRawBody>(event).catch(() => ({})));
  const bodyParsed = AssignProgramPlanBodySchema.safeParse(rawBody);
  if (!bodyParsed.success) {
    throwValidationError(bodyParsed.error);
  }

  if (bodyParsed.data.source_type === "user_program") {
    return await assignChildUserProgramPlan({
      event,
      userId: Number(user.user_id),
      childUuid: paramsParsed.data.uuid,
      userProgramUuid: bodyParsed.data.user_program_uuid,
    });
  }

  return await assignChildStaticProgramPlan({
    event,
    userId: Number(user.user_id),
    childUuid: paramsParsed.data.uuid,
    programKey: bodyParsed.data.program_key,
  });
});
