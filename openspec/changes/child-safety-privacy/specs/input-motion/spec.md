## ADDED Requirements

### Requirement: Nhận dạng tư thế và cử chỉ trên thiết bị
Hệ thống SHALL nhận dạng tư thế thân và cử chỉ tay bằng mô hình chạy trên thiết bị, trong luồng nền để không chặn giao diện, và chuyển kết quả thành verb `pose`, `gesture`, `step`.

#### Scenario: Giơ hai tay
- **WHEN** bé giơ hai tay trước camera trong hoạt động yêu cầu
- **THEN** hệ thống phát sự kiện `pose` tên `arms-up` kèm `confidence`

### Requirement: Cử chỉ thô, không đo khớp tinh
Hoạt động vận động SHALL dựa trên cử chỉ thô (giơ tay, ngồi xuống, đứng yên, bước tại chỗ, vẫy tay) và SHALL NOT yêu cầu độ chính xác khớp nhỏ.

#### Scenario: Hoạt động yoga thú
- **WHEN** hoạt động yêu cầu tư thế
- **THEN** tư thế được định nghĩa bằng tập cử chỉ thô có dung sai rộng theo hồ sơ tuổi

### Requirement: Luôn có phương án không camera
Mọi hoạt động có kênh `camera` SHALL chạy được ở chế độ `offscreen` (phát lệnh bằng giọng, bé vận động, người lớn hoặc bé bấm xác nhận) hoặc `touch`.

#### Scenario: Camera bị từ chối
- **WHEN** trình duyệt từ chối quyền camera hoặc thiết bị không có camera
- **THEN** hoạt động mở ở chế độ `offscreen` và không báo lỗi cho trẻ

### Requirement: Mô hình tự lưu trữ
Tệp mô hình và mã nhận dạng SHALL được phát từ hạ tầng của sản phẩm, không tải từ nguồn bên thứ ba lúc chạy, để chạy được khi offline và không lộ địa chỉ của người dùng.

#### Scenario: Chơi offline
- **WHEN** thiết bị không có mạng sau lần tải đầu
- **THEN** hoạt động camera vẫn chạy bằng mô hình đã lưu đệm

### Requirement: Đo trên thiết bị thật trước khi phát hành
Độ trễ và độ chính xác SHALL được đo trên thiết bị tham chiếu với trẻ 2-6 tuổi trong điều kiện ánh sáng và tư thế khác nhau, và kết quả SHALL được ghi vào spec trước khi hoạt động camera được phát hành.

#### Scenario: Chưa có số đo
- **WHEN** một hoạt động camera được đề xuất phát hành mà chưa có số đo
- **THEN** cổng phát hành chặn hoạt động đó

### Requirement: Ngưỡng và thích ứng
Khi độ tin cậy thấp liên tục, hệ thống SHALL hạ độ khó nhận dạng hoặc đề nghị chuyển kênh, không bắt bé lặp lại vô hạn.

#### Scenario: Nhận dạng kém
- **WHEN** ba cử chỉ liên tiếp bị loại vì độ tin cậy thấp
- **THEN** hệ thống đề nghị chuyển sang `offscreen` hoặc nới dung sai
