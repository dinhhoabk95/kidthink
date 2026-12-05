## ADDED Requirements

### Requirement: Cây kiến thức năm cấp bằng từ khóa
Taxonomy SHALL có năm cấp `domain → strand → skill → objective → lesson`. Khóa của mỗi nút SHALL là slug tiếng Anh kebab-case, nối cấp bằng dấu chấm (ví dụ `physical.gross-motor.balance`).
Khóa SHALL NOT chứa chữ số định danh thứ tự (không `C1`, `W2`, `GT-001`, `KGM-001`).

#### Scenario: Khóa hợp lệ
- **WHEN** nạp skill có khóa `language.phonological-awareness.rhyme`
- **THEN** cổng taxonomy chấp nhận

#### Scenario: Khóa mã số bị từ chối
- **WHEN** nạp skill có khóa `c3.s12`
- **THEN** cổng taxonomy báo lỗi định dạng khóa

### Requirement: Tám domain
Taxonomy SHALL có đúng tám domain: `physical`, `cognition`, `mathematics`, `language`, `arts`, `discovery`, `social-emotional`, `life-skills`.
Mỗi strand SHALL thuộc đúng một domain, mỗi skill SHALL thuộc đúng một strand.

#### Scenario: Skill mồ côi
- **WHEN** một skill không thuộc strand nào
- **THEN** cổng taxonomy báo lỗi

### Requirement: Strand bắt buộc của mỗi domain
Mỗi domain SHALL có đủ các strand bắt buộc nêu trong các scenario dưới đây; cổng taxonomy SHALL báo lỗi khi thiếu.

#### Scenario: Domain physical
- **WHEN** cổng kiểm domain `physical`
- **THEN** có đủ strand `gross-motor`, `fine-motor`, `body-awareness`, `health-wellbeing`

#### Scenario: Domain cognition
- **WHEN** cổng kiểm domain `cognition`
- **THEN** có đủ strand `reasoning`, `executive-function`, `attention-memory`, `problem-solving`, `spatial`

#### Scenario: Domain mathematics
- **WHEN** cổng kiểm domain `mathematics`
- **THEN** có đủ strand `counting`, `operations`, `measurement`, `shapes-space`, `patterns`, `data-sorting`

#### Scenario: Domain language
- **WHEN** cổng kiểm domain `language`
- **THEN** có đủ strand `listening`, `speaking`, `phonological-awareness`, `pre-reading`, `pre-writing`, `storytelling`

#### Scenario: Domain arts
- **WHEN** cổng kiểm domain `arts`
- **THEN** có đủ strand `drawing-painting`, `music`, `dance-movement`, `pretend-drama`, `crafts-construction`

#### Scenario: Domain discovery
- **WHEN** cổng kiểm domain `discovery`
- **THEN** có đủ strand `science`, `nature`, `community-culture`, `technology`

#### Scenario: Domain social-emotional
- **WHEN** cổng kiểm domain `social-emotional`
- **THEN** có đủ strand `self-awareness`, `self-regulation`, `empathy-relationships`, `safety-boundaries`, `identity-belonging`

#### Scenario: Domain life-skills
- **WHEN** cổng kiểm domain `life-skills`
- **THEN** có đủ strand `self-care`, `practical-life`, `routines-transitions`

#### Scenario: Thiếu strand
- **WHEN** domain `arts` không có strand `music`
- **THEN** cổng taxonomy báo lỗi thiếu strand bắt buộc

### Requirement: Độ phủ domain theo hồ sơ tuổi
Trước khi phát hành, mỗi cặp (domain, age profile) SHALL có ít nhất một lesson hợp lệ.

#### Scenario: Ô trống trong ma trận phủ
- **WHEN** domain `physical` không có lesson nào cho hồ sơ `toddler`
- **THEN** cổng phát hành báo lỗi nêu cặp (physical, toddler)

### Requirement: Ánh xạ legacy
Hệ thống SHALL lưu bảng ánh xạ truy vết từ mã cũ sang khóa mới: C1 và C2 sang `mathematics`; C3 sang `cognition`; C4 sang `discovery` (phần xã hội sang `social-emotional`); C5 sang `language` (strand nhịp sang `arts.music`); C6 sang `cognition.executive-function`.
Mọi skill legacy SHALL có đúng một khóa mới tương ứng.

#### Scenario: Skill legacy được ánh xạ
- **WHEN** chạy bước ánh xạ trên 444 skill legacy
- **THEN** mỗi skill có đúng một khóa mới và không skill mới nào bị trùng khóa

### Requirement: Chương trình Koguma gắn theo domain
Chương trình `koguma-vn` SHALL giữ nguyên danh sách học phần nhưng mỗi học phần SHALL gắn với một skill theo khóa mới.

#### Scenario: Học phần mồ côi
- **WHEN** một học phần Koguma không có skill chính theo khóa mới
- **THEN** cổng chương trình báo lỗi
