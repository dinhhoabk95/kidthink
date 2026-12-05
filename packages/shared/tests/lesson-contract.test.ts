import { readFileSync } from "node:fs";
import { repoPath } from "@mindkid/config/paths";
import { describe, expect, it } from "vitest";
import { parseLesson } from "#src/index";

function fixture(name: string): object {
  return JSON.parse(
    readFileSync(
      repoPath("packages", "shared", "tests", "fixtures", "lessons", name),
      "utf8"
    )
  ) as object;
}

function issuePaths(name: string): string[] {
  const result = parseLesson(fixture(name));
  return result.ok ? [] : result.issues.map((i) => i.path);
}

describe("lesson-contract: ba kiểu lesson hợp lệ", () => {
  it.each(["good-activity.json", "good-studio.json", "good-offscreen.json"])(
    "%s được chấp nhận",
    (name) => {
      expect(parseLesson(fixture(name)).ok).toBe(true);
    }
  );
});

describe("lesson-contract: ca âm (fixture)", () => {
  it("thiếu số người chơi bị từ chối kèm đường dẫn trường", () => {
    expect(issuePaths("bad-missing-players.json")).toContain("players");
  });

  it("kiểu lesson `quiz` bị từ chối", () => {
    expect(parseLesson(fixture("bad-kind-quiz.json")).ok).toBe(false);
  });

  it("camera không có kênh thay thế bị từ chối", () => {
    expect(issuePaths("bad-camera-no-alternative.json")).toContain(
      "alternative_channels"
    );
  });

  it("studio có điểm số bị từ chối (không điều kiện thắng)", () => {
    expect(parseLesson(fixture("bad-studio-score.json")).ok).toBe(false);
  });

  it("offscreen yêu cầu camera bị từ chối", () => {
    expect(issuePaths("bad-offscreen-camera.json")).toContain("channels");
  });

  it("thiếu đặc tính playful `iterative` bị từ chối và nêu tên đặc tính", () => {
    expect(issuePaths("bad-missing-iterative.json")).toContain(
      "playfulness.iterative"
    );
  });

  it("offscreen quá năm bước bị từ chối", () => {
    expect(issuePaths("bad-offscreen-six-steps.json")).toContain(
      "parent_steps"
    );
  });

  it("khóa lesson chứa chữ số bị từ chối", () => {
    expect(issuePaths("bad-numeric-key.json")).toContain("key");
  });

  it("tag learning-approaches ngoài danh sách (`speed`) bị từ chối", () => {
    expect(issuePaths("bad-approach-speed.json").join(",")).toContain(
      "approaches"
    );
  });
});
