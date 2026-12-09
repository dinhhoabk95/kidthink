import { defineEventHandler, getRouterParam, setResponseHeader } from "h3";
import { z } from "zod";
import { listChildMilestoneObservations } from "#server/services/curriculum-v2-milestone-service";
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

  setResponseHeader(event, "Cache-Control", "no-store");

  return await listChildMilestoneObservations({
    event,
    userId: Number(user.user_id),
    childUuid: paramsParsed.data.uuid,
  });
});
