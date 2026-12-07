import { IncomingMessage, ServerResponse } from "node:http";
import { Socket } from "node:net";
import {
  AGE_STAGE_KEYS,
  type AgeStageKey,
  type ExploreCardActivity,
  type RealWorldActivity,
} from "@mindkid/curriculum";
import { NotFoundError, ValidationError } from "@mindkid/errors";
import { createEvent, type H3Event } from "h3";
import { describe, expect, it } from "vitest";
import guestCatalogHandler from "#server/api/guest/curriculum/catalog.get";
import guestUnitDetailHandler from "#server/api/guest/curriculum/units/[unitKey].get";
import type { LockedAccessTier } from "#server/services/curriculum-v2-service";

interface CreatedMockRequest {
  readonly event: H3Event;
  readonly res: ServerResponse;
}

function createGuestEvent(
  path: string,
  params: Record<string, string> = {}
): CreatedMockRequest {
  const socket = new Socket();
  const req = new IncomingMessage(socket);
  req.method = "GET";
  req.url = path;
  const res = new ServerResponse(req);
  const event = createEvent(req, res);
  event.context.params = params;
  return { event, res };
}

const FREE_SAMPLE_UNIT_KEYS: readonly {
  readonly key: string;
  readonly age_stage: AgeStageKey;
}[] = [
  { key: "toddler-family-sounds", age_stage: "toddler-2-3" },
  { key: "mam-animals-voices", age_stage: "mam-3-4" },
  { key: "choi-water-float-sink", age_stage: "choi-4-5" },
  { key: "prek-vietnamese-letters-garden", age_stage: "pre-k-5-6" },
];

const LOCKED_SAMPLE_UNITS: readonly {
  readonly key: string;
  readonly tier: LockedAccessTier;
}[] = [
  { key: "mam-body-senses-login", tier: "login" },
  { key: "choi-shokuiku-veggie-standard", tier: "standard" },
  { key: "prek-heritage-story-standard", tier: "standard" },
  { key: "prek-traffic-logic-premium", tier: "premium" },
];

const FORBIDDEN_STRIPPED_KEYS: readonly string[] = [
  "adult_guidance_vi",
  "payload",
  "cards",
  "steps",
  "materials",
  "taiwa_questions",
  "assets",
  "adult_prompt",
  "spoken_text",
];

function assertNoStrippedPayloadLeaks(serializedJson: string): void {
  for (const forbiddenKey of FORBIDDEN_STRIPPED_KEYS) {
    expect(serializedJson).not.toContain(`"${forbiddenKey}":`);
  }
}

