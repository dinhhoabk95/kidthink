import type {
  Activity,
  CreativeLabActivity,
  LiteracyTraceActivity,
  LiteracyTraceChoice,
  LiteracyTraceExampleWord,
} from "#src/schema/activity";
import type {
  ActivityFallback,
  FallbackAudioCue,
  FallbackPaletteToken,
  FallbackSvgShape,
} from "#src/schema/primitives";

function fb(
  svg_shape: FallbackSvgShape,
  palette_token: FallbackPaletteToken,
  symbol: string,
  label: string,
  audio_cue: FallbackAudioCue = "chime-soft"
): ActivityFallback {
  return { svg_shape, palette_token, symbol, label, audio_cue };
}

function exampleWord(
  word: string,
  spoken_text: string,
  symbol: string
): LiteracyTraceExampleWord {
  return {
    word,
    spoken_text,
    fallback: fb("circle", "sky-blue", symbol, word),
  };
}

function choice(
  choice_key: string,
  grapheme: string,
  is_target: boolean
): LiteracyTraceChoice {
  return { choice_key, grapheme, spoken_text: grapheme, is_target };
}

const LITERACY_BASE = {
  kind: "literacy-trace",
  phase: "play-create",
  access_tier: "login",
  age_stage: "pre-k-5-6",
  domain_key: "vietnamese-language",
} as const;

const CREATIVE_BASE = {
  kind: "creative-lab",
  phase: "play-create",
  access_tier: "login",
} as const;

const LITERACY_TEXT = {
  success_feedback_vi: "Hoan hô! Bé làm được rồi, giỏi lắm!",
  gentle_hint_vi: "Không sao đâu, mình nghe lại rồi thử lần nữa nhé!",
};

