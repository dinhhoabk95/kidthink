import { ExportNotFoundError } from "@mindkid/errors/account";
import { getExportJobByUuid } from "@mindkid/export";
import { defineEventHandler, getRouterParam } from "h3";
import { requireWebUserSession } from "#server/utils/auth-runtime";

export default defineEventHandler(async (event) => {
  const user = await requireWebUserSession(event);
  const uuid = getRouterParam(event, "uuid");
  if (!uuid) {
    throw new ExportNotFoundError();
  }

  const userId = Number(user.user_id);
  const job = await getExportJobByUuid(userId, uuid);

  return {
    uuid: job.uuid,
    kind: job.kind,
    ref_id: job.ref_id,
    status: job.status,
    page_count: job.page_count,
    download_url: job.download_url,
    expires_at: job.expires_at,
    error: job.error,
    created_at: job.created_at,
  };
});
