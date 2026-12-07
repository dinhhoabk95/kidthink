import type { LearningApproach } from "@mindkid/shared/client";
import type { SkillKey } from "./keys.js";

/**
 * Skill khung tối thiểu cho các strand bắt buộc chưa có skill legacy (task 6.1, change
 * `pedagogy-taxonomy`). Chỉ định nghĩa khung và độ phủ, KHÔNG phải nội dung bài học.
 *
 * Quy ước sư phạm:
 * - Mô tả hành vi quan sát được ở trẻ 2-6 tuổi; tiêu chí quan sát viết cho người lớn bằng
 *   ngôn ngữ mô tả ("thường", "đôi khi", "cần gợi ý"), KHÔNG điểm số, KHÔNG đạt/không đạt.
 * - Khóa là slug tiếng Anh không chữ số; chuỗi hiển thị là tiếng Việt.
 * - Tag `approaches` thuộc trục chéo `learning-approaches` (1-3 tag).
 * AI soạn trong repo, người merge theo D7; tên hiển thị chờ chuyên gia duyệt (task 1.2).
 */

export interface FoundationObjective {
  /** Slug trong phạm vi skill; khóa đầy đủ là `<skill>.<slug>`. */
  readonly slug: string;
  /** Hành vi trẻ làm được, quan sát được. */
  readonly behaviour: string;
  /** Người lớn nhận ra điều đó thế nào (mô tả, không chấm điểm). */
  readonly observable_criteria: string;
}

export interface FoundationSkill {
  readonly key: SkillKey;
  readonly name: string;
  /** Tuổi gợi ý theo năm (2-6); chỉ là đề xuất, không khóa nội dung. */
  readonly age_min: number;
  readonly age_max: number;
  readonly approaches: readonly LearningApproach[];
  readonly objectives: readonly FoundationObjective[];
}

type Obj = readonly [slug: string, behaviour: string, criteria: string];

function skill(
  key: SkillKey,
  name: string,
  ages: readonly [number, number],
  approaches: readonly LearningApproach[],
  objectives: readonly [Obj, Obj, Obj]
): FoundationSkill {
  return {
    key,
    name,
    age_min: ages[0],
    age_max: ages[1],
    approaches,
    objectives: objectives.map(([slug, behaviour, observable_criteria]) => ({
      slug,
      behaviour,
      observable_criteria,
    })),
  };
}

