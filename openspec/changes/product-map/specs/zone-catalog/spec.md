## ADDED Requirements

### Requirement: Chín zone của bé
Bản đồ của bé SHALL có chín zone: `playground`, `puzzle-park`, `story-tree`, `art-studio`, `music-hall`, `discovery-lab`, `feelings-cove`, `home-helpers`, `family-room`.
Tên hiển thị SHALL là tiếng Việt thân thiện; khóa SHALL là slug tiếng Anh.

#### Scenario: Mở bản đồ
- **WHEN** trẻ mở màn hình chính
- **THEN** thấy chín khu vực kèm hình và giọng đọc tên, vùng chạm theo hồ sơ tuổi

### Requirement: Mỗi zone phục vụ domain xác định
Mỗi zone SHALL khai domain/strand phục vụ: `playground` (physical); `puzzle-park` (cognition, mathematics); `story-tree` (language); `art-studio` (arts: drawing-painting, crafts-construction); `music-hall` (arts: music, dance-movement); `discovery-lab` (discovery); `feelings-cove` (social-emotional); `home-helpers` (life-skills); `family-room` (xuyên domain).

#### Scenario: Lesson thuộc đúng zone
- **WHEN** một lesson thuộc `arts.music`
- **THEN** lesson xuất hiện trong `music-hall`

### Requirement: Mỗi zone có studio và hoạt động
Mỗi zone SHALL có ít nhất một `studio` tự do và ít nhất một `activity` hoặc `offscreen` cho mỗi hồ sơ tuổi mà zone phục vụ.

#### Scenario: Zone thiếu studio
- **WHEN** cổng nội dung kiểm zone `music-hall` không có studio
- **THEN** báo lỗi

### Requirement: Lesson thuộc nhiều zone khi cần
Một lesson xuyên domain SHALL có thể xuất hiện ở nhiều zone nhưng SHALL có đúng một zone chính.

#### Scenario: Zone chính
- **WHEN** lesson thuộc hai zone
- **THEN** lesson có đúng một zone chính dùng cho điều hướng và báo cáo

### Requirement: Zone mở theo mặc định
Mọi zone SHALL mở cho mọi hồ sơ bé; chỉ một số lesson trong zone cần tính năng được kích hoạt.

#### Scenario: Zone chứa nội dung cần nâng cấp
- **WHEN** bé vào `playground` khi tài khoản chưa kích hoạt tính năng camera vận động
- **THEN** zone vẫn mở, lesson cần camera hiển thị phương án `offscreen` và dấu nhỏ dành cho phụ huynh
