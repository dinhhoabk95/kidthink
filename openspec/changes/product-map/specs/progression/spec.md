## ADDED Requirements

### Requirement: Chơi tự do là mặc định
Bé SHALL chọn bất kỳ zone, studio hay hoạt động nào mở cho tài khoản mà không cần theo lộ trình.

#### Scenario: Chọn tự do
- **WHEN** bé chọn hoạt động không thuộc lộ trình đang kích hoạt
- **THEN** hoạt động mở bình thường

### Requirement: Bộ ba mỗi ngày
Hệ thống SHALL đề xuất mỗi ngày ba hoạt động gồm một động, một tĩnh, một sáng tạo, theo hồ sơ tuổi và tag `learning-approaches`, và SHALL không bắt buộc bé làm.

#### Scenario: Bé bỏ qua bộ ba
- **WHEN** bé chơi hoạt động khác bộ ba gợi ý
- **THEN** không có cảnh báo hay phạt

### Requirement: Lộ trình có chương trình
Hệ thống SHALL có `program` là chuỗi lesson theo tuần/chủ đề có mục tiêu, và SHALL chỉ kích hoạt khi tài khoản có entitlement tương ứng. Lộ trình SHALL cho phép bỏ qua, quay lại và chơi ngoài lộ trình.

#### Scenario: Lộ trình chưa kích hoạt
- **WHEN** tài khoản chưa có entitlement lộ trình
- **THEN** mục lộ trình hiển thị bản xem trước cho phụ huynh và không ảnh hưởng chơi tự do

### Requirement: Phần thưởng sưu tập không tiền tệ
Hoàn thành hoạt động SHALL có thể cấp sticker hoặc phụ kiện mascot; hệ thống SHALL NOT có tiền tệ ảo, cửa hàng hay cơ chế khóa vì thiếu điểm.

#### Scenario: Nhận sticker
- **WHEN** bé hoàn thành một hoạt động
- **THEN** bé nhận một sticker theo chủ đề và không có số dư hay giá nào hiển thị

### Requirement: Tủ kỷ niệm
Sản phẩm của bé SHALL được lưu vào tủ kỷ niệm trên thiết bị để xem lại, theo `child-safety-privacy`.

#### Scenario: Xem lại tranh
- **WHEN** bé hoặc phụ huynh mở tủ kỷ niệm
- **THEN** các tranh và bản thu lưu trên thiết bị hiển thị theo thời gian

### Requirement: Mốc quan sát trong báo cáo
Tiến trình SHALL hiển thị cho phụ huynh bằng mốc quan sát mô tả theo `milestone-observation`, không bằng điểm.

#### Scenario: Báo cáo tuần
- **WHEN** phụ huynh mở báo cáo tuần
- **THEN** thấy các zone bé đã chơi, kỹ năng đã thấy, gợi ý hoạt động, không có điểm số
