## ADDED Requirements

### Requirement: Gói mở rộng độc lập với tầng
Gói mở rộng (`pack`) SHALL là package add-on mua riêng, mở khóa một tập nội dung theo chủ đề/mùa/nghề, và SHALL độc lập với tầng đang dùng (theo `BR-ENT-08`).

#### Scenario: Mua gói khi ở tầng cơ bản
- **WHEN** tài khoản tầng cơ bản mua gói "Mùa Tết"
- **THEN** nội dung gói mở, các tính năng nâng cao không đổi

### Requirement: Gói khai báo nội dung và khóa
Mỗi gói SHALL khai báo tập lesson thuộc gói và khóa entitlement nó mở.

#### Scenario: Gói mới
- **WHEN** thêm gói mới vào catalog
- **THEN** cổng nội dung kiểm mọi lesson thuộc gói tồn tại và gắn đúng khóa

### Requirement: Chỉ công khai khi nội dung đã sẵn sàng
Gói SHALL chỉ hiện trên catalog khi spec và nội dung của gói đạt trạng thái sẵn sàng (theo `BR-PKG` về add-on `is_public`).

#### Scenario: Gói chưa sẵn sàng
- **WHEN** gói còn thiếu lesson
- **THEN** gói không công khai và không bán được

### Requirement: Xem trước nội dung
Hệ thống SHALL cho phụ huynh xem trước nội dung gói và một hoạt động dùng thử, không cần mua.

#### Scenario: Dùng thử
- **WHEN** phụ huynh mở trang gói
- **THEN** có mô tả, ảnh/âm thanh mẫu và ít nhất một hoạt động dùng thử
