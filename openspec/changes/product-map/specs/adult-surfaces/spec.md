## ADDED Requirements

### Requirement: Một loại tài khoản, bề mặt theo tính năng
Phụ huynh và giáo viên SHALL dùng cùng một loại tài khoản. Hệ thống SHALL NOT có cột hay khái niệm role/persona; bề mặt `parent-hub` và `teacher-hub` SHALL hiện theo tính năng đã kích hoạt.

#### Scenario: Tài khoản có gói giáo viên
- **WHEN** tài khoản kích hoạt tính năng giáo viên
- **THEN** `teacher-hub` xuất hiện bên cạnh `parent-hub` trong cùng tài khoản

#### Scenario: Tài khoản thường
- **WHEN** tài khoản chưa kích hoạt tính năng giáo viên
- **THEN** chỉ có `parent-hub`

### Requirement: Parent-hub
`parent-hub` SHALL gồm hồ sơ bé, hồ sơ tuổi áp dụng, hẹn giờ và giới hạn, báo cáo mô tả, gợi ý câu hỏi tương tác, quản lý đồng ý camera/micro và tủ kỷ niệm.

#### Scenario: Đổi hồ sơ tuổi
- **WHEN** phụ huynh đổi hồ sơ tuổi áp dụng cho một bé
- **THEN** gợi ý và mặc định đổi theo, nội dung vẫn mở

### Requirement: Cổng phụ huynh
Mọi chức năng người lớn (cài đặt, thanh toán, camera, xóa dữ liệu) SHALL nằm sau cổng phụ huynh mà trẻ 2-6 tuổi không vượt được ngẫu nhiên.

#### Scenario: Bé chạm nhầm
- **WHEN** bé chạm vào vùng người lớn
- **THEN** cổng phụ huynh chặn mà không báo lỗi

### Requirement: Teacher-hub
`teacher-hub` SHALL cho quản lý nhiều bé trong một lớp hoặc nhóm, giao hoạt động theo tuần, chế độ màn hình lớn cho cả nhóm, và báo cáo cho phụ huynh, trong giới hạn quota đã kích hoạt.

#### Scenario: Giao hoạt động
- **WHEN** giáo viên giao một hoạt động cho nhóm
- **THEN** hoạt động xuất hiện trong gợi ý của các bé thuộc nhóm

### Requirement: Library
`library` SHALL cho duyệt kho hoạt động theo domain, hồ sơ tuổi, kênh tương tác và loại trải nghiệm, và SHALL hiện trạng thái có/không có tính năng cần thiết.

#### Scenario: Lọc theo kênh
- **WHEN** phụ huynh lọc hoạt động không dùng camera
- **THEN** danh sách chỉ gồm hoạt động chạy được không camera

### Requirement: Creator
`creator` SHALL cho tạo hoạt động từ khối có sẵn khi tài khoản kích hoạt tính năng tương ứng, và nội dung tạo ra SHALL qua cùng cổng chất lượng nội dung.

#### Scenario: Tạo hoạt động tùy chỉnh
- **WHEN** giáo viên lắp một hoạt động từ khối `select` và `pair`
- **THEN** hoạt động qua cổng nội dung trước khi dùng được với bé
