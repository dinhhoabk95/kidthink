import { AGE_PROFILES } from "@mindkid/shared/age-bands";
import { describe, expect, it } from "vitest";
import {
  buildCoPlayCelebration,
  buildCoPlayScreens,
  CO_PLAY_ENTITLEMENT,
  type CoPlayActivityContent,
  type CoPlayPlayer,
  coPlayAvailability,
  coPlayTouchFloor,
  leakedAnswers,
  longTermRecordOwner,
  planCoPlayLayout,
  REMOTE_PLAY,
  rectsOverlap,
  requestRemotePlay,
  settingsForPlayers,
  validateCoPlayRoster,
} from "#src/layout/co-play";
import type { ZoneRect } from "#src/layout/stage-zones";

const LEAK_MESSAGE = /lộ đáp án/;
const CANVAS: ZoneRect = { x: 0, y: 0, w: 960, h: 540 };

const PARENT: CoPlayPlayer = {
  playerId: "parent",
  kind: "adult",
  ageProfile: null,
  childProfileId: null,
};
const TODDLER: CoPlayPlayer = {
  playerId: "baby",
  kind: "child",
  ageProfile: "toddler",
  childProfileId: "c-1",
};
const PRE_K: CoPlayPlayer = {
  playerId: "big",
  kind: "child",
  ageProfile: "pre-k",
  childProfileId: "c-2",
};
const GUEST: CoPlayPlayer = {
  playerId: "friend",
  kind: "guest",
  ageProfile: "middle-preschool",
  childProfileId: null,
};

const CONTENT: CoPlayActivityContent = {
  kidPromptVi: "Bé hãy tìm con vật kêu meo meo nhé",
  answerKeyVi: ["con mèo"],
  dialogicPromptsVi: [
    "Con thấy con vật nào đang ngủ?",
    "Vì sao con chọn bạn ấy?",
  ],
};

describe("danh sách người chơi (task 4.1)", () => {
  it("bố mẹ + một bé ở chế độ co-play hợp lệ, hai playerId khác nhau", () => {
    expect(validateCoPlayRoster([PARENT, TODDLER], "co-play")).toEqual([]);
  });

  it("anh chị khác tuổi hợp lệ ở chế độ sibling", () => {
    expect(validateCoPlayRoster([TODDLER, PRE_K], "sibling")).toEqual([]);
  });

  it("ca âm: co-play thiếu người lớn, sibling chỉ một bé, trùng id, người lớn có hồ sơ", () => {
    expect(validateCoPlayRoster([TODDLER, PRE_K], "co-play")).toContain(
      "needs-exactly-one-adult"
    );
    expect(validateCoPlayRoster([PARENT, TODDLER], "sibling")).toContain(
      "needs-two-children"
    );
    expect(validateCoPlayRoster([TODDLER, TODDLER], "sibling")).toContain(
      "duplicate-player-id"
    );
    expect(
      validateCoPlayRoster(
        [{ ...PARENT, ageProfile: "pre-k" }, TODDLER],
        "co-play"
      )
    ).toContain("adult-with-profile");
    expect(validateCoPlayRoster([PARENT], "co-play")).toContain(
      "too-few-players"
    );
  });

  it("nhóm quá số bé mà vùng chơi hỗ trợ (4) bị từ chối; 3 bé được nhận (engine-kernel 4.3)", () => {
    expect(
      validateCoPlayRoster([TODDLER, PRE_K, GUEST], "group")
    ).not.toContain("too-many-players");
    const extra: CoPlayPlayer = { ...GUEST, playerId: "extra" };
    const four = [TODDLER, PRE_K, GUEST, extra];
    expect(validateCoPlayRoster(four, "group")).not.toContain(
      "too-many-players"
    );
    expect(
      validateCoPlayRoster([...four, { ...GUEST, playerId: "fifth" }], "group")
    ).toContain("too-many-players");
  });
});

describe("hồ sơ riêng từng người: độ khó và vùng chạm (task 4.1)", () => {
  it("scenario hai anh em: mỗi bé nhận mức khó theo hồ sơ của mình", () => {
    const settings = settingsForPlayers([TODDLER, PRE_K]);
    const baby = settings.find((s) => s.playerId === "baby");
    const big = settings.find((s) => s.playerId === "big");
    expect(baby?.maxChoicesPerScreen).toBe(3);
    expect(big?.maxChoicesPerScreen).toBe(8);
    expect(baby?.voiceReading).toBe("full");
    expect(big?.voiceReading).toBe("prompt-only");
  });

  it("người lớn không có thiết lập mức khó", () => {
    expect(
      settingsForPlayers([PARENT, TODDLER]).map((s) => s.playerId)
    ).toEqual(["baby"]);
  });

  it("vùng chạm của phiên đạt mức hồ sơ toddler (120px) khi có bé 2 tuổi", () => {
    expect(coPlayTouchFloor([TODDLER, PRE_K])).toBe(120);
    expect(coPlayTouchFloor([PRE_K, GUEST])).toBe(76);
    const layout = planCoPlayLayout(CANVAS, [TODDLER, PRE_K], "sibling");
    expect(layout.touchFloorCssPx).toBe(120);
  });

  it("người lớn không kéo sàn chạm xuống", () => {
    expect(coPlayTouchFloor([PARENT, TODDLER])).toBe(120);
  });

  it("sibling chia mỗi bé một vùng không giao nhau, mỗi vùng giữ hồ sơ của bé", () => {
    const layout = planCoPlayLayout(CANVAS, [TODDLER, PRE_K], "sibling");
    expect(layout.adultZone).toBeNull();
    expect(layout.kidZones).toHaveLength(2);
    const [a, b] = layout.kidZones;
    expect(a?.ageProfile).toBe("toddler");
    expect(b?.ageProfile).toBe("pre-k");
    expect(a?.rect && b?.rect && rectsOverlap(a.rect, b.rect)).toBe(false);
  });

  it("mọi hồ sơ tuổi đều có sàn chạm trong phiên một mình với người lớn", () => {
    for (const profile of AGE_PROFILES) {
      const kid: CoPlayPlayer = {
        playerId: "k",
        kind: "child",
        ageProfile: profile,
        childProfileId: "c",
      };
      expect(coPlayTouchFloor([PARENT, kid])).toBeGreaterThanOrEqual(64);
    }
  });
});