const LITERACY_SAMPLES: readonly LiteracyTraceActivity[] = [
  {
    ...LITERACY_BASE,
    key: "prek-literacy-letter-a",
    title_vi: "Tìm chữ a",
    summary_vi:
      "Bé nghe âm “a” rồi chạm đúng chữ cái trong các chữ quen thuộc.",
    strand_key: "vietnamese-letters-tones",
    disposition_keys: ["multiliteracy", "curiosity"],
    estimated_minutes: 4,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("rounded-square", "sky-blue", "🔤", "Tìm chữ a"),
    payload: {
      mode: "letter-recognition",
      ...LITERACY_TEXT,
      target_grapheme: "a",
      spoken_phoneme: "a",
      prompt_vi: "Bé nghe âm “a” rồi chạm vào chữ a nhé!",
      example_words: [exampleWord("cá", "con cá", "🐟")],
      choices: [
        choice("letter-a", "a", true),
        choice("letter-o", "o", false),
        choice("letter-e", "e", false),
        choice("letter-u", "u", false),
      ],
    },
  },
  {
    ...LITERACY_BASE,
    key: "prek-literacy-tone-ma",
    title_vi: "Nghe dấu sắc",
    summary_vi: "Bé nghe tiếng “má” và chọn đúng tiếng có dấu thanh.",
    strand_key: "vietnamese-letters-tones",
    disposition_keys: ["multiliteracy", "persistence"],
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 6,
      criteria_count: 2,
      step_count: 2,
      difficulty: 3,
    },
    fallback: fb("rounded-square", "coral-peach", "🎵", "Nghe dấu sắc"),
    payload: {
      mode: "tone-mark",
      ...LITERACY_TEXT,
      target_grapheme: "má",
      spoken_phoneme: "má",
      base_syllable: "ma",
      prompt_vi: "Bé nghe tiếng “má” rồi chọn đúng chữ có dấu sắc nhé!",
      example_words: [exampleWord("má", "má hồng", "😊")],
      choices: [
        choice("tone-ngang", "ma", false),
        choice("tone-sac", "má", true),
        choice("tone-huyen", "mà", false),
        choice("tone-hoi", "mả", false),
        choice("tone-nga", "mã", false),
        choice("tone-nang", "mạ", false),
      ],
    },
  },
  {
    ...LITERACY_BASE,
    key: "prek-literacy-blend-me",
    title_vi: "Ghép vần: m + ẹ",
    summary_vi: "Bé nghe từng mảnh âm rồi ghép thành tiếng “mẹ”.",
    strand_key: "syllable-blending",
    disposition_keys: ["multiliteracy", "persistence"],
    estimated_minutes: 5,
    cognitive_load: {
      object_count: 4,
      criteria_count: 2,
      step_count: 3,
      difficulty: 3,
    },
    fallback: fb("rounded-square", "meadow-green", "🧩", "Ghép vần mẹ"),
    payload: {
      mode: "syllable-blend",
      ...LITERACY_TEXT,
      target_grapheme: "mẹ",
      spoken_phoneme: "mẹ",
      prompt_vi:
        "Bé chạm hai mảnh “m” và “ẹ” đặt vào hai ô để ghép thành tiếng nhé!",
      example_words: [exampleWord("mẹ", "mẹ yêu", "🤱")],
      blend: {
        onset: "m",
        spoken_onset: "mờ",
        rime: "ẹ",
        spoken_rime: "ẹ",
        result: "mẹ",
        spoken_result: "mẹ",
      },
      distractor_parts: [
        { text: "b", spoken_text: "bờ" },
        { text: "ạ", spoken_text: "ạ" },
      ],
    },
  },
  {
    ...LITERACY_BASE,
    key: "prek-literacy-trace-n",
    title_vi: "Tô chữ n trên ô ly",
    summary_vi:
      "Bé tô nét móc xuôi rồi nét móc hai đầu của chữ n theo mũi tên dẫn hướng.",
    strand_key: "grid-stroke-tracing",
    disposition_keys: ["persistence", "multiliteracy"],
    estimated_minutes: 6,
    cognitive_load: {
      object_count: 3,
      criteria_count: 2,
      step_count: 3,
      difficulty: 3,
    },
    fallback: fb("rounded-square", "warm-sun", "✏️", "Tô chữ n"),
    payload: {
      mode: "stroke-trace",
      ...LITERACY_TEXT,
      target_grapheme: "n",
      spoken_phoneme: "nờ",
      prompt_vi: "Bé đặt ngón tay lên chấm xanh rồi tô theo mũi tên nhé!",
      example_words: [exampleWord("nón", "cái nón", "👒")],
      guide: { cols: 4, rows: 3 },
      strokes: [
        {
          stroke_key: "stroke-down",
          direction_vi: "Nét móc xuôi (trái): kéo từ trên xuống",
          points: [
            { x: 1, y: 0.8 },
            { x: 1, y: 1.6 },
            { x: 1, y: 2.4 },
          ],
        },
        {
          stroke_key: "stroke-arch",
          direction_vi: "Nét móc hai đầu: đi lên, vòng sang phải rồi xuống",
          points: [
            { x: 1, y: 1.4 },
            { x: 1.6, y: 0.8 },
            { x: 2.4, y: 0.8 },
            { x: 3, y: 1.4 },
            { x: 3, y: 2.4 },
          ],
        },
      ],
    },
  },
];

