## ADDED Requirements

### Requirement: Kernel chạy headless
Kernel SHALL chạy không cần DOM, Canvas hay Web Audio, kể cả trong web worker hoặc môi trường kiểm thử Node.

#### Scenario: Chạy phiên trong Node
- **WHEN** test tạo một phiên, đẩy các sự kiện input và gọi bước khung hình
- **THEN** phiên chạy hết vòng đời mà không cần đối tượng trình duyệt

### Requirement: Đồng hồ và vòng đời được inject
Kernel SHALL nhận đồng hồ và nguồn vòng đời trang (hiện/ẩn, online/offline) từ bên ngoài và SHALL NOT gọi trực tiếp đồng hồ hệ thống.

#### Scenario: Phát lại tất định
- **WHEN** hai lần chạy cùng hạt giống, cùng chuỗi input và cùng đồng hồ giả
- **THEN** chuỗi telemetry của hai lần chạy giống hệt nhau

### Requirement: RNG tất định theo luồng có tên
Kernel SHALL sinh ngẫu nhiên từ RNG tất định có luồng đặt tên tùy ý, hỗ trợ chụp và khôi phục trạng thái, và SHALL NOT dùng nguồn ngẫu nhiên không tất định trong logic chơi.

#### Scenario: Khôi phục trạng thái RNG
- **WHEN** chụp trạng thái luồng, sinh năm giá trị, khôi phục, rồi sinh lại năm giá trị
- **THEN** hai dãy giá trị bằng nhau

### Requirement: Pipeline hành động ba bước
Mọi input SHALL đi qua `toAction`, `validate`, `commit`; sau khi phiên đã thắng, input mới SHALL bị bỏ qua.

#### Scenario: Input sau khi thắng
- **WHEN** phiên đã ở trạng thái hoàn thành và nhận thêm một input
- **THEN** input bị bỏ qua và không phát telemetry hành động mới

### Requirement: Hợp đồng nội dung được dùng sau khi parse
Kernel SHALL dùng nội dung đã qua kiểm tra hợp đồng (bao gồm giá trị mặc định) và SHALL NOT dùng bản chưa parse.

#### Scenario: Giá trị mặc định
- **WHEN** nội dung level thiếu trường có giá trị mặc định trong hợp đồng
- **THEN** phiên nhận giá trị mặc định đó

### Requirement: Telemetry có định danh phiên và người chơi
Mỗi sự kiện telemetry SHALL gồm mã phiên, số thứ tự tăng dần, mốc thời gian từ đồng hồ inject và `playerId`.

#### Scenario: Thứ tự sự kiện
- **WHEN** phiên phát nhiều sự kiện
- **THEN** số thứ tự tăng liên tục và không trùng

### Requirement: Giữ hành vi cũ khi tách kernel
Việc tách kernel SHALL giữ nguyên hành vi của các template legacy cho đến khi từng template được thay.

#### Scenario: So sánh test
- **WHEN** chụp danh sách `trạng-thái | tên-test` của workspace trước và sau khi tách
- **THEN** hai danh sách trùng khít
