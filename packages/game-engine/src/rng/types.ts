/**
 * Shim: `Rng` nay sống ở `@mindkid/kernel` (thuần TS, không DOM). Giữ đường import cũ.
 */
export type { Rng } from "@mindkid/kernel";

/** Luồng con của game-engine — tập tên đã dùng; kernel nhận `string` tùy ý (BR-RNG-04). */
export type RngStreamName =
  | "items"
  | "sides"
  | "initial"
  | "feedback"
  | "theme"
  | "cells"
  | "jitter"
  | "distractors"
  | "assign";
