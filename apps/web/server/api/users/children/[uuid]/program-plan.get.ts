import { defineEventHandler, getRouterParam } from "h3";
import { z } from "zod";
import { getChildProgramPlanOverview } from "#server/services/curriculum-v2-plan-service";
import { throwValidationError } from "#server/utils/api-error";
import { requireWebUserSession } from "#server/utils/auth-runtime";

const ChildUuidParamsSchema = z.object({
  uuid: z.string().uuid(),
});

export default defineEventHandler(async (event) => {
  const user = await requireWebUserSession(event);
  const paramsParsed = ChildUuidParamsSchema.safeParse({
    uuid: getRouterParam(event, "uuid"),
  });
  if (!paramsParsed.success) {
    throwValidationError(paramsParsed.error);
  }

  return await getChildProgramPlanOverview({
    userId: Number(user.user_id),
    childUuid: paramsParsed.data.uuid,
  });
});
