## ADDED Requirements

### Requirement: Gói giáo viên là add-on
Gói `educator` SHALL là package add-on mở `classroom_tools` và `create_custom_activity` và nâng quota `child_profiles`, mà không tạo role.

#### Scenario: Kích hoạt gói giáo viên
- **WHEN** tài khoản mua gói `educator`
- **THEN** quota hồ sơ bé tăng, `teacher-hub` hiện, và tài khoản vẫn cùng loại với phụ huynh

### Requirement: Quản lý nhóm trong giới hạn quota
Giáo viên SHALL quản lý nhiều hồ sơ bé trong giới hạn quota đã kích hoạt và SHALL không vượt quota.

#### Scenario: Vượt quota
- **WHEN** giáo viên thêm hồ sơ bé khi đã đủ quota
- **THEN** hệ thống từ chối và gợi ý nâng gói

### Requirement: Màn hình lớn cho cả nhóm
`classroom_tools` SHALL cho chơi nhóm trên một màn hình lớn theo `co-play` ở chế độ `group`.

#### Scenario: Chiếu cho cả lớp
- **WHEN** giáo viên bật chế độ nhóm
- **THEN** hoạt động chạy trên màn hình lớn với nhiều người chơi và chế độ lượt hoặc hợp tác

### Requirement: Báo cáo mô tả cho phụ huynh
Giáo viên SHALL có thể tạo báo cáo mô tả mốc quan sát cho từng bé, theo `milestone-observation`, không điểm số.

#### Scenario: Gửi báo cáo
- **WHEN** giáo viên tạo báo cáo tuần cho một bé
- **THEN** báo cáo gồm kỹ năng đã thấy và gợi ý hoạt động, không xếp hạng

### Requirement: Dữ liệu trẻ do giáo viên quản lý
Dữ liệu hồ sơ bé do giáo viên quản lý SHALL tuân theo `child-safety-privacy` và quy định dữ liệu trẻ em; tính năng nhập danh sách lớp hàng loạt SHALL chỉ được bật sau khi có spec pháp lý riêng.

#### Scenario: Nhập danh sách lớp
- **WHEN** giáo viên muốn nhập hàng loạt danh sách bé
- **THEN** tính năng chưa khả dụng cho tới khi spec pháp lý được duyệt
