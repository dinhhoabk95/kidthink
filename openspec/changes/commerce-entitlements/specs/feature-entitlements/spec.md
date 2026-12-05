## ADDED Requirements

### Requirement: Khóa tính năng nâng cao
Hệ thống SHALL định nghĩa các khóa entitlement: `motion_play`, `voice_reading`, `family_multiplayer`, `progress_report`, `program_access`, `classroom_tools`, `create_custom_activity`.

#### Scenario: Khóa đã đăng ký
- **WHEN** gate cấp quyền kiểm một khóa
- **THEN** khóa có trong registry `entitlement_keys` hoặc cổng báo lỗi

### Requirement: Gate theo khóa, không theo tên gói
Code SHALL gate tính năng bằng `hasEntitlement(userId, key)` và SHALL NOT gate theo tên gói hay vai trò.

#### Scenario: Tính năng camera vận động
- **WHEN** người dùng mở hoạt động camera
- **THEN** hệ thống kiểm `motion_play`; nếu thiếu, hoạt động chạy ở chế độ `offscreen`

### Requirement: Nền tảng mở ở tầng cơ bản
Tầng `core` SHALL mở mọi zone, mọi studio chạm/vẽ/nhạc và một tập hoạt động mẫu mỗi zone mà không cần entitlement trả phí.

#### Scenario: Tài khoản chưa trả phí
- **WHEN** tài khoản chưa có gói trả phí
- **THEN** bé vẫn vào mọi zone và dùng studio cơ bản

### Requirement: Tính năng nâng cao giữ giá trị tối thiểu cho tầng cơ bản
Khi thiếu entitlement, hệ thống SHALL cung cấp phương án thay thế dùng được (ví dụ `offscreen` cho camera) thay vì khóa cứng bé.

#### Scenario: Thiếu `voice_reading`
- **WHEN** tài khoản chưa có `voice_reading`
- **THEN** hoạt động luyện đọc hiển thị chế độ người lớn đọc cùng bé thay vì bị chặn

### Requirement: Không phân role bằng entitlement
Hệ thống SHALL NOT dùng entitlement để tạo role cứng; mọi bề mặt hiện theo khóa tính năng cụ thể.

#### Scenario: Khóa giáo viên
- **WHEN** tài khoản có `classroom_tools`
- **THEN** `teacher-hub` hiện; tài khoản không có thêm cột `role` hay `persona`
