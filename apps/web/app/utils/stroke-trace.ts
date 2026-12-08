/** Điểm trên ô ly, đơn vị = 1 ô. */
export interface CellPoint {
  readonly x: number;
  readonly y: number;
}

export interface StrokeMatchResult {
  /** Số điểm mốc đã đi qua đúng thứ tự (0..checkpoints.length). */
  readonly reached: number;
  readonly completed: boolean;
}

/** Dung sai quanh điểm mốc (đơn vị ô). */
export const STROKE_TOLERANCE_CELLS = 0.6;
/** Độ dài tối thiểu (ô) để một lần chạm được tính là một lượt tô. */
export const MIN_STROKE_ATTEMPT_LENGTH = 0.3;

const INTERPOLATION_STEP = 0.1;

function distance(a: CellPoint, b: CellPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Độ dài tổng của đường tô (đơn vị ô). */
export function pathLength(path: readonly CellPoint[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const prev = path[i - 1];
    const cur = path[i];
    if (prev && cur) {
      total += distance(prev, cur);
    }
  }
  return total;
}

/** Chèn điểm trung gian để pointermove thưa không làm lọt điểm mốc. */
function densify(path: readonly CellPoint[]): CellPoint[] {
  const dense: CellPoint[] = [];
  for (let i = 0; i < path.length; i++) {
    const cur = path[i];
    if (!cur) {
      continue;
    }
    const prev = path[i - 1];
    if (prev) {
      const steps = Math.ceil(distance(prev, cur) / INTERPOLATION_STEP);
      for (let s = 1; s < steps; s++) {
        dense.push({
          x: prev.x + ((cur.x - prev.x) * s) / steps,
          y: prev.y + ((cur.y - prev.y) * s) / steps,
        });
      }
    }
    dense.push(cur);
  }
  return dense;
}

/**
 * So khớp đường tô với các điểm mốc theo đúng thứ tự: mốc i chỉ được tính
 * khi mốc i-1 đã đi qua. Tô ngược chiều không đi qua mốc đầu trước nên không đạt.
 */
export function matchStrokeCheckpoints(
  path: readonly CellPoint[],
  checkpoints: readonly CellPoint[],
  tolerance: number = STROKE_TOLERANCE_CELLS
): StrokeMatchResult {
  let reached = 0;
  for (const sample of densify(path)) {
    const target = checkpoints[reached];
    if (target && distance(sample, target) <= tolerance) {
      reached += 1;
    }
  }
  return { reached, completed: reached >= checkpoints.length };
}
