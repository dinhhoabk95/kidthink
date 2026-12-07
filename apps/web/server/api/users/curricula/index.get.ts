import { getPublicMoetThemesForDuration } from "@mindkid/taxonomy";
import { defineEventHandler } from "h3";
import { listPersonalCurricula } from "#server/services/index.js";
import { requireWebUserSession } from "#server/utils/auth-runtime";

export default defineEventHandler(async (event) => {
  const user = await requireWebUserSession(event);
  const userId = Number(user.user_id);

  const list = await listPersonalCurricula({ userId });
  const enrichedItems = list.map((item) => ({
    ...item,
    moet_themes: getPublicMoetThemesForDuration(item.duration_weeks),
  }));

  return {
    items: enrichedItems,
    total: enrichedItems.length,
  };
});
