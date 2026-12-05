import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { REPO_ROOT } from "@mindkid/config/paths";

/**
 * Cổng `child-safety-privacy` (BR-CDC-04, BR-CDC-16): khung hình camera, âm thanh
 * micro và landmark ❌ NEVER rời thiết bị. Quét theo từng file: file nào vừa chạm
 * nguồn cảm biến vừa có đường mạng (fetch, sendBeacon, XHR, WebSocket, FormData,
 * Blob upload) hoặc đường lưu bền (localStorage, IndexedDB, Cache, cookie) là vi phạm. Thô nhưng thận trọng — file cần cả hai thì tách
 * phần cảm biến sang module không có mạng.
 */

export interface SensorUploadViolation {
  readonly file: string;
  readonly sensorTokens: readonly string[];
  readonly networkTokens: readonly string[];
}

interface TokenRule {
  readonly name: string;
  readonly pattern: RegExp;
}

export const SENSOR_RULES: readonly TokenRule[] = [
  { name: "getUserMedia", pattern: /\bgetUserMedia\b/ },
  { name: "getDisplayMedia", pattern: /\bgetDisplayMedia\b/ },
  { name: "MediaStream", pattern: /\bMediaStream(?:Track|AudioSource)?\b/ },
  { name: "MediaRecorder", pattern: /\bMediaRecorder\b/ },
  { name: "ImageCapture", pattern: /\bImageCapture\b/ },
  { name: "captureStream", pattern: /\bcaptureStream\b/ },
  { name: "ImageData", pattern: /\b(?:ImageData|getImageData)\b/ },
  { name: "canvas.toBlob", pattern: /\.toBlob\s*\(/ },
  { name: "canvas.toDataURL", pattern: /\.toDataURL\s*\(/ },
  { name: "AudioContext capture", pattern: /\bcreateMediaStreamSource\b/ },
  { name: "AudioWorklet", pattern: /\bAudioWorklet(?:Node)?\b/ },
  {
    name: "audio sample buffer",
    pattern: /\b(?:getFloatTimeDomainData|getByteTimeDomainData)\b/,
  },
  {
    name: "landmarks",
    pattern: /\b(?:pose|hand|face|world)?[Ll]andmarks?\b/,
  },
  { name: "face/voice template", pattern: /\b(?:faceprint|voiceprint)s?\b/i },
];

export const NETWORK_RULES: readonly TokenRule[] = [
  { name: "fetch", pattern: /(?<![\w.$])\$?fetch\s*\(/ },
  { name: "useFetch", pattern: /\buse(?:Api|Lazy)?Fetch\s*\(/ },
  { name: "sendBeacon", pattern: /\bsendBeacon\b/ },
  { name: "XMLHttpRequest", pattern: /\bXMLHttpRequest\b/ },
  { name: "WebSocket", pattern: /\bWebSocket\b/ },
  { name: "FormData", pattern: /\bFormData\b/ },
  { name: "RTCPeerConnection", pattern: /\bRTCPeerConnection\b/ },
  { name: "EventSource", pattern: /\bEventSource\b/ },
];

/**
 * Đường lưu lâu dài trên thiết bị (`BR-CDC-16` (b): NEVER lưu khung hình/âm thanh/
 * landmark). File chạm cảm biến mà ghi vào kho bền cũng là vi phạm; bản thu do bé chủ
 * động tạo đi qua tủ kỷ niệm (`keepsake-*`), file không chạm nguồn cảm biến.
 */
export const PERSISTENCE_RULES: readonly TokenRule[] = [
  { name: "localStorage", pattern: /\blocalStorage\b/ },
  { name: "sessionStorage", pattern: /\bsessionStorage\b/ },
  { name: "indexedDB", pattern: /\bindexedDB\b/ },
  { name: "Cache Storage", pattern: /\bcaches\s*\.\s*open\b/ },
  { name: "cookie", pattern: /\bdocument\s*\.\s*cookie\b/ },
];

/** Thư mục nguồn thật được quét, tính từ gốc repo. */
export const SCANNED_ROOTS: readonly string[] = [
  "apps/web/app",
  "apps/web/server",
  "apps/admin/app",
  // Bộ phân loại cử chỉ/giọng chạy trên landmark và mức âm (child-safety-privacy).
  "packages/game-engine/src/input",
];

const SOURCE_EXTENSION = /\.(?:ts|vue|js|mjs)$/;
const SKIPPED_DIRECTORIES = new Set([
  "node_modules",
  ".nuxt",
  ".output",
  "tests",
  "fixtures",
  "dist",
]);

/** Bỏ comment để câu như "Zero microphone / recording" không bị tính. */
export function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/(^|[^:\\"'`])\/\/.*$/gm, "$1");
}

function matchedNames(
  rules: readonly TokenRule[],
  source: string
): readonly string[] {
  return rules
    .filter((rule) => rule.pattern.test(source))
    .map((rule) => rule.name);
}

export function scanSourceForSensorUpload(
  file: string,
  content: string
): SensorUploadViolation | null {
  const code = stripComments(content);
  const sensorTokens = matchedNames(SENSOR_RULES, code);
  if (sensorTokens.length === 0) {
    return null;
  }
  const networkTokens = [
    ...matchedNames(NETWORK_RULES, code),
    ...matchedNames(PERSISTENCE_RULES, code),
  ];
  if (networkTokens.length === 0) {
    return null;
  }
  return { file, sensorTokens, networkTokens };
}

function collectSourceFiles(directory: string, out: string[]): void {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIPPED_DIRECTORIES.has(entry.name)) {
        collectSourceFiles(join(directory, entry.name), out);
      }
    } else if (SOURCE_EXTENSION.test(entry.name)) {
      out.push(join(directory, entry.name));
    }
  }
}

export function listSourceFiles(
  roots: readonly string[] = SCANNED_ROOTS
): readonly string[] {
  const files: string[] = [];
  for (const root of roots) {
    collectSourceFiles(join(REPO_ROOT, root), files);
  }
  return files;
}

export function scanFilesForSensorUpload(
  files: readonly string[]
): readonly SensorUploadViolation[] {
  const violations: SensorUploadViolation[] = [];
  for (const file of files) {
    const violation = scanSourceForSensorUpload(
      relative(REPO_ROOT, file),
      readFileSync(file, "utf8")
    );
    if (violation) {
      violations.push(violation);
    }
  }
  return violations;
}
