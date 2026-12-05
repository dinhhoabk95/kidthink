## ADDED Requirements

### Requirement: Phiên có danh sách người chơi
Một phiên SHALL có từ một đến bốn người chơi, mỗi người chơi là hồ sơ bé, phụ huynh hoặc khách.

#### Scenario: Bé và phụ huynh cùng chơi
- **WHEN** phụ huynh khởi động phiên với một bé và một phụ huynh
- **THEN** phiên có hai người chơi với `playerId` khác nhau

### Requirement: Ba chế độ chơi chung
Activity SHALL khai báo chế độ hỗ trợ trong `turn`, `co-op`, `versus`; phiên SHALL chỉ cho chọn chế độ activity hỗ trợ.

#### Scenario: Chế độ không hỗ trợ
- **WHEN** activity chỉ hỗ trợ `turn` và phụ huynh chọn `versus`
- **THEN** hệ thống không cho chọn và đề xuất chế độ hỗ trợ

### Requirement: Lượt chơi rõ ràng
Ở chế độ `turn`, hệ thống SHALL chỉ nhận input của người đang đến lượt và SHALL báo lượt bằng hình và giọng.

#### Scenario: Chạm ngoài lượt
- **WHEN** người chơi không đến lượt chạm vào màn hình
- **THEN** input bị bỏ qua nhẹ nhàng, không báo lỗi và không phạt

### Requirement: Vùng chơi theo người chơi
Layout SHALL tạo vùng riêng cho từng người chơi khi chế độ yêu cầu và SHALL giữ vùng chạm tối thiểu lớn nhất trong các hồ sơ tuổi của phiên (tức sàn chạm của hồ sơ nhỏ tuổi nhất) cho mọi người chơi.

#### Scenario: Hai người chơi trên máy tính bảng
- **WHEN** phiên có hai người chơi ở chế độ `versus`
- **THEN** mỗi người có một vùng riêng và mọi vùng chạm đạt tối thiểu của hồ sơ tuổi nhỏ nhất

### Requirement: Không phân hạng bé
Kết quả phiên nhiều người chơi SHALL được trình bày dạng cùng thành công hoặc cùng ăn mừng, và SHALL NOT xếp hạng thắng thua giữa các bé.

#### Scenario: Kết thúc phiên thi đua
- **WHEN** phiên `versus` kết thúc
- **THEN** màn hình kết thúc ăn mừng mọi người chơi và không hiển thị thứ hạng hay điểm so sánh

### Requirement: Ghi nhận theo hồ sơ
Telemetry của người chơi là hồ sơ bé SHALL gắn với hồ sơ đó; người chơi khách SHALL NOT tạo dữ liệu lâu dài.

#### Scenario: Khách
- **WHEN** một bạn đến chơi được thêm làm khách
- **THEN** phiên không lưu tiến bộ lâu dài cho khách
