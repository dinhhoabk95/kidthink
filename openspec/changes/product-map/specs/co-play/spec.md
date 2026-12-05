## ADDED Requirements

### Requirement: Chế độ chơi cùng
Hệ thống SHALL hỗ trợ chơi cùng giữa bé với phụ huynh, giữa bé với anh chị, và chơi nhóm trên một thiết bị, theo `multi-player-session`.

#### Scenario: Chơi cùng bố mẹ
- **WHEN** phụ huynh bắt đầu phiên với một bé và chọn chế độ hợp tác
- **THEN** cả hai đóng góp vào cùng mục tiêu và cùng ăn mừng

### Requirement: Vai trò hỗ trợ của người lớn
Khi người lớn tham gia, hệ thống SHALL hiển thị gợi ý đối thoại (`dialogic-prompts`) cho người lớn và SHALL không làm lộ đáp án cho bé qua màn hình.

#### Scenario: Gợi ý cho phụ huynh
- **WHEN** phụ huynh chơi cùng
- **THEN** phụ huynh thấy câu hỏi gợi mở ở vùng dành cho người lớn

### Requirement: Chơi anh chị em khác tuổi
Chế độ nhiều người chơi SHALL cho mỗi người chơi hồ sơ tuổi riêng; mức khó và giúp đỡ SHALL điều chỉnh theo từng người, vùng chạm theo hồ sơ nhỏ nhất.

#### Scenario: Hai anh em khác tuổi
- **WHEN** một bé 2 tuổi và một bé 5 tuổi cùng chơi
- **THEN** mỗi bé nhận độ khó theo hồ sơ của mình và vùng chạm đạt mức của hồ sơ `toddler`

### Requirement: Chơi từ xa là điểm mở rộng
Thiết kế SHALL chừa điểm cắm cho chơi từ xa nhưng giai đoạn này SHALL NOT kích hoạt chơi từ xa thời gian thực.

#### Scenario: Tính năng chơi từ xa
- **WHEN** người dùng tìm tùy chọn chơi từ xa
- **THEN** tùy chọn chưa khả dụng và không có dữ liệu trẻ nào rời thiết bị cho mục đích này