const CREATIVE_SAMPLES: readonly CreativeLabActivity[] = [
  {
    ...CREATIVE_BASE,
    key: "prek-creative-free-draw",
    title_vi: "Vẽ khu vườn của bé",
    summary_vi: "Bé tự do vẽ và tô màu khu vườn mơ ước, không đúng hay sai.",
    domain_key: "visual-arts",
    strand_key: "drawing-composition",
    age_stage: "pre-k-5-6",
    disposition_keys: ["creativity", "curiosity"],
    estimated_minutes: 8,
    cognitive_load: {
      object_count: 4,
      criteria_count: 1,
      step_count: 2,
      difficulty: 1,
    },
    fallback: fb("leaf", "meadow-green", "🎨", "Vẽ khu vườn"),
    payload: {
      studio: "free-draw",
      prompt_vi:
        "Bé hãy vẽ khu vườn của riêng mình bằng những màu bé thích nhé!",
      palette_tokens: ["meadow-green", "warm-sun", "sky-blue", "berry-rose"],
      completion_message_vi: "Bức tranh của bé thật đẹp!",
      brush_sizes: [8, 16, 28],
      background_symbol: "🌿",
    },
  },
  {
    ...CREATIVE_BASE,
    key: "choi-creative-music-pad",
    title_vi: "Bàn nhạc ngũ cung",
    summary_vi:
      "Bé chạm các phím màu ngũ cung và gõ nhịp để tạo giai điệu riêng.",
    domain_key: "music-rhythm",
    strand_key: "pentatonic-melody",
    age_stage: "choi-4-5",
    disposition_keys: ["creativity"],
    estimated_minutes: 6,
    cognitive_load: {
      object_count: 6,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("star", "warm-sun", "🎹", "Bàn nhạc ngũ cung", "marimba-up"),
    payload: {
      studio: "music-pad",
      prompt_vi: "Bé chạm từng phím màu để tạo giai điệu của riêng mình nhé!",
      palette_tokens: [
        "warm-sun",
        "meadow-green",
        "sky-blue",
        "coral-peach",
        "lavender-soft",
      ],
      completion_message_vi: "Giai điệu của bé thật hay!",
      notes: [
        {
          note_key: "note-do",
          label_vi: "Đô",
          pitch: "do",
          octave: 4,
          palette_token: "warm-sun",
        },
        {
          note_key: "note-re",
          label_vi: "Rê",
          pitch: "re",
          octave: 4,
          palette_token: "meadow-green",
        },
        {
          note_key: "note-mi",
          label_vi: "Mi",
          pitch: "mi",
          octave: 4,
          palette_token: "sky-blue",
        },
        {
          note_key: "note-sol",
          label_vi: "Son",
          pitch: "sol",
          octave: 4,
          palette_token: "coral-peach",
        },
        {
          note_key: "note-la",
          label_vi: "La",
          pitch: "la",
          octave: 4,
          palette_token: "lavender-soft",
        },
      ],
      rhythm_pads: [
        { pad_key: "pad-drum", label_vi: "Trống", cue: "drum-warm" },
        { pad_key: "pad-wood", label_vi: "Mõ", cue: "tap-wood" },
      ],
    },
  },
  {
    ...CREATIVE_BASE,
    key: "choi-creative-collage-mix",
    title_vi: "Pha màu và ghép tranh",
    summary_vi: "Bé pha hai màu thành màu mới rồi đặt hình dán lên bức tranh.",
    domain_key: "visual-arts",
    strand_key: "color-mixing",
    age_stage: "choi-4-5",
    disposition_keys: ["creativity", "curiosity"],
    estimated_minutes: 8,
    cognitive_load: {
      object_count: 6,
      criteria_count: 1,
      step_count: 2,
      difficulty: 2,
    },
    fallback: fb("diamond", "berry-rose", "🖼️", "Pha màu ghép tranh"),
    payload: {
      studio: "collage-mix",
      prompt_vi:
        "Bé chọn hai màu để pha, rồi dán hình lên bức tranh của bé nhé!",
      palette_tokens: ["warm-sun", "sky-blue", "berry-rose"],
      completion_message_vi: "Bức tranh ghép của bé thật độc đáo!",
      stickers: [
        { sticker_key: "sticker-flower", label: "Bông hoa", symbol: "🌸" },
        { sticker_key: "sticker-butterfly", label: "Con bướm", symbol: "🦋" },
        { sticker_key: "sticker-sun", label: "Mặt trời", symbol: "☀️" },
        { sticker_key: "sticker-cloud", label: "Đám mây", symbol: "☁️" },
      ],
    },
  },
];

export const EXPRESSIVE_SAMPLE_ACTIVITIES: readonly Activity[] = [
  ...LITERACY_SAMPLES,
  ...CREATIVE_SAMPLES,
];
