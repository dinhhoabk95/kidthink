/**
 * Gợi ý ý tưởng nhẹ của sandbox (mẫu, thử thách mở): bé bỏ qua thì gợi ý biến
 * mất và không hiện lại trong phiên. Thứ tự gợi ý cố định theo danh sách.
 */
export class SandboxIdeas {
  private readonly ideas: readonly string[];
  private readonly dismissed = new Set<string>();

  constructor(ideas: readonly string[]) {
    this.ideas = ideas;
  }

  /** Gợi ý kế tiếp chưa bị bỏ qua; `null` khi hết. */
  next(): string | null {
    return this.ideas.find((idea) => !this.dismissed.has(idea)) ?? null;
  }

  dismiss(idea: string): void {
    this.dismissed.add(idea);
  }
}
