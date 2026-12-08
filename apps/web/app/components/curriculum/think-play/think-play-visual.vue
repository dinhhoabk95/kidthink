<template>
  <div
    class="rounded-2xl border-[3px] flex flex-col items-center justify-center p-3 transition-transform duration-150"
    :class="containerClass"
  >
    <img
      class="object-contain rounded-xl"
      data-testid="think-play-item-image"
      v-if="shouldShowStaticImage && imageAssetKey"
      ref="imageElRef"
      :alt="altText"
      :class="svgSizeClass"
      :data-item-key="itemKey"
      :src="resolveImageUrl(imageAssetKey)"
    />

    <div
      class="relative flex flex-col items-center justify-center"
      data-testid="think-play-svg-fallback"
      v-else
      :data-item-key="itemKey"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        :class="svgSizeClass"
      >
        <circle
          cx="60"
          cy="60"
          r="48"
          stroke-width="6"
          v-if="fallback.svg_shape === 'circle'"
          :class="svgPaintClass"
          :stroke-dasharray="silhouetteDash"
        />
        <rect
          height="90"
          rx="22"
          stroke-width="6"
          width="90"
          x="15"
          y="15"
          v-else-if="fallback.svg_shape === 'rounded-square'"
          :class="svgPaintClass"
          :stroke-dasharray="silhouetteDash"
        />
        <polygon
          points="60,12 73,43 107,46 81,68 89,102 60,84 31,102 39,68 13,46 47,43"
          stroke-linejoin="round"
          stroke-width="5"
          v-else-if="fallback.svg_shape === 'star'"
          :class="svgPaintClass"
          :stroke-dasharray="silhouetteDash"
        />
        <path
          d="M24 92 C24 44 58 18 98 20 C96 62 72 96 24 92 Z"
          stroke-linejoin="round"
          stroke-width="6"
          v-else-if="fallback.svg_shape === 'leaf'"
          :class="svgPaintClass"
          :stroke-dasharray="silhouetteDash"
        />
        <g
          v-else-if="fallback.svg_shape === 'sun'"
          :class="svgPaintClass"
          :stroke-dasharray="silhouetteDash"
        >
          <circle cx="60" cy="60" r="30" stroke-width="6" />
          <line
            stroke-linecap="round"
            stroke-width="6"
            x1="60"
            x2="60"
            y1="10"
            y2="22"
          />
          <line
            stroke-linecap="round"
            stroke-width="6"
            x1="60"
            x2="60"
            y1="98"
            y2="110"
          />
          <line
            stroke-linecap="round"
            stroke-width="6"
            x1="10"
            x2="22"
            y1="60"
            y2="60"
          />
          <line
            stroke-linecap="round"
            stroke-width="6"
            x1="98"
            x2="110"
            y1="60"
            y2="60"
          />
          <line
            stroke-linecap="round"
            stroke-width="6"
            x1="24"
            x2="33"
            y1="24"
            y2="33"
          />
          <line
            stroke-linecap="round"
            stroke-width="6"
            x1="87"
            x2="96"
            y1="87"
            y2="96"
          />
          <line
            stroke-linecap="round"
            stroke-width="6"
            x1="96"
            x2="87"
            y1="24"
            y2="33"
          />
          <line
            stroke-linecap="round"
            stroke-width="6"
            x1="33"
            x2="24"
            y1="87"
            y2="96"
          />
        </g>
        <path
          d="M18 58 L60 20 L102 58 L92 58 L92 100 L28 100 L28 58 Z"
          stroke-linejoin="round"
          stroke-width="6"
          v-else-if="fallback.svg_shape === 'house'"
          :class="svgPaintClass"
          :stroke-dasharray="silhouetteDash"
        />
        <path
          d="M32 90 H88 C99 90 106 82 106 72 C106 63 99 56 90 55 C87 38 73 28 57 30 C44 31 35 41 33 53 C22 55 14 63 14 73 C14 83 22 90 32 90 Z"
          stroke-linejoin="round"
          stroke-width="6"
          v-else-if="fallback.svg_shape === 'cloud'"
          :class="svgPaintClass"
          :stroke-dasharray="silhouetteDash"
        />
        <path
          d="M60 100 C24 76 16 54 16 40 C16 26 27 18 39 18 C48 18 56 24 60 32 C64 24 72 18 81 18 C93 18 104 26 104 40 C104 54 96 76 60 100 Z"
          stroke-linejoin="round"
          stroke-width="6"
          v-else-if="fallback.svg_shape === 'heart'"
          :class="svgPaintClass"
          :stroke-dasharray="silhouetteDash"
        />
        <path
          d="M14 72 C28 50 44 50 60 72 C76 94 92 94 106 72 L106 96 L14 96 Z"
          stroke-linejoin="round"
          stroke-width="6"
          v-else-if="fallback.svg_shape === 'wave'"
          :class="svgPaintClass"
          :stroke-dasharray="silhouetteDash"
        />
        <polygon
          points="60,12 106,60 60,108 14,60"
          stroke-linejoin="round"
          stroke-width="6"
          v-else
          :class="svgPaintClass"
          :stroke-dasharray="silhouetteDash"
        />
      </svg>

      <span
        aria-hidden="true"
        class="absolute select-none fallback-symbol"
        v-if="!silhouetteOnly"
        :class="symbolSizeClass"
      >
        {{ fallback.symbol }}
      </span>

      <p
        class="mt-1 text-sm font-semibold text-surface-700 text-center"
        v-if="showFallbackLabel && !silhouetteOnly"
      >
        {{ fallback.label }}
      </p>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import type {
    ActivityFallback,
    FallbackPaletteToken,
  } from "@mindkid/curriculum";
  import { computed, ref, watch } from "vue";

  interface PaletteStyle {
    readonly container: string;
    readonly svg: string;
  }

  const PALETTE_CLASS_MAP: Record<FallbackPaletteToken, PaletteStyle> = {
    "warm-sun": {
      container: "bg-retry-50 border-retry-300",
      svg: "fill-retry-200 stroke-retry-600",
    },
    "meadow-green": {
      container: "bg-success-50 border-success-300",
      svg: "fill-success-200 stroke-success-600",
    },
    "sky-blue": {
      container: "bg-brand-50 border-brand-300",
      svg: "fill-brand-200 stroke-brand-600",
    },
    "coral-peach": {
      container: "bg-cta-50 border-cta-300",
      svg: "fill-cta-200 stroke-cta-600",
    },
    "lavender-soft": {
      container: "bg-brand-50 border-brand-200",
      svg: "fill-brand-100 stroke-brand-500",
    },
    "berry-rose": {
      container: "bg-cta-50 border-cta-200",
      svg: "fill-cta-100 stroke-cta-500",
    },
    "sand-cream": {
      container: "bg-surface-100 border-surface-300",
      svg: "fill-surface-200 stroke-surface-600",
    },
  };

  const props = withDefaults(
    defineProps<{
      fallback: ActivityFallback;
      itemKey: string;
      altText: string;
      imageAssetKey?: string | undefined;
      size?: "sm" | "md" | "lg";
      silhouetteOnly?: boolean;
      showFallbackLabel?: boolean;
    }>(),
    {
      imageAssetKey: undefined,
      size: "md",
      silhouetteOnly: false,
      showFallbackLabel: true,
    }
  );

  const hasImageError = ref<boolean>(false);
  const imageElRef = ref<HTMLImageElement | null>(null);

  const shouldShowStaticImage = computed<boolean>(() => {
    if (props.silhouetteOnly || !props.imageAssetKey) {
      return false;
    }
    return !hasImageError.value;
  });

  const paletteStyle = computed<PaletteStyle>(
    () => PALETTE_CLASS_MAP[props.fallback.palette_token]
  );

  const containerClass = computed<string>(() => {
    if (props.silhouetteOnly) {
      return "bg-surface-100 border-dashed border-surface-400";
    }
    return paletteStyle.value.container;
  });

  const svgPaintClass = computed<string>(() => {
    if (props.silhouetteOnly) {
      return "fill-surface-200 stroke-surface-500";
    }
    return paletteStyle.value.svg;
  });

  const silhouetteDash = computed<string | undefined>(() =>
    props.silhouetteOnly ? "8 6" : undefined
  );

  const svgSizeClass = computed<string>(() => {
    if (props.size === "sm") {
      return "w-14 h-14";
    }
    if (props.size === "lg") {
      return "w-28 h-28 sm:w-32 sm:h-32";
    }
    return "w-20 h-20 sm:w-24 sm:h-24";
  });

  const symbolSizeClass = computed<string>(() => {
    if (props.size === "sm") {
      return "text-2xl";
    }
    if (props.size === "lg") {
      return "text-4xl sm:text-5xl";
    }
    return "text-3xl sm:text-4xl";
  });

  watch(
    () => [props.itemKey, props.imageAssetKey] as const,
    () => {
      hasImageError.value = false;
    }
  );

  watch(
    imageElRef,
    (imgEl, _prevEl, onCleanup) => {
      if (!imgEl) {
        return;
      }
      const onError = (): void => {
        handleImageError();
      };
      imgEl.addEventListener("error", onError);
      onCleanup(() => {
        imgEl.removeEventListener("error", onError);
      });
    },
    { flush: "post" }
  );

  function resolveImageUrl(assetKey: string): string {
    if (assetKey.startsWith("/") || assetKey.startsWith("https://")) {
      return assetKey;
    }
    return `/images/curriculum/${assetKey}`;
  }

  function handleImageError(): void {
    hasImageError.value = true;
  }
</script>

<style scoped>
  .fallback-symbol {
    font-family:
      "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif;
  }
</style>
