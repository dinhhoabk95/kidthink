<template>
  <nav aria-label="Bản đồ các khu vui chơi" data-testid="zone-map">
    <ul
      class="grid gap-4 list-none p-0 m-0"
      :class="view.tiles.length <= 4 ? 'grid-cols-2' : 'grid-cols-3'"
    >
      <li v-for="tile in view.tiles" :key="tile.key" >
        <button
          class="w-full rounded-3xl bg-white border-[3px] border-brand-300 shadow-[0_4px_0_var(--color-brand-300)] active:translate-y-0.5 active:shadow-[0_1px_0_var(--color-brand-300)] flex flex-col items-center justify-center gap-2 p-3 cursor-pointer transition-all font-heading font-bold text-brand-800 leading-relaxed"
          type="button"
          :aria-label="tile.spoken"
          :data-testid="`zone-tile-${tile.key}`"
          :style="{
            minHeight: `${tile.touchPx}px`,
            minWidth: `${tile.touchPx}px`,
          }"
          @click="emit('select', tile.key)"
        >
          <UIcon class="w-10 h-10 text-brand-600" :name="tile.icon" />
          <span class="text-lg">{{ tile.label }}</span>
        </button>
      </li>
    </ul>
  </nav>
</template>

<script lang="ts" setup>
  import type { AgeProfile } from "@mindkid/shared/age-bands";
  import type { ZoneKey } from "@mindkid/taxonomy/zones";
  import { computed } from "vue";
  import { buildZoneMapView } from "~/utils/zone-map";

  const props = defineProps<{ profile: AgeProfile }>();
  const emit = defineEmits<{ select: [zone: ZoneKey] }>();

  const view = computed(() => buildZoneMapView(props.profile));
</script>
