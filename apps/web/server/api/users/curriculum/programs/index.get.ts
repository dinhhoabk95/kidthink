import { defineEventHandler } from "h3";
import { listUserCurriculumPrograms } from "#server/services/curriculum-v2-user-program-service";
import { requireWebUserSession } from "#server/utils/auth-runtime";

export default defineEventHandler(async (event) => {
  const user = await requireWebUserSession(event);
  return await listUserCurriculumPrograms(Number(user.user_id));
});