export const FOUNDATION_SKILLS: readonly FoundationSkill[] = [
  // ─── physical ──────────────────────────────────────────────────────
  skill(
    "physical.gross-motor.jump-with-both-feet",
    "Nhảy bằng hai chân",
    [2, 4],
    ["playfulness", "persistence"],
    [
      [
        "crouch-and-spring",
        "Bé khuỵu gối rồi bật cả hai chân lên khỏi mặt đất",
        "Người lớn thấy cả hai bàn chân cùng rời sàn, có thể cần vịn tay",
      ],
      [
        "land-on-both-feet",
        "Bé tiếp đất bằng hai chân và giữ được thăng bằng",
        "Bé thường đứng vững sau khi nhảy, đôi khi cần bước thêm một bước",
      ],
      [
        "jump-over-line",
        "Bé nhảy qua một vạch hoặc sợi dây nằm trên sàn",
        "Bé thử nhiều lần và vui khi qua được vạch",
      ],
    ]
  ),
  skill(
    "physical.gross-motor.run-and-stop",
    "Chạy và dừng lại theo hiệu lệnh",
    [3, 6],
    ["playfulness", "collaboration"],
    [
      [
        "run-steadily",
        "Bé chạy một đoạn ngắn mà không vấp ngã liên tục",
        "Bé thường giữ nhịp chạy đều và nhìn về phía trước",
      ],
      [
        "stop-on-signal",
        'Bé dừng lại khi nghe tiếng trống hoặc lời hô "đứng"',
        "Bé dừng trong vài giây sau hiệu lệnh, đôi khi cần nhắc lại",
      ],
      [
        "change-direction",
        "Bé đổi hướng chạy để tránh bạn hoặc vật cản",
        "Bé tự điều chỉnh đường chạy mà không va vào bạn",
      ],
    ]
  ),
  skill(
    "physical.gross-motor.balance",
    "Giữ thăng bằng",
    [2, 6],
    ["persistence", "playfulness"],
    [
      [
        "stand-steady",
        "Bé đứng vững hai chân rồi một chân trong vài giây",
        "Bé giữ được tư thế, đôi khi cần vịn tay hoặc đặt chân xuống",
      ],
      [
        "walk-along-line",
        "Bé đi trên một đường thẳng vẽ sẵn trên sàn",
        "Bé đặt bàn chân gần đường và điều chỉnh bằng tay",
      ],
      [
        "balance-while-moving",
        "Bé giữ thăng bằng khi đi trên mặt thấp như gỗ dài sát đất",
        "Bé đi chậm và nhìn về phía trước, có thể cần người lớn đỡ lúc đầu",
      ],
    ]
  ),
  skill(
    "physical.fine-motor.pinch-and-grasp",
    "Cầm nắm và bóp nhặt đồ nhỏ",
    [2, 4],
    ["curiosity", "persistence"],
    [
      [
        "pick-up-small-things",
        "Bé dùng ngón cái và ngón trỏ nhặt đồ nhỏ như hạt đậu to hoặc cúc áo",
        "Bé nhặt được từng món một và thả vào hộp",
      ],
      [
        "squeeze-and-release",
        "Bé bóp rồi thả lỏng đồ mềm như bóng xốp hoặc đất nặn",
        "Bé thay đổi lực tay khi người lớn gợi ý bóp nhẹ hay mạnh",
      ],
      [
        "thread-large-beads",
        "Bé xâu hạt lớn vào dây",
        "Bé xâu được vài hạt, có thể cần người lớn giữ đầu dây",
      ],
    ]
  ),
  skill(
    "physical.fine-motor.cut-with-scissors",
    "Cắt giấy bằng kéo an toàn",
    [4, 6],
    ["persistence", "creativity"],
    [
      [
        "hold-scissors-correctly",
        "Bé cầm kéo đúng tay, ngón cái ở lỗ nhỏ",
        "Bé giữ kéo ổn định và biết kéo chỉ dùng khi có người lớn bên cạnh",
      ],
      [
        "cut-along-line",
        "Bé cắt giấy theo đường thẳng hoặc đường cong lớn",
        "Đường cắt đi gần vạch, có chỗ lệch là bình thường",
      ],
      [
        "cut-simple-shape",
        "Bé cắt ra một hình đơn giản như hình tròn hoặc hình vuông",
        "Bé tự xoay giấy bằng tay còn lại khi cắt",
      ],
    ]
  ),
  skill(
    "physical.body-awareness.name-body-parts",
    "Gọi tên và chỉ các bộ phận cơ thể",
    [2, 4],
    ["curiosity", "playfulness"],
    [
      [
        "point-to-body-parts",
        "Bé chỉ đúng mắt, mũi, miệng, tay, chân khi được hỏi",
        "Bé chỉ nhanh với bộ phận quen thuộc, cần gợi ý với bộ phận ít gặp",
      ],
      [
        "say-body-part-names",
        "Bé nói tên các bộ phận cơ thể",
        "Bé gọi được nhiều bộ phận bằng lời hoặc cử chỉ",
      ],
      [
        "match-action-to-body-part",
        "Bé nói hoặc làm bộ phận nào dùng để nhìn, nghe, nắm, đi",
        "Bé gắn được việc làm với bộ phận cơ thể tương ứng",
      ],
    ]
  ),
  skill(
    "physical.body-awareness.sense-body-in-space",
    "Nhận biết cơ thể trong không gian",
    [4, 6],
    ["curiosity", "initiative"],
    [
      [
        "move-through-gaps",
        "Bé bò hoặc đi qua khoảng hẹp mà không chạm vào vật",
        "Bé tự ước lượng bề rộng của mình khi đi qua",
      ],
      [
        "follow-position-words",
        'Bé làm theo lời chỉ vị trí như "đứng sau ghế", "chui qua vòng"',
        "Bé làm đúng theo lời nói, đôi khi cần xem mẫu",
      ],
      [
        "freeze-in-pose",
        "Bé giữ yên một tư thế do mình hoặc bạn chọn",
        "Bé giữ tư thế vài giây và nói được mình đang đặt tay chân thế nào",
      ],
    ]
  ),
  skill(
    "physical.health-wellbeing.choose-healthy-food",
    "Làm quen thực phẩm tốt cho cơ thể",
    [3, 6],
    ["curiosity", "initiative"],
    [
      [
        "name-common-foods",
        "Bé gọi tên các thực phẩm quen thuộc như rau, cá, trái cây",
        "Bé nói được tên và màu của vài thực phẩm",
      ],
      [
        "sort-everyday-and-treat",
        "Bé chia thức ăn thành loại ăn mỗi ngày và loại ăn thỉnh thoảng",
        "Bé giải thích đơn giản vì sao chọn như vậy",
      ],
      [
        "try-new-food",
        "Bé nếm thử một món mới khi được mời, không bị ép",
        "Bé tò mò quan sát và thử một chút hoặc từ chối nhẹ nhàng",
      ],
    ]
  ),
  skill(
    "physical.health-wellbeing.rest-and-drink-water",
    "Nghỉ ngơi và uống nước khi cần",
    [2, 4],
    ["initiative", "persistence"],
    [
      [
        "notice-thirst",
        "Bé nói hoặc ra hiệu khi khát",
        "Bé tự lấy hoặc xin nước khi cảm thấy khát",
      ],
      [
        "rest-when-tired",
        "Bé nghỉ ngơi khi mệt thay vì tiếp tục chạy chơi",
        "Bé ngồi hoặc nằm nghỉ khi được nhắc, dần dần tự nhận ra",
      ],
      [
        "calm-body-before-sleep",
        "Bé làm theo vài bước thư giãn trước giờ ngủ như hít thở chậm",
        "Bé thả lỏng người và im lặng theo hướng dẫn",
      ],
    ]
  ),

  // ─── cognition ─────────────────────────────────────────────────────
  skill(
    "cognition.attention-memory.sustain-attention",
    "Giữ chú ý vào một hoạt động",
    [2, 5],
    ["persistence", "curiosity"],
    [
      [
        "stay-with-activity",
        "Bé chơi tập trung với một hoạt động mình chọn trong vài phút",
        "Bé tiếp tục chơi dù có tiếng động xung quanh, thời gian tăng dần theo tuổi",
      ],
      [
        "return-after-distraction",
        "Bé quay lại hoạt động đang làm sau khi bị xao nhãng",
        "Bé tự quay lại hoặc cần một lời nhắc nhẹ",
      ],
      [
        "finish-simple-task",
        "Bé làm xong một việc đơn giản có đầu có cuối",
        "Bé tỏ ra vui khi làm xong việc, không cần phần thưởng",
      ],
    ]
  ),
  skill(
    "cognition.attention-memory.recall-sequence",
    "Nhớ lại thứ tự vài vật hoặc việc",
    [4, 6],
    ["persistence", "playfulness"],
    [
      [
        "remember-hidden-object",
        "Bé nhớ vật nào vừa được giấu đi",
        "Bé nói hoặc chỉ ra vật vắng mặt sau vài giây",
      ],
      [
        "repeat-short-sequence",
        "Bé nhắc lại ba việc theo đúng thứ tự vừa nghe",
        "Bé nhắc lại được thứ tự, đôi khi cần nghe lần hai",
      ],
      [
        "retell-what-happened",
        "Bé kể lại điều vừa xảy ra trong hoạt động",
        "Bé nêu được các việc chính theo thứ tự thời gian",
      ],
    ]
  ),
  skill(
    "cognition.spatial.fit-pieces-together",
    "Ghép mảnh vừa khít",
    [2, 5],
    ["persistence", "curiosity"],
    [
      [
        "match-shape-to-hole",
        "Bé đưa khối vào lỗ có hình tương ứng",
        "Bé thử xoay khối cho đến khi vừa",
      ],
      [
        "complete-simple-puzzle",
        "Bé ghép trọn bức tranh ít mảnh",
        "Bé nhìn tranh mẫu hoặc thử từng mảnh để tìm chỗ đặt",
      ],
      [
        "rotate-to-fit",
        "Bé xoay mảnh ghép để khớp vào chỗ trống",
        "Bé tự đổi hướng mảnh ghép sau khi thử chưa vừa",
      ],
    ]
  ),
  skill(
    "cognition.spatial.follow-simple-map",
    "Nhìn sơ đồ đơn giản để tìm đường",
    [4, 6],
    ["curiosity", "initiative"],
    [
      [
        "find-object-on-plan",
        "Bé tìm vật trên sơ đồ đơn giản của căn phòng",
        "Bé chỉ đúng vị trí trên sơ đồ ứng với vật thật",
      ],
      [
        "trace-route-with-finger",
        "Bé dùng ngón tay đi theo một lộ trình trên sơ đồ",
        "Bé đi theo đường mà không bỏ qua chỗ dừng chính",
      ],
      [
        "draw-own-simple-route",
        "Bé vẽ đường đi từ chỗ này đến chỗ kia",
        "Bé nói được vì sao chọn đường như vậy",
      ],
    ]
  ),

  // ─── arts ──────────────────────────────────────────────────────────
  skill(
    "arts.drawing-painting.scribble-freely",
    "Nguệch ngoạc và tô màu tự do",
    [2, 4],
    ["creativity", "initiative"],
    [
      [
        "make-marks",
        "Bé tạo nét vẽ bằng bút sáp hoặc ngón tay",
        "Bé thích thú với dấu vết mình tạo ra",
      ],
      [
        "choose-colours",
        "Bé tự chọn màu mình thích",
        "Bé nói hoặc chỉ ra màu đã chọn",
      ],
      [
        "name-own-scribble",
        "Bé gọi tên hoặc kể về nét vẽ của mình",
        "Bé gắn nét vẽ với một vật hoặc câu chuyện, không cần giống thật",
      ],
    ]
  ),
  skill(
    "arts.drawing-painting.draw-familiar-things",
    "Vẽ người và vật quen thuộc",
    [4, 6],
    ["creativity", "persistence"],
    [
      [
        "draw-a-person",
        "Bé vẽ một người có đầu, thân, tay, chân",
        "Hình có các bộ phận chính theo cách của bé",
      ],
      [
        "add-details",
        "Bé thêm chi tiết như hoa, nhà, mặt trời vào tranh",
        "Bé giải thích chi tiết mình thêm vào",
      ],
      [
        "paint-with-intent",
        "Bé chọn màu và cọ để thể hiện điều mình nghĩ",
        "Bé kể được ý định của mình khi nhìn lại tranh",
      ],
    ]
  ),
  skill(
    "arts.dance-movement.move-to-music",
    "Vận động theo nhạc",
    [2, 4],
    ["playfulness", "creativity"],
    [
      [
        "sway-to-beat",
        "Bé lắc lư hoặc nhún theo nhịp nhạc",
        "Bé thể hiện thích thú bằng cơ thể khi nghe nhạc",
      ],
      [
        "start-and-stop-with-music",
        "Bé di chuyển khi có nhạc và dừng khi nhạc tắt",
        "Bé thường dừng cùng lúc nhạc dừng, đôi khi chậm một nhịp",
      ],
      [
        "copy-simple-moves",
        "Bé bắt chước động tác đơn giản như vỗ tay, giậm chân",
        "Bé làm theo mẫu của người lớn hoặc bạn",
      ],
    ]
  ),
  skill(
    "arts.dance-movement.express-with-dance",
    "Diễn tả bằng điệu múa",
    [4, 6],
    ["creativity", "collaboration"],
    [
      [
        "invent-own-moves",
        "Bé nghĩ ra động tác riêng theo nhạc",
        "Bé biểu diễn được vài động tác do mình nghĩ",
      ],
      [
        "show-feelings-in-movement",
        "Bé thể hiện vui, buồn hoặc mạnh, nhẹ bằng chuyển động",
        "Bé thay đổi cách di chuyển khi bài nhạc đổi tính chất",
      ],
      [
        "dance-together",
        "Bé múa cùng bạn theo nhóm nhỏ",
        "Bé nhìn bạn và điều chỉnh động tác để khớp với nhóm",
      ],
    ]
  ),
  skill(
    "arts.pretend-drama.pretend-daily-roles",
    "Đóng vai trong tình huống quen thuộc",
    [2, 4],
    ["playfulness", "creativity"],
    [
      [
        "act-familiar-routine",
        "Bé giả vờ nấu ăn, ru em, đi chợ",
        "Bé dùng đồ vật thật hoặc tưởng tượng trong trò chơi",
      ],
      [
        "use-object-as-something-else",
        "Bé dùng một vật thay cho vật khác, ví dụ coi khối gỗ là điện thoại",
        "Bé nói ra điều vật đó đang là",
      ],
      [
        "talk-in-role",
        "Bé nói chuyện đúng vai khi chơi",
        "Bé đổi giọng hoặc cách nói theo vai",
      ],
    ]
  ),
  skill(
    "arts.pretend-drama.act-out-story",
    "Đóng vai theo câu chuyện",
    [4, 6],
    ["creativity", "collaboration"],
    [
      [
        "choose-role",
        "Bé chọn nhân vật mình muốn đóng",
        "Bé nói vì sao muốn đóng nhân vật đó",
      ],
      [
        "follow-story-order",
        "Bé diễn theo thứ tự các việc trong truyện",
        "Bé nhớ phần mở đầu, giữa và kết của truyện",
      ],
      [
        "invent-new-ending",
        "Bé nghĩ ra cái kết mới cho truyện",
        "Bé kể hoặc diễn cái kết riêng của mình",
      ],
    ]
  ),
  skill(
    "arts.crafts-construction.stack-and-build",
    "Xếp chồng và xây bằng khối",
    [2, 4],
    ["persistence", "creativity"],
    [
      [
        "stack-blocks",
        "Bé xếp chồng các khối lên nhau",
        "Chồng khối cao dần, đổ xuống thì bé xếp lại",
      ],
      [
        "line-up-blocks",
        "Bé xếp các khối thành hàng dài",
        "Bé nhìn và điều chỉnh để các khối nằm cạnh nhau",
      ],
      [
        "name-what-built",
        "Bé gọi tên thứ mình vừa xây",
        "Bé kể công trình dùng để làm gì",
      ],
    ]
  ),
  skill(
    "arts.crafts-construction.craft-with-materials",
    "Làm thủ công từ vật liệu quen thuộc",
    [4, 6],
    ["creativity", "initiative"],
    [
      [
        "tear-fold-glue",
        "Bé xé, gấp, dán giấy để tạo hình",
        "Bé dùng được ít nhất hai cách xử lý giấy trong một sản phẩm",
      ],
      [
        "use-recycled-materials",
        "Bé dùng hộp, nắp chai, lá cây để làm đồ vật",
        "Bé tự chọn vật liệu và nói ý định của mình",
      ],
      [
        "plan-then-make",
        "Bé nói trước mình định làm gì rồi bắt tay vào làm",
        "Bé điều chỉnh khi gặp khó, không nhất thiết giống kế hoạch ban đầu",
      ],
    ]
  ),

  // ─── social-emotional ──────────────────────────────────────────────
  skill(
    "social-emotional.self-awareness.name-own-feelings",
    "Gọi tên cảm xúc của mình",
    [2, 4],
    ["curiosity", "initiative"],
    [
      [
        "recognise-basic-feelings",
        "Bé nhận ra các cảm xúc cơ bản như vui, buồn, giận, sợ trên khuôn mặt",
        "Bé chỉ đúng hình mặt cười hoặc mặt buồn khi được hỏi",
      ],
      [
        "say-how-i-feel",
        "Bé nói hoặc ra hiệu mình đang cảm thấy thế nào",
        "Bé dùng từ hoặc cử chỉ phù hợp, có thể cần gợi ý",
      ],
      [
        "link-feeling-to-event",
        "Bé nói điều gì làm mình vui hoặc buồn",
        "Bé nêu được một việc gắn với cảm xúc của mình",
      ],
    ]
  ),
  skill(
    "social-emotional.self-awareness.share-what-i-like",
    "Nói về điều mình thích và làm được",
    [4, 6],
    ["initiative", "curiosity"],
    [
      [
        "tell-favourites",
        "Bé kể về món đồ chơi, màu, trò chơi mình thích",
        "Bé nói rõ điều mình thích cho người lớn nghe",
      ],
      [
        "show-what-i-can-do",
        "Bé khoe điều mình đã học làm được",
        "Bé thể hiện niềm vui khi chia sẻ, không so sánh với bạn",
      ],
      [
        "ask-for-what-i-need",
        "Bé nói điều mình cần hoặc muốn nhờ giúp",
        "Bé dùng lời để nhờ giúp thay vì khóc hoặc bỏ cuộc",
      ],
    ]
  ),
  skill(
    "social-emotional.self-regulation.calm-down-with-help",
    "Bình tĩnh lại với sự giúp đỡ của người lớn",
    [2, 4],
    ["persistence", "playfulness"],
    [
      [
        "accept-comfort",
        "Bé chấp nhận cái ôm hoặc lời dỗ khi buồn",
        "Bé dần bình tĩnh lại trong vòng vài phút",
      ],
      [
        "breathe-slowly",
        "Bé hít thở chậm theo trò chơi thổi bóng hoặc ngửi hoa",
        "Bé làm theo người lớn vài nhịp thở",
      ],
      [
        "use-calm-corner",
        "Bé đến góc yên tĩnh khi thấy quá nhiều cảm xúc",
        "Bé tự đến hoặc đồng ý đến góc đó khi được gợi ý",
      ],
    ]
  ),
  skill(
    "social-emotional.self-regulation.wait-for-turn",
    "Chờ đến lượt",
    [3, 6],
    ["persistence", "collaboration"],
    [
      [
        "wait-short-while",
        "Bé chờ một lúc ngắn để đến lượt chơi",
        "Bé có thể bồn chồn nhưng vẫn chờ, thời gian chờ tăng dần theo tuổi",
      ],
      [
        "take-turns-with-friend",
        "Bé chơi thay phiên cùng một bạn",
        "Bé đưa đồ chơi cho bạn khi đến lượt bạn",
      ],
      [
        "stop-and-think",
        "Bé dừng lại một chút để nghĩ trước khi làm",
        "Bé đổi cách làm khi được nhắc dừng lại nghĩ, dần dần tự làm được",
      ],
    ]
  ),
  skill(
    "social-emotional.empathy-relationships.notice-others-feelings",
    "Nhận ra cảm xúc của bạn",
    [3, 6],
    ["curiosity", "collaboration"],
    [
      [
        "see-friend-is-upset",
        "Bé nhận ra khi bạn buồn hoặc khóc",
        "Bé dừng lại nhìn bạn hoặc nói về bạn",
      ],
      [
        "offer-comfort",
        "Bé an ủi bạn bằng lời nói hoặc cử chỉ nhẹ nhàng",
        "Bé đưa đồ chơi hoặc vỗ về bạn",
      ],
      [
        "say-sorry-and-repair",
        "Bé xin lỗi và giúp sửa lại khi vô ý làm bạn buồn",
        "Bé xin lỗi bằng lời hoặc làm một việc để bạn vui lại, có thể cần người lớn gợi ý",
      ],
    ]
  ),
  skill(
    "social-emotional.empathy-relationships.play-alongside-peers",
    "Chơi cạnh và chơi cùng bạn",
    [2, 4],
    ["collaboration", "playfulness"],
    [
      [
        "play-side-by-side",
        "Bé chơi cạnh bạn, quan sát và bắt chước bạn",
        "Bé ở gần bạn và nhìn bạn chơi",
      ],
      [
        "share-materials",
        "Bé chia sẻ đồ chơi hoặc vật liệu với bạn",
        "Bé đưa đồ cho bạn khi được nhờ hoặc tự đưa",
      ],
      [
        "join-group-game",
        "Bé tham gia trò chơi nhóm nhỏ",
        "Bé hiểu một luật đơn giản của trò chơi và chơi cùng nhóm",
      ],
    ]
  ),

  // ─── life-skills ───────────────────────────────────────────────────
  skill(
    "life-skills.self-care.wash-hands-routine",
    "Rửa tay theo các bước",
    [2, 6],
    ["initiative", "persistence"],
    [
      [
        "wet-soap-rub",
        "Bé làm ướt tay, xoa xà phòng và xoa hai bàn tay vào nhau",
        "Bé xoa tay vài giây, có người nhắc bài hát rửa tay",
      ],
      [
        "rinse-and-dry",
        "Bé xả sạch xà phòng và lau tay khô",
        "Bé tự lấy khăn và lau tay",
      ],
      [
        "wash-at-right-times",
        "Bé nhớ rửa tay trước khi ăn và sau khi đi vệ sinh",
        "Bé tự đi rửa tay hoặc nhắc người khác",
      ],
    ]
  ),
  skill(
    "life-skills.self-care.dress-self",
    "Tự mặc và cởi quần áo đơn giản",
    [3, 6],
    ["initiative", "persistence"],
    [
      [
        "take-off-clothes",
        "Bé tự cởi áo hoặc quần có cạp thun",
        "Bé cởi được, đôi khi cần hỗ trợ ở cổ áo",
      ],
      [
        "put-on-clothes",
        "Bé tự mặc áo và quần đơn giản",
        "Bé xác định được mặt trước, mặt sau với gợi ý",
      ],
      [
        "fasten-and-unfasten",
        "Bé cài hoặc mở cúc lớn, khóa kéo, dán velcro",
        "Bé thử nhiều lần, có thể nhờ giúp ở bước cuối",
      ],
    ]
  ),
  skill(
    "life-skills.practical-life.tidy-up-toys",
    "Dọn đồ chơi về chỗ",
    [2, 6],
    ["initiative", "collaboration"],
    [
      [
        "put-back-in-place",
        "Bé cất đồ chơi vào đúng hộp hoặc kệ",
        "Bé biết chỗ của từng loại đồ chơi, được nhắc lúc đầu",
      ],
      [
        "sort-while-tidying",
        "Bé phân loại đồ chơi khi dọn",
        "Bé chia đồ theo loại như khối, xe, thú bông",
      ],
      [
        "tidy-with-others",
        "Bé cùng người khác dọn dẹp",
        "Bé làm phần việc của mình và không bỏ giữa chừng",
      ],
    ]
  ),
  skill(
    "life-skills.practical-life.help-with-simple-chores",
    "Phụ giúp việc nhà đơn giản",
    [4, 6],
    ["initiative", "collaboration"],
    [
      [
        "set-table",
        "Bé phụ bày thìa, bát lên bàn ăn",
        "Bé bày đủ cho các thành viên với gợi ý",
      ],
      [
        "pour-and-carry-carefully",
        "Bé rót nước và bưng vật nhẹ cẩn thận",
        "Bé chú ý nhìn và đi chậm, có thể làm đổ một ít",
      ],
      [
        "water-plants-feed-pets",
        "Bé tưới cây hoặc cho vật nuôi ăn cùng người lớn",
        "Bé dần tự nhớ việc của mình mỗi ngày, lúc đầu cần nhắc",
      ],
    ]
  ),
  skill(
    "life-skills.routines-transitions.follow-daily-routine",
    "Làm theo thứ tự việc trong ngày",
    [2, 5],
    ["persistence", "initiative"],
    [
      [
        "know-what-comes-next",
        "Bé nói hoặc chỉ việc tiếp theo trong thói quen quen thuộc",
        "Bé nhìn bảng hình hoặc nhớ để biết việc kế tiếp",
      ],
      [
        "use-picture-schedule",
        "Bé xem bảng hình các việc trong ngày",
        "Bé gỡ hoặc lật hình khi làm xong một việc",
      ],
      [
        "do-routine-steps-in-order",
        "Bé làm các bước như rửa mặt, đánh răng, đi ngủ theo đúng thứ tự",
        "Bé làm đúng thứ tự với ít nhắc nhở hơn theo thời gian",
      ],
    ]
  ),
  skill(
    "life-skills.routines-transitions.transition-between-activities",
    "Chuyển từ hoạt động này sang hoạt động khác",
    [3, 6],
    ["persistence", "collaboration"],
    [
      [
        "accept-warning-before-change",
        "Bé chấp nhận lời báo trước sắp đổi hoạt động",
        'Bé nghe và chuẩn bị cất đồ khi được báo "còn một lát nữa"',
      ],
      [
        "end-play-calmly",
        "Bé kết thúc trò chơi mà không bùng nổ cảm xúc",
        "Bé có thể buồn một chút nhưng chuyển được với sự giúp đỡ",
      ],
      [
        "start-next-activity",
        "Bé bắt đầu việc kế tiếp sau khi dọn xong việc trước",
        "Bé tự đến chỗ hoạt động mới hoặc cùng đi với bạn",
      ],
    ]
  ),
];

/** Skill khung dưới dạng đơn vị đóng góp độ phủ. */
export function foundationCoverageEntries(): {
  readonly key: string;
  readonly ageMin: number;
  readonly ageMax: number;
}[] {
  return FOUNDATION_SKILLS.map((s) => ({
    key: s.key,
    ageMin: s.age_min,
    ageMax: s.age_max,
  }));
}
