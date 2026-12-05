## ADDED Requirements

### Requirement: Playful learning là chuẩn thiết kế
Mọi lesson loại `activity` và `studio` SHALL khai báo cách thỏa năm đặc tính playful learning: joyful, meaningful, actively-engaging, iterative, socially-interactive.
Lesson không khai đủ SHALL bị cổng nội dung từ chối khi build.

#### Scenario: Lesson khai đủ đặc tính
- **WHEN** một lesson có khai báo `playfulness` gồm cả năm đặc tính
- **THEN** cổng nội dung chấp nhận lesson

#### Scenario: Lesson thiếu đặc tính
- **WHEN** một lesson không khai `iterative`
- **THEN** cổng nội dung báo lỗi nêu tên lesson và đặc tính thiếu

### Requirement: Trẻ dẫn dắt, không thua, không phạt
Hệ thống SHALL cho trẻ tự chọn hoạt động; gợi ý theo tuổi KHÔNG ĐƯỢC khóa hoạt động nào.
Hệ thống SHALL NOT hiển thị điểm số, trạng thái "thua", đếm lỗi hoặc phản hồi trừng phạt cho trẻ.

#### Scenario: Trẻ chọn hoạt động ngoài tuổi đề xuất
- **WHEN** trẻ 2 tuổi chọn một hoạt động có tuổi đề xuất 5-6
- **THEN** hoạt động mở bình thường, không bị khóa, kèm gợi ý nhẹ cho phụ huynh nếu có

#### Scenario: Trẻ làm sai
- **WHEN** trẻ thực hiện thao tác chưa đúng
- **THEN** hệ thống đưa gợi ý khích lệ theo bậc scaffolding và không hiển thị điểm trừ hay trạng thái thất bại

### Requirement: Đánh giá bằng quan sát
Hệ thống SHALL báo cáo tiến bộ bằng ngôn ngữ mô tả theo mốc quan sát, KHÔNG so sánh trẻ với trẻ khác và KHÔNG gán điểm cho trẻ.

#### Scenario: Báo cáo cho phụ huynh
- **WHEN** phụ huynh mở báo cáo tiến bộ của một bé
- **THEN** báo cáo liệt kê kỹ năng đã thấy, đang hình thành, và gợi ý hoạt động tiếp theo, không có thứ hạng hay điểm số

### Requirement: Cân bằng động-tĩnh và thời lượng màn hình
Hệ thống SHALL gợi ý bộ ba hằng ngày gồm một hoạt động vận động, một hoạt động tĩnh và một hoạt động sáng tạo.
Hệ thống SHALL cho phụ huynh đặt giới hạn thời lượng hằng ngày và SHALL nhắc nhẹ khi gần chạm giới hạn mà không cưỡng chế ngắt giữa chừng một hoạt động.

#### Scenario: Gợi ý bộ ba mỗi ngày
- **WHEN** trẻ mở màn hình chính vào đầu ngày
- **THEN** hệ thống đề xuất ba hoạt động thuộc ba nhóm động, tĩnh, sáng tạo phù hợp hồ sơ tuổi, và trẻ vẫn có thể chọn khác

#### Scenario: Gần chạm giới hạn
- **WHEN** thời lượng chơi trong ngày còn dưới năm phút so với giới hạn phụ huynh đặt
- **THEN** hệ thống phát nhắc nhẹ bằng giọng và hình, cho phép bé kết thúc hoạt động hiện tại

### Requirement: Bản sắc Việt
Catalog SHALL có nội dung dùng đồng dao, trò chơi dân gian, lễ hội và tiếng Việt có thanh điệu trong các domain `language`, `arts`, `physical`, `discovery`.

#### Scenario: Độ phủ văn hóa
- **WHEN** cổng nội dung chạy
- **THEN** mỗi domain trong danh sách trên có ít nhất một lesson gắn thẻ `folk-culture`

### Requirement: Inclusive theo mặc định
Mọi lesson có kênh camera, âm thanh hoặc chuyển động mạnh SHALL có phương án thay thế không camera và chế độ giảm kích thích (`sensory-friendly`).

#### Scenario: Lesson dùng camera
- **WHEN** một lesson khai kênh `camera`
- **THEN** lesson cũng khai kênh thay thế `touch` hoặc `offscreen`, nếu không cổng nội dung báo lỗi

#### Scenario: Bật chế độ giảm kích thích
- **WHEN** phụ huynh bật `sensory-friendly`
- **THEN** hoạt động giảm âm lượng hiệu ứng, bỏ chuyển động nhấp nháy và giữ nguyên luật chơi
