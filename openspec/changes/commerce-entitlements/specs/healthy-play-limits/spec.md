## ADDED Requirements

### Requirement: Giới hạn do phụ huynh đặt
Phụ huynh SHALL đặt giới hạn thời lượng chơi hằng ngày cho từng bé, độc lập với gói thanh toán, trong khoảng cho phép của sản phẩm.

#### Scenario: Đặt giới hạn
- **WHEN** phụ huynh đặt giới hạn 30 phút mỗi ngày cho một bé
- **THEN** hệ thống áp dụng giới hạn đó cho bé ở mọi thiết bị của tài khoản

### Requirement: Nhắc nhẹ, không cưỡng chế giữa hoạt động
Hệ thống SHALL nhắc nhẹ khi gần giới hạn và SHALL cho kết thúc hoạt động hiện tại; khi hết giới hạn SHALL chuyển bé sang màn hình nghỉ có gợi ý hoạt động ngoài màn hình.

#### Scenario: Hết giới hạn
- **WHEN** thời lượng trong ngày chạm giới hạn
- **THEN** hoạt động kết thúc êm, hiện màn nghỉ với thẻ `offscreen` gợi ý

### Requirement: Nhắc nghỉ mắt và vận động
Hệ thống SHALL nhắc nghỉ mắt và vận động theo chu kỳ theo hồ sơ tuổi, có thể tắt bởi phụ huynh.

#### Scenario: Nhắc nghỉ
- **WHEN** bé chơi liên tục quá chu kỳ của hồ sơ tuổi
- **THEN** hệ thống đề xuất một hoạt động vận động ngắn

### Requirement: Mặc định theo khuyến nghị công bố
Giá trị mặc định SHALL tham chiếu khuyến nghị công bố (WHO/AAP: trẻ 2-5 tuổi tối đa khoảng một giờ màn hình mỗi ngày, nên chơi cùng người lớn) và SHALL ghi rõ đây là khuyến nghị, phụ huynh quyết định.

#### Scenario: Mặc định cho bé 3 tuổi
- **WHEN** tạo hồ sơ bé 3 tuổi
- **THEN** giới hạn mặc định không vượt khuyến nghị công bố và phụ huynh chỉnh được

### Requirement: Quota gói không thay thế giới hạn sức khỏe
Quota phút chơi theo gói SHALL NOT được dùng để khuyến khích chơi nhiều hơn giới hạn phụ huynh đặt.

#### Scenario: Gói cao hơn giới hạn
- **WHEN** gói cho phép nhiều phút hơn giới hạn phụ huynh đặt
- **THEN** giới hạn của phụ huynh được áp dụng
