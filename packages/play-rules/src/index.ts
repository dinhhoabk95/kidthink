// biome-ignore-all lint/performance/noBarrelFile: điểm vào gói luật chơi thuần
// Luật chơi độc lập (thuần TS, không DOM/Canvas/Web Audio, không import templates/render).
// Cơ chế (`mechanics/*`) import qua subpath `@mindkid/play-rules/mechanics/<tên>`: bốn file cùng khai `MechanicEventPayload` nên không gộp được ở đây.
export * from "./systems/assembly-system.js";
export * from "./systems/balance-system.js";
export * from "./systems/card-system.js";
export * from "./systems/command-queue-system.js";
export * from "./systems/constraint-system.js";
export * from "./systems/degradation.js";
export * from "./systems/inhibition-system.js";
export * from "./systems/isometric-system.js";
export * from "./systems/maze-system.js";
export * from "./systems/mirror-system.js";
export * from "./systems/rotation-system.js";
export * from "./systems/rule-detection-system.js";
export * from "./systems/rule-system.js";
export * from "./systems/scene-system.js";
export * from "./systems/spring-physics.js";
export * from "./systems/timer-system.js";
export * from "./systems/trace-system.js";
export * from "./systems/wrong-flash.js";
