// Fixture vi phạm (ca âm của gate `entry-weight-bytes`): điểm vào import TĨNH
// một primitive. Gate phải báo primitive nằm trong gói điểm vào.
import { SelectPrimitive } from "../../../../src/primitives/select/select-primitive.js";

export function makeSelect(): SelectPrimitive {
  return new SelectPrimitive({
    variant: "single",
    options: [{ id: "a", isCorrect: true }],
  });
}
