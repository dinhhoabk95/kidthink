<template>
  <div class="space-y-6" data-testid="think-play-grid-command-board">
    <div class="flex items-center justify-between gap-2 text-base font-bold text-surface-700">
      <span>Xếp các mũi tên rồi bấm “Chạy” để bạn nhỏ đi tới đích</span>
      <span class="tabular-nums text-brand-700" data-testid="grid-progress">
        {{ program.length }} / {{ grid.max_commands }} bước
      </span>
    </div>

    <!-- Lưới SVG: robot, đích, chướng ngại -->
    <svg
      class="w-full max-w-md mx-auto rounded-3xl border-4 border-brand-200 bg-surface-50"
      data-testid="grid-board-svg"
      role="img"
      :aria-label="`Lưới ${grid.rows} hàng ${grid.cols} cột`"
      :viewBox="`0 0 ${grid.cols * CELL} ${grid.rows * CELL}`"
    >
      <title>{{ `Lưới ${grid.rows} hàng ${grid.cols} cột` }}</title>
      <template v-for="r in grid.rows" :key="`row-${r}`">
        <rect
          class="fill-surface-0 stroke-surface-300"
          stroke-width="2"
          v-for="c in grid.cols"
          :key="`cell-${r}-${c}`"
          :height="CELL"
          :width="CELL"
          :x="(c - 1) * CELL"
          :y="(r - 1) * CELL"
        />
      </template>
      <text
        class="fallback-symbol"
        dominant-baseline="central"
        font-size="34"
        text-anchor="middle"
        v-for="(obstacle, idx) in grid.obstacles"
        :key="`obs-${idx}`"
        :data-testid="`grid-obstacle-${idx + 1}`"
        :x="cellCenter(obstacle.col)"
        :y="cellCenter(obstacle.row)"
      >
        🪨
      </text>
      <text
        class="fallback-symbol"
        data-testid="grid-goal"
        dominant-baseline="central"
        font-size="38"
        text-anchor="middle"
        :x="cellCenter(grid.goal.col)"
        :y="cellCenter(grid.goal.row)"
      >
        {{ goalSymbol }}
      </text>
      <text
        class="fallback-symbol"
        data-testid="grid-hero"
        dominant-baseline="central"
        font-size="38"
        text-anchor="middle"
        :data-col="heroPosition.col"
        :data-row="heroPosition.row"
        :x="cellCenter(heroPosition.col)"
        :y="cellCenter(heroPosition.row)"
      >
        {{ heroSymbol }}
      </text>
    </svg>

    <!-- Chương trình đã xếp -->
    <ol
      class="flex flex-wrap gap-2 min-h-16 items-center"
      data-testid="grid-program"
    >
      <li
        class="min-h-16 min-w-16 px-3 rounded-2xl border-4 border-brand-300 bg-brand-50 text-brand-900 inline-flex items-center justify-center font-heading text-2xl font-bold"
        v-for="(command, idx) in program"
        :key="`cmd-${idx}`"
      >
        {{ COMMAND_ARROWS[command] }}
      </li>
      <li class="text-sm font-semibold text-surface-600" v-if="program.length === 0">
        Chưa có bước nào — chạm mũi tên bên dưới nhé.
      </li>
    </ol>

    <div class="grid grid-cols-4 gap-3">
      <button
        class="min-h-16 min-w-16 rounded-2xl border-[3px] border-brand-700 bg-brand-600 text-surface-0 font-heading text-3xl font-bold cursor-pointer transition-transform duration-150 active:translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed"
        type="button"
        v-for="command in COMMANDS"
        :key="command"
        :aria-label="COMMAND_LABELS[command]"
        :data-testid="`grid-cmd-${command}`"
        :disabled="program.length >= grid.max_commands || hasSolved"
        @click="handleAddCommand(command)"
      >
        {{ COMMAND_ARROWS[command] }}
      </button>
    </div>

    <div class="flex flex-wrap gap-3">
      <button
        class="min-h-16 min-w-16 px-6 rounded-2xl border-[3px] border-cta-700 bg-cta text-surface-0 font-heading text-lg font-bold inline-flex items-center gap-2 cursor-pointer transition-transform duration-150 active:translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed"
        data-testid="grid-run-btn"
        type="button"
        :disabled="program.length === 0 || hasSolved"
        @click="handleRun"
      >
        <UIcon aria-hidden="true" class="w-6 h-6" name="i-lucide-play" />
        <span>Chạy</span>
      </button>
      <button
        class="min-h-16 min-w-16 px-6 rounded-2xl border-[3px] border-surface-300 bg-surface-0 text-surface-800 font-heading text-lg font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        data-testid="grid-undo-btn"
        type="button"
        :disabled="program.length === 0 || hasSolved"
        @click="handleUndo"
      >
        Xóa bước cuối
      </button>
      <button
        class="min-h-16 min-w-16 px-6 rounded-2xl border-[3px] border-surface-300 bg-surface-0 text-surface-800 font-heading text-lg font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        data-testid="grid-clear-btn"
        type="button"
        :disabled="program.length === 0 || hasSolved"
        @click="handleClear"
      >
        Làm lại
      </button>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import type {
    ThinkPlayGridConfig,
    ThinkPlayItem,
  } from "@mindkid/curriculum";
  import { computed, ref, watch } from "vue";

  type GridCommand = "up" | "down" | "left" | "right";

  interface GridPosition {
    readonly row: number;
    readonly col: number;
  }

  const CELL = 80;
  const COMMANDS: readonly GridCommand[] = ["up", "left", "down", "right"];
  const COMMAND_ARROWS: Record<GridCommand, string> = {
    up: "↑",
    down: "↓",
    left: "←",
    right: "→",
  };
  const COMMAND_LABELS: Record<GridCommand, string> = {
    up: "Đi lên",
    down: "Đi xuống",
    left: "Sang trái",
    right: "Sang phải",
  };
  const COMMAND_DELTAS: Record<GridCommand, GridPosition> = {
    up: { row: -1, col: 0 },
    down: { row: 1, col: 0 },
    left: { row: 0, col: -1 },
    right: { row: 0, col: 1 },
  };

  const props = defineProps<{
    activityKey: string;
    items: readonly ThinkPlayItem[];
    grid: ThinkPlayGridConfig;
  }>();

  const emit = defineEmits<{
    "step-correct": [item?: ThinkPlayItem];
    "gentle-retry": [item?: ThinkPlayItem];
    solved: [];
  }>();

  const program = ref<GridCommand[]>([]);
  const heroPosition = ref<GridPosition>({ ...props.grid.start });
  const hasSolved = ref<boolean>(false);

  const heroSymbol = computed<string>(
    () => props.items[0]?.fallback.symbol ?? "🤖"
  );
  const goalSymbol = computed<string>(
    () => props.items[1]?.fallback.symbol ?? "🏁"
  );

  watch(
    () => props.activityKey,
    () => {
      resetBoard();
    }
  );

  function resetBoard(): void {
    program.value = [];
    heroPosition.value = { ...props.grid.start };
    hasSolved.value = false;
  }

  function cellCenter(index: number): number {
    return index * CELL + CELL / 2;
  }

  function isBlocked(position: GridPosition): boolean {
    const outside =
      position.row < 0 ||
      position.col < 0 ||
      position.row >= props.grid.rows ||
      position.col >= props.grid.cols;
    return (
      outside ||
      props.grid.obstacles.some(
        (o) => o.row === position.row && o.col === position.col
      )
    );
  }

  function handleAddCommand(command: GridCommand): void {
    if (program.value.length >= props.grid.max_commands) {
      return;
    }
    heroPosition.value = { ...props.grid.start };
    program.value = [...program.value, command];
  }

  function handleUndo(): void {
    heroPosition.value = { ...props.grid.start };
    program.value = program.value.slice(0, -1);
  }

  function handleClear(): void {
    resetBoard();
  }

  // Bước đi chạm chướng ngại hoặc mép lưới thì đứng yên — không phạt.
  function handleRun(): void {
    let position: GridPosition = { ...props.grid.start };
    for (const command of program.value) {
      const delta = COMMAND_DELTAS[command];
      const next: GridPosition = {
        row: position.row + delta.row,
        col: position.col + delta.col,
      };
      if (!isBlocked(next)) {
        position = next;
      }
    }
    heroPosition.value = position;

    if (
      position.row === props.grid.goal.row &&
      position.col === props.grid.goal.col
    ) {
      hasSolved.value = true;
      emit("step-correct");
      emit("solved");
      return;
    }
    emit("gentle-retry");
  }
</script>

<style scoped>
  .fallback-symbol {
    font-family:
      "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif;
  }
</style>
