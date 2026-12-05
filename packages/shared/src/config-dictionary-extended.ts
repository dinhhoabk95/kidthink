import type { FieldDictionaryEntry } from "./config-dictionary-core.js";

export const CONFIG_DICTIONARY_EXTENDED: Record<string, FieldDictionaryEntry> =
  {
    name: {
      label: "Tên hiển thị",
      help: "Tên gọi của vật thể hoặc bộ phận.",
    },
    anchors: {
      label: "Danh sách điểm gắn / neo",
      help: "Các vị trí neo để gắn bộ phận vào.",
    },
    anchor_id: {
      label: "Mã điểm neo",
      help: "Mã định danh điểm neo gắn kết.",
    },
    accepted_part_id: {
      label: "Mã bộ phận chấp nhận",
      help: "Mã bộ phận hợp lệ để gắn vào điểm neo này.",
    },
    part_id: {
      label: "Mã bộ phận",
      help: "Mã định danh duy nhất của bộ phận.",
    },
    target_anchor_id: {
      label: "Mã điểm neo đích",
      help: "Điểm neo mà bộ phận này cần gắn vào.",
    },
    snap_radius_px: {
      label: "Bán kính tự hít (pixel)",
      help: "Khoảng cách tự động hít bộ phận vào điểm neo.",
    },
    show_anchor_outline: {
      label: "Hiện viền điểm neo",
      help: "Hiển thị đường viền mờ của khung neo hướng dẫn bé.",
    },
    shape_name: {
      label: "Tên hình cần vẽ",
      help: "Tên của hình học hoặc đối tượng cần nối điểm.",
    },
    guide_asset: {
      label: "Hình mẫu hướng dẫn",
      help: "Hình ảnh hoặc emoji mẫu của hình cần vẽ.",
    },
    waypoints: {
      label: "Danh sách điểm mốc nối",
      help: "Chuỗi các điểm neo cần nối theo thứ tự.",
    },
    order: {
      label: "Thứ tự nối",
      help: "Số thứ tự bước nối của điểm mốc.",
    },
    tolerance_px: {
      label: "Dung sai độ chính xác (pixel)",
      help: "Khoảng cách chấp nhận khi bé chạm/nối gần điểm mốc.",
    },
    show_numbered_dots: {
      label: "Hiện số thứ tự trên điểm",
      help: "Hiển thị số 1, 2, 3... trên các điểm mốc.",
    },
    show_guide_lines: {
      label: "Hiện đường nét đứt hướng dẫn",
      help: "Hiển thị đường nét đứt nối sẵn làm mẫu.",
    },
    // GT-025 spot-difference
    left_objects: {
      label: "Danh sách vật thể hình bên trái",
      help: "Các đối tượng hiển thị ở nửa bên trái màn hình.",
    },
    right_objects: {
      label: "Danh sách vật thể hình bên phải",
      help: "Các đối tượng hiển thị ở nửa bên phải màn hình.",
    },
    differences: {
      label: "Danh sách điểm khác nhau",
      help: "Các cặp đối tượng có sự khác biệt giữa hai bên hình.",
    },
    left_id: {
      label: "Mã vật thể bên trái",
      help: "Mã định danh của vật thể ở hình bên trái.",
    },
    right_id: {
      label: "Mã vật thể bên phải",
      help: "Mã định danh của vật thể ở hình bên phải.",
    },
    description: {
      label: "Mô tả chi tiết",
      help: "Nội dung mô tả điểm khác biệt hoặc quy luật.",
    },
    show_counter: {
      label: "Hiển thị bộ đếm số lượng",
      help: "Bật/tắt hiển thị số điểm khác biệt đã tìm thấy.",
    },
    difference_count: {
      label: "Số điểm khác biệt",
      help: "Số lượng điểm khác nhau cần tìm giữa hai hình ảnh.",
    },
    show_difference_counter: {
      label: "Hiển thị bộ đếm khác biệt",
      help: "Bật/tắt hiển thị số điểm khác biệt đã tìm thấy trên màn hình.",
    },
    // GT-026 go-nogo
    go_stimulus: {
      label: "Đối tượng chạm (Go)",
      help: "Kích thích mà bé phải chạm vào khi xuất hiện.",
    },
    nogo_stimulus: {
      label: "Đối tượng dừng (No-Go)",
      help: "Kích thích mà bé phải kìm lại, không được chạm vào.",
    },
    trials: {
      label: "Danh sách lượt xuất hiện",
      help: "Trình tự các lượt xuất hiện của kích thích trong màn chơi.",
    },
    kind: {
      label: "Loại kích thích",
      help: "Phân loại kích thích là go hay nogo.",
    },
    stimulus_window_ms: {
      label: "Thời gian xuất hiện (ms)",
      help: "Khoảng thời gian kích thích hiển thị trên màn hình trước khi biến mất.",
    },
    isi_ms: {
      label: "Thời gian nghỉ giữa 2 lượt (ms)",
      help: "Khoảng thời gian trống giữa hai lượt kích thích liên tiếp.",
    },
    untimed: {
      label: "Chế độ không đếm giờ",
      help: "Bật để kích thích đứng yên tới khi trẻ quyết định (dành cho band 4-5 theo BR-EBD-11).",
    },
    // GT-027 rule-switch
    rules: {
      label: "Danh sách quy luật",
      help: "Các quy luật phân loại lần lượt áp dụng trong màn chơi.",
    },
    dimension: {
      label: "Thuộc tính phân loại",
      help: "Chiều thuộc tính đang dùng để xét luật (color, shape, size).",
    },
    target_value: {
      label: "Giá trị mục tiêu",
      help: "Giá trị thuộc tính cần tìm theo luật hiện tại.",
    },
    signal_text: {
      label: "Chữ báo đổi luật",
      help: "Văn bản hiển thị thông báo đổi luật phân loại mới cho bé.",
    },
    signal_audio_text: {
      label: "Lời đọc báo đổi luật",
      help: "Nội dung đọc thành tiếng khi đổi sang luật phân loại mới.",
    },
    color: {
      label: "Màu sắc",
      help: "Màu sắc của vật thể.",
    },
    shape: {
      label: "Hình dạng",
      help: "Hình dạng của vật thể.",
    },
    size: {
      label: "Kích thước",
      help: "Kích thước của vật thể (small, medium, large).",
    },
    switch_after_trials: {
      label: "Đổi luật sau số lượt",
      help: "Số lượt thử đạt đúng trước khi chuyển sang quy luật tiếp theo.",
    },
    signal_duration_ms: {
      label: "Thời gian thông báo đổi luật (ms)",
      help: "Thời lượng hiệu ứng thông báo đổi luật xuất hiện.",
    },

    // GT-028: Tap Count
    step: {
      label: "Bước nhảy đếm",
      help: "Giá trị mỗi bước đếm tích luỹ (2, 5, 10...).",
    },
    target_total: {
      label: "Tổng mục tiêu cần đếm",
      help: "Số lượng tổng cần tích luỹ đạt đến.",
    },
    allow_undo: {
      label: "Cho phép hoàn tác",
      help: "Bé có thể bấm lại vào vật phẩm đã chọn để hoàn tác bước đếm.",
    },

    // GT-029: Remove from Set
    initial_items: {
      label: "Danh sách vật phẩm ban đầu",
      help: "Các vật phẩm trong nhóm ban đầu trước khi bớt.",
    },
    remove_count: {
      label: "Số lượng cần bớt",
      help: "Số lượng vật phẩm cần lấy ra khỏi nhóm ban đầu.",
    },
    answer_options: {
      label: "Danh sách lựa chọn đáp án",
      help: "Các phương án số lượng còn lại cho bé chọn.",
    },
    initial_count: {
      label: "Số lượng ban đầu",
      help: "Số lượng vật phẩm ban đầu trong nhóm.",
    },

    // GT-030: Measure with Unit
    object: {
      label: "Vật cần đo",
      help: "Đối tượng được đo chiều dài bằng đơn vị lặp.",
    },
    unit: {
      label: "Đơn vị đo lặp",
      help: "Đơn vị quy ước được đặt lặp lại dọc theo vật cần đo.",
    },
    object_id: {
      label: "Mã định danh vật cần đo",
      help: "Mã định danh duy nhất của vật thể.",
    },
    unit_id: {
      label: "Mã định danh đơn vị đo",
      help: "Mã định danh duy nhất của đơn vị đo.",
    },
    length_in_units: {
      label: "Chiều dài theo đơn vị đo",
      help: "Số lượng đơn vị lặp vừa vặn chiều dài của vật (2-10).",
    },
    animal: {
      label: "Con vật cần đo",
      help: "Tuỳ chọn: sâu, rắn, giun hoặc cá sấu. Có thì vật cần đo được vẽ thành đúng con vật đó, dài đúng bằng chiều dài cần đo (đầu và đuôi chạm hai mép). Để trống thì vẽ bằng hình đồ vật như cũ. Con vật không có đốt hay vạch đếm ra đáp số.",
    },
    gap_tolerance_pct: {
      label: "Dung sai khe hở (%)",
      help: "Phần trăm khoảng cách cho phép lệch giữa các đơn vị liên tiếp.",
    },

    // GT-031: Coin Compose
    coins: {
      label: "Danh sách đồng xu",
      help: "Các đồng xu với mệnh giá khác nhau có sẵn để bé chọn.",
    },
    coin_id: {
      label: "Mã định danh đồng xu",
      help: "Mã định danh duy nhất của từng đồng xu.",
    },
    target_amount: {
      label: "Số tiền cần trả",
      help: "Tổng giá trị tiền xu mục tiêu bé cần gộp.",
    },
    item_to_buy: {
      label: "Món đồ cần mua",
      help: "Vật phẩm minh hoạ trong bối cảnh mua sắm.",
    },
    coin_kind_count: {
      label: "Số loại mệnh giá",
      help: "Số loại mệnh giá tiền xu khác nhau trong bài.",
    },
    exact_change: {
      label: "Yêu cầu trả đúng số tiền",
      help: "Bắt buộc trả chính xác không thừa tiền.",
    },

    // GT-032: Pour Quantity
    cups: {
      label: "Danh sách cốc nước",
      help: "Các chiếc cốc với hình dáng và mức nước khác nhau.",
    },
    cup_id: {
      label: "Mã định danh cốc",
      help: "Mã định danh duy nhất của từng chiếc cốc.",
    },
    capacity_units: {
      label: "Dung tích cốc (đơn vị)",
      help: "Số đơn vị thể tích tối đa của cốc.",
    },
    fill_units: {
      label: "Mức nước (đơn vị)",
      help: "Số đơn vị thể tích chất lỏng đang có trong cốc.",
    },
    question_type: {
      label: "Loại câu hỏi",
      help: "Yêu cầu tìm cốc nhiều hơn, ít hơn hoặc bằng nhau.",
    },
    conservation_trap: {
      label: "Bẫy bảo toàn Piaget",
      help: "Bật tình huống thử thách sự hiểu biết về bảo toàn thể tích.",
    },
    cup_count: {
      label: "Số lượng cốc",
      help: "Số lượng cốc hiển thị trên màn hình.",
    },
    level_steps: {
      label: "Số vạch chia mức",
      help: "Số vạch chia đơn vị dung tích trên cốc.",
    },

    // GT-033: Weave Grid
    palette: {
      label: "Bảng màu / sợi len",
      help: "Danh sách các màu sợi len có sẵn để dệt vào lưới.",
    },
    color_id: {
      label: "Mã màu sợi len",
      help: "Mã định danh của màu sợi len.",
    },
    row_rule: {
      label: "Quy luật theo hàng",
      help: "Mô tả quy luật phân bố màu sắc theo từng hàng.",
    },
    col_rule: {
      label: "Quy luật theo cột",
      help: "Mô tả quy luật phân bố màu sắc theo từng cột.",
    },
    solution: {
      label: "Đáp án ma trận hoàn chỉnh",
      help: "Danh sách màu sắc chính xác của toàn bộ các ô trong lưới.",
    },
    color_count: {
      label: "Số lượng màu sợi",
      help: "Số lượng màu sắc sợi len khác nhau trong bài.",
    },
    name_vi: {
      label: "Tên tiếng Việt",
      help: "Tên hiển thị tiếng Việt của đối tượng hoặc màu sắc.",
    },

    // GT-034: Beat Sequence
    instruments: {
      label: "Danh sách nhạc cụ",
      help: "Các nhạc cụ phát âm thanh trong bài.",
    },
    instrument_id: {
      label: "Mã nhạc cụ",
      help: "Mã định danh của nhạc cụ.",
    },
    target_pattern: {
      label: "Mẫu nhịp mục tiêu",
      help: "Chuỗi các bước nhịp điệu cần gõ lại.",
    },
    tempo_bpm: {
      label: "Tốc độ nhịp (BPM)",
      help: "Số nhịp mỗi phút của giai điệu.",
    },
    freq: {
      label: "Tần số âm thanh (Hz)",
      help: "Tần số phát ra của nốt nhạc.",
    },
    pattern_length: {
      label: "Độ dài chuỗi nhịp",
      help: "Số lượng bước nhịp trong chuỗi.",
    },
    instrument_count: {
      label: "Số lượng nhạc cụ",
      help: "Số lượng nhạc cụ xuất hiện trong bài.",
    },
    replay_limit: {
      label: "Giới hạn số lần nghe lại",
      help: "Số lần tối đa trẻ được bấm nghe lại giai điệu.",
    },
    type: {
      label: "Dạng sóng âm thanh",
      help: "Kiểu dạng sóng dao động (sine, triangle, square, sawtooth) của nốt nhạc.",
    },
    facing: {
      label: "Hướng nhìn nhân vật",
      help: "Hướng nhìn xuất phát của nhân vật trên lưới.",
    },
    obstacles: {
      label: "Chướng ngại vật",
      help: "Danh sách toạ độ các chướng ngại vật trên lưới.",
    },
    collectibles: {
      label: "Vật phẩm thu thập",
      help: "Danh sách toạ độ và hình ảnh các vật phẩm cần thu thập.",
    },
    allowed_commands: {
      label: "Khối lệnh cho phép",
      help: "Danh sách các khối lệnh cho phép sử dụng.",
    },
    max_commands: {
      label: "Giới hạn số lượng lệnh",
      help: "Số lượng khối lệnh tối đa trong hàng lệnh.",
    },
    obstacle_count: {
      label: "Số lượng chướng ngại vật",
      help: "Số lượng chướng ngại vật xuất hiện trên lưới.",
    },
    collectible_count: {
      label: "Số lượng vật phẩm thu thập",
      help: "Số lượng vật phẩm xuất hiện cần thu thập.",
    },
    allow_loop: {
      label: "Cho phép lệnh lặp",
      help: "Bật tắt khối lệnh lặp lại cho trẻ.",
    },

    // GT-036: Free Create
    track_length: {
      label: "Độ dài dải ô",
      help: "Số lượng ô trên dải để bé xếp quy luật.",
    },
    min_repetitions: {
      label: "Số lần lặp tối thiểu",
      help: "Số lần lặp lại tối thiểu của mô-típ để đạt yêu cầu bài học.",
    },
    palette_size: {
      label: "Số lượng phần tử trong bảng",
      help: "Số lượng phần tử được cung cấp trong bảng chọn.",
    },
    strictness: {
      label: "Độ nghiêm ngặt ranh giới",
      help: "Chế độ kiểm tra ranh giới quy luật (relaxed hoặc strict).",
    },

    // GT-000: Concept Intro
    concept: {
      label: "Khái niệm bài học",
      help: "Thông tin kỹ năng và khái niệm cốt lõi cần làm quen.",
    },
    skill_code: {
      label: "Mã kỹ năng",
      help: "Mã định danh kỹ năng theo bảng taxonomy.",
    },
    pre_skill_code: {
      label: "Mã kỹ năng làm quen bậc pre",
      help: "Mã kỹ năng bậc pre tương ứng của chủ đề.",
    },
    assets: {
      label: "Danh sách chất liệu",
      help: "Các chất liệu (số, chữ, hình, màu) được dạy trong bài.",
    },
    asset_id: {
      label: "Mã chất liệu",
      help: "Mã định danh duy nhất của chất liệu.",
    },
    audio_path: {
      label: "Đường dẫn file âm thanh",
      help: "Đường dẫn file âm thanh phát âm mẫu cho chất liệu.",
    },
    glyph: {
      label: "Ký tự hiển thị",
      help: "Mặt chữ số hoặc chữ cái đại diện cho khái niệm.",
    },
    image_ref: {
      label: "Mã tham chiếu ảnh",
      help: "Đường dẫn ảnh minh hoạ cho chất liệu.",
    },
    contrast_group: {
      label: "Nhóm tương phản",
      help: "Nhóm các chất liệu dễ nhầm lẫn để dạy phân biệt.",
    },
    segments: {
      label: "Danh sách phân đoạn",
      help: "Các phân đoạn học nhỏ trong toàn bài.",
    },
    segment_id: {
      label: "Mã phân đoạn",
      help: "Mã định danh của phân đoạn bài học.",
    },
    asset_ids: {
      label: "Danh sách mã chất liệu",
      help: "Các chất liệu xuất hiện trong phân đoạn.",
    },
    steps: {
      label: "Danh sách bước tương tác",
      help: "Các bước thực hiện trong phân đoạn (present, recognise, link, recall).",
    },
    is_review: {
      label: "Phân đoạn ôn tập",
      help: "Đánh dấu phân đoạn ôn tập tổng hợp ở cuối bài.",
    },
    requires_reintro: {
      label: "Yêu cầu làm quen lại",
      help: "Bắt buộc học lại bài làm quen khi làm sai nhiều lần.",
    },
    resume_segment_index: {
      label: "Phân đoạn tiếp tục",
      help: "Chỉ số phân đoạn bắt đầu tiếp tục khi vào lại bài làm quen.",
    },
    target_units: {
      label: "Mức nước mục tiêu",
      help: "Số đơn vị dung tích mục tiêu cần đạt trong cốc.",
    },
    orientation_free: {
      label: "Không phụ thuộc hướng xoay",
      help: "Bật nếu ký hiệu vẫn đúng khi xoay các góc khác nhau.",
    },
    target_ids: {
      label: "Danh sách mã ký hiệu mục tiêu",
      help: "Các mã ký hiệu bé cần tìm và chọn trong lưới.",
    },
    target_copies: {
      label: "Số bản sao ký hiệu mục tiêu",
      help: "Số lần xuất hiện của ký hiệu mục tiêu trên bảng tìm kiếm.",
    },
    confusable_ids: {
      label: "Danh sách mã ký hiệu dễ nhầm",
      help: "Các mã ký hiệu nhiễu có hình dáng gần giống mục tiêu.",
    },
    rotation_jitter: {
      label: "Độ lệch góc xoay ngẫu nhiên",
      help: "Mức độ xoay nghiêng nhẹ của các ký hiệu trên bảng.",
    },
    finish_mode: {
      label: "Chế độ hoàn thành lượt",
      help: "Cách kết thúc màn chơi khi tìm đủ ký hiệu mục tiêu.",
    },
    showcase: {
      label: "Thẻ ngữ cảnh thông minh trên sách Pop-up",
      help: "Cấu hình trang trái cuốn sách gỗ: biểu diễn CPA đối ứng, mốc so sánh, bóng hình hoặc đạo cụ câu đố.",
    },
    cue_asset: {
      label: "Hình gợi mở ngữ cảnh",
      help: "Tài nguyên hình ảnh/emoji làm mốc đối chiếu hoặc đạo cụ câu chuyện.",
    },
    cue_label_vi: {
      label: "Nhãn gợi mở tiếng Việt",
      help: "Nhãn ngắn tiếng Việt đi kèm khung ngữ cảnh trên trang sách.",
    },
    sequence_preview: {
      label: "Chuỗi bước dẫn nhập",
      help: "2–4 phần tử đầu của dãy quy luật hoặc thứ tự trước ô khuyết.",
    },
    bridge_badge_vi: {
      label: "Huy hiệu kết tinh kiến thức",
      help: "Nhãn ghép đôi CPA hiển thị ngắn gọn khi đồng xu đúng đáp vào sách.",
    },
    story_theme_code: {
      label: "Mã chủ đề câu chuyện",
      help: "Mã chủ đề canonical điều khiển câu mở truyện của Gấu Con.",
    },
    count: {
      label: "Số lượng biểu diễn",
      help: "Số lượng đơn vị hiển thị trong giáo cụ số học CPA.",
    },
    min: {
      label: "Giá trị nhỏ nhất",
      help: "Mốc đầu của trục số hoặc khoảng giá trị.",
    },
    max: {
      label: "Giá trị lớn nhất",
      help: "Mốc cuối hoặc sức chứa tối đa của giáo cụ số học.",
    },
    // GT-002: Polymorphic Pedagogy & Criterion Anchor (Task #318)
    criterion_anchor: {
      label: "Neo tiêu chí trực quan",
      help: "Thẻ biểu tượng tiêu chí (màu, hình học, kích thước, số lượng CPA, nhóm vật, ngữ âm hoặc giao 2 thuộc tính) neo ở đầu bàn chơi.",
    },
    preserve_order: {
      label: "Giữ nguyên trật tự không gian",
      help: "Tắt xáo trộn vị trí vật phẩm khi bài học kiểm tra vị trí trái-phải hoặc trên-dưới.",
    },
    selection_mode: {
      label: "Chế độ chốt tập chọn",
      help: "Chọn tất cả vật thỏa tiêu chí (all_matching) hoặc chọn đúng N vật bất kỳ thỏa tiêu chí (exact_count).",
    },
    required_select_count: {
      label: "Số lượng cần chọn (exact_count)",
      help: "Số vật đúng bé cần gom vào khay ở chế độ exact_count.",
    },
    preselected_item_ids: {
      label: "Danh sách vật chọn sẵn đầu vòng",
      help: "Các mã vật phẩm được đặt sẵn trong giỏ để bé kiểm tra và sửa lại cho đúng.",
    },
    secondary_asset: {
      label: "Hình minh hoạ neo nghĩa phụ",
      help: "Tranh vật thật đi kèm mặt chữ/vần trên thẻ kép ngôn ngữ C5.",
    },
    geometric_spec: {
      label: "Đặc tả hình học vector 2D/3D",
      help: "Cấu hình vẽ hình phẳng 2D hoặc khối 3D chuẩn Montessori thay cho emoji.",
    },
    form: {
      label: "Hình dạng / khối hình học",
      help: "Loại hình phẳng 2D hoặc khối 3D (circle, square, rectangle, cube, cylinder...).",
    },
    color_token: {
      label: "Token màu giáo cụ",
      help: "Màu chuẩn thuộc bảng màu giáo cụ mầm non (coral, amber, emerald, indigo, sky, lotus, terracotta, wood).",
    },
    size_tier: {
      label: "Bậc kích thước Weber",
      help: "Cỡ tương đối của hình khối (small, medium, large) kèm vòng chuẩn đối chiếu.",
    },
    rotation_deg: {
      label: "Góc xoay hình học (độ)",
      help: "Góc xoay quanh tâm của hình học (-360 đến 360 độ).",
    },
    show_orientation_pin: {
      label: "Hiện chấm mốc định hướng",
      help: "Vẽ chấm mốc định hướng trên hình để bé nhận biết phép quay.",
    },
    plate_variant: {
      label: "Kiểu đế giáo cụ",
      help: "Đĩa gỗ tròn (round_plate) hoặc thẻ gỗ giấy dó chữ nhật (wood_tile).",
    },
    negated: {
      label: "Tiêu chí loại trừ (phủ định)",
      help: "Chỉ dùng cho lứa 5-6 tuổi: gắn vạch loại trừ hổ phách trên neo tiêu chí.",
    },
    label_vi: {
      label: "Nhãn tiếng Việt",
      help: "Nhãn ngắn tiếng Việt hiển thị hoặc đọc bổ trợ.",
    },
    relation: {
      label: "Quan hệ so sánh",
      help: "Chiều so sánh kích thước/độ dài/khối lượng (larger, smaller, longer, shorter...).",
    },
    reference_asset: {
      label: "Vật chuẩn đối chiếu",
      help: "Hình ảnh vật làm mốc chuẩn trong bài toán so sánh.",
    },
    secondary_cue_asset: {
      label: "Hình gợi mở phụ",
      help: "Biểu tượng đại diện thứ hai giúp làm rõ nhóm phân loại.",
    },
    category_code: {
      label: "Mã nhóm phân loại",
      help: "Mã định danh nhóm đối tượng cần thu thập.",
    },
    symbol_text: {
      label: "Ký hiệu chữ / vần / âm",
      help: "Chữ cái, âm đầu hoặc vần hiển thị trên neo tiêu chí ngôn ngữ.",
    },
    phonics_mode: {
      label: "Chế độ ngữ âm",
      help: "Loại tiêu chí ngôn ngữ: chữ cái, âm đầu, vần, thanh điệu hoặc số tiếng.",
    },
    operator: {
      label: "Toán tử kết hợp tiêu chí",
      help: "Phép giao (and) hoặc hợp (or) giữa hai tiêu chí thành phần.",
    },
    clauses: {
      label: "Các mệnh đề tiêu chí thành phần",
      help: "Hai tiêu chí con tạo nên tiêu chí đa thuộc tính.",
    },
    story_context: {
      label: "Ngữ cảnh câu chuyện",
      help: "Khung chuyện mở đầu và kết thúc của bài học làm quen.",
    },
    theme_code: {
      label: "Mã chủ đề câu chuyện",
      help: "Mã chủ đề gắn với bối cảnh dẫn chuyện.",
    },
    guide_character: {
      label: "Nhân vật dẫn dắt",
      help: "Nhân vật đồng hành cùng bé trong câu chuyện.",
    },
    hook_line: {
      label: "Câu mở truyện khơi gợi",
      help: "Câu dẫn nhập ngắn mở màn câu chuyện.",
    },
    resolution_line: {
      label: "Câu kết truyện khích lệ",
      help: "Câu khép lại câu chuyện khi hoàn thành bài học.",
    },
    syllables: {
      label: "Danh sách tiếng / âm tiết",
      help: "Các tiếng tách rời phục vụ bài học ngữ âm.",
    },
    scene_cue: {
      label: "Lời dẫn chuyển cảnh phân đoạn",
      help: "Câu gợi cảnh ngắn khi bước vào phân đoạn mới.",
    },
    milestone_line: {
      label: "Câu mừng cột mốc phân đoạn",
      help: "Câu khen ngắn khi bé hoàn thành một phân đoạn.",
    },
  };
