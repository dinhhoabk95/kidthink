## ADDED Requirements

### Requirement: Chín primitive
Hệ thống SHALL cung cấp chín primitive: `place`, `select`, `grid-rule`, `sequence`, `timing`, `dial`, `pair`, `stroke`, `intro`, mỗi primitive có tập biến thể có tên và tham số kiểm tra bằng hợp đồng.

#### Scenario: Biến thể không hợp lệ
- **WHEN** một activity khai biến thể không thuộc primitive
- **THEN** cổng nội dung báo lỗi

### Requirement: Biến thể của từng primitive
Mỗi primitive SHALL hỗ trợ tối thiểu các biến thể sau: `place` (đích đơn, nhiều nhóm, ô vị trí, có giá trị, loại bớt); `select` (đơn, đa, đa kèm xác nhận, cảnh nhiều vật); `grid-rule` (điền lưới, hoa văn, đối xứng, xây khối); `sequence` (thứ tự, mê cung, lệnh, nhịp, đếm tích lũy); `timing` (chớp nhớ, go/no-go, đổi luật); `dial` (cân, kim đồng hồ, xoay, đổ nước); `pair` (ghép cặp, lật thẻ); `stroke` (theo nét, mê cung bằng nét); `intro` (sổ truyện, giới thiệu khái niệm).

#### Scenario: Primitive có đủ biến thể
- **WHEN** cổng primitive kiểm danh mục
- **THEN** mỗi primitive liệt kê đủ biến thể bắt buộc

### Requirement: Nạp lười từng primitive
Mỗi primitive SHALL được nạp theo yêu cầu và SHALL NOT bị import tĩnh từ điểm vào của client.

#### Scenario: Điểm vào nhẹ
- **WHEN** cổng kích thước kiểm điểm vào client
- **THEN** không có primitive nào bị gộp vào gói điểm vào và kích thước không vượt ngưỡng đã đo

### Requirement: Tương thích template legacy
Template legacy SHALL tiếp tục chạy qua adapter cho đến khi primitive thay thế đạt cùng hành vi; template chỉ bị gỡ sau khi có test tương đương trên primitive mới.

#### Scenario: Gỡ template
- **WHEN** một template legacy được đề xuất gỡ
- **THEN** tồn tại test tương đương trên primitive mới và đã xanh trước khi gỡ

### Requirement: Hạ tuổi theo biến thể
Mỗi biến thể SHALL khai tuổi đề xuất thấp nhất khả thi và số lựa chọn tối đa theo hồ sơ tuổi, để hoạt động dùng được với `toddler` khi phù hợp.

#### Scenario: Biến thể cho toddler
- **WHEN** biến thể `select` đơn khai hỗ trợ `toddler`
- **THEN** số lựa chọn tối đa mỗi màn không vượt ba
