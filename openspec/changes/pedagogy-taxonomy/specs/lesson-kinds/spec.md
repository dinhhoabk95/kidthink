## ADDED Requirements

### Requirement: Ba kiểu lesson
Mỗi lesson SHALL thuộc đúng một kiểu: `activity`, `studio` hoặc `offscreen`.

#### Scenario: Kiểu không hợp lệ
- **WHEN** một lesson khai kiểu `quiz`
- **THEN** cổng nội dung báo lỗi kiểu không hợp lệ

### Requirement: Khai báo bắt buộc của lesson
Mỗi lesson SHALL khai: khóa skill (một hoặc nhiều), tuổi đề xuất (`min`, `max`), kênh hỗ trợ (`touch`, `draw`, `voice`, `camera`, `sound`), số người chơi (`min`, `max`), thời lượng gợi ý, và khóa entitlement cần có (hoặc trống nếu miễn phí).

#### Scenario: Thiếu khai báo
- **WHEN** một lesson không khai số người chơi
- **THEN** cổng nội dung báo lỗi trường bắt buộc

### Requirement: Studio không có điều kiện thắng
Lesson `studio` SHALL NOT có điều kiện thắng, điểm số hay đích cố định; chỉ phát sự kiện sử dụng cho báo cáo quan sát.

#### Scenario: Studio ghi sự kiện
- **WHEN** trẻ vẽ trong studio
- **THEN** hệ thống ghi sự kiện sử dụng ẩn danh theo hồ sơ bé và không tạo điểm hay kết quả đúng sai

### Requirement: Offscreen không cần camera
Lesson `offscreen` SHALL gồm hướng dẫn đọc cho phụ huynh (tối đa năm bước), câu hỏi gợi mở (`dialogic-prompts`), và lời đọc cho bé; SHALL NOT yêu cầu camera hay micro.

#### Scenario: Thẻ offscreen
- **WHEN** phụ huynh mở một thẻ offscreen
- **THEN** thẻ hiển thị các bước, câu hỏi gợi mở và nút "bé đã làm xong" mà không xin quyền camera hay micro

### Requirement: Lesson activity chạy trên primitive
Lesson `activity` SHALL tham chiếu đúng một primitive đã đăng ký cùng tham số biến thể hợp lệ.

#### Scenario: Primitive không tồn tại
- **WHEN** một activity tham chiếu primitive `unknown`
- **THEN** cổng nội dung báo lỗi
