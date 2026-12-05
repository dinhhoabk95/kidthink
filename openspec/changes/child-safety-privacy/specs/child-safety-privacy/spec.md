## ADDED Requirements

### Requirement: Xử lý cảm biến tức thời trên thiết bị
Khung hình camera và âm thanh micro SHALL được xử lý tức thời trên thiết bị của người dùng. Hệ thống SHALL NOT gửi khung hình, âm thanh hay landmark qua mạng và SHALL NOT lưu chúng vào bộ nhớ lâu dài.

#### Scenario: Kiểm tra mạng khi dùng camera
- **WHEN** trẻ chơi một hoạt động dùng camera
- **THEN** không có yêu cầu mạng nào mang khung hình, ảnh hay landmark ra khỏi thiết bị

#### Scenario: Cổng chống upload
- **WHEN** cổng kiểm thử quét mã nguồn
- **THEN** không có đường mã nào truyền dữ liệu khung hình/âm thanh vào lời gọi mạng, và một fixture vi phạm làm cổng báo lỗi

### Requirement: Đồng ý rõ ràng của phụ huynh
Camera và micro SHALL mặc định tắt. Phụ huynh SHALL bật rõ ràng, SHALL qua cổng phụ huynh, và SHALL tắt lại bất kỳ lúc nào.

#### Scenario: Bật lần đầu
- **WHEN** hoạt động cần camera được mở lần đầu
- **THEN** hệ thống hiện màn hình giải thích cho phụ huynh, yêu cầu qua cổng phụ huynh và chỉ xin quyền của trình duyệt sau khi phụ huynh đồng ý

#### Scenario: Tắt lại
- **WHEN** phụ huynh tắt camera trong cài đặt
- **THEN** mọi hoạt động chuyển sang kênh thay thế và camera dừng ngay

### Requirement: Dấu hiệu đang dùng cảm biến
Khi camera hoặc micro đang hoạt động, giao diện SHALL hiển thị dấu hiệu rõ ràng cho người lớn và SHALL có nút tắt ngay.

#### Scenario: Camera đang bật
- **WHEN** camera đang bật trong hoạt động
- **THEN** có biểu tượng đang bật cùng nút tắt trong vùng dành cho phụ huynh

### Requirement: Sản phẩm của bé lưu trên thiết bị
Tranh, bản thu và ảnh do bé tạo SHALL chỉ nằm trên thiết bị. Hệ thống SHALL NOT tải chúng lên máy chủ và SHALL cho phụ huynh xóa từng mục hoặc toàn bộ.

#### Scenario: Xóa tủ kỷ niệm
- **WHEN** phụ huynh chọn xóa toàn bộ tủ kỷ niệm
- **THEN** mọi tranh, bản thu và ảnh của bé trên thiết bị bị xóa

### Requirement: Không có ảnh khuôn mặt hay dữ liệu sinh trắc để định danh
Hệ thống SHALL NOT dùng camera để nhận diện danh tính hay cảm xúc của trẻ, và SHALL NOT tạo mẫu khuôn mặt hay giọng nói để định danh.

#### Scenario: Hoạt động bắt chước nét mặt
- **WHEN** nội dung đề xuất trò bắt chước nét mặt bằng camera
- **THEN** cổng nội dung từ chối và trò chỉ được làm ở dạng offscreen

### Requirement: Quyền theo từng route
`Permissions-Policy` SHALL chỉ cho phép camera và micro ở các route hoạt động cần chúng; các route còn lại SHALL tiếp tục chặn.

#### Scenario: Route không cần camera
- **WHEN** trang hồ sơ hoặc thanh toán được tải
- **THEN** header chặn camera và micro

### Requirement: Cập nhật spec tuân thủ trước khi viết mã
Trước khi triển khai camera hoặc micro, spec tuân thủ dữ liệu trẻ em SHALL được sửa để cho phép xử lý tức thời trên thiết bị và vẫn cấm lưu hay gửi.

#### Scenario: Thứ tự thực hiện
- **WHEN** một task triển khai camera bắt đầu
- **THEN** spec tuân thủ đã được cập nhật và duyệt trong cùng đợt thay đổi
