import { defineEventHandler, getQuery } from "h3";
import { z } from "zod";
import { listManagerCurriculaCatalog } from "#server/services/curriculum-showcase-service";
import { requireManagerSession } from "#server/utils/admin-auth-runtime";

const CurriculaListQuerySchema = z.object({
  search: z.string().optional(),
  program_type: z.enum(["age_based", "journey"]).optional(),
  access_tier: z.enum(["free", "login", "standard", "premium"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export default defineEventHandler(async (event) => {
  await requireManagerSession(event);
  const parsedQuery = CurriculaListQuerySchema.safeParse(getQuery(event));
  const query = parsedQuery.success ? parsedQuery.data : {};

  return await listManagerCurriculaCatalog({
    search: query.search,
    programType: query.program_type,
    accessTier: query.access_tier,
    page: query.page,
    limit: query.limit,
  });
});
