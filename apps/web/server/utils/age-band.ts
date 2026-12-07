import type { AgeBand } from "@mindkid/shared";

export function parseAgeBandRange(
  ageBand?: AgeBand | string
): [number, number] {
  if (ageBand === "3-4") {
    return [3, 4];
  }
  if (ageBand === "4-5") {
    return [4, 5];
  }
  if (ageBand === "5-6") {
    return [5, 6];
  }
  return [3, 6];
}

export function isLevelAgeMatch(
  levelAgeMin: number | null | undefined,
  levelAgeMax: number | null | undefined,
  targetMin: number,
  targetMax: number
): boolean {
  const min = levelAgeMin ?? 3;
  const max = levelAgeMax ?? 6;
  return min <= targetMax && max >= targetMin;
}
