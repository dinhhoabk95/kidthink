import type { Clock } from "@mindkid/kernel";
import type { AgeBand } from "./contracts/types.js";
import {
  type GameSession,
  type HintLevel,
  type TelemetryEvent,
  TemplateGameSession,
} from "./game-session.js";
import { getGameTemplate } from "./generated/template-registry.js";
import type { EngineView } from "./interaction.js";
import { isLayoutId, resolveLayout } from "./layout/registry.js";
import type { LayoutId, Slot } from "./layout/types.js";
import {
  isSandboxTemplate,
  SandboxGameSession,
} from "./sandbox-game-session.js";
import type { DegradationState } from "./systems/degradation.js";
import { resolveGhostHandFrame } from "./systems/ghost-hand-sequence.js";
import type { RenderSystem } from "./systems/render-system.js";
import type {
  ScaffoldingLevel,
  ScaffoldingSystem,
} from "./systems/scaffolding.js";

export type CoreActionValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | object;

export interface EngineSlotConfig {
  readonly template_code: string;
  readonly content_pack: Record<string, CoreActionValue> | null | undefined;
  readonly difficulty_params:
    | Record<string, CoreActionValue>
    | null
    | undefined;
  readonly age_band: AgeBand;
}

export interface GhostHandStep {
  readonly from: { readonly x: number; readonly y: number };
  readonly to: { readonly x: number; readonly y: number } | null;
}

export interface FpsSampleData {
  readonly p50: number;
  readonly p95: number;
  readonly min: number;
  readonly sample_count: number;
}

/** Chu kỳ phát mẫu FPS về telemetry (ms) — `event-catalog.md` §7.3, `BR-PRF-03`. */
export const FPS_SAMPLE_INTERVAL_MS = 30_000;

/**
 * Bộ đệm tĩnh cho mẫu FPS (30s × 120fps = 3600 mẫu) để không cấp phát mảng/object
 * mỗi khung hình (`BR-PRF-05`).
 */
const FPS_SAMPLE_BUFFER_CAPACITY = 3600;

/** Một vòng trượt của bàn tay ma ở tốc độ 1× (ms). */
const GHOST_HAND_CYCLE_MS = 1600;

/** Session có ô nhận trạng thái tuột hiệu ứng (36/37 template khai trường này). */
export function hasDegradationSlot(
  session: GameSession | undefined
): session is GameSession & { degradation: DegradationState | null } {
  return session !== undefined && "degradation" in session;
}

/**
 * Session thời gian thực khai cờ này để đồng hồ riêng của nó đứng yên khi cổng
 * cử chỉ đóng (câu dẫn mở vòng còn đọc, `BR-PNR-11`) — vd. cửa sổ kích thích
 * của GT-026 (`BR-E026-04`). Cảnh vẫn `update` với `deltaMs = 0`.
 */
export function holdsClockWhileInputClosed(
  session: GameSession | undefined
): boolean {
  return (
    session !== undefined &&
    "holdsClockWhileInputClosed" in session &&
    session.holdsClockWhileInputClosed === true
  );
}

export function extractHintAfterMs(
  difficultyParams: Record<string, CoreActionValue> | null | undefined
): number | undefined {
  if (
    typeof difficultyParams === "object" &&
    difficultyParams !== null &&
    "hint_after_ms" in difficultyParams
  ) {
    const raw = Reflect.get(difficultyParams, "hint_after_ms");
    if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
      return raw;
    }
  }
  return undefined;
}

export function resolveLevelLayoutId(
  templateCode: string,
  difficultyParams: Record<string, CoreActionValue> | null | undefined
): LayoutId {
  const template = getGameTemplate(templateCode);
  const rawLayoutId =
    typeof difficultyParams === "object" &&
    difficultyParams !== null &&
    "layout_id" in difficultyParams
      ? difficultyParams.layout_id
      : undefined;

  let layoutId: LayoutId = "grid";
  if (isLayoutId(rawLayoutId)) {
    layoutId = rawLayoutId;
  } else if (template?.layouts[0]) {
    layoutId = template.layouts[0];
  }

  if (template && !template.layouts.some((l) => l === layoutId)) {
    throw new Error(
      `LAYOUT_NOT_SUPPORTED: Layout '${layoutId}' không được hỗ trợ bởi template '${templateCode}' (BR-LAY-02).`
    );
  }

  return layoutId;
}

