// Fixture đúng (ca dương của gate `entry-weight-bytes`): điểm vào chỉ import
// `loader` — primitive nằm ở chunk nạp động, không vào gói tĩnh.
import { loadPrimitive } from "../../../../src/primitives/loader.js";

export function lazySelect(): ReturnType<typeof loadPrimitive<"select">> {
  return loadPrimitive("select");
}
