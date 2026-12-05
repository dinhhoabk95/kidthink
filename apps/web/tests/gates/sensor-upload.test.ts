import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { REPO_ROOT } from "@mindkid/config/paths";
import { describe, expect, it } from "vitest";
import {
  listSourceFiles,
  scanFilesForSensorUpload,
  scanSourceForSensorUpload,
  stripComments,
} from "./sensor-upload.ts";

const SENSOR_CODE = /getUserMedia|createMediaStreamSource/;

const FIXTURE_DIR = join(
  REPO_ROOT,
  "apps/web/tests/gates/fixtures/sensor-upload"
);

function readFixture(name: string): string {
  return readFileSync(join(FIXTURE_DIR, name), "utf8");
}

/**
 * BR-CDC-04 / BR-CDC-16 (child-safety-privacy, chờ duyệt pháp lý): khung hình,
 * âm thanh và landmark ❌ NEVER vào lời gọi mạng.
 */
describe("Cổng sensor-upload (BR-CDC-04, BR-CDC-16)", () => {
  it("thật sự quét được cây nguồn — không xanh vì danh sách rỗng", () => {
    expect(listSourceFiles().length).toBeGreaterThan(50);
  });

  it("nguồn thật không có file nào vừa chạm cảm biến vừa có đường mạng", () => {
    expect(scanFilesForSensorUpload(listSourceFiles())).toEqual([]);
  });

  it("file chạm cảm biến thật (mic-level, sensor-permission, voice-practice) nằm trong vùng quét và sạch mạng", () => {
    const sensorFiles = [
      "apps/web/app/utils/mic-level.ts",
      "apps/web/app/utils/sensor-permission.ts",
    ];
    const scanned = listSourceFiles().map((file) => relative(REPO_ROOT, file));
    for (const file of sensorFiles) {
      expect(scanned).toContain(file);
      const code = stripComments(readFileSync(join(REPO_ROOT, file), "utf8"));
      expect(code).toMatch(SENSOR_CODE);
    }
    expect(scanFilesForSensorUpload(listSourceFiles())).toEqual([]);
  });

  it("comment 'Zero microphone / recording' không làm cổng đỏ", () => {
    const code = "// Zero microphone / recording\nawait fetch('/api/x');";
    expect(stripComments(code)).not.toContain("microphone");
    expect(scanSourceForSensorUpload("a.ts", code)).toBeNull();
  });

  it("ca âm: khung hình camera qua fetch làm cổng đỏ", () => {
    const violation = scanSourceForSensorUpload(
      "frame-upload.ts",
      readFixture("frame-upload.ts.txt")
    );
    expect(violation?.sensorTokens).toContain("getUserMedia");
    expect(violation?.sensorTokens).toContain("canvas.toBlob");
    expect(violation?.networkTokens).toContain("fetch");
  });

  it("ca âm: âm thanh micro qua FormData và sendBeacon làm cổng đỏ", () => {
    const violation = scanSourceForSensorUpload(
      "audio-upload.vue",
      readFixture("audio-upload.vue.txt")
    );
    expect(violation?.sensorTokens).toContain("MediaRecorder");
    expect(violation?.networkTokens).toEqual(
      expect.arrayContaining(["FormData", "sendBeacon"])
    );
  });

  it("ca âm: landmark qua WebSocket làm cổng đỏ", () => {
    const violation = scanSourceForSensorUpload(
      "landmark-upload.ts",
      readFixture("landmark-upload.ts.txt")
    );
    expect(violation?.sensorTokens).toContain("landmarks");
    expect(violation?.networkTokens).toContain("WebSocket");
  });

  it("ca âm: landmark ghi vào localStorage (lưu bền) làm cổng đỏ", () => {
    const violation = scanSourceForSensorUpload(
      "landmark-persist.ts",
      readFixture("landmark-persist.ts.txt")
    );
    expect(violation?.sensorTokens).toContain("landmarks");
    expect(violation?.networkTokens).toContain("localStorage");
  });

  it("bộ phân loại cử chỉ/giọng ở game-engine nằm trong vùng quét", () => {
    const scanned = listSourceFiles().map((file) => relative(REPO_ROOT, file));
    expect(scanned).toContain(
      "packages/game-engine/src/input/motion-session.ts"
    );
    expect(scanned).toContain(
      "packages/game-engine/src/input/voice-practice.ts"
    );
  });

  it("ca dương: dùng cảm biến không có đường mạng thì không vi phạm", () => {
    expect(
      scanSourceForSensorUpload(
        "on-device-only.ts",
        readFixture("on-device-only.ts.txt")
      )
    ).toBeNull();
  });

  it("thư mục fixture có đủ các ca âm đã khai", () => {
    expect(readdirSync(FIXTURE_DIR).sort()).toEqual([
      "audio-upload.vue.txt",
      "frame-upload.ts.txt",
      "landmark-persist.ts.txt",
      "landmark-upload.ts.txt",
      "on-device-only.ts.txt",
    ]);
  });
});
