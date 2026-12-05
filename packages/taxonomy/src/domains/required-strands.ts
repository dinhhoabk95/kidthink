import { DOMAINS, type Domain, type StrandKey } from "./keys.js";

/** Strand bắt buộc của mỗi domain — spec `taxonomy-domains`, requirement "Strand bắt buộc". */
export const REQUIRED_STRANDS: Readonly<Record<Domain, readonly string[]>> = {
  physical: ["gross-motor", "fine-motor", "body-awareness", "health-wellbeing"],
  cognition: [
    "reasoning",
    "executive-function",
    "attention-memory",
    "problem-solving",
    "spatial",
  ],
  mathematics: [
    "counting",
    "operations",
    "measurement",
    "shapes-space",
    "patterns",
    "data-sorting",
  ],
  language: [
    "listening",
    "speaking",
    "phonological-awareness",
    "pre-reading",
    "pre-writing",
    "storytelling",
  ],
  arts: [
    "drawing-painting",
    "music",
    "dance-movement",
    "pretend-drama",
    "crafts-construction",
  ],
  discovery: ["science", "nature", "community-culture", "technology"],
  "social-emotional": [
    "self-awareness",
    "self-regulation",
    "empathy-relationships",
    "safety-boundaries",
    "identity-belonging",
  ],
  "life-skills": ["self-care", "practical-life", "routines-transitions"],
};

export function requiredStrandKeys(): StrandKey[] {
  return DOMAINS.flatMap((domain) =>
    REQUIRED_STRANDS[domain].map((strand): StrandKey => `${domain}.${strand}`)
  );
}

export interface MissingStrand {
  domain: Domain;
  strand: string;
}

/** Liệt kê strand bắt buộc còn thiếu trong danh sách strand đã khai. */
export function findMissingStrands(
  declared: readonly string[]
): MissingStrand[] {
  const have = new Set(declared);
  const missing: MissingStrand[] = [];
  for (const domain of DOMAINS) {
    for (const strand of REQUIRED_STRANDS[domain]) {
      if (!have.has(`${domain}.${strand}`)) {
        missing.push({ domain, strand });
      }
    }
  }
  return missing;
}
