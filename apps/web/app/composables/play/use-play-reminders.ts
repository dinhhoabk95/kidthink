import {
  type AgeBand,
  type AgeProfile,
  evaluateBreakReminder,
  evaluateDailyLimit,
  LEGACY_BAND_TO_AGE_PROFILE,
} from "@mindkid/shared/client";
import { computed, onMounted, onUnmounted, type Ref, ref } from "vue";

export type PlayReminderStatus = "gentle-warning" | "due";

const BREAK_CHECK_INTERVAL_MS = 30_000;
const MS_PER_MINUTE = 60_000;

export function usePlayReminders(
  ageBand: Ref<AgeBand>,
  remainingDailySeconds?: Ref<number | null>
) {
  const startedAtMs = ref<number>(Date.now());
  const nowMs = ref<number>(Date.now());
  const isDismissed = ref<boolean>(false);
  let timer: ReturnType<typeof setInterval> | null = null;

  onMounted(() => {
    startedAtMs.value = Date.now();
    nowMs.value = startedAtMs.value;
    timer = setInterval(() => {
      nowMs.value = Date.now();
    }, BREAK_CHECK_INTERVAL_MS);
  });

  onUnmounted(() => {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  });

  const ageProfile = computed<AgeProfile>(
    () => LEGACY_BAND_TO_AGE_PROFILE[ageBand.value]
  );

  const activeReminder = computed<PlayReminderStatus | null>(() => {
    if (isDismissed.value) {
      return null;
    }
    const remaining = remainingDailySeconds?.value ?? null;
    if (remaining !== null) {
      const daily = evaluateDailyLimit(remaining);
      if (daily.status === "near-limit") {
        return "gentle-warning";
      }
    }
    const continuousPlayMinutes = Math.max(
      0,
      (nowMs.value - startedAtMs.value) / MS_PER_MINUTE
    );
    const breakState = evaluateBreakReminder({
      profile: ageProfile.value,
      continuousPlayMinutes,
      remindersEnabled: true,
    });
    return breakState.due ? "due" : null;
  });

  function dismissReminder(): void {
    isDismissed.value = true;
  }

  function resetReminders(): void {
    startedAtMs.value = Date.now();
    nowMs.value = startedAtMs.value;
    isDismissed.value = false;
  }

  return {
    ageProfile,
    activeReminder,
    dismissReminder,
    resetReminders,
  };
}
