import {
  ProgramKeySchema,
  type ProgramPatchInput,
  ProgramPatchSchema,
} from "@mindkid/curriculum";
import { defineEventHandler, readBody } from "h3";
import { z } from "zod";
import { createUserProgram } from "#server/services/curriculum-v2-user-program-service";
import { throwValidationError } from "#server/utils/api-error";
import { requireWebUserSession } from "#server/utils/auth-runtime";

interface CreateUserProgramRawBody {
  readonly base_program_key?: string;
  readonly title?: string;
  readonly patch?: ProgramPatchInput;
}

const CreateUserProgramBodySchema = z
  .object({
    base_program_key: ProgramKeySchema,
    title: z.string().trim().min(1).max(120).optional(),
    patch: ProgramPatchSchema.optional(),
  })
  .strict();

export default defineEventHandler(async (event) => {
  const user = await requireWebUserSession(event);
  const eventBody = (
    event.context as {
      body?: CreateUserProgramRawBody;
    }
  )?.body;
  const rawBody =
    eventBody ??
    (await readBody<CreateUserProgramRawBody>(event).catch(() => ({})));
  const bodyParsed = CreateUserProgramBodySchema.safeParse(rawBody);
  if (!bodyParsed.success) {
    throwValidationError(bodyParsed.error);
  }

  return await createUserProgram({
    userId: Number(user.user_id),
    baseProgramKey: bodyParsed.data.base_program_key,
    title: bodyParsed.data.title,
    patch: bodyParsed.data.patch,
  });
});
