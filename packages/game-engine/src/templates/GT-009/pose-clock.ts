import type { ZoneRect } from "#src/layout/stage-zones";
import type { Slot } from "#src/layout/types";
import { designTokens } from "#src/systems/designTokens";
import type { Particle } from "#src/systems/render-system";
import type {
  GT009CandidateItem,
  GT009CandidateVisualState,
} from "./layout.js";

export interface GT009CandidateDrawParams {
  readonly candidate: GT009CandidateItem;
  readonly state: GT009CandidateVisualState;
  readonly wrongProgress: number | null;
  readonly isHintSway: boolean;
  readonly isHintDimmed: boolean;
  readonly timeMs: number;
}

export interface GT009CandidatePose {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly scale: number;
  readonly rotationRad: number;
  readonly baseDepth: number;
}

export interface GT009ClockState {
  logicMs: number;
  wrongTriggerSeq: number;
  seenTriggerSeq: number;
  wrongRenderAnchorMs: number | null;
  readonly clueRevealLogicMs: Map<string, number>;
  winLogicMs: number | null;
}

const dc = designTokens.colors;

export const GT009_CLUE_POP_MS = 240;
const BASE_FRAME_MS = 16.667;
const CELEBRATE_COLORS: readonly string[] = Object.freeze([
  dc.montessori.emeraldBright,
  dc.montessori.amber,
  dc.brand[400],
  dc.cta[400],
]);

const RENDER_CLOCK = new WeakMap<object, GT009ClockState>();

function clampVal(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function createClockState(): GT009ClockState {
  return {
    logicMs: 0,
    wrongTriggerSeq: 0,
    seenTriggerSeq: 0,
    wrongRenderAnchorMs: null,
    clueRevealLogicMs: new Map<string, number>(),
    winLogicMs: null,
  };
}

export function getGT009Clock(session: object): GT009ClockState {
  let st = RENDER_CLOCK.get(session);
  if (!st) {
    st = createClockState();
    RENDER_CLOCK.set(session, st);
  }
  return st;
}

export function resetGT009Clock(session: object): GT009ClockState {
  const st = createClockState();
  RENDER_CLOCK.set(session, st);
  return st;
}

export function resolveGT009ClueScaleX(
  revealElapsedMs: number | null,
  reducedMotion: boolean
): number {
  if (
    reducedMotion ||
    revealElapsedMs === null ||
    revealElapsedMs < 0 ||
    revealElapsedMs >= GT009_CLUE_POP_MS
  ) {
    return 1;
  }
  return (
    0.86 +
    0.14 * Math.sin((revealElapsedMs / GT009_CLUE_POP_MS) * (Math.PI / 2))
  );
}

function makePose(
  offsetX: number,
  offsetY: number,
  scale: number,
  rotationRad: number,
  baseDepth: number
): GT009CandidatePose {
  return { offsetX, offsetY, scale, rotationRad, baseDepth };
}

function idlePose(
  slotIndex: number,
  p: GT009CandidateDrawParams,
  rm: boolean
): GT009CandidatePose {
  const w = !rm && p.isHintSway ? Math.sin(p.timeMs / 180 + slotIndex) : 0;
  return makePose(
    w * 2,
    0,
    p.isHintDimmed ? 0.96 : 1,
    w * 0.045,
    p.isHintDimmed ? 2 : 4
  );
}

export function resolveGT009CandidatePose(
  slotIndex: number,
  params: GT009CandidateDrawParams,
  rm: boolean
): GT009CandidatePose {
  if (params.state === "wrong") {
    const p = params.wrongProgress ?? 0;
    const shake = rm ? 0 : Math.sin(p * Math.PI * 5) * (1 - p) * 4.5;
    return makePose(shake, 0, 1, 0, 3);
  }
  if (params.state === "touching") {
    return makePose(0, rm ? 0 : 2, rm ? 1 : 0.96, 0, 2);
  }
  if (params.state === "eliminated") {
    return makePose(0, 1, 0.94, 0, 1.5);
  }
  if (params.state === "correct") {
    const sc = rm ? 1.03 : 1.04 + 0.02 * Math.sin(params.timeMs / 280);
    return makePose(0, rm ? 0 : -2, sc, 0, 4.5);
  }
  return idlePose(slotIndex, params, rm);
}

export function resolveGT009CandidateDrawSlot(
  sl: Slot,
  pose: GT009CandidatePose
): Slot {
  const maxW = Math.max(24, sl.hitW - 8);
  const maxH = Math.max(24, sl.hitH - 10);
  const w = Math.max(20, Math.min(maxW, Math.round(sl.w * pose.scale)));
  const h = Math.max(20, Math.min(maxH, Math.round(sl.h * pose.scale)));
  const maxDx = Math.max(0, (sl.hitW - w) / 2 - 2);
  const x = Math.max(sl.x - maxDx, Math.min(sl.x + maxDx, sl.x + pose.offsetX));
  const minY = sl.y - sl.hitH / 2 + h / 2 + 2;
  const maxY = sl.y + sl.hitH / 2 - h / 2 - 5;
  const y = Math.max(minY, Math.min(maxY, sl.y + pose.offsetY));
  return { ...sl, x, y, w, h };
}

export function stepGT009Particles(
  particles: readonly Particle[],
  deltaMs: number,
  stage?: ZoneRect
): Particle[] {
  if (particles.length === 0 || deltaMs <= 0) {
    return [...particles];
  }
  const ratio = clampVal(deltaMs / BASE_FRAME_MS, 0.05, 4);
  const out: Particle[] = [];
  for (const p of particles) {
    const life = p.life - (deltaMs / 1000) * 1.6;
    if (life <= 0) {
      continue;
    }
    const rx = p.x + p.vx * ratio;
    const ry = p.y + p.vy * ratio;
    const pad = Math.max(6, p.size + 2);
    const x = stage ? clampVal(rx, stage.x + pad, stage.x + stage.w - pad) : rx;
    const y = stage ? clampVal(ry, stage.y + pad, stage.y + stage.h - pad) : ry;
    out.push({ ...p, x, y, vy: p.vy + 0.22 * ratio, life });
  }
  return out;
}

export function spawnGT009CelebrateParticles(
  slot: Slot | undefined,
  particlesEnabled: boolean
): Particle[] {
  if (!(slot && particlesEnabled)) {
    return [];
  }
  const count = 14;
  const spawned: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count;
    const speed = 1.6 + (i % 3) * 0.6;
    spawned.push({
      x: slot.x,
      y: slot.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.2,
      color:
        CELEBRATE_COLORS[i % CELEBRATE_COLORS.length] ??
        dc.montessori.emeraldBright,
      size: 4 + (i % 3),
      life: 1,
      maxLife: 1,
    });
  }
  return spawned;
}
