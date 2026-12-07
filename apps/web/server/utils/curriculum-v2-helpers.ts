import {
  type AccessTier,
  type ProgramPatch,
  type ProgramPatchInput,
  ProgramPatchSchema,
} from "@mindkid/curriculum";
import { CHILD_STATUS_CODEC, type ChildProfileEntity } from "@mindkid/db";
import type { ChildSummaryDto } from "#shared/types/curriculum-v2";

export function toChildSummaryDto(child: ChildProfileEntity): ChildSummaryDto {
  return {
    uuid: child.uuid,
    display_name: child.displayName,
    birth_year: child.birthYear,
    avatar_id: child.avatarId,
    status: CHILD_STATUS_CODEC.toLabel(child.status),
  };
}

export function parseUserProgramPatch(patchJson: string): ProgramPatch {
  const emptyPatch = ProgramPatchSchema.parse({});
  try {
    const parsedJson: ProgramPatchInput = JSON.parse(patchJson);
    const result = ProgramPatchSchema.safeParse(parsedJson);
    return result.success ? result.data : emptyPatch;
  } catch {
    return emptyPatch;
  }
}

export function resolveAccessTierFromEntitlements(
  activeKeys: readonly string[]
): AccessTier {
  if (
    activeKeys.includes("play_premium_games") ||
    activeKeys.includes("access_premium_curriculum")
  ) {
    return "premium";
  }
  if (activeKeys.includes("play_standard_games")) {
    return "standard";
  }
  return "login";
}
