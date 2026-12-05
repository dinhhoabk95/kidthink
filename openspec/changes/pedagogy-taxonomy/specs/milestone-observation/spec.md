## ADDED Requirements

### Requirement: Mốc quan sát ba trạng thái
Hệ thống SHALL cho người lớn đánh dấu mốc quan sát của bé với ba trạng thái mô tả: `emerging`, `developing`, `consistent`. Hệ thống SHALL NOT dùng thang điểm số.

#### Scenario: Đánh dấu mốc
- **WHEN** phụ huynh đánh dấu mốc "bé nhảy bằng hai chân" là `emerging`
- **THEN** mốc được lưu cùng ngày quan sát và hiển thị bằng nhãn mô tả

### Requirement: Mốc gắn với skill và hồ sơ tuổi
Mỗi mốc SHALL gắn với một skill và một hồ sơ tuổi tham chiếu, và SHALL NOT khẳng định chẩn đoán hay chậm phát triển.

#### Scenario: Mốc ngoài hồ sơ tuổi
- **WHEN** bé 3 tuổi đã `consistent` ở mốc của `middle-preschool`
- **THEN** hệ thống ghi nhận và gợi ý hoạt động nâng cao, không gắn nhãn "vượt chuẩn"

### Requirement: Gợi ý hoạt động theo mốc
Hệ thống SHALL gợi ý hoạt động tiếp theo dựa trên mốc ở trạng thái `emerging` hoặc `developing`.

#### Scenario: Gợi ý theo mốc
- **WHEN** mốc thăng bằng một chân ở trạng thái `emerging`
- **THEN** danh sách gợi ý có ít nhất một lesson `offscreen` hoặc `activity` thuộc `physical.gross-motor.balance`

### Requirement: Riêng tư của dữ liệu quan sát
Dữ liệu mốc quan sát SHALL thuộc về hồ sơ bé, chỉ tài khoản sở hữu hồ sơ xem được, và SHALL được xóa khi hồ sơ bé bị xóa theo quy trình tuân thủ dữ liệu trẻ em.

#### Scenario: Xóa hồ sơ bé
- **WHEN** hồ sơ bé bị xóa
- **THEN** mọi mốc quan sát của bé bị xóa theo lịch purge hiện hành