export function extractContentDimensions(
  contentPack: Record<string, CoreActionValue> | null | undefined
): {
  slotCount: number;
  targetCount: number | undefined;
} {
  let optionsArray: CoreActionValue[] = [];
  let targetCount: number | undefined;

  if (typeof contentPack === "object" && contentPack !== null) {
    if ("options" in contentPack && Array.isArray(contentPack.options)) {
      optionsArray = contentPack.options;
    } else if ("items" in contentPack && Array.isArray(contentPack.items)) {
      optionsArray = contentPack.items;
    }
    if ("buckets" in contentPack && Array.isArray(contentPack.buckets)) {
      targetCount = contentPack.buckets.length;
    }
  }

  return {
    slotCount: optionsArray.length || 4,
    targetCount,
  };
}

export function computeEngineSlots(config: EngineSlotConfig): Slot[] {
  const layoutId = resolveLevelLayoutId(
    config.template_code,
    config.difficulty_params
  );
  const { slotCount, targetCount } = extractContentDimensions(
    config.content_pack
  );
  const layoutFn = resolveLayout(layoutId);

  return layoutFn({
    slotCount,
    ageBand: config.age_band,
    targetCount,
  });
}

export function resolveGhostHand(
  session: TemplateGameSession,
  hint: { readonly index: number; readonly toIndex?: number },
  preciseDestination = false
): GhostHandStep | null {
  const from = session.slots[hint.index];
  if (!from) {
    return null;
  }
  const to =
    hint.toIndex === undefined ? undefined : session.slots[hint.toIndex];
  // Đích nằm trong slot dài: session chỉ điểm chính xác (`BR-SCF-10`). Chỉ cho
  // bàn tay của hint hiện tại, không cho các bước sau của chuỗi `L3` — điểm
  // session trả là của bước kế tiếp, không phải của bước thứ n.
  const point =
    preciseDestination &&
    hint.toIndex !== undefined &&
    hint.toIndex === session.getHintDestinationIndex()
      ? session.getHintDestinationPoint()
      : null;
  return {
    from: { x: from.x, y: from.y },
    to: point ?? (to ? { x: to.x, y: to.y } : null),
  };
}

/**
 * Chuỗi nhiều bước từ hook `getHintDemoSequence(3)` của session. Chỉ nhận khi
 * có ≥2 bước đều quy được ra toạ độ; bước đầu thay bằng `first` (đúng hint) để
 * bàn tay và vòng sáng không lệch nhau. Ngược lại `null` → một bàn tay như cũ.
 */
export function resolveGhostSequence(
  session: TemplateGameSession,
  first: GhostHandStep,
  firstSource: number
): {
  readonly steps: readonly GhostHandStep[];
  readonly sources: readonly number[];
} | null {
  const raw = session.getHintDemoSequence(3);
  if (!raw || raw.length < 2) {
    return null;
  }
  const steps: GhostHandStep[] = [];
  const sources: number[] = [];
  for (const step of raw) {
    const resolved = resolveGhostHand(session, {
      index: step.from,
      toIndex: step.to,
    });
    if (!resolved) {
      return null;
    }
    steps.push(resolved);
    sources.push(step.from);
  }
  steps[0] = first;
  sources[0] = firstSource;
  return { steps, sources };
}

export interface ScaffoldingOverlayParams {
  readonly scaffolding: ScaffoldingSystem | undefined;
  readonly focusIndex: number | null;
  readonly activeSession: GameSession | undefined;
  readonly demoGhostHand: GhostHandStep | null;
  readonly demoGhostSequence: readonly GhostHandStep[];
  readonly demoGhostSources: readonly number[];
  readonly hintRegionIds: readonly string[];
  readonly lastEmittedView: EngineView | null;
  readonly now: number;
}

