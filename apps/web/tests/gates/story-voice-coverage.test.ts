import { join } from "node:path";
import { REPO_ROOT } from "@mindkid/config/paths";
import { describe, expect, it } from "vitest";
import {
  CONTENT_SRC_DIR,
  findCatalogHygieneViolations,
  findDeadAudioPaths,
  VOICE_CATALOG_PATH,
} from "./story-voice-coverage.ts";

const FIXTURE_DIR = join(
  REPO_ROOT,
  "apps/web/tests/gates/fixtures/story-voice-coverage"
);

describe("Cổng story-voice-coverage (BR-PNR-05)", () => {
  it("mọi audio_path tĩnh trong packages/content/src trỏ file tồn tại", () => {
    expect(findDeadAudioPaths(CONTENT_SRC_DIR)).toEqual([]);
  });

  it("voice-catalog.json không có câu > 18 từ hoặc lỗi 'giữa ... trừ ...'", () => {
    expect(findCatalogHygieneViolations(VOICE_CATALOG_PATH)).toEqual([]);
  });

  it("ca âm: audio_path chết trong fixture làm cổng đỏ", () => {
    const hit = findDeadAudioPaths(FIXTURE_DIR);
    expect(hit.map((v) => v.expectedPath)).toEqual([
      "/audio/vi/c4/khong-ton-tai-mau-vi-pham.mp3",
    ]);
  });
});
