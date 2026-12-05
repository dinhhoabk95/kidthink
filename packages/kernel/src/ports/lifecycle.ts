/**
 * Cổng vòng đời trang: hiện/ẩn và online/offline. Kernel không nghe
 * `document`/`window`; shell dịch sự kiện trình duyệt thành cổng này.
 */
export type LifecycleEventKind = "visible" | "hidden" | "online" | "offline";

export interface LifecycleState {
  readonly visible: boolean;
  readonly online: boolean;
}

export type LifecycleListener = (
  kind: LifecycleEventKind,
  state: LifecycleState
) => void;

export interface Lifecycle {
  state(): LifecycleState;
  /** Trả hàm huỷ đăng ký. */
  subscribe(listener: LifecycleListener): () => void;
}

/** Vòng đời giả điều khiển bằng tay cho test. */
export interface ManualLifecycle extends Lifecycle {
  setVisible(visible: boolean): void;
  setOnline(online: boolean): void;
}

export function createManualLifecycle(
  initial: LifecycleState = { visible: true, online: true }
): ManualLifecycle {
  let current: LifecycleState = initial;
  const listeners = new Set<LifecycleListener>();
  const emit = (kind: LifecycleEventKind): void => {
    for (const listener of [...listeners]) {
      listener(kind, current);
    }
  };
  return {
    state: () => current,
    subscribe(listener: LifecycleListener): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setVisible(visible: boolean): void {
      if (visible === current.visible) {
        return;
      }
      current = { ...current, visible };
      emit(visible ? "visible" : "hidden");
    },
    setOnline(online: boolean): void {
      if (online === current.online) {
        return;
      }
      current = { ...current, online };
      emit(online ? "online" : "offline");
    },
  };
}