export function renderScaffoldingOverlay(
  ctx: CanvasRenderingContext2D,
  renderSystem: RenderSystem,
  params: ScaffoldingOverlayParams
): void {
  const { scaffolding, focusIndex, activeSession } = params;
  if ((scaffolding?.getCurrentLevel() ?? 0) === 0) {
    return;
  }
  const pulsePhase = (params.now % 1000) / 1000;
  if (focusIndex !== null && activeSession instanceof TemplateGameSession) {
    // Tốc độ theo mức: L2 bình thường, L3 chậm 0,5× như một bài demo.
    const cycleMs = GHOST_HAND_CYCLE_MS / (scaffolding?.ghostHandSpeed ?? 1);
    const frame = resolveGhostHandFrame(
      Math.max(1, params.demoGhostSequence.length),
      cycleMs,
      params.now
    );
    // Có chuỗi: vòng sáng theo nguồn của bước đang diễn, khớp bàn tay.
    const auraIndex = params.demoGhostSources[frame.step] ?? focusIndex;
    const slot = activeSession.slots[auraIndex];
    if (slot) {
      const radius = Math.min(slot.hitW, slot.hitH) / 2 + 6;
      renderSystem.renderScaffoldingAura(
        ctx,
        slot.x,
        slot.y,
        radius,
        pulsePhase
      );
    }
    if (params.demoGhostHand && scaffolding) {
      // reduced_motion do `renderGhostHand` xử lý: tay đứng yên ở đích từng bước.
      const current =
        params.demoGhostSequence[frame.step] ?? params.demoGhostHand;
      renderSystem.renderGhostHand(
        ctx,
        current.from,
        current.to,
        frame.progress
      );
    }
    return;
  }

  if (params.hintRegionIds.length > 0 && activeSession?.getView) {
    const view = params.lastEmittedView ?? activeSession.getView();
    for (const entity of view.entities) {
      if (params.hintRegionIds.includes(entity.id)) {
        renderSystem.renderScaffoldingRegion(
          ctx,
          entity.x,
          entity.y,
          entity.w,
          entity.h,
          pulsePhase
        );
      }
    }
  }
}

/**
 * Bộ đệm tĩnh đo FPS không cấp phát mỗi khung hình (`BR-PRF-03`, `BR-PRF-05`).
 */
export class EngineFpsMonitor {
  smoothedFps = 60;
  private readonly sampleBuffer = new Float32Array(FPS_SAMPLE_BUFFER_CAPACITY);
  private readonly scratchBuffer = new Float32Array(FPS_SAMPLE_BUFFER_CAPACITY);
  private sampleCount = 0;
  private windowElapsedMs = 0;

  reset(): void {
    this.sampleCount = 0;
    this.windowElapsedMs = 0;
  }

  record(deltaMs: number): FpsSampleData | null {
    if (deltaMs <= 0) {
      return null;
    }
    const frameFps = Math.min(120, 1000 / deltaMs);
    this.smoothedFps = this.smoothedFps * 0.9 + frameFps * 0.1;

    if (this.sampleCount < FPS_SAMPLE_BUFFER_CAPACITY) {
      this.sampleBuffer[this.sampleCount] = frameFps;
      this.sampleCount += 1;
    }
    this.windowElapsedMs += deltaMs;
    if (
      this.windowElapsedMs < FPS_SAMPLE_INTERVAL_MS ||
      this.sampleCount === 0
    ) {
      return null;
    }
    return this.flush();
  }

  private flush(): FpsSampleData {
    const count = this.sampleCount;
    const slice = this.scratchBuffer.subarray(0, count);
    slice.set(this.sampleBuffer.subarray(0, count));
    slice.sort();

    const minRaw = slice[0] ?? 0;
    const p50Raw = slice[Math.floor((count - 1) * 0.5)] ?? 0;
    const p95Raw = slice[Math.floor((count - 1) * 0.95)] ?? 0;

    this.sampleCount = 0;
    this.windowElapsedMs = 0;

    return {
      p50: Math.round(p50Raw * 100) / 100,
      p95: Math.round(p95Raw * 100) / 100,
      min: Math.round(minRaw * 100) / 100,
      sample_count: count,
    };
  }
}

export const EMPTY_HINT_REGION_IDS: readonly string[] = Object.freeze([]);
export const EMPTY_GHOST_SEQUENCE: readonly GhostHandStep[] = Object.freeze([]);
export const EMPTY_GHOST_SOURCES: readonly number[] = Object.freeze([]);

export function resolveEffectiveReducedMotion(reducedMotion: boolean): boolean {
  return (
    Boolean(reducedMotion) ||
    (typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches))
  );
}

