import {
  type ProgramPatchInput,
  ProgramPatchSchema,
} from "@mindkid/curriculum";
import { defineEventHandler, getRouterParam, readBody } from "h3";
import { z } from "zod";
import { updateUserProgram } from "#server/services/curriculum-v2-user-program-service";
import { throwValidationError } from "#server/utils/api-error";
import { requireWebUserSession } from "#server/utils/auth-runtime";

interface UpdateUserProgramRawBody {
  readonly title?: string;
  readonly patch?: ProgramPatchInput;
}

const UserProgramUuidParamsSchema = z
  .object({
    uuid: z.string().uuid(),
  })
  .strict();

const UpdateUserProgramBodySchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    patch: ProgramPatchSchema.optional(),
  })
  .strict();

export default defineEventHandler(async (event) => {
  const user = await requireWebUserSession(event);
  const paramsParsed = UserProgramUuidParamsSchema.safeParse({
    uuid: getRouterParam(event, "uuid"),
  });
  if (!paramsParsed.success) {
    throwValidationError(paramsParsed.error);
  }

  const eventBody = (
    event.context as {
      body?: UpdateUserProgramRawBody;
    }
  )?.body;
  const rawBody =
    eventBody ??
    (await readBody<UpdateUserProgramRawBody>(event).catch(() => ({})));
  const bodyParsed = UpdateUserProgramBodySchema.safeParse(rawBody);
  if (!bodyParsed.success) {
    throwValidationError(bodyParsed.error);
  }

  return await updateUserProgram({
    userId: Number(user.user_id),
    userProgramUuid: paramsParsed.data.uuid,
    title: bodyParsed.data.title,
    patch: bodyParsed.data.patch,
  });
});
