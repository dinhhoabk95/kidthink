## ADDED Requirements

### Requirement: Luyện nghe và nói theo kịch bản cố định
Hoạt động luyện phát âm và dạy đọc SHALL dùng kịch bản cố định (từ, âm, vần, câu ngắn) với giọng mẫu; hệ thống SHALL NOT trò chuyện tự do với trẻ bằng mô hình sinh văn bản.

#### Scenario: Đọc theo cô
- **WHEN** hoạt động phát giọng mẫu một từ và mời bé nói theo
- **THEN** hệ thống chờ bé nói, ghi nhận lượt nói và chuyển sang bước tiếp theo

### Requirement: Phiên bản đầu do người lớn xác nhận
Ở phiên bản đầu, kết quả lượt nói SHALL do phụ huynh hoặc người lớn xác nhận ("bé đã nói theo"), và hệ thống SHALL NOT chấm điểm phát âm tự động hiển thị cho bé.

#### Scenario: Phụ huynh xác nhận
- **WHEN** bé nói xong và phụ huynh bấm xác nhận
- **THEN** hoạt động ghi nhận hoàn thành lượt và không hiển thị điểm

### Requirement: Không lưu âm thanh
Âm thanh từ micro SHALL được xử lý tức thời nếu dùng để phát hiện lượt nói (ví dụ mức âm thanh) và SHALL NOT được ghi lại, trừ bản thu do bé tạo trong studio và lưu trên thiết bị theo `child-safety-privacy`.

#### Scenario: Phát hiện bé đang nói
- **WHEN** hệ thống dùng mức âm thanh để biết bé đang nói
- **THEN** chỉ giá trị mức được dùng trong bộ nhớ tạm và không có âm thanh nào được lưu

### Requirement: Phương án không micro
Hoạt động luyện nói SHALL chạy được ở chế độ không micro (người lớn nghe và xác nhận).

#### Scenario: Micro bị từ chối
- **WHEN** quyền micro bị từ chối
- **THEN** hoạt động chuyển sang chế độ người lớn xác nhận mà không báo lỗi cho bé

### Requirement: Thanh điệu tiếng Việt
Nội dung luyện phát âm SHALL bao phủ sáu thanh điệu tiếng Việt, vần và âm tiết, và giọng mẫu SHALL là giọng chuẩn của sản phẩm.

#### Scenario: Độ phủ thanh điệu
- **WHEN** cổng nội dung kiểm strand `language.phonological-awareness`
- **THEN** có ít nhất một lesson cho mỗi trong sáu thanh điệu

### Requirement: Nghiên cứu nhận dạng trước khi chấm tự động
Chấm điểm phát âm tự động SHALL chỉ được đề xuất sau khi có kết quả đo độ chính xác với giọng trẻ 2-6 tuổi và có spec riêng được duyệt.

#### Scenario: Đề xuất chấm tự động sớm
- **WHEN** một thay đổi đề xuất chấm phát âm tự động mà chưa có số đo và spec riêng
- **THEN** thay đổi bị từ chối ở bước review
