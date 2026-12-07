import {
  defineEventHandler,
  getQuery,
  getRouterParam,
  setResponseHeader,
} from "h3";
import { z } from "zod";
import { getChildTodayPlay } from "#server/services/curriculum-v2-plan-service";
import { throwValidationError } from "#server/utils/api-error";
import { requireWebUserSession } from "#server/utils/auth-runtime";

const ChildUuidParamsSchema = z.object({
  uuid: z.string().uuid(),
});

const TodayPlayQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(3).optional(),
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

  const queryParsed = TodayPlayQuerySchema.safeParse(getQuery(event));
  if (!queryParsed.success) {
    throwValidationError(queryParsed.error);
  }

  setResponseHeader(event, "Cache-Control", "no-store");

  return await getChildTodayPlay({
    event,
    userId: Number(user.user_id),
    childUuid: paramsParsed.data.uuid,
    todayLimit: queryParsed.data.limit,
  });
});
