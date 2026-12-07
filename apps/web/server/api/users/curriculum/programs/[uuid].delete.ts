import { defineEventHandler, getRouterParam } from "h3";
import { z } from "zod";
import { deleteUserProgram } from "#server/services/curriculum-v2-user-program-service";
import { throwValidationError } from "#server/utils/api-error";
import { requireWebUserSession } from "#server/utils/auth-runtime";

const UserProgramUuidParamsSchema = z
  .object({
    uuid: z.string().uuid(),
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

  return await deleteUserProgram({
    userId: Number(user.user_id),
    userProgramUuid: paramsParsed.data.uuid,
  });
});
