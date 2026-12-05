import type { AgeProfile } from "@mindkid/shared/age-bands";
import { TOUCH_FLOOR_BY_AGE_PROFILE } from "@mindkid/shared/touch-floors";
// Subpath hẹp: barrel `@mindkid/taxonomy` kéo cả catalog Koguma (~145 KB min) xuống client.
import { visibleZones, type ZoneKey } from "@mindkid/taxonomy/zones";

/**
 * Mô hình hiển thị bản đồ zone của bé (change `product-map`, spec `zone-catalog`):
 * zone nào hiện và vùng chạm bao nhiêu px đều suy từ hồ sơ tuổi.
 */

export interface ZoneTileView {
  readonly key: ZoneKey;
  readonly label: string;
  readonly spoken: string;
  readonly icon: string;
  /** Cạnh tối thiểu của vùng chạm (px CSS) theo hồ sơ tuổi. */
  readonly touchPx: number;
}

export interface ZoneMapView {
  readonly profile: AgeProfile;
  readonly touchFloorPx: number;
  readonly tiles: readonly ZoneTileView[];
}

const ZONE_ICONS: Readonly<Record<ZoneKey, string>> = {
  playground: "i-lucide-bike",
  "puzzle-park": "i-lucide-puzzle",
  "story-tree": "i-lucide-tree-pine",
  "art-studio": "i-lucide-palette",
  "music-hall": "i-lucide-music",
  "discovery-lab": "i-lucide-flask-conical",
  "feelings-cove": "i-lucide-heart",
  "home-helpers": "i-lucide-house",
  "family-room": "i-lucide-users",
};

export function buildZoneMapView(profile: AgeProfile): ZoneMapView {
  const touchFloorPx = TOUCH_FLOOR_BY_AGE_PROFILE[profile];
  return {
    profile,
    touchFloorPx,
    tiles: visibleZones(profile).map((zone) => ({
      key: zone.key,
      label: zone.label_vi,
      spoken: zone.spoken_vi,
      icon: ZONE_ICONS[zone.key],
      touchPx: touchFloorPx,
    })),
  };
}