describe("Guest Curriculum v2 API (Ticket 01 — Seam 2)", () => {
  describe("GET /api/guest/curriculum/catalog", () => {
    it("returns full overview of 8 programs, 30 themes, 4 age stages, 10 domains, 7 dispositions and free units across all 4 age stages", async () => {
      const { event, res } = createGuestEvent("/api/guest/curriculum/catalog");
      const result = await guestCatalogHandler(event);

      expect(res.getHeader("cache-control")).toBe("public, max-age=300");
      expect(result.programs).toHaveLength(8);
      expect(result.themes).toHaveLength(30);
      expect(result.age_stages).toHaveLength(4);
      expect(result.domains).toHaveLength(10);
      expect(result.dispositions).toHaveLength(7);
      expect(result.activity_kinds).toHaveLength(8);
      expect(result.applied_filter.age_stage).toBeNull();

      const freeAgeStages = new Set<AgeStageKey>(
        result.sample_free_units.map((unit) => unit.age_stage)
      );
      for (const stage of AGE_STAGE_KEYS) {
        expect(freeAgeStages.has(stage)).toBe(true);
      }

      for (const freeUnit of result.sample_free_units) {
        expect(freeUnit.access_tier).toBe("free");
        expect(freeUnit.activities.length).toBeGreaterThanOrEqual(2);
      }

      expect(result.locked_preview_units.length).toBeGreaterThanOrEqual(3);
      for (const lockedUnit of result.locked_preview_units) {
        expect(lockedUnit.access_tier).not.toBe("free");
        assertNoStrippedPayloadLeaks(JSON.stringify(lockedUnit));
      }
    });

    it("filters sample units by optional age_stage query while keeping full overview registry", async () => {
      const { event } = createGuestEvent(
        "/api/guest/curriculum/catalog?age_stage=toddler-2-3"
      );
      const result = await guestCatalogHandler(event);

      expect(result.applied_filter.age_stage).toBe("toddler-2-3");
      expect(result.programs).toHaveLength(8);
      expect(result.themes).toHaveLength(30);
      expect(result.sample_free_units.length).toBeGreaterThanOrEqual(1);
      for (const unit of result.sample_free_units) {
        expect(unit.age_stage).toBe("toddler-2-3");
      }
      for (const unit of result.locked_preview_units) {
        expect(unit.age_stage).toBe("toddler-2-3");
      }
    });

    it("throws ValidationError (422) when age_stage query is invalid", async () => {
      const { event } = createGuestEvent(
        "/api/guest/curriculum/catalog?age_stage=invalid-stage"
      );

      let caughtError: Error | null = null;
      try {
        await guestCatalogHandler(event);
      } catch (err) {
        if (err instanceof Error) {
          caughtError = err;
        }
      }

      expect(caughtError).toBeInstanceOf(ValidationError);
      if (caughtError instanceof ValidationError) {
        expect(caughtError.statusCode).toBe(422);
        expect(caughtError.code).toBe("VALIDATION_FAILED");
        expect(
          caughtError.fields.some((field) => field.path === "age_stage")
        ).toBe(true);
      }
    });
  });

  describe("GET /api/guest/curriculum/units/:unitKey", () => {
    it("returns locked: false with full explore-card and real-world payloads for all 4 free sample units", async () => {
      for (const sample of FREE_SAMPLE_UNIT_KEYS) {
        const { event, res } = createGuestEvent(
          `/api/guest/curriculum/units/${sample.key}`,
          { unitKey: sample.key }
        );
        const result = await guestUnitDetailHandler(event);

        expect(res.getHeader("cache-control")).toBe("public, max-age=300");
        expect(result.locked).toBe(false);
        expect(result.access_tier).toBe("free");
        expect(result.required_tier).toBeNull();

        if (!result.locked) {
          expect(result.unit.key).toBe(sample.key);
          expect(result.unit.age_stage).toBe(sample.age_stage);
          expect(result.unit.activities.length).toBeGreaterThanOrEqual(2);

          const exploreCard = result.unit.activities.find(
            (activity): activity is ExploreCardActivity =>
              activity.kind === "explore-card"
          );
          const realWorld = result.unit.activities.find(
            (activity): activity is RealWorldActivity =>
              activity.kind === "real-world"
          );

          expect(exploreCard).toBeDefined();
          expect(exploreCard?.payload.cards.length).toBeGreaterThanOrEqual(1);
          expect(
            exploreCard?.payload.cards[0]?.adult_prompt.length
          ).toBeGreaterThan(0);
          expect(
            exploreCard?.payload.cards[0]?.fallback.svg_shape
          ).toBeDefined();

          expect(realWorld).toBeDefined();
          expect(realWorld?.payload.steps).toHaveLength(3);
          expect(realWorld?.payload.materials.length).toBeGreaterThanOrEqual(1);
          expect(
            realWorld?.payload.taiwa_questions.length
          ).toBeGreaterThanOrEqual(1);
          expect(realWorld?.payload.fallback.svg_shape).toBeDefined();
        }
      }
    });

    it("returns locked: true with stripped payload and Cache-Control: no-store for login, standard, and premium units", async () => {
      for (const sample of LOCKED_SAMPLE_UNITS) {
        const { event, res } = createGuestEvent(
          `/api/guest/curriculum/units/${sample.key}`,
          { unitKey: sample.key }
        );
        const result = await guestUnitDetailHandler(event);

        expect(res.getHeader("cache-control")).toBe("no-store");
        expect(result.locked).toBe(true);
        expect(result.access_tier).toBe(sample.tier);
        expect(result.required_tier).toBe(sample.tier);
        expect(result.unit.key).toBe(sample.key);
        expect(result.unit.title_vi.length).toBeGreaterThan(0);
        expect(result.unit.activities.length).toBeGreaterThanOrEqual(2);

        assertNoStrippedPayloadLeaks(JSON.stringify(result));
      }
    });

    it("throws NotFoundError (404) when unitKey does not exist in catalog", async () => {
      const { event } = createGuestEvent(
        "/api/guest/curriculum/units/non-existent-unit-key",
        { unitKey: "non-existent-unit-key" }
      );

      let caughtError: Error | null = null;
      try {
        await guestUnitDetailHandler(event);
      } catch (err) {
        if (err instanceof Error) {
          caughtError = err;
        }
      }

      expect(caughtError).toBeInstanceOf(NotFoundError);
      if (caughtError instanceof NotFoundError) {
        expect(caughtError.statusCode).toBe(404);
        expect(caughtError.code).toBe("NOT_FOUND");
      }
    });

    it("throws ValidationError (422) when unitKey violates Zod slug format", async () => {
      const invalidKeys: readonly string[] = [
        "INVALID_UPPERCASE",
        "123-starts-with-number",
        "a",
        "../etc/passwd",
        "double--hyphen",
      ];

      for (const invalidKey of invalidKeys) {
        const { event } = createGuestEvent(
          `/api/guest/curriculum/units/${encodeURIComponent(invalidKey)}`,
          { unitKey: invalidKey }
        );

        let caughtError: Error | null = null;
        try {
          await guestUnitDetailHandler(event);
        } catch (err) {
          if (err instanceof Error) {
            caughtError = err;
          }
        }

        expect(caughtError).toBeInstanceOf(ValidationError);
        if (caughtError instanceof ValidationError) {
          expect(caughtError.statusCode).toBe(422);
          expect(caughtError.code).toBe("VALIDATION_FAILED");
          expect(
            caughtError.fields.some((field) => field.path === "unitKey")
          ).toBe(true);
        }
      }
    });
  });
});
