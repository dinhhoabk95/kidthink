## ADDED Requirements

### Requirement: Sự kiện input ngữ nghĩa
Hệ thống SHALL biểu diễn input bằng các verb `tap`, `drag`, `draw`, `say`, `sing`, `pose`, `gesture`, `step`, mỗi sự kiện kèm `playerId`, `source` (`touch`, `voice`, `camera`, `sound`), `confidence` từ 0 đến 1 và mốc thời gian.

#### Scenario: Chạm
- **WHEN** trẻ chạm vào một đối tượng
- **THEN** hệ thống phát sự kiện `tap` có `source` là `touch` và `confidence` bằng 1

### Requirement: Activity chỉ biết verb, không biết nguồn
Activity SHALL xử lý sự kiện theo verb và SHALL NOT phụ thuộc vào thiết bị nguồn.

#### Scenario: Cùng một verb từ hai nguồn
- **WHEN** verb `pose` đến từ camera, hoặc xác nhận thủ công của phụ huynh trong chế độ offscreen
- **THEN** activity xử lý giống nhau

### Requirement: Cưỡng chế verb khai báo
Engine SHALL từ chối sự kiện có verb không nằm trong danh sách verb mà activity khai báo.

#### Scenario: Verb không khai báo
- **WHEN** activity chỉ khai `tap` và nhận sự kiện `drag`
- **THEN** engine bỏ qua sự kiện và ghi nhận một lần từ chối trong telemetry chẩn đoán

### Requirement: Dung sai theo hồ sơ tuổi
Dung sai chạm và kéo SHALL lấy từ hồ sơ tuổi áp dụng cho người chơi, không phải hằng số cố định trong mã.

#### Scenario: Dung sai toddler
- **WHEN** người chơi dùng hồ sơ `toddler`
- **THEN** dung sai chạm bằng giá trị của hồ sơ `toddler`, lớn hơn dung sai của `young-preschool`

### Requirement: Nhiều con trỏ đồng thời
Hệ thống SHALL theo dõi nhiều con trỏ cùng lúc, mỗi con trỏ gắn một người chơi, và SHALL NOT bỏ qua con trỏ thứ hai.

#### Scenario: Hai trẻ chạm cùng lúc
- **WHEN** hai ngón tay chạm vào hai vùng của hai người chơi khác nhau
- **THEN** hai sự kiện `tap` được phát với `playerId` khác nhau

### Requirement: Ngưỡng tin cậy
Sự kiện có `confidence` dưới ngưỡng của activity SHALL không được dùng làm hành động; hệ thống SHALL gợi ý chuyển sang kênh thay thế khi sự kiện bị loại nhiều lần liên tiếp.

#### Scenario: Nhận dạng cử chỉ kém
- **WHEN** nhiều cử chỉ liên tiếp có `confidence` dưới ngưỡng
- **THEN** hệ thống đề nghị chuyển sang chế độ `touch` hoặc `offscreen` mà không báo lỗi cho trẻ
