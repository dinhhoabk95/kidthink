## ADDED Requirements

### Requirement: Trục chéo learning-approaches
Hệ thống SHALL có tập tag `learning-approaches` gồm: `curiosity`, `persistence`, `creativity`, `initiative`, `collaboration`, `playfulness`.
Mỗi skill và mỗi lesson SHALL gắn từ một đến ba tag; tag không phải domain và không thay thế phân loại domain.

#### Scenario: Gắn nhiều tag
- **WHEN** lesson vẽ tự do khai `creativity` và `initiative`
- **THEN** cả hai tag được lưu và dùng được trong bộ lọc và báo cáo

#### Scenario: Tag ngoài danh sách
- **WHEN** một lesson khai tag `speed`
- **THEN** cổng nội dung báo lỗi tag không hợp lệ

### Requirement: Dùng tag để gợi ý và báo cáo
Hệ thống SHALL dùng tag để đa dạng hóa gợi ý (không đề xuất liên tiếp quá ba hoạt động cùng tag chủ đạo) và để phụ huynh xem bé thường chơi theo hướng nào.

#### Scenario: Đa dạng gợi ý
- **WHEN** bé vừa hoàn thành ba hoạt động cùng tag chủ đạo `persistence`
- **THEN** gợi ý kế tiếp ưu tiên hoạt động có tag chủ đạo khác
