export interface FieldDictionaryEntry {
  label: string;
  help?: string;
  placeholder?: string;
}

export const CONFIG_DICTIONARY_CORE: Record<string, FieldDictionaryEntry> = {
  // Common / Top-level
  prompt: {
    label: "Câu hỏi / lời nhắc cho bé",
    help: "Ngắn gọn, dưới 12 từ, đọc thành tiếng được.",
  },
  title: {
    label: "Tiêu đề bài học",
    help: "Tiêu đề ngắn gọn hiển thị trong danh mục.",
  },
  instruction: {
    label: "Hướng dẫn thực hiện",
    help: "Chỉ dẫn thao tác cho bé hoặc người lớn.",
  },
  access_tier: {
    label: "Gói quyền truy cập",
    help: "Bậc quyền tối thiểu để chơi level này (free/login/standard/premium).",
  },
  theme_id: {
    label: "Chủ đề giao diện",
    help: "Bộ hình nền và chủ đề thẩm mỹ của màn chơi.",
  },
  teaches: {
    label: "Kỹ năng giảng dạy",
    help: "Danh sách mã kỹ năng mà bài học làm quen này hướng tới.",
  },
  values: {
    label: "Các giá trị khái niệm",
    help: "Danh sách các giá trị hoặc đối tượng thuộc khái niệm cần giới thiệu.",
  },
  sequence_no: {
    label: "Số thứ tự tiến trình",
    help: "Thứ tự của bài làm quen trong chuỗi phân đoạn học tập.",
  },
  representation: {
    label: "Dạng biểu diễn lượng",
    help: "Lối biểu diễn lượng chuẩn (ten-frame, dot-pattern, number-line, tally, rekenrek, number-rod, numeral...).",
  },
  layout: {
    label: "Bố cục hiển thị",
    help: "Bố cục sắp đặt các phần tử trong màn chơi.",
  },

  // Item / Asset / Options / Common IDs
  id: {
    label: "Mã định danh",
    help: "Mã định danh duy nhất của đối tượng.",
  },
  item_id: {
    label: "Mã định danh vật phẩm",
    help: "Mã định danh duy nhất của vật phẩm trong bài học.",
  },
  target_item: {
    label: "Vật phẩm mục tiêu",
    help: "Vật phẩm mẫu mà bé cần tìm hoặc so khớp.",
  },
  asset: {
    label: "Tài nguyên hiển thị",
    help: "Emoji hoặc hình ảnh minh họa cho vật phẩm.",
  },
  options: {
    label: "Danh sách lựa chọn",
    help: "Các phương án hiển thị để bé chọn.",
  },
  items: {
    label: "Danh sách vật phẩm",
    help: "Các đối tượng tương tác trong màn chơi.",
  },
  is_correct: {
    label: "Đáp án đúng",
    help: "Bật nếu đây là lựa chọn chính xác.",
  },
  is_target: {
    label: "Là phần mục tiêu cần tìm",
    help: "Đánh dấu đây là mảnh ghép mục tiêu cần nhận diện.",
  },
  target_criterion: {
    label: "Tiêu chí chọn mục tiêu",
    help: "Đặc điểm hoặc thuộc tính cần bé nhận diện.",
  },
  container: {
    label: "Vùng chứa / Đích đến",
    help: "Khu vực thả vật phẩm vào.",
  },
  container_id: {
    label: "Mã vùng chứa",
    help: "Mã định danh vùng chứa đích.",
  },
  accepts_attribute: {
    label: "Thuộc tính chấp nhận",
    help: "Thuộc tính hợp lệ để thả vào vùng chứa này.",
  },
  attribute: {
    label: "Thuộc tính vật phẩm",
    help: "Thuộc tính phân loại của vật phẩm (màu sắc, hình dạng, loại).",
  },
  groups: {
    label: "Danh sách nhóm",
    help: "Các nhóm phân loại đối tượng.",
  },
  group_id: {
    label: "Mã nhóm",
    help: "Mã định danh nhóm (ví dụ g1, g2).",
  },
  label: {
    label: "Nhãn hiển thị",
    help: "Tên nhãn ngắn gọn của nhóm hoặc bước.",
  },
  label_emoji: {
    label: "Emoji đại diện cho nhóm",
    help: "Biểu tượng emoji đại diện cho nhãn nhóm.",
  },
  correct_group_id: {
    label: "Nhóm đích đúng",
    help: "Mã nhóm mà vật phẩm này thuộc về.",
  },
  pairs: {
    label: "Danh sách các cặp ghép",
    help: "Các cặp đối tượng tương ứng cần nối với nhau.",
  },
  pair_id: {
    label: "Mã cặp ghép",
    help: "Mã định danh của cặp đối tượng.",
  },
  left: {
    label: "Đối tượng bên trái / vế trái",
    help: "Vật phẩm phía nguồn, bên trái hoặc vế trái phương trình.",
  },
  right: {
    label: "Đối tượng bên phải",
    help: "Vật phẩm phía đích / bên phải.",
  },
  sequence: {
    label: "Chuỗi thứ tự",
    help: "Các bước cần sắp xếp theo đúng trình tự.",
  },
  step_id: {
    label: "Mã bước",
    help: "Mã định danh bước trong chuỗi.",
  },
  order_index: {
    label: "Thứ tự chính xác",
    help: "Vị trí số thứ tự bắt đầu từ 0.",
  },

  // Montessori Templates (GT-007..GT-017)
  whole: {
    label: "Hình thể toàn phần",
    help: "Hình ảnh hoàn chỉnh trước khi phân rã thành các phần.",
  },
  parts: {
    label: "Danh sách các bộ phận",
    help: "Các mảnh ghép cấu thành hình thể.",
  },
  part_count: {
    label: "Số lượng mảnh ghép",
    help: "Tổng số phần rã của hình thể.",
  },
  slots: {
    label: "Danh sách vị trí đích",
    help: "Các ô trống quy luật cần đặt hình vào.",
  },
  slot_id: {
    label: "Mã vị trí đích",
    help: "Mã định danh của ô trống.",
  },
  expected_item_id: {
    label: "Mã vật phẩm kỳ vọng",
    help: "Mã vật phẩm đúng cho ô trống quy luật.",
  },
  slot_count: {
    label: "Số lượng ô trống quy luật",
    help: "Số ô cần điền trong chuỗi quy luật.",
  },
  candidates: {
    label: "Danh sách đối tượng khả dĩ",
    help: "Các đối tượng ứng viên để bé loại trừ.",
  },
  candidate_id: {
    label: "Mã đối tượng ứng viên",
    help: "Mã định danh đối tượng trong bài toán suy luận.",
  },
  clues: {
    label: "Danh sách manh mối",
    help: "Các gợi ý suy luận từng bước.",
  },
  clue_id: {
    label: "Mã manh mối",
    help: "Mã định danh manh mối.",
  },
  text: {
    label: "Nội dung manh mối / văn bản",
    help: "Câu văn bản gợi ý cho bé.",
  },
  predicate: {
    label: "Hàm kiểm tra vị từ",
    help: "Hàm logic đánh giá thuộc tính manh mối.",
  },
  clue_count: {
    label: "Số lượng manh mối",
    help: "Số manh mối đưa ra để bé suy luận.",
  },
  candidate_count: {
    label: "Số lượng đối tượng ứng viên",
    help: "Tổng số ứng viên trong bài toán loại trừ.",
  },
  answer_candidate_id: {
    label: "Đáp án đối tượng đúng",
    help: "Mã đối tượng ứng viên là câu trả lời đúng.",
  },
  symbols: {
    label: "Danh sách biểu tượng",
    help: "Các biểu tượng đại diện cho giá trị ẩn số.",
  },
  symbol_id: {
    label: "Mã biểu tượng",
    help: "Mã định danh biểu tượng ẩn số.",
  },
  equations: {
    label: "Danh sách phương trình hình ảnh",
    help: "Các phương trình hình học / hình ảnh cho bé giải.",
  },
  equation_id: {
    label: "Mã phương trình",
    help: "Mã định danh phương trình.",
  },
  equation_count: {
    label: "Số lượng phương trình",
    help: "Số phương trình trong hệ.",
  },
  step_count: {
    label: "Số bước suy luận",
    help: "Số bước giải phương trình.",
  },
  right_value: {
    label: "Giá trị vế phải",
    help: "Tổng hoặc kết quả ở vế phải phương trình.",
  },
  question: {
    label: "Câu hỏi mục tiêu",
    help: "Ẩn số hoặc tổng biểu tượng bé cần tính toán.",
  },
  matrix: {
    label: "Ma trận hình ảnh",
    help: "Lưới quy luật 2×2 hoặc 3×3.",
  },
  rows: {
    label: "Số hàng",
    help: "Số lượng hàng trong ma trận quy luật.",
  },
  cols: {
    label: "Số cột",
    help: "Số lượng cột trong ma trận quy luật.",
  },
  rule_type: {
    label: "Dạng quy luật",
    help: "Quy luật biến đổi theo hàng, cột hoặc tịnh tiến.",
  },
  missing_position: {
    label: "Vị trí ô còn thiếu",
    help: "Toạ độ ô cần điền đáp án trong ma trận.",
  },
  option_id: {
    label: "Mã phương án lựa chọn",
    help: "Mã định danh của phương án chọn.",
  },
  grid: {
    label: "Lưới bản đồ / mê cung",
    help: "Cấu trúc lưới mê cung.",
  },
  walls: {
    label: "Danh sách tường ngăn",
    help: "Các bức tường ngăn cách trong mê cung.",
  },
  side: {
    label: "Cạnh tường",
    help: "Hướng của tường (top, bottom, left, right).",
  },
  start: {
    label: "Điểm bắt đầu",
    help: "Toạ độ ô xuất phát.",
  },
  required_cells: {
    label: "Các ô bắt buộc đi qua",
    help: "Danh sách toạ độ các chốt kiểm soát bé phải đi qua.",
  },
  goal_glyph: {
    label: "Con số trên lá cờ đích",
    help: 'Để trống thì lá cờ không có số. Có số thì đề gọi đích là "lá cờ số N".',
  },
  input_mode: {
    label: "Chế độ điều khiển",
    help: "Vẽ đường trực tiếp (drag) hoặc ấn mũi tên (step).",
  },
  dead_end_count: {
    label: "Số lượng đường cụt",
    help: "Số ngõ cụt được sinh ra trong mê cung.",
  },
  required_cell_count: {
    label: "Số ô bắt buộc",
    help: "Số lượng trạm kiểm soát trong mê cung.",
  },
  grid_size: {
    label: "Kích thước lưới",
    help: "Kích thước cạnh của lưới (2×2, 3×3, 4×4).",
  },
  arrangement: {
    label: "Cách sắp xếp vật thể chớp",
    help: "Bố cục hiển thị các chấm/vật thể (theo mặt xúc xắc, lưới, ngẫu nhiên).",
  },
  flash_items: {
    label: "Danh sách vật phẩm chớp",
    help: "Các vật thể xuất hiện chớp nhoáng rồi ẩn đi.",
  },
  value: {
    label: "Giá trị số",
    help: "Giá trị số lượng hoặc số đếm.",
  },
  flash_ms: {
    label: "Thời gian chớp (mili-giây)",
    help: "Thời lượng vật thể hiển thị trước khi ẩn (tối thiểu 800ms).",
  },
  paths: {
    label: "Danh sách lối đi",
    help: "Các đường đi trong mê cung.",
  },
  correct_path_id: {
    label: "Đường đi đúng",
    help: "Mã lối đi dẫn đến đích.",
  },
  distractor_paths: {
    label: "Số đường cụt / đường nhiễu",
    help: "Số lượng ngã rẽ cụt.",
  },
  branching: {
    label: "Độ phân nhánh",
    help: "Số ngã rẽ trong mê cung.",
  },
  dead_ends: {
    label: "Số đường cụt",
    help: "Số lượng ngõ cụt bé cần tránh.",
  },
  goal: {
    label: "Mục tiêu bài toán cân",
    help: "Cân bằng hai đĩa hoặc chọn bên nặng hơn/nhẹ hơn.",
  },
  left_pan: {
    label: "Vật phẩm trên đĩa trái",
    help: "Danh sách vật trên đĩa cân bên trái.",
  },
  right_pan: {
    label: "Vật phẩm trên đĩa phải",
    help: "Danh sách vật trên đĩa cân bên phải.",
  },
  tray: {
    label: "Khay chứa vật phẩm",
    help: "Các quả cân hoặc vật phẩm có sẵn trên bàn để bé đặt lên đĩa.",
  },
  target_side: {
    label: "Bên mục tiêu",
    help: "Đĩa cân mục tiêu (trái hoặc phải).",
  },
  weight: {
    label: "Trọng lượng vật phẩm",
    help: "Khối lượng tương đối của vật phẩm (số nguyên dương).",
  },
  max_weight: {
    label: "Trọng lượng tối đa",
    help: "Giới hạn tải trọng tối đa của một đĩa cân.",
  },
  item_count: {
    label: "Số lượng vật phẩm",
    help: "Tổng số vật phẩm có trong màn chơi.",
  },
  tray_count: {
    label: "Số vật phẩm trong khay",
    help: "Số lượng vật phẩm chờ đặt lên đĩa cân.",
  },
  weight_span: {
    label: "Biên độ chênh lệch trọng lượng",
    help: "Khoảng cách trọng lượng tối đa giữa hai đĩa.",
  },
  cells: {
    label: "Danh sách các ô lưới",
    help: "Toạ độ và trạng thái các ô trong lưới Sudoku.",
  },
  row: {
    label: "Chỉ số hàng",
    help: "Vị trí hàng bắt đầu từ 0.",
  },
  col: {
    label: "Chỉ số cột",
    help: "Vị trí cột bắt đầu từ 0.",
  },
  regions: {
    label: "Chế độ kiểm tra vùng",
    help: "Ràng buộc chỉ hàng/cột hay gồm cả vùng 2×2.",
  },
  blank_count: {
    label: "Số ô trống cần điền",
    help: "Số ô bé cần suy luận điền vào lưới.",
  },
  mode: {
    label: "Chế độ chơi đồng hồ",
    help: "Đọc giờ, xoay kim giờ hoặc ghép nối thẻ hoạt động.",
  },
  target_time: {
    label: "Thời gian mục tiêu",
    help: "Mốc giờ:phút bé cần nhận diện hoặc quay tới.",
  },
  hour: {
    label: "Giờ",
    help: "Số giờ từ 1 đến 12.",
  },
  minute: {
    label: "Phút",
    help: "Số phút (0 hoặc 30).",
  },
  initial_time: {
    label: "Thời gian ban đầu",
    help: "Vị trí kim đồng hồ khi bắt đầu màn chơi.",
  },
  time_of_day: {
    label: "Buổi trong ngày của cảnh",
    help: "Chỉ dùng ở chế độ xoay kim: sáng, trưa, chiều hoặc tối để vẽ bầu trời cho cảnh. Để trống thì giữ nền cũ. Không dùng ở chế độ đọc giờ và ghép thẻ vì bầu trời sẽ gợi trước đáp án.",
  },
  activity_cards: {
    label: "Danh sách thẻ hoạt động",
    help: "Các thẻ mô tả sinh hoạt gắn với giờ trong ngày.",
  },
  card_id: {
    label: "Mã thẻ hoạt động",
    help: "Mã định danh thẻ sinh hoạt.",
  },
  minute_step: {
    label: "Bước nhảy kim phút",
    help: "Bước nhảy tối thiểu khi quay kim (30 hoặc 60 phút).",
  },
  model: {
    label: "Mô hình khối 3D",
    help: "Danh sách toạ độ các khối lập phương trong không gian 3D.",
  },
  x: {
    label: "Toạ độ X",
    help: "Vị trí trục X.",
  },
  y: {
    label: "Toạ độ Y",
    help: "Vị trí trục Y.",
  },
  z: {
    label: "Toạ độ Z (độ cao)",
    help: "Vị trí tầng / chiều cao của khối lập phương.",
  },
  colorToken: {
    label: "Màu sắc khối",
    help: "Token màu thương hiệu của khối lập phương.",
  },
  hidden_cube_count: {
    label: "Số khối bị che khuất",
    help: "Số lượng khối lập phương nằm sau các khối khác.",
  },
  allow_rotate: {
    label: "Cho phép xoay mô hình 3D",
    help: "Bé có thể ấn nút xoay để nhìn từ các góc khác nhau.",
  },

  // Difficulty parameters
  distractor_count: {
    label: "Số vật gây nhiễu",
    help: "Số lượng vật phẩm không đúng đưa vào để tăng độ khó (0 là dễ nhất).",
  },
  target_count: {
    label: "Số lượng mục tiêu",
    help: "Số lượng đáp án đúng bé cần tìm.",
  },
  hint_after_ms: {
    label: "Thời gian gợi ý (mili-giây)",
    help: "Thời gian chờ trước khi kích hoạt gợi ý tự động.",
  },
  allow_retry: {
    label: "Cho phép thử lại",
    help: "Bé được chọn lại khi trả lời chưa đúng mà không bị phạt.",
  },
  allow_replay: {
    label: "Cho phép xem lại",
    help: "Bé có thể bấm nút xem lại chớp ảnh.",
  },
  shuffle_items: {
    label: "Xáo trộn vị trí vật phẩm",
    help: "Tự động đảo thứ tự hiển thị mỗi lượt chơi.",
  },
  shuffle_sides: {
    label: "Xáo trộn hai cột",
    help: "Đảo ngẫu nhiên vị trí các thẻ ở hai bên.",
  },
  shuffle_initial: {
    label: "Xáo trộn vị trí ban đầu",
    help: "Đảo lộn thứ tự ban đầu để bé sắp xếp lại.",
  },

  attributes: {
    label: "Thuộc tính của đối tượng",
    help: "Cặp tên thuộc tính và giá trị (vd: màu = đỏ) để manh mối suy luận so khớp.",
  },
  reference_scales: {
    label: "Cân mẫu",
    help: "Một hoặc hai cân tham chiếu cho bé đối chiếu khối lượng (tối đa 2).",
  },
  scale_id: {
    label: "Mã cân mẫu",
    help: "Mã định danh duy nhất của cân mẫu trong màn chơi.",
  },
  strip_item_ids: {
    label: "Vật lời đọc gọi tên (dải icon khi tắt tiếng)",
    help: "Các mã vật phẩm mà lời đọc nhắc tới; hiện thành dải icon khi bé tắt tiếng. Mỗi mã phải có trong danh sách phương án.",
  },
  occluded_by: {
    label: "Bị che bởi vật",
    help: "Mã vật che khuất vật thể này; bé phải chạm mở vật che trước khi tìm thấy.",
  },
  // Legacy v1 templates (GT-018..024)
  audio_prompt: {
    label: "Lời nhắc âm thanh",
    help: "Cấu hình âm thanh lời nhắc hoặc chỉ dẫn nghe cho bé.",
  },
  response_mode: {
    label: "Chế độ phản hồi",
    help: "Chế độ phản hồi: chọn một (select) hoặc sắp xếp chuỗi (sequence).",
  },
  target_sequence: {
    label: "Chuỗi mục tiêu đúng",
    help: "Thứ tự danh sách mã vật phẩm đúng theo yêu cầu.",
  },
  auto_play_audio: {
    label: "Tự động phát âm thanh",
    help: "Tự động phát câu hỏi/chỉ dẫn khi bắt đầu lượt chơi.",
  },
  speak_along: {
    label: "Mời bé nói theo",
    help: '"tap": mời bé nói theo — nút "Bé nói theo" có icon micro, máy không thu âm. "off" (mặc định): bước tập nói chỉ đọc từ khoá, hiện nút Tiếp tục thường.',
  },
  target_slots: {
    label: "Danh sách ô đích",
    help: "Các ô đích cần hoàn thiện hoặc ghép vào.",
  },
  target_rotation: {
    label: "Góc quay mục tiêu",
    help: "Góc quay mong đợi của ô đích (0, 90, 180, 270 độ).",
  },
  target_flip: {
    label: "Trục lật mục tiêu",
    help: "Trạng thái lật đối xứng mong đợi của ô đích.",
  },
  pieces: {
    label: "Danh sách mảnh ghép",
    help: "Các mảnh ghép bé cần xoay, lật hoặc lắp ghép.",
  },
  piece_id: {
    label: "Mã mảnh ghép",
    help: "Mã định danh duy nhất của mảnh ghép.",
  },
  initial_rotation: {
    label: "Góc quay ban đầu",
    help: "Góc xoay khởi tạo của mảnh ghép (0, 90, 180, 270 độ).",
  },
  initial_flip: {
    label: "Trạng thái lật ban đầu",
    help: "Trạng thái lật ban đầu của mảnh ghép.",
  },
  target_slot_id: {
    label: "Mã ô đích tương ứng",
    help: "Mã định danh của ô đích mà mảnh ghép cần đặt vào.",
  },
  allow_flip: {
    label: "Cho phép lật hình",
    help: "Bật nút lật đối xứng mảnh ghép.",
  },
  rotation_step: {
    label: "Bước xoay (độ)",
    help: "Góc xoay mỗi lần bấm nút (mặc định 90 độ).",
  },
  pair_key: {
    label: "Khóa liên kết cặp",
    help: "Khóa định danh chung của hai thẻ cùng cặp.",
  },
  card_a: {
    label: "Thẻ thứ nhất trong cặp",
    help: "Thông tin thẻ A.",
  },
  card_b: {
    label: "Thẻ thứ hai trong cặp",
    help: "Thông tin thẻ B.",
  },
  flip_back_delay_ms: {
    label: "Thời gian chờ úp lại (ms)",
    help: "Thời gian thẻ mở trước khi tự động úp lại nếu ghép sai.",
  },
  peek_all_initial_ms: {
    label: "Thời gian xem trước ban đầu (ms)",
    help: "Thời gian lật mở toàn bộ thẻ lúc đầu cho bé ghi nhớ.",
  },
  axis: {
    label: "Trục đối xứng",
    help: "Trục đối xứng đứng (vertical) hoặc ngang (horizontal).",
  },
  reference_pattern: {
    label: "Mẫu tham chiếu",
    help: "Mẫu hình nửa bên trái làm chuẩn đối xứng.",
  },
  expected_asset_ref: {
    label: "Tài nguyên mong đợi",
    help: "Mã tham chiếu của tài nguyên khớp đối xứng.",
  },
  asset_ref: {
    label: "Mã tham chiếu tài nguyên",
    help: "Mã định danh tham chiếu của hình ảnh hoặc emoji.",
  },
  show_axis_guide: {
    label: "Hiện đường trục đối xứng",
    help: "Hiển thị nét đứt trục đối xứng làm mốc định hướng.",
  },
  target_description: {
    label: "Mô tả mục tiêu cần tìm",
    help: "Mô tả ngắn về vật thể bé cần tìm trong tranh.",
  },
  scene_objects: {
    label: "Danh sách vật thể trong cảnh",
    help: "Các đối tượng nằm trong khung cảnh.",
  },
  is_hidden: {
    label: "Ẩn sau vật che khuất",
    help: "Vật thể bị che khuất và cần chạm mở trước khi tìm.",
  },
  show_target_counter: {
    label: "Hiện bộ đếm mục tiêu",
    help: "Hiển thị số lượng mục tiêu đã tìm được / tổng số.",
  },
  target_model: {
    label: "Mô hình mẫu hoàn chỉnh",
    help: "Hình ảnh hoặc tên của vật thể cần lắp ráp thành.",
  },
};
