import type { DialPrimitive } from "./dial/dial-primitive.js";
import type { GridRulePrimitive } from "./grid-rule/grid-rule-primitive.js";
import type { IntroPrimitive } from "./intro/intro-primitive.js";
import type { PairPrimitive } from "./pair/pair-primitive.js";
import type { PlacePrimitive } from "./place/place-primitive.js";
import type { SelectPrimitive } from "./select/select-primitive.js";
import type { SequencePrimitive } from "./sequence/sequence-primitive.js";
import type { StrokePrimitive } from "./stroke/stroke-primitive.js";
import type { TimingPrimitive } from "./timing/timing-primitive.js";
import type { PrimitiveId } from "./types.js";

/** Kiểu lớp của từng primitive đã có mã. Primitive chưa có mã không nằm trong bảng. */
export interface LoadedPrimitiveClasses {
  readonly select: new (
    params: ConstructorParameters<typeof SelectPrimitive>[0]
  ) => SelectPrimitive;
  readonly place: new (
    params: ConstructorParameters<typeof PlacePrimitive>[0]
  ) => PlacePrimitive;
  readonly sequence: new (
    params: ConstructorParameters<typeof SequencePrimitive>[0]
  ) => SequencePrimitive;
  readonly pair: new (
    params: ConstructorParameters<typeof PairPrimitive>[0]
  ) => PairPrimitive;
  readonly "grid-rule": new (
    params: ConstructorParameters<typeof GridRulePrimitive>[0]
  ) => GridRulePrimitive;
  readonly timing: new (
    params: ConstructorParameters<typeof TimingPrimitive>[0]
  ) => TimingPrimitive;
  readonly dial: new (
    params: ConstructorParameters<typeof DialPrimitive>[0]
  ) => DialPrimitive;
  readonly stroke: new (
    params: ConstructorParameters<typeof StrokePrimitive>[0]
  ) => StrokePrimitive;
  readonly intro: new (
    params: ConstructorParameters<typeof IntroPrimitive>[0]
  ) => IntroPrimitive;
}

export type LoadablePrimitiveId = keyof LoadedPrimitiveClasses;

export const LOADABLE_PRIMITIVES: readonly LoadablePrimitiveId[] = [
  "select",
  "place",
  "sequence",
  "pair",
  "grid-rule",
  "timing",
  "dial",
  "stroke",
  "intro",
];

export function isLoadablePrimitive(
  id: PrimitiveId
): id is LoadablePrimitiveId {
  return (LOADABLE_PRIMITIVES as readonly string[]).includes(id);
}

/**
 * Nạp lười một primitive theo yêu cầu (spec "Nạp lười từng primitive"):
 * chỉ `import()` động, KHÔNG import tĩnh từ điểm vào client.
 * Primitive chưa có mã (không còn primitive nào ở mức này từ 6.2 lát 3) trả lỗi rõ ràng thay vì im lặng.
 */
export async function loadPrimitive<K extends LoadablePrimitiveId>(
  id: K
): Promise<LoadedPrimitiveClasses[K]>;
export async function loadPrimitive(
  id: LoadablePrimitiveId
): Promise<LoadedPrimitiveClasses[LoadablePrimitiveId]> {
  switch (id) {
    case "select": {
      const mod = await import("./select/index.js");
      return mod.SelectPrimitive;
    }
    case "place": {
      const mod = await import("./place/index.js");
      return mod.PlacePrimitive;
    }
    case "sequence": {
      const mod = await import("./sequence/index.js");
      return mod.SequencePrimitive;
    }
    case "pair": {
      const mod = await import("./pair/index.js");
      return mod.PairPrimitive;
    }
    case "grid-rule": {
      const mod = await import("./grid-rule/index.js");
      return mod.GridRulePrimitive;
    }
    case "timing": {
      const mod = await import("./timing/index.js");
      return mod.TimingPrimitive;
    }
    case "dial": {
      const mod = await import("./dial/index.js");
      return mod.DialPrimitive;
    }
    case "stroke": {
      const mod = await import("./stroke/index.js");
      return mod.StrokePrimitive;
    }
    case "intro": {
      const mod = await import("./intro/index.js");
      return mod.IntroPrimitive;
    }
    default:
      throw new Error(
        `Primitive '${String(id)}' chưa có mã (engine-kernel 6.2).`
      );
  }
}
