import {
  ACTION_QUIET_OK,
  type ActionResult,
  SandboxIdeas,
  SandboxSession,
  type SandboxSessionOptions,
} from "@mindkid/kernel";
import type { GameSession } from "./game-session.js";
import { getGameTemplate } from "./generated/template-registry.js";
import type { Gesture } from "./interaction.js";

/**
 * Template có bật cờ `sandbox` không (`sandbox-free-play`). Thiếu cờ = false,
 * nên 38 template legacy (không khai cờ) giữ nguyên đường chạy cũ.
 */
export function isSandboxTemplate(templateCode: string): boolean {
  return getGameTemplate(templateCode)?.sandbox === true;
}

/** Loại công cụ ẩn danh của một cử chỉ: chỉ tên verb, không toạ độ, không nét vẽ. */
export function toolKindOfGesture(gesture: Gesture): string {
  switch (gesture.type) {
    case "tap":
      return "tap";
    case "drop":
      return "drag";
    case "stroke":
      return "draw";
    case "adjust":
      return "adjust";
    case "commit":
      return "commit";
    case "revert":
      return "revert";
    default:
      return assertNever(gesture);
  }
}

function assertNever(value: never): never {
  throw new Error(`Gesture không hỗ trợ: ${JSON.stringify(value)}`);
}

export interface SandboxGameSessionOptions extends SandboxSessionOptions {
  /** Gợi ý nhẹ (mẫu, thử thách mở); bé bỏ qua thì không hiện lại trong phiên. */
  readonly ideas?: readonly string[];
}

/**
 * Phiên sandbox của game-engine: `SandboxSession` của kernel cộng cổng cử chỉ
 * legacy. Cử chỉ nào cũng hợp lệ và yên lặng (không đúng/sai), chỉ đếm một lần
 * dùng công cụ ẩn danh. Không `render`, không `getView`, không `update`: engine
 * không có gì để chấm hay vẽ thay cho trẻ — bề mặt sandbox (studio) tự vẽ.
 */
export class SandboxGameSession extends SandboxSession implements GameSession {
  readonly ideas: SandboxIdeas;

  constructor(options: SandboxGameSessionOptions) {
    super(options);
    this.ideas = new SandboxIdeas(options.ideas ?? []);
  }

  dispatch(gesture: Gesture): ActionResult {
    this.recordAction(toolKindOfGesture(gesture));
    return ACTION_QUIET_OK;
  }

  isAcceptingInput(): boolean {
    return true;
  }
}
