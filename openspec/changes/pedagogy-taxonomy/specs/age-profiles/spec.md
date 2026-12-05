## ADDED Requirements

### Requirement: Bốn hồ sơ tuổi
Hệ thống SHALL có bốn hồ sơ tuổi: `toddler` (2-3 tuổi), `young-preschool` (3-4), `middle-preschool` (4-5), `pre-k` (5-6).

#### Scenario: Suy hồ sơ từ năm sinh
- **WHEN** hồ sơ bé có `birth_year` cho tuổi tính theo năm là 2
- **THEN** hệ thống gán hồ sơ `toddler`

### Requirement: Tuổi hợp lệ 2-6
Hồ sơ bé SHALL chấp nhận tuổi tính theo năm từ 2 đến 6. Tuổi ngoài khoảng đó SHALL bị từ chối với lỗi xác thực.

#### Scenario: Tuổi quá nhỏ
- **WHEN** tạo hồ sơ bé có tuổi tính theo năm là 1
- **THEN** hệ thống trả lỗi xác thực 422

### Requirement: Hồ sơ tuổi chỉ là đề xuất
Hồ sơ tuổi SHALL chỉ dùng để gợi ý, đặt mặc định và chọn độ khó khởi đầu. Hệ thống SHALL NOT khóa nội dung theo hồ sơ tuổi.
Phụ huynh SHALL đổi được hồ sơ tuổi áp dụng cho từng bé.

#### Scenario: Phụ huynh ghi đè
- **WHEN** phụ huynh đặt bé 3 tuổi dùng hồ sơ `middle-preschool`
- **THEN** gợi ý và mặc định theo `middle-preschool`, mọi nội dung vẫn mở

### Requirement: Mặc định theo hồ sơ
Mỗi hồ sơ SHALL có mặc định về kích thước vùng chạm tối thiểu, số lựa chọn tối đa mỗi màn, thời lượng một phiên và mức giọng đọc đề.
Vùng chạm tối thiểu của `toddler` SHALL lớn hơn của `young-preschool`.

#### Scenario: Màn cho toddler
- **WHEN** một activity chạy với hồ sơ `toddler`
- **THEN** số lựa chọn mỗi màn không quá ba, vùng chạm không nhỏ hơn mức tối thiểu của hồ sơ, và đề bài được đọc bằng giọng

### Requirement: Thời lượng phiên chỉnh được
Thời lượng phiên mặc định theo hồ sơ SHALL là giá trị khởi đầu và phụ huynh SHALL chỉnh được.

#### Scenario: Chỉnh thời lượng
- **WHEN** phụ huynh đổi thời lượng phiên của bé
- **THEN** các phiên sau dùng giá trị mới
