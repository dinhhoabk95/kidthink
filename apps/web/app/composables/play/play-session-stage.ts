import {
  computeZonesForSession,
  type GameEngine,
  preloadGameSession,
  type RoundRunner,
  type StageZones,
} from "@mindkid/game-engine";
import type { AgeBand } from "@mindkid/shared/client";
import { isSameZoneRect } from "~/composables/play/play-intro-narration";
import {
  preloadSpritesForSession,
  type SpriteScanValue,
} from "~/composables/play/use-item-sprites";
import { preloadPlayAssets } from "~/composables/play/use-play-audio";

export function syncPlayRunnerStageZones(
  runner: RoundRunner | null,
  targetEngine: GameEngine | null,
  band: AgeBand,
  refreshStageZones?: () => StageZones | null
): void {
  const vp = targetEngine?.renderSystem.viewport;
  if (!(vp?.logicSpace && runner)) {
    return;
  }
  const zones = computeZonesForSession(
    {
      logicW: vp.logicSpace.w,
      logicH: vp.logicSpace.h,
      ageBand: band,
      cssPerLogic: vp.scale,
    },
    runner.getCurrentSession()
  );
  runner.setLogicSpace(
    vp.logicSpace,
    zones.stage,
    zones.tray ?? undefined,
    vp.scale
  );
  refreshStageZones?.();
}

export function applyPlayRoundZones(
  runner: RoundRunner | null,
  targetEngine: GameEngine | null,
  refreshStageZones?: () => StageZones | null
): void {
  const vp = targetEngine?.renderSystem.viewport;
  const zones = refreshStageZones?.();
  if (!(zones && vp?.logicSpace && runner)) {
    return;
  }
  const stage = runner.getStageRect();
  const tray = runner.getTrayRect() ?? null;
  if (isSameZoneRect(stage, zones.stage) && isSameZoneRect(tray, zones.tray)) {
    return;
  }
  runner.setLogicSpace(
    vp.logicSpace,
    zones.stage,
    zones.tray ?? undefined,
    vp.scale
  );
}

export async function preloadPlaySessionBundle(input: {
  readonly templateCode: string;
  readonly contentPack?: SpriteScanValue;
  readonly roundContentPacks: SpriteScanValue[];
  readonly assets: Array<{
    ref: string;
    kind: string;
    url?: string;
    glyph?: string;
  }>;
}): Promise<void> {
  const spriteSource: SpriteScanValue = [
    input.contentPack,
    input.roundContentPacks,
    input.assets.map((asset) => ({
      kind: asset.kind,
      url: asset.url,
      ref: asset.ref,
      glyph: asset.glyph,
    })),
  ];
  await Promise.all([
    preloadPlayAssets(input.assets),
    preloadGameSession(input.templateCode),
    preloadSpritesForSession(spriteSource, {
      includeFlashcardCounters: input.templateCode === "GT-000",
      highRes: input.templateCode === "GT-000",
    }),
  ]);
}
