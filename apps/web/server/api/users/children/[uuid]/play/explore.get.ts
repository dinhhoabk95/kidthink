import {
  ActivityKindKeySchema,
  AgeStageKeySchema,
  DomainKeySchema,
  ThemeKeySchema,
} from "@mindkid/curriculum";
import {
  defineEventHandler,
  getQuery,
  getRouterParam,
  setResponseHeader,
} from "h3";
import { z } from "zod";
import { getChildExplorePlay } from "#server/services/curriculum-v2-explore-service";
import { throwValidationError } from "#server/utils/api-error";
import { requireWebUserSession } from "#server/utils/auth-runtime";

const ChildUuidParamsSchema = z.object({
  uuid: z.string().uuid(),
});

const ExplorePlayQuerySchema = z
  .object({
    theme: ThemeKeySchema.optional(),
    domain: DomainKeySchema.optional(),
    activity_kind: ActivityKindKeySchema.optional(),
    age_stage: AgeStageKeySchema.optional(),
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

  const queryParsed = ExplorePlayQuerySchema.safeParse(getQuery(event));
  if (!queryParsed.success) {
    throwValidationError(queryParsed.error);
  }

  setResponseHeader(event, "Cache-Control", "no-store");

  return await getChildExplorePlay({
    event,
    userId: Number(user.user_id),
    childUuid: paramsParsed.data.uuid,
    theme: queryParsed.data.theme,
    domain: queryParsed.data.domain,
    activityKind: queryParsed.data.activity_kind,
    ageStage: queryParsed.data.age_stage,
  });
});