export function computeViewKey(view: EngineView): string {
  const entities = view.entities;
  let key = "";
  for (let i = 0; i < entities.length; i++) {
    const e = entities[i];
    if (!e) {
      continue;
    }
    if (i > 0) {
      key += "|";
    }
    key += `${e.id}:${e.state}:${e.x}:${e.y}`;
  }
  return key;
}

export interface HintTargetResolution {
  readonly actionHinted: boolean;
  readonly hintRegionIds: readonly string[];
  readonly focusIndex: number | null;
  readonly demoGhostHand: GhostHandStep | null;
  readonly demoGhostSequence: readonly GhostHandStep[];
  readonly demoGhostSources: readonly number[];
}

export function resolveHintTargetState(
  session: TemplateGameSession,
  level: ScaffoldingLevel
): HintTargetResolution {
  const hintLevel: HintLevel = level === 2 || level === 3 ? level : 1;
  const hint = session.getHintTargetForLevel(hintLevel);
  const focusIndex = hint?.kind === "slot" ? hint.index : null;
  const demoGhostHand =
    level >= 2 && hint?.kind === "slot"
      ? resolveGhostHand(session, hint, true)
      : null;
  const sequence =
    level === 3 && demoGhostHand && hint?.kind === "slot"
      ? resolveGhostSequence(session, demoGhostHand, hint.index)
      : null;
  return {
    actionHinted: hint?.kind === "action",
    hintRegionIds: hint?.kind === "region" ? hint.ids : EMPTY_HINT_REGION_IDS,
    focusIndex,
    demoGhostHand,
    demoGhostSequence: sequence?.steps ?? EMPTY_GHOST_SEQUENCE,
    demoGhostSources: sequence?.sources ?? EMPTY_GHOST_SOURCES,
  };
}

export function buildScaffoldEscalationEvents(params: {
  readonly scaffolding: ScaffoldingSystem;
  readonly level: ScaffoldingLevel;
  readonly roundIndex: number;
  readonly timestampMs: number;
  readonly hasDemoGhostHand: boolean;
}): TelemetryEvent[] {
  const { scaffolding, level, roundIndex, timestampMs, hasDemoGhostHand } =
    params;
  const events: TelemetryEvent[] = [
    {
      event_name: "hint_requested",
      timestamp_ms: timestampMs,
      data: {
        round_index: roundIndex,
        source:
          scaffolding.lastTrigger === "miss_streak"
            ? "auto_miss"
            : "auto_timer",
      },
    },
    {
      event_name: "scaffold_escalated",
      timestamp_ms: timestampMs,
      data: {
        round_index: roundIndex,
        level,
        trigger: scaffolding.lastTrigger,
        elapsed_ms: Math.round(scaffolding.elapsedMs),
      },
    },
  ];
  if (level === 2 && hasDemoGhostHand) {
    events.push({
      event_name: "demo_shown",
      timestamp_ms: timestampMs,
      data: {
        round_index: roundIndex,
        speed: scaffolding.ghostHandSpeed,
      },
    });
  }
  return events;
}

export function createEngineSession<TConfig extends EngineSlotConfig>(params: {
  readonly config: TConfig;
  readonly clock: Clock;
  readonly sessionFactory: (config: TConfig) => GameSession;
  readonly sandboxSession?: SandboxGameSession;
  readonly sandboxMaxDurationMs?: number;
  readonly sandboxIdeas?: readonly string[];
}): { readonly session: GameSession; readonly ownsSession: boolean } {
  const { config, clock, sessionFactory, sandboxSession } = params;
  const isSandbox = isSandboxTemplate(config.template_code);
  const borrowedSandbox = isSandbox && sandboxSession !== undefined;
  const session = isSandbox
    ? (sandboxSession ??
      new SandboxGameSession({
        clock,
        maxDurationMs: params.sandboxMaxDurationMs,
        ideas: params.sandboxIdeas,
      }))
    : sessionFactory(config);

  if (session instanceof TemplateGameSession) {
    if (session.roundGeneration === 0) {
      session.prepareRound(config.age_band);
    }
  } else if (!borrowedSandbox) {
    session.setupEntities();
  }
  return { session, ownsSession: !borrowedSandbox };
}
