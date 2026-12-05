// Fixture vi phạm (ca âm của gate `primitives-headless`): đọc đồng hồ, RNG và DOM.
export function bad(): number {
  const t = Date.now();
  const r = Math.random();
  const w = window.innerWidth;
  return t + r + w;
}
