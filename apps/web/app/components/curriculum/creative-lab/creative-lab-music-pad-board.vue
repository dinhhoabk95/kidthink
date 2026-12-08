<template>
  <div class="space-y-6" data-testid="creative-lab-music-pad-board">
    <p class="text-base font-bold text-surface-700">
      Chạm phím màu để nghe nốt nhạc ngũ cung
    </p>

    <div class="grid grid-cols-3 sm:grid-cols-4 gap-4" data-testid="pad-notes">
      <button
        class="min-h-24 min-w-16 p-3 rounded-3xl border-4 flex flex-col items-center justify-center gap-1 font-heading text-xl font-bold text-surface-900 transition-transform duration-150 active:translate-y-1 cursor-pointer"
        type="button"
        v-for="note in notes"
        :key="note.note_key"
        :aria-label="`Nốt ${note.label_vi}`"
        :class="PALETTE_CLASS_MAP[note.palette_token].swatch"
        :data-testid="`pad-note-${note.note_key}`"
        @click="handlePlayNote(note)"
      >
        <span>{{ note.label_vi }}</span>
      </button>
    </div>

    <div class="space-y-2" v-if="rhythmPads.length > 0" >
      <p class="text-base font-bold text-surface-700">Gõ nhịp</p>
      <div class="flex flex-wrap gap-4" data-testid="pad-rhythms">
        <button
          class="min-h-20 min-w-20 px-6 rounded-full border-4 border-surface-400 bg-surface-100 text-surface-900 font-heading text-lg font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 active:translate-y-1 cursor-pointer"
          type="button"
          v-for="pad in rhythmPads"
          :key="pad.pad_key"
          :aria-label="`Gõ ${pad.label_vi}`"
          :data-testid="`pad-rhythm-${pad.pad_key}`"
          @click="handlePlayRhythm(pad)"
        >
          <UIcon aria-hidden="true" class="w-6 h-6 shrink-0" name="i-lucide-drum" />
          <span>{{ pad.label_vi }}</span>
        </button>
      </div>
    </div>

    <!-- Dải giai điệu bé vừa chơi (8 nốt gần nhất) -->
    <div class="flex flex-wrap items-center gap-2 min-h-12" data-testid="melody-strip">
      <span
        class="w-10 h-10 rounded-full border-4"
        data-testid="melody-note"
        v-for="(played, idx) in melody"
        :key="`${played.note_key}-${idx}`"
        :class="PALETTE_CLASS_MAP[played.palette_token].swatch"
        :title="played.label_vi"
      />
    </div>
  </div>
</template>

<script lang="ts" setup>
  import type {
    CreativeLabNote,
    CreativeLabRhythmPad,
  } from "@mindkid/curriculum";
  import { ref, watch } from "vue";
  import { PALETTE_CLASS_MAP } from "~/utils/curriculum-palette";
  import {
    pentatonicFrequencyHz,
    playCurriculumCue,
    playCurriculumTone,
  } from "~/utils/curriculum-sound";

  const MELODY_LENGTH = 8;

  const props = defineProps<{
    activityKey: string;
    notes: readonly CreativeLabNote[];
    rhythmPads: readonly CreativeLabRhythmPad[];
  }>();

  const emit = defineEmits<{
    interact: [];
  }>();

  const melody = ref<CreativeLabNote[]>([]);

  watch(
    () => props.activityKey,
    () => {
      melody.value = [];
    }
  );

  function handlePlayNote(note: CreativeLabNote): void {
    // Thiếu WebAudio: rơi về chuông dịu để bé vẫn nhận phản hồi.
    if (!playCurriculumTone(pentatonicFrequencyHz(note.pitch, note.octave))) {
      playCurriculumCue("chime-soft");
    }
    melody.value = [...melody.value, note].slice(-MELODY_LENGTH);
    emit("interact");
  }

  function handlePlayRhythm(pad: CreativeLabRhythmPad): void {
    playCurriculumCue(pad.cue);
    emit("interact");
  }
</script>
