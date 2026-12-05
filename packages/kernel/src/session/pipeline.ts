import {
  ACTION_IGNORED,
  type ActionResult,
  type GameAction,
} from "./contract.js";

/** Phần của phiên mà pipeline ba bước cần. */
export interface PipelineTarget<TInput> {
  checkWinCondition(): boolean;
  /** Bước 1: input thô -> hành động logic; `null` = không liên quan. */
  toAction?(input: TInput): GameAction | null;
  /** Bước 2: kiểm tra thuần. */
  validateAction(action: GameAction): ActionResult;
  /** Bước 3: ghi trạng thái/telemetry, gọi vô điều kiện với mọi hành động khác null. */
  commit?(action: GameAction): void;
}

/**
 * Pipeline `toAction -> validate -> commit`.
 *
 * Cổng bỏ qua: phiên đã thắng (hoặc `alreadyWon`) thì input bị nuốt và không
 * qua bước nào — nên không phát telemetry hành động mới.
 *
 * `commit` chạy vô điều kiện sau `validate` (kể cả khi sai) để template rung
 * nhẹ, hoàn tác trạng thái hoặc ghi lần thử.
 */
export function runActionPipeline<TInput>(
  target: PipelineTarget<TInput>,
  input: TInput,
  alreadyWon = false
): ActionResult {
  if (alreadyWon || target.checkWinCondition()) {
    return ACTION_IGNORED;
  }
  const action = target.toAction?.(input);
  if (!action) {
    return ACTION_IGNORED;
  }
  const verdict = target.validateAction(action);
  target.commit?.(action);
  return verdict;
}
