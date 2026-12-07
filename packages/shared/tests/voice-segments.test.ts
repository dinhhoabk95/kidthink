import { describe, expect, it } from "vitest";
import { decomposeVoiceText } from "#src/voice-segments";

describe("voice-segments — decomposeVoiceText", () => {
  it("returns empty array for blank or whitespace-only input", () => {
    expect(decomposeVoiceText("")).toEqual([]);
    expect(decomposeVoiceText("   \u200B  ")).toEqual([]);
  });

  it("strips authoring parentheticals while preserving (2/5) progress ratios", () => {
    expect(decomposeVoiceText("Chữ k (viên kẹo)")).toEqual(["Chữ k"]);
    expect(decomposeVoiceText("Tiếng gà (g + a)")).toEqual(["Tiếng gà"]);
    expect(decomposeVoiceText("Toa thứ 2 chưa đúng nhịp (2/5)")).toEqual([
      "Toa thứ 2 chưa đúng nhịp (2/5)",
    ]);
    expect(
      decomposeVoiceText(
        "Chia 5 quả quýt. (Gợi ý lớp Mầm 3–4 tuổi: cho bé chạm tay)"
      )
    ).toEqual(["Chia 5 quả quýt"]);
  });

  it("splits multi-sentence text on [.!?]+ and ; into short independent segments", () => {
    expect(
      decomposeVoiceText("Bé giỏi quá! Tiếp tục nào. Cùng đếm; nào.")
    ).toEqual(["Bé giỏi quá!", "Tiếp tục nào", "Cùng đếm", "nào"]);
  });

  it("splits recurring Vietnamese carrier frames into reusable clips", () => {
    expect(decomposeVoiceText("Đây là quả táo")).toEqual(["Đây là", "quả táo"]);
    expect(decomposeVoiceText("Đâu là chữ k (viên kẹo)?")).toEqual([
      "Đâu là",
      "chữ k",
    ]);
    expect(decomposeVoiceText("Đâu là chữ vần ê (con dê) nhỉ?")).toEqual([
      "Đâu là",
      "chữ vần ê",
    ]);
    expect(decomposeVoiceText("Bé nhớ xem đâu là hình tròn nhé!")).toEqual([
      "Đâu là",
      "hình tròn",
    ]);
    expect(decomposeVoiceText("Đố bé chỉ đúng số 5 nào!")).toEqual([
      "Chọn",
      "số 5",
    ]);
    expect(decomposeVoiceText("Bé chạm thử vào con mèo nhé!")).toEqual([
      "Chạm",
      "con mèo",
    ]);
    expect(decomposeVoiceText("Bé đọc cùng cô nhé: Quả cam")).toEqual([
      "Quả cam",
    ]);
    expect(decomposeVoiceText("Bé nói theo cô nhé: Con gà")).toEqual([
      "Con gà",
    ]);
    expect(decomposeVoiceText("Đố bé tìm lại ngôi sao nhé!")).toEqual([
      "Tìm",
      "ngôi sao",
    ]);
    expect(decomposeVoiceText("Bé hãy chọn đúng màu đỏ nhé!")).toEqual([
      "Chọn",
      "màu đỏ",
    ]);
    expect(decomposeVoiceText("Bé hãy chọn hình vuông nhé!")).toEqual([
      "Chọn",
      "hình vuông",
    ]);
    expect(decomposeVoiceText("Đố bé tìm tất cả các quả táo nhé!")).toEqual([
      "Tìm tất cả",
      "quả táo",
    ]);
    expect(decomposeVoiceText("Bé thử chọn tất cả hình tròn xem!")).toEqual([
      "Tìm tất cả",
      "hình tròn",
    ]);
    expect(decomposeVoiceText("Bé rà kỹ tìm tất cả số 3 xem!")).toEqual([
      "Tìm tất cả",
      "số 3",
    ]);
    expect(decomposeVoiceText("Bé bỏ các quả cam vào giỏ mây nhé!")).toEqual([
      "Bỏ",
      "quả cam",
      "vào",
      "giỏ mây",
    ]);
    expect(
      decomposeVoiceText("Tinh mắt chạm hình tròn, bỏ qua hình vuông nhé!")
    ).toEqual(["Chạm", "hình tròn", "bỏ qua", "hình vuông"]);
    expect(decomposeVoiceText("Chạm màu đỏ, bỏ qua màu xanh nhé!")).toEqual([
      "Chạm",
      "màu đỏ",
      "bỏ qua",
      "màu xanh",
    ]);
    expect(decomposeVoiceText("Đố bé tìm con bướm nhé!")).toEqual([
      "Tìm",
      "con bướm",
    ]);
    expect(
      decomposeVoiceText("Bé lắng tai nghe rồi tìm tiếng có vần oa nhé!")
    ).toEqual(["Tìm", "tiếng có vần oa"]);
    expect(decomposeVoiceText("Đố bé khám phá khu rừng nhé!")).toEqual([
      "Khám phá",
      "khu rừng",
    ]);
    expect(decomposeVoiceText("Bé cùng khám phá nông trại nhé!")).toEqual([
      "Khám phá",
      "nông trại",
    ]);
  });

  it("splits long clauses (> 12 words) at commas or colons", () => {
    const longClause =
      "Ba mẹ xếp năm con vật đồ chơi thành hàng dọc trên bàn, rồi hỏi bé đếm xem có tất cả bao nhiêu con";
    expect(decomposeVoiceText(longClause)).toEqual([
      "Ba mẹ xếp năm con vật đồ chơi thành hàng dọc trên bàn",
      "rồi hỏi bé đếm xem có tất cả bao nhiêu con",
    ]);
  });
});