describe("gợi ý đối thoại cho người lớn (task 4.2)", () => {
  const layout = planCoPlayLayout(CANVAS, [PARENT, TODDLER], "co-play");

  it("vùng người lớn tách khỏi vùng bé, nằm trong canvas", () => {
    expect(layout.adultZone).not.toBeNull();
    const adult = layout.adultZone;
    for (const zone of layout.kidZones) {
      expect(zone.rect).not.toBeNull();
      if (adult && zone.rect) {
        expect(rectsOverlap(adult, zone.rect)).toBe(false);
      }
    }
    if (adult) {
      expect(adult.y + adult.h).toBeLessThanOrEqual(CANVAS.y + CANVAS.h);
    }
  });

  it("phụ huynh thấy câu hỏi gợi mở ở vùng người lớn, bé không thấy", () => {
    const screens = buildCoPlayScreens(CONTENT, layout);
    expect(screens.adult?.dialogicPromptsVi).toEqual(CONTENT.dialogicPromptsVi);
    const kidJson = JSON.stringify(screens.kid);
    for (const prompt of CONTENT.dialogicPromptsVi) {
      expect(kidJson).not.toContain(prompt);
    }
  });

  it("màn hình bé không chứa đáp án, cũng không chứa answerKey", () => {
    const screens = buildCoPlayScreens(CONTENT, layout);
    const kidJson = JSON.stringify(screens.kid).toLowerCase();
    expect(kidJson).not.toContain("con mèo");
    expect(JSON.stringify(screens)).not.toContain("answerKeyVi");
  });

  it("ca âm: lời dẫn của bé làm lộ đáp án thì bị từ chối", () => {
    const leaky: CoPlayActivityContent = {
      ...CONTENT,
      kidPromptVi: "Hãy chạm vào con mèo nhé",
    };
    expect(leakedAnswers(leaky)).toEqual(["con mèo"]);
    expect(() => buildCoPlayScreens(leaky, layout)).toThrow(LEAK_MESSAGE);
  });

  it("canvas thấp hơn sàn dải người lớn: dải người lớn không tràn ra ngoài canvas", () => {
    const short: ZoneRect = { x: 0, y: 100, w: 320, h: 40 };
    const tiny = planCoPlayLayout(short, [PARENT, TODDLER], "co-play");
    expect(tiny.adultZone).toEqual({ x: 0, y: 100, w: 320, h: 40 });
  });

  it("phiên không có người lớn thì không có màn hình người lớn", () => {
    const sibling = planCoPlayLayout(CANVAS, [TODDLER, PRE_K], "sibling");
    expect(buildCoPlayScreens(CONTENT, sibling).adult).toBeNull();
  });
});

describe("kết thúc phiên, dữ liệu, chơi từ xa", () => {
  it("ăn mừng mọi người chơi, không có thứ hạng hay điểm", () => {
    const result = buildCoPlayCelebration([PARENT, TODDLER, PRE_K]);
    expect(result.celebratePlayerIds).toEqual(["parent", "baby", "big"]);
    expect(Object.keys(result)).toEqual(["celebratePlayerIds"]);
  });

  it("khách và người lớn không tạo dữ liệu lâu dài, bé thì có", () => {
    expect(longTermRecordOwner(GUEST)).toBeNull();
    expect(longTermRecordOwner(PARENT)).toBeNull();
    expect(longTermRecordOwner(TODDLER)).toBe("c-1");
  });

  it("chơi từ xa chưa khả dụng và không có dữ liệu trẻ rời thiết bị", () => {
    const status = requestRemotePlay();
    expect(status).toBe(REMOTE_PLAY);
    expect(status.available).toBe(false);
    expect(status.childDataLeavesDevice).toBe(false);
  });

  it("gate bằng khóa family_multiplayer, thiếu thì bé vẫn chơi một mình", () => {
    expect(CO_PLAY_ENTITLEMENT).toBe("family_multiplayer");
    expect(coPlayAvailability(() => false)).toEqual({
      available: false,
      requires: "family_multiplayer",
      fallback: "solo-with-adult-nearby",
    });
    expect(coPlayAvailability((key) => key === "family_multiplayer")).toEqual({
      available: true,
      requires: "family_multiplayer",
      fallback: null,
    });
  });
});
