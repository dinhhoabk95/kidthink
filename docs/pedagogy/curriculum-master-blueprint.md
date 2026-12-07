---
title: Khung Nội Dung Chủ Đạo & Kiến Trúc Tái Cấu Trúc MindKid (2–6 tuổi)
status: Final — Đã chốt qua /idea-refine & /grill-me
date: 2026-12-06
target_age: 2–6 tuổi (Nhà trẻ đến Tiền Tiểu Học)
---

# Khung Nội Dung Chủ Đạo & Kiến Trúc Tái Cấu Trúc MindKid (2–6 tuổi)

> **Tài liệu chuẩn (Master Blueprint):** Chốt toàn bộ hệ thống sư phạm, danh mục nội dung tĩnh, mô hình cá nhân hóa và ranh giới tái cấu trúc dự án MindKid sau khi tổng hợp từ `/idea-refine` và `/grill-me` (12 quyết định Q1–Q12).

## Tóm tắt điều hành (Executive Summary)

**Tuyên bố bài toán (How Might We):**
*Làm thế nào để tái cấu trúc MindKid thành một hệ thống giáo dục kiến thức & rèn luyện tư duy toàn diện cho trẻ từ 2 tuổi đến Tiền Tiểu Học (6 tuổi), lấy dữ liệu tĩnh hoàn toàn theo các khung chương trình đề xuất làm nền tảng, đồng thời cho phép phụ huynh và giáo viên cá nhân hóa (Fork & Tweak) linh hoạt theo từng trẻ mà không phải gánh độ phức tạp của một hệ thống CMS hay seeder DB cồng kềnh?*

### Bảng tóm tắt 12 quyết định nền tảng (Q1–Q12)

| Mã | Trục quyết định | Chốt cuối cùng |
|---|---|---|
| **Q1** | Định vị bản sắc | **1 kho nội dung lõi tĩnh tích hợp (`MindKid Core 2–6`)** → **8 Khung chương trình đề xuất** cùng khai thác chung 1 kho tĩnh, không nhân bản nội dung. |
| **Q2** | Nhóm nội dung | **10 Nhóm nội dung chính** + **1 trục Tag xuyên lĩnh vực (7 Phẩm chất học tập)**. |
| **Q3** | Phân kỳ độ tuổi | **4 nấc chuẩn Việt Nam** (`2–3`, `3–4`, `4–5`, `5–6`) — gợi ý mềm và kiểm trần biên soạn tĩnh, **tuyệt đối không khóa cứng trẻ**. |
| **Q4** | Tiếng Anh, Show & Tell, Thẻ sớm | Đưa **Làm quen Tiếng Anh qua chơi** + **Thuyết trình nhí (Show & Tell)** vào khung chủ đạo; chuyển hóa thẻ sớm 2–3t thành **Thẻ Khám Phá tương tác chậm** cùng người lớn. |
| **Q5** | Kho chủ đề | **30 Chủ đề sắc nét** chia 3 vòng: 12 Cốt lõi GDMN VN + 10 Khám phá/STEAM + 8 Tâm hồn & Thế kỷ 21. |
| **Q6** | Đơn vị nội dung & Thể loại | Cấu trúc 2 cấp **`LearningUnit` → `Activity`** trên **8 thể loại hoạt động web-native** (bỏ Canvas 2D cũ; tách riêng `literacy-trace` cho Tiền tiểu học). |
| **Q7** | Tài sản tĩnh | **SVG/WebP minh họa + Audio giọng đọc Việt–Anh tĩnh** theo quy ước đường dẫn (0 upload động, 0 bảng DB media), luôn có fallback sạch. |
| **Q8** | Khung đề xuất & Cá nhân hóa | **8 Khung đề xuất tĩnh** (4 Cốt lõi + 4 Mở rộng) + **Cá nhân hóa 2 lớp bằng Delta Patch** (`UserProgram` dùng chung nhiều trẻ + `ChildProgramPlan`). |
| **Q9** | Ranh giới refactor repo | **Xây mới hoàn toàn v2 thay thế v1:** dựng sạch toàn bộ hệ học–chơi v2 trong package độc lập `@mindkid/curriculum` + 3 bảng DB mới + 8 trình chạy web-native để thay thế hẳn v1; code v1 chỉ giữ tạm để tham khảo trong lúc xây dựng (không vận hành song song, không tương thích ngược) và gỡ bỏ khi cutover v2. |
| **Q10** | Bề mặt trẻ em (`/play`) | **2 lối vào song song:** *"Hôm nay của bé"* (theo khung/custom đang gán) + *"Khám phá tự do"* (theo Chủ đề / Góc hoạt động). |
| **Q11** | Quyền cá nhân hóa | Mở **Fork & Tweak** ngay luồng chính: miễn phí **1 `UserProgram`** để trải nghiệm; gói trả phí mở trọn 30 chủ đề, 8 khung & nhiều `UserProgram`. |
| **Q12** | Phạm vi Đợt 1 (MVP) | Hoàn thiện **100% Registry khung tĩnh** + biên soạn sâu trọn bộ **12 Chủ đề Cốt lõi GDMN VN (Vòng 1)** đủ 4 tuổi và 8 thể loại. |

---

## 1. Định vị Bản sắc & Đối chiếu Chương trình Tiên tiến (Việt Nam & Thế giới)

### 1.1. Nguyên tắc cốt lõi (Q1)
Thay vì tạo ra nhiều kho bài học rời rạc cho từng phương pháp, MindKid xây dựng **một kho nội dung lõi tĩnh tích hợp duy nhất (`MindKid Core 2–6`)** bám sát tâm sinh lý phát triển của trẻ em Việt Nam. Các phương pháp/chương trình tiên tiến được hiện thực hóa dưới dạng **8 Khung chương trình đề xuất (Program Blueprints)** — mỗi khung chỉ là một bản tuyển chọn, sắp xếp nhịp độ và ưu tiên từ cùng một kho dữ liệu tĩnh.

### 1.2. Bảng đối chiếu các chương trình tham chiếu

#### A. Các chương trình & mô hình tiên tiến tại Việt Nam

| Chương trình / Mô hình | Bản chất cốt lõi | Tinh hoa tích hợp vào `MindKid Core 2–6` |
|---|---|---|
| **GDMN Việt Nam (TT 51 & đổi mới 2025–2026)** | 4 lĩnh vực Nhà trẻ (24–36th), 5 lĩnh vực Mẫu giáo (3–6t); tiếp cận năng lực, lấy trẻ làm trung tâm, đồng tâm theo chủ đề năm học | **Xương sống 12 chủ đề cốt lõi (Vòng 1)** bám sát nhịp học của phụ huynh & giáo viên Việt Nam. |
| **Chuẩn Tiền tiểu học (liên thông GDPT 2018)** | Chuẩn bị tâm thế, Tiếng Việt (29 chữ cái, dấu thanh, ghép vần cơ bản, tô nét ô ly), Toán (đếm 1–20, lượng 0–10/20, gộp–tách trực quan), tập trung 20–30p | Trục trọng tâm của nấc **`pre-k-5-6`** và thể loại riêng **`literacy-trace`**. |
| **Montessori** *(Sakura, Maya…)* | 5 góc: Thực hành cuộc sống, Giác quan, Toán, Ngôn ngữ, Văn hóa–Khoa học; tôn trọng nhịp độ cá nhân | Góc Tự phục vụ & Kỹ năng sống, nguyên tắc không khóa cứng tuổi, lối vào *Khám phá tự do*. |
| **STEAM** *(STEAMe GARTEN)* | Học qua trải nghiệm giải quyết vấn đề: Khoa học – Công nghệ – Kỹ thuật – Nghệ thuật – Toán | Mạch thí nghiệm vui, lắp ghép mô hình, vật liệu rời và tư duy kỹ thuật nhí. |
| **IPC / IEYC / EYFS** *(Vinschool, trường song ngữ)* | Học theo dự án, 7 lĩnh vực, nhấn mạnh SEL & tư duy công dân toàn cầu | Trục SEL chuẩn CASEL, câu hỏi gợi mở và chủ đề mở rộng quốc tế. |
| **The Creative Curriculum** *(Kindy City)* | Học qua dự án và góc chơi (Xây dựng, Nghệ thuật, Kịch nghệ, Khoa học, Sách truyện) | Tổ chức góc hoạt động đa dạng trong *Khám phá tự do*. |
| **Maple Bear & Cambridge Early Years** | Nhúng Tiếng Anh tự nhiên qua chơi, bài hát, truyện; lộ trình Toán–Khoa học–Anh chuẩn hóa | Nhóm nội dung **`english-play`** qua ngữ cảnh gần gũi, không dạy ngữ pháp khô khan. |
| **FasTracKids** | Kỹ năng mềm thế kỷ 21 & Thuyết trình nhí (*Show & Tell*) | Thẻ đối thoại & chủ đề **`show-tell-puppet-stage`** giúp bé diễn đạt, bảo vệ ý tưởng. |
| **Shichida / Koguma / Steiner** | Trí nhớ trực quan, logic–không gian (Koguma), giáo dục trái tim & nhịp điệu ngũ cung/thiên nhiên (Steiner) | Bài tập trí nhớ–logic–không gian, âm sắc ngũ cung và nhịp điệu tự nhiên. |
| **Glenn Doman & Phương án 0 tuổi** | Kích thích thị giác, ngôn ngữ, lượng từ sớm bằng thẻ trực quan tại nhà | Chuyển hóa thành **Thẻ Khám Phá tương tác chậm** có giọng đọc & câu hỏi giao tiếp cùng người lớn (tránh tráo thẻ thụ động). |

#### B. Các khung giáo dục mầm non tiên tiến quốc tế

| Khung chuẩn / Quốc gia | Tinh hoa cốt lõi | Tinh hoa tích hợp vào `MindKid Core 2–6` |
|---|---|---|
| **Phần Lan (ECEC / VASU)** | 6 năng lực xuyên lĩnh vực: Tư duy, Văn hóa–Biểu đạt, Tự chăm sóc, Đa đọc hiểu (*Multiliteracy*), Năng lực Số (*Digital*), Quyền tham gia | Trục **7 Phẩm chất xuyên lĩnh vực**, mạch **Năng lực Số/Truyền thông/AI** và quyền lựa chọn của trẻ. |
| **Nhật Bản (*Shokuiku* & *Tokkatsu*)** | *Shokuiku* (thực dục — học từ nguồn gốc thức ăn & bữa ăn); *Tokkatsu* (tự quản lớp học, trực nhật, hợp tác tập thể) | Chủ đề `food-nutrition-shokuiku` và `school-friends-tokkatsu` đề cao tự lập & trách nhiệm cộng đồng. |
| **Bắc Âu (*Forest School / Friluftsliv*)** | Gắn kết thiên nhiên, trải nghiệm ngoài trời, quản trị rủi ro có kiểm soát (*Risky Play*) | Chủ đề `forest-green-earth` và các thẻ `real-world` vận động – khám phá thiên nhiên. |
| **Úc (EYLF v2.0)** | *Growth Mindset* (tư duy phát triển) và *Mental Wellbeing* (Chánh niệm & điều hòa cơ thể — *Mindfulness / Somatic Regulation*) | Phẩm chất `growth-mindset` và chủ đề `feelings-mindfulness-yoga`. |
| **Singapore (NEL 2022)** | Bộ giá trị (*Values*) + Năng lực SEL + 6 *Learning Dispositions* (tò mò, kiên trì, phản tư, trân trọng, sáng tạo, gắn kết) | Hệ tag phẩm chất học tập xuyên suốt mọi `LearningUnit`. |
| **IB PYP Early Years** | 6 chủ đề siêu ngành khơi gợi truy vấn xuyên biên giới | Chủ đề `world-cultures-time-machine` và khung định hướng `global-inquiry`. |
| **Anh (P4C — Philosophy for Children)** | Biến lớp học thành cộng đồng truy vấn bằng câu hỏi mở không có 1 đáp án đúng duy nhất | Thể loại **`inquiry-dialogue`** và chủ đề `big-questions-p4c`. |
| **UNESCO ESD & Maker Movement** | Giáo dục phát triển bền vững, Maker/Tinkering với vật liệu rời (*Loose Parts*), *Design Thinking* đồng cảm | Chủ đề `builders-maker-loose-parts` và `finance-design-market`. |

---

## 2. Phân kỳ 4 Nấc Phát Triển Theo Lứa Tuổi (2–6 tuổi) & Trần Sư Phạm (Q3)

| Mã hồ sơ (`age_stage`) | Nhóm tuổi VN | Cấu trúc nhịp (`cadence`) | Thời lượng phiên | Tỷ lệ gợi ý | Trần biên soạn tĩnh (nhận thức) |
|---|---|---|---|---|---|
| **`toddler-2-3`** | **Nhà trẻ** (24–36 tháng) | `daily-rhythm` (Nhịp sinh hoạt hằng ngày) | **3–5 phút** | ≥60% `real-world` & `explore-card` cùng người lớn | Tối đa **3 vật thể**, **1 tiêu chí**, **1 bước** thao tác; độ khó tối đa **1/5**. |
| **`mam-3-4`** | **Mẫu giáo Bé / Mầm** (3–4 tuổi) | `theme-cycle` (Chu kỳ chủ đề gần) | **8–10 phút** | Cân bằng chơi tương tác + truyện + đời thực | Tối đa **4 vật thể**, **1 tiêu chí**, **2 bước**; độ khó tối đa **2/5**. |
| **`choi-4-5`** | **Mẫu giáo Nhỡ / Chồi** (4–5 tuổi) | `spiral-theme` (Vòng xoắn ốc chủ đề + STEAM) | **12–15 phút** | Tăng cường `think-play`, `creative-lab`, STEAM | Tối đa **6 vật thể**, **2 tiêu chí**, **3 bước**; độ khó tối đa **3/5**. |
| **`pre-k-5-6`** | **Mẫu giáo Lớn / Tiền Tiểu Học** (5–6 tuổi) | `readiness-track` (Hành trang vào lớp 1 GDPT 2018) | **15–25 phút** | Bổ sung `literacy-trace`, logic sâu & tập trung | Tối đa **8 vật thể**, **3 tiêu chí**, **4 bước**; độ khó tối đa **5/5**. |

> **Luật cứng về phân tầng tuổi:** Độ tuổi và trần sư phạm chỉ dùng để **kiểm soát chất lượng biên soạn tĩnh** và **đề xuất khung mặc định**. Hệ thống **tuyệt đối không khóa cứng trẻ** — phụ huynh/giáo viên và trẻ luôn có thể học vượt bậc hoặc ôn lại nội dung ở bậc thấp hơn.

---

## 3. Hệ Phân Loại Nội Dung 2 Trục: 10 Nhóm Nội Dung + 7 Phẩm Chất (Q2, Q4)

### 3.1. Mười Nhóm Nội Dung Chính (`domains`)

| # | Slug (`domain`) | Tên nhóm nội dung | Các mạch kỹ năng cốt lõi (`strands`) | Tiến trình phát triển (`2–3t` → `5–6t`) |
|---|---|---|---|---|
| **1** | `mathematics` | **Toán học & Tiền toán** | Đếm & tương ứng 1–1; Nhận diện số & lượng; So sánh & đo lường; Hình phẳng & hình khối; Định hướng không gian; Quy luật (pattern); Phân loại tập hợp; Tách–gộp trực quan (phạm vi 10–20) | 2–3t: to/nhỏ, nhiều/ít, 1–3, hình tròn/vuông → 5–6t: đếm xuôi ngược 1–20, tách gộp phạm vi 10, đo đơn vị, định hướng theo vật khác. |
| **2** | `thinking-ef` | **Tư duy Logic, Suy luận & Chức năng điều hành** | Quan sát chi tiết; Trí nhớ làm việc (Working Memory); Suy luận nguyên nhân–kết quả; Loại trừ logic; Kiểm soát xung động & linh hoạt nhận thức; Lập kế hoạch; **Lập trình không máy tính (Unplugged Coding)** | 2–3t: ghép cặp giống nhau, tìm vật ẩn → 5–6t: giải mê cung bằng chuỗi lệnh mũi tên, phân loại 2–3 điều kiện, ghi nhớ 4–5 bước. |
| **3** | `vietnamese-language` | **Ngôn ngữ, Kể chuyện & Tiền đọc–viết Tiếng Việt** | Nghe hiểu & làm theo chỉ dẫn (1→3 bước); Vốn từ & từ trái nghĩa; Kể chuyện & diễn đạt trọn câu; Đồng dao & âm vần; Nhận biết âm vị; **29 chữ cái & dấu thanh; Ghép vần cơ bản; Tô nét ô ly**; **Thuyết trình nhí (*Show & Tell*)** | 2–3t: gọi tên, chỉ dẫn 1 bước → 5–6t: nhận diện 29 chữ, ghép vần đơn giản, tô nét chuẩn ô ly, tự tin trình bày ý tưởng. |
| **4** | `english-play` | **Làm quen Tiếng Anh qua chơi** | Nghe nhịp điệu & âm vị tự nhiên; Bài hát & vần điệu (*Nursery Rhymes*); Từ vựng gắn ngữ cảnh quen thuộc; Phản xạ nghe–chọn–đóng vai tình huống | 2–3t: nghe hát, chào hỏi, con vật → 5–6t: phản xạ câu ngắn giao tiếp, đóng vai cửa hàng/du lịch song ngữ. |
| **5** | `science-steam` | **Khoa học, Thiên nhiên & STEAM** | Hiện tượng tự nhiên (chìm–nổi, tan, nam châm, ánh sáng–bóng tối); Vòng đời sinh vật & sinh thái; Công cụ & máy đơn giản; **Maker / Tinkering với Vật liệu rời**; **Tư duy Thiết kế (*Design Thinking*)** | 2–3t: nóng/lạnh, ướt/khô, tiếng kêu → 5–6t: dự đoán thí nghiệm, hiểu vòng đời & chu trình nước, chế tác mô hình từ vật liệu rời. |
| **6** | `world-culture` | **Khám phá Xã hội, Văn hóa Việt & Thế giới** | Bản thân & gia đình; Trường lớp & cộng đồng; Nghề nghiệp truyền thống–tương lai; Giao thông & biển báo; Thời gian, 4 mùa & lịch; Văn hóa, di sản Việt Nam & Đa văn hóa thế giới | 2–3t: người thân, đồ dùng quen → 5–6t: vai trò nghề nghiệp, đọc lịch tuần/mùa, di sản địa phương & văn hóa thế giới. |
| **7** | `music-rhythm` | **Âm nhạc & Nhịp điệu** | Phân biệt âm thanh & nhạc cụ; Cảm thụ tốc độ (nhanh–chậm), cường độ (to–nhỏ), cao độ (cao–thấp); Gõ đệm theo nhịp/tiết tấu; Hát đồng dao & ca khúc; Sáng tạo giai điệu ngũ cung / xylophone | 2–3t: nhận tiếng kêu, vỗ tay theo nhịp → 5–6t: lặp lại tiết tấu 4 nhịp, phân biệt nhóm nhạc cụ, tự tạo câu nhạc ngắn. |
| **8** | `visual-arts` | **Mỹ thuật, Tạo hình & Kịch nghệ** | Màu sắc cơ bản & pha trộn màu; Vẽ nét, tô màu, bố cục; Cắt–xé–dán, nặn tạo hình & thủ công; Cảm thụ cái đẹp tự nhiên & dân gian; Đóng vai & kịch rối | 2–3t: chấm màu, di màu, 3 màu cơ bản → 5–6t: phối màu có chủ đích, tạo hình theo dự án, đóng vai kể chuyện kịch rối. |
| **9** | `physical-health` | **Thể chất, Vận động, Dinh dưỡng & Thực dục** | Vận động thô (bò, chạy, nhảy, thăng bằng, ném–bắt); Vận động tinh (kẹp, xâu hạt, kéo, cầm bút); **Quản trị rủi ro vận động (*Risky Play*)**; Giác quan, sức khỏe, giấc ngủ; **Thực dục (*Shokuiku*)** & dinh dưỡng cân bằng | 2–3t: đi vững, xếp khối, chỉ bộ phận cơ thể → 5–6t: phối hợp tay–mắt tinh vi, vận động theo nhịp, hiểu nguồn gốc & giá trị bữa ăn. |
| **10** | `sel-life-skills` | **Cảm xúc–Xã hội, Kỹ năng sống & Công dân Thế kỷ 21** | Nhận diện & điều tiết cảm xúc (SEL); **Chánh niệm & điều hòa cơ thể (*Mindfulness/Somatics*)**; Tự phục vụ Montessori & tâm thế lớp 1; An toàn cá nhân; **Triết học nhí (P4C) & Tự quản (*Tokkatsu*)**; **Tài chính sớm**; **Năng lực Số, Truyền thông & AI sớm** | 2–3t: chào hỏi, tự xúc ăn, gọi tên vui/buồn → 5–6t: tự giải quyết mâu thuẫn, nhớ SĐT bố mẹ, phân biệt thật vs AI, phân biệt cần vs muốn. |

### 3.2. Bảy Phẩm Chất Học Tập Xuyên Lĩnh Vực (`dispositions`)

Mỗi `LearningUnit` và `Activity` gắn 1–3 tag phẩm chất để phụ huynh/giáo viên lọc và theo dõi thái độ học tập của trẻ:

| Slug (`disposition`) | Tên tiếng Việt | Biểu hiện quan sát ở trẻ |
|---|---|---|
| **`curiosity`** | Tò mò & Ham hiểu biết | Thích quan sát, đặt câu hỏi *"Tại sao?"*, muốn chạm và thử nghiệm cái mới. |
| **`growth-mindset`** | Dám thử & Không sợ sai | Sẵn sàng thử lại khi làm chưa đúng, hiểu sai là một bước để học. |
| **`persistence`** | Kiên trì & Tập trung | Theo đuổi hoạt động nhiều bước đến khi hoàn thành mà không bỏ dở giữa chừng. |
| **`creativity`** | Sáng tạo & Linh hoạt | Biết nghĩ ra nhiều cách làm, kết hợp đồ vật/ý tưởng theo cách riêng. |
| **`reflectiveness`** | Biết nhìn lại & Diễn đạt | Có thể kể lại mình đã làm gì, thích điều gì (*Plan–Do–Review*). |
| **`empathy-agency`** | Thấu cảm & Chủ động tham gia | Biết quan tâm cảm xúc bạn, chia sẻ, chọn hoạt động và góp ý quy tắc chung. |
| **`multiliteracy`** | Đa đọc hiểu & Biểu đạt | Hiểu và truyền đạt ý qua nhiều kênh: lời nói, hình ảnh, biểu tượng, âm thanh, vận động. |

---

## 4. Danh Mục Chuẩn 30 Chủ Đề Đa Dạng — 3 Vòng Đồng Tâm & Mở Rộng (Q5)

### 4.1. Vòng 1 — 12 Chủ đề Cốt lõi GDMN Việt Nam (2–6 tuổi · Ưu tiên Đợt 1 MVP)

| # | Slug (`theme`) | Tên chủ đề | Độ tuổi | Trọng tâm tích hợp |
|---|---|---|---|---|
| 1 | `me-body-health` | Cơ thể kỳ diệu, Giác quan & Sức khỏe | 2–6t | Bộ phận cơ thể, 5 giác quan, nhịp tim–miễn dịch, vệ sinh & giác quan |
| 2 | `family-home` | Gia đình & Ngôi nhà yêu thương | 2–6t | Người thân, vai trò thành viên, đồ dùng trong nhà, tình cảm gắn kết |
| 3 | `school-friends-tokkatsu` | Trường lớp, Bạn bè & Tự quản (*Tokkatsu*) | 2–6t | Làm quen lớp học, kết bạn, trực nhật, chia sẻ & cùng giữ nội quy |
| 4 | `animals-around` | Thế giới Động vật quanh bé | 2–6t | Vật nuôi, thú rừng, âm thanh–vận động của loài vật, đếm & phân loại |
| 5 | `plants-garden` | Thực vật, Hạt mầm & Khu vườn | 2–6t | Bộ phận cây, gieo hạt nảy mầm, hoa–lá, chăm sóc cây xanh |
| 6 | `food-nutrition-shokuiku` | Ẩm thực, Dinh dưỡng & Thực dục (*Shokuiku*) | 2–6t | Rau củ quả, 4 nhóm chất, nguồn gốc món ăn từ nông trại, lòng biết ơn |
| 7 | `toys-objects-materials` | Đồ chơi, Đồ dùng & Chất liệu | 2–6t | Hình dáng, kích thước, màu sắc, chất liệu (gỗ, giấy, vải, nhựa), sắp xếp |
| 8 | `traffic-safety` | Phương tiện & An toàn Giao thông | 2–6t | Đường bộ–thủy–không–sắt, đèn tín hiệu, biển báo quen thuộc, an toàn đi đường |
| 9 | `jobs-community` | Nghề nghiệp Truyền thống & Tương lai | 2–6t | Bác sĩ, giáo viên, nông dân, thợ xây, kỹ sư, phi hành gia, tôn trọng lao động |
| 10 | `water-weather-nature` | Nước, Thời tiết & Hiện tượng Tự nhiên | 2–6t | Nắng, mưa, gió, cầu vồng, chìm–nổi, vòng tuần hoàn nước |
| 11 | `time-seasons-tet` | Thời gian, 4 Mùa & Lễ Tết Việt Nam | 2–6t | Buổi trong ngày, ngày trong tuần, 4 mùa, Tết cổ truyền & lễ hội |
| 12 | `vietnam-heritage` | Quê hương Việt Nam, Đồng dao & Di sản | 2–6t | Đồng dao, trò chơi dân gian, tranh Đông Hồ, ẩm thực & địa danh Việt Nam |

### 4.2. Vòng 2 — 10 Chủ đề Khám Phá & STEAM Hiện đại (3–6 tuổi · Đợt 2)

| # | Slug (`theme`) | Tên chủ đề | Độ tuổi | Trọng tâm tích hợp |
|---|---|---|---|---|
| 13 | `space-planets` | Vũ trụ, Hệ Mặt Trời & Phi hành gia | 4–6t | Mặt trời, mặt trăng, 8 hành tinh, tên lửa, trí tưởng tượng không gian |
| 14 | `dinosaurs-prehistory` | Khủng long & Thế giới Tiền sử | 3–6t | Khủng long ăn cỏ/ăn thịt, hóa thạch, so sánh kích thước & phân loại |
| 15 | `ocean-wonders` | Đại dương sâu thẳm & Sinh vật biển | 3–6t | Cá, san hô, rùa biển, tầng nước đại dương & bảo vệ biển xanh |
| 16 | `insects-lifecycle` | Thế giới Côn trùng & Vòng đời kỳ diệu | 3–6t | Vòng đời bướm, ếch, kiến, ong; côn trùng có ích & quan sát chi tiết |
| 17 | `light-shadow-sound` | Thế giới Ánh sáng, Bóng tối & Âm thanh *(Reggio)* | 2–6t | Bóng đổ, lăng kính cầu vồng, tiếng vang, rung động âm thanh |
| 18 | `mini-science-lab` | Phòng thí nghiệm Khoa học nhí | 3–6t | Thí nghiệm an toàn tại nhà (núi lửa baking soda, nam châm, pha màu, cầu vồng) |
| 19 | `builders-maker-loose-parts` | Kiến trúc, Cầu đường & Xưởng Vật liệu rời | 3–6t | Xây tháp, làm cầu từ bìa/que gỗ/nắp chai, quy trình thử–sai kỹ thuật |
| 20 | `unplugged-coding-robots` | Robot & Lập trình không máy tính | 4–6t | Lệnh tiến–lùi–rẽ, giải mê cung trên lưới, vòng lặp & tư duy thuật toán |
| 21 | `forest-green-earth` | Trường học Rừng xanh & Trái đất Xanh *(ESD)* | 2–6t | Rừng cây, phân loại rác, tái chế, tiết kiệm điện nước & sống gần thiên nhiên |
| 22 | `world-cultures-time-machine` | Vòng quanh Thế giới & Cỗ máy Thời gian *(IB PYP)* | 4–6t | Đồ vật xưa–nay, trang phục, lễ hội & món ăn các châu lục |

### 4.3. Vòng 3 — 8 Chủ đề Tâm hồn, Kỹ năng & Công dân Thế kỷ 21 (2–6 tuổi · Đợt 3)

| # | Slug (`theme`) | Tên chủ đề | Độ tuổi | Trọng tâm tích hợp |
|---|---|---|---|---|
| 23 | `feelings-mindfulness-yoga` | Cảm xúc, Chánh niệm & Yoga động vật *(SEL)* | 2–6t | Gọi tên cảm xúc, thở bong bóng, tư thế con rùa/cò, bình tĩnh nội tâm |
| 24 | `safety-superhero` | Siêu nhân An toàn | 3–6t | Quy tắc 5 ngón tay, người lạ, đi lạc, nhớ SĐT, phòng cháy & điện–nước |
| 25 | `media-ai-detective` | Thám tử Sự thật: Màn hình, Truyền thông & AI | 4–6t | Ảnh thật vs hình AI/vẽ, người thật vs máy trả lời, sáng tạo thay xem thụ động |
| 26 | `big-questions-p4c` | Những Câu hỏi Lớn của Bé *(Triết học P4C)* | 4–6t | Công bằng, sự khác biệt, dũng cảm nói "không", biết lắng nghe đa chiều |
| 27 | `finance-design-market` | Đồng xu, Heo đất & Chợ phiên Nhí | 4–6t | Phân biệt "cần" vs "muốn", tiết kiệm, thiết kế món quà đúng sở thích bạn |
| 28 | `montessori-life-skills` | Tự phục vụ & Kỹ năng sống Montessori | 2–6t | Mặc áo, gấp đồ, rót nước, dọn góc học, chuẩn bị cặp sách lớp 1 |
| 29 | `show-tell-puppet-stage` | Thuyết trình nhí (*Show & Tell*) & Kịch rối | 3–6t | Kể lại món đồ yêu thích theo 3 ý (Là gì – Có gì hay – Con thích vì sao) |
| 30 | `bilingual-play-world` | Thế giới Song ngữ qua Bài hát & Đóng vai | 3–6t | Nhập vai siêu thị, bác sĩ, sở thú, hát vần điệu song ngữ Việt–Anh |

---

## 5. Mô Hình Đơn Vị Nội Dung 2 Cấp, 8 Thể Loại Web-Native & Tài Sản Tĩnh (Q6, Q7)

### 5.1. Cấu trúc dữ liệu 2 cấp: `LearningUnit` → `Activity`

- **`Activity` (Đơn vị nguyên tử):** Một hoạt động nhỏ 1–5 phút thuộc đúng 1 trong 8 thể loại bên dưới, gắn `domain`, `strand/skill`, `age_stage`, `dispositions[]` và cấu hình dữ liệu tĩnh (validate bằng Zod).
- **`LearningUnit` (Đơn vị buổi học–chơi):** Gom **2–4 `Activity`** xoay quanh 1 chủ đề theo mạch sư phạm tự nhiên:
  1. **Biết (Discover):** Khám phá sự vật/khái niệm (`explore-card` hoặc `story-rhyme`).
  2. **Nghĩ & Tạo (Play & Create):** Rèn thao tác tư duy, chữ/số hoặc sáng tạo (`think-play`, `literacy-trace`, `creative-lab`).
  3. **Sống (Apply & Reflect):** Đối thoại mở, thực hành ngoài màn hình hoặc quan sát (`inquiry-dialogue`, `real-world`, `milestone-check`).

Trẻ có thể học trọn 1 `LearningUnit` trong luồng *"Hôm nay của bé"*, hoặc mở lẻ bất kỳ `Activity` nào ở chế độ *"Khám phá tự do"*.

### 5.2. Tám thể loại hoạt động thuần Web-Native (thay thế hoàn toàn Canvas 2D cũ)

| # | Mã thể loại (`kind`) | Tên thể loại | Bản chất tương tác (Vue 3 + SVG + WebAudio) | Trọng tâm sử dụng |
|---|---|---|---|---|
| **1** | `explore-card` | **Thẻ Khám Phá Nghe–Chạm** | Hình lớn, chạm nghe phát âm/tiếng động/sự thật vui, nhịp chậm có câu hỏi gợi mở cho người lớn | 2–3 tuổi, Từ vựng, Khoa học, Thế giới |
| **2** | `story-rhyme` | **Truyện Tương Tác & Đồng Dao** | Truyện 4–8 trang có giọng đọc, điểm chạm tương tác nhân vật và câu hỏi cảm xúc/đọc hiểu cuối truyện | Ngôn ngữ, Văn hóa Việt, SEL, Song ngữ |
| **3** | `think-play` | **Hoạt Động Tư Duy Tương Tác** | Gồm **7 mẫu tương tác chuẩn web-native**: `pick` (chọn 1/nhiều), `pair-match` (nối cặp), `sort-groups` (kéo phân loại), `sequence-pattern` (xếp thứ tự/quy luật), `memory-cards` (lật thẻ nhớ), `shape-puzzle` (ghép hình), `grid-command` (lệnh mũi tên trên lưới) | Toán, Tư duy Logic, EF, Khoa học, Lập trình không máy tính |
| **4** | `literacy-trace` | **Luyện Âm Vần & Tô Nét Tiền Tiểu Học** | Nhận diện 29 chữ cái tiếng Việt & dấu thanh, ghép vần nghe–chạm trực quan, tô nét cơ bản & chữ cái theo chiều chuẩn trên ô ly dẫn hướng | Tiếng Việt Tiền tiểu học (`5–6t`), vận động tinh |
| **5** | `creative-lab` | **Xưởng Sáng Tạo & Âm Nhạc** | 3 xưởng mở **không đúng/sai**: Bảng vẽ & tô màu tự do, Bàn nhạc ngũ cung/gõ nhịp (`music-pad`), Xưởng pha màu & ghép tranh (`collage-mix`) | Mỹ thuật, Âm nhạc, Biểu đạt tự do |
| **6** | `inquiry-dialogue` | **Thẻ Đối Thoại & Truy Vấn Mở** | Tình huống tranh/âm thanh mở không có 1 đáp án đúng duy nhất + 3 câu hỏi khơi gợi bé nói/chọn suy nghĩ (hỗ trợ ghi âm nhẹ tại phiên nếu muốn) | Triết học P4C, SEL, Show & Tell, Media/AI Literacy |
| **7** | `real-world` | **Trải Nghiệm Đời Thực & Thí Nghiệm STEAM** | Thẻ hướng dẫn 3 bước ngoài màn hình (5–15p) dùng vật liệu sẵn có trong nhà/lớp + câu hỏi *Taiwa* cho bố mẹ/cô giáo | 2–3t, Thể chất, Montessori, Shokuiku, Thí nghiệm STEAM |
| **8** | `milestone-check` | **Thẻ Quan Sát Phát Triển** | 2–3 mô tả hành vi định tính để người lớn tick nhanh (`chưa thấy` / `cần gợi ý` / `tự tin làm được`) — không điểm số | Theo dõi tiến trình tự nhiên cho người lớn |

### 5.3. Chính sách Tài sản tĩnh (Q7)
- Hỗ trợ **SVG/WebP minh họa** và **audio giọng đọc Việt–Anh + âm thanh môi trường/nhạc cụ** đặt theo quy ước đường dẫn tĩnh trong repo/CDN tĩnh.
- **Tuyệt đối không** có luồng upload ảnh/audio động từ người dùng hay bảng lưu trữ media trong DB.
- Mọi `Activity` phải thiết kế **lớp fallback sạch** (SVG/emoji + WebAudio tổng hợp) để hoạt động vẫn chạy mượt khi tài sản minh họa/giọng đọc chi tiết chưa được nạp đủ.

---

## 6. 8 Khung Chương Trình Đề Xuất, Cá Nhân Hóa 2 Lớp & Bề Mặt Trải Nghiệm (Q8, Q10, Q11)

### 6.1. Bộ 8 Khung Chương Trình Đề Xuất Tĩnh (`ProgramBlueprint`)

| Nhóm | Mã khung (`program_key`) | Tên khung đề xuất | Đối tượng & Nhịp độ |
|---|---|---|---|
| **Cốt lõi theo tuổi** | `toddler-rhythm-2-3` | **Nhà trẻ: Nhịp Sinh Hoạt & Giác Quan** | 2–3 tuổi · theo nhịp ngày, ≥60% `real-world` & `explore-card` |
| **Cốt lõi theo tuổi** | `mam-discovery-3-4` | **Mầm: Khám Phá Thế Giới Quanh Bé** | 3–4 tuổi · 12 chủ đề cốt lõi, 3–5 unit/tuần |
| **Cốt lõi theo tuổi** | `choi-steam-4-5` | **Chồi: Tư Duy Quan Hệ & STEAM** | 4–5 tuổi · chủ đề cốt lõi + mở rộng STEAM, 4–5 unit/tuần |
| **Cốt lõi theo tuổi** | `pre-k-readiness-5-6` | **Lá: Hành Trang Toàn Diện Vào Lớp 1** | 5–6 tuổi · bám chuẩn GDPT 2018 (Tiếng Việt, Toán, EF, Tự lập) |
| **Định hướng mở rộng** | `gdmn-vn-36w` | **GDMN Việt Nam Trọn Năm Học (36 Tuần)** | Giáo viên & gia đình muốn đi trọn 10–12 chủ đề theo lịch năm học |
| **Định hướng mở rộng** | `steam-makers` | **STEAM, Khoa Học & Lập Trình Nhí** | Trẻ 3–6t yêu thích thí nghiệm, chế tạo, vũ trụ, khủng long, coding |
| **Định hướng mở rộng** | `montessori-shokuiku` | **Tự Lập Montessori, Thực Dục & Chánh Niệm** | Gia đình chú trọng kỹ năng sống, nề nếp, cảm xúc & đời thực |
| **Định hướng mở rộng** | `global-inquiry` | **Công Dân Toàn Cầu (Phần Lan / IB / P4C / Anh)** | Trẻ 3–6t phát triển song ngữ, tư duy phản biện P4C & năng lực số |

### 6.2. Kiến trúc Cá nhân hóa 2 lớp bằng Delta Patch (Q8)

Thay vì sao chép hàng trăm dòng bài học vào DB mỗi khi phụ huynh/giáo viên tùy chỉnh, hệ thống dùng **Delta Patch**:
1. **`UserProgram` (Lớp Giáo án / Lộ trình của User):**
   - Khởi tạo bằng cách **Fork** từ một `base_program_key` tĩnh.
   - DB chỉ lưu phần chênh lệch (JSON patch): `hidden_unit_keys[]`, `reordered_unit_keys[]`, `swapped_activities{}`, `added_unit_keys[]`, `adult_notes{}`, `weekly_target`.
   - **Một `UserProgram` gán dùng chung được cho nhiều hồ sơ trẻ** (giải quyết gọn bài toán giáo viên dùng cho cả nhóm trẻ hoặc phụ huynh có nhiều con mà vẫn giữ mô hình 1 loại `User` duy nhất).
2. **`ChildProgramPlan` (Lớp gắn vào từng Trẻ):**
   - Mỗi trẻ (`child_profiles`) được gán vào một khung tĩnh mặc định **hoặc** một `UserProgram` của User.
   - Tiến độ học (`child_activity_progress`) và quan sát (`milestone_observations`) lưu theo `child_id` + `unit_key`/`activity_key`.

### 6.3. Bề mặt Trẻ em (`/play`) & Phân quyền sử dụng (Q10, Q11)

- **Bề mặt Trẻ em (`/play`) có 2 lối vào song song:**
  1. **"Hôm nay của bé" (Mặc định):** Hiển thị 1–3 `LearningUnit` kế tiếp được tính ra từ `resolveChildPlan()` (dựa trên khung tĩnh hoặc `UserProgram` đã tùy biến).
  2. **"Khám phá tự do":** Trẻ (hoặc người lớn) tự chọn theo **Chủ đề yêu thích** hoặc **Góc hoạt động** (Khám phá, Trò chơi tư duy, Luyện chữ & Toán Tiền tiểu học, Truyện & Tiếng Anh, Xưởng vẽ & Âm nhạc, Ngoài màn hình).
- **Quyền truy cập & Cá nhân hóa:**
  - **Guest:** Chơi thử các `LearningUnit` mẫu miễn phí ở cả 4 nấc tuổi (không lưu tiến độ).
  - **Tài khoản miễn phí (`login`):** 1 hồ sơ trẻ, truy cập phần miễn phí của 4 khung cốt lõi + **tạo được 1 `UserProgram`** để trải nghiệm ngay luồng Fork & Tweak.
  - **Trả phí (`standard` / `premium`):** Mở trọn 30 chủ đề, 8 khung đề xuất, tăng quota hồ sơ trẻ và tạo nhiều `UserProgram` cho gia đình/lớp học.

---

## 7. Kiến Trúc Tái Cấu Trúc v2 — Thay Thế Hoàn Toàn v1 (Q9)

### 7.1. Nguyên tắc chuyển đổi: Xây mới hoàn toàn v2 thay thế v1
- **Thay thế hoàn toàn v1, không vận hành song song hay tương thích ngược:** Mục tiêu là thay thế dứt điểm toàn bộ hệ học–chơi v1 (`packages/game-engine`, `packages/content`, `packages/content-build`, `packages/play`, `packages/play-rules`, `packages/kernel`, `packages/adaptive`, `packages/taxonomy` và các bảng DB content/game/curriculum cũ). Không xây cầu nối tương thích ngược (`legacy-map`) hay migrate dữ liệu level/phiên chơi v1 sang v2.
- **Giữ tạm code v1 chỉ để tham khảo trong lúc build:** Trong giai đoạn đang dựng v2, code v1 được giữ nguyên trong repo để đối chiếu logic/tài nguyên khi cần; toàn bộ luồng `/play`, `/me` và API chương trình được chuyển dứt khoát sang v2 trên `@mindkid/curriculum` + 3 bảng DB mới độc lập (không FK sang bảng cũ), sau đó gỡ sạch toàn bộ mã nguồn & bảng DB v1 khi cutover v2.
- **Tái sử dụng hạ tầng nền:** Giữ nguyên phần nền không thuộc v1 học–chơi (`users`, `child_profiles`, `milestone_observations`, `@mindkid/auth`, `@mindkid/local-runtime`, `@mindkid/ui`, billing/entitlements).

### 7.2. Cấu trúc Package mới `@mindkid/curriculum`

```text
packages/curriculum/
├── src/
│   ├── schema/        # Zod contracts: Domain, Disposition, AgeStage, Theme,
│   │                  # Activity (8 kinds), LearningUnit, ProgramBlueprint, ProgramPatch
│   ├── taxonomy/      # 10 domains, strands, skills, 7 dispositions, 4 age stages & trần sư phạm
│   ├── themes/        # Định nghĩa 30 chủ đề (Vòng 1, Vòng 2, Vòng 3)
│   ├── catalog/       # Dữ liệu tĩnh thuần TS/JSON chia theo vòng & chủ đề (activities + units)
│   ├── programs/      # 8 Khung chương trình đề xuất tĩnh
│   ├── resolver/      # Hàm thuần resolveChildPlan(blueprint, userPatch, progress)
│   └── index.ts       # Export công khai cho server, client và tests
└── tests/             # Gate validate 100% dữ liệu tĩnh bằng Zod, kiểm trần tuổi & không trùng key
```

### 7.3. Tầng DB mới siêu gọn trong `@mindkid/db` (tham chiếu khóa slug tĩnh)

Chỉ bổ sung **3 bảng mới**, không tạo bảng master `domains`/`themes`/`units`/`activities` trong DB:
1. `user_programs`: `id`, `uuid`, `user_id`, `title`, `base_program_key`, `patch_json`, `created_at`, `updated_at`.
2. `child_program_plans`: `id`, `child_id`, `source_type` (`static` | `user_program`), `program_key`, `user_program_id`, `is_active`.
3. `child_activity_progress`: `id`, `child_id`, `unit_key`, `activity_key`, `status`, `completed_count`, `last_played_at`.

*(Tái sử dụng nguyên vẹn hạ tầng nền sẵn có: `users`, `child_profiles`, `milestone_observations`, `@mindkid/auth`, `@mindkid/local-runtime`, `@mindkid/ui`, billing/entitlements).*

### 7.4. Luồng dữ liệu tổng thể

```mermaid
flowchart LR
  Static["@mindkid/curriculum (Dữ liệu tĩnh 100%: 10 nhóm, 30 chủ đề, Units, 8 Khung)"] --> Resolver["resolveChildPlan() (Hàm thuần TS)"]
  DBPatch["DB: user_programs (Delta Patch) & child_program_plans"] --> Resolver
  DBProgress["DB: child_activity_progress & milestone_observations"] --> Resolver
  Resolver --> PlayToday["/play: Hôm nay của bé"]
  Resolver --> PlayFree["/play: Khám phá tự do"]
  PlayToday --> Players["8 Trình chạy Web-Native (Vue 3 + SVG + WebAudio)"]
  PlayFree --> Players
  Players --> DBProgress
  Parent["/me: Phụ huynh & Giáo viên (Fork & Tweak)"] --> DBPatch
```

---

## 8. Phạm Vi Đợt 1 (MVP), Giả Định Cần Kiểm Chứng & Danh Sách "Không Làm" (Q12)

### 8.1. Lộ trình 3 Đợt

- **Đợt 1 (MVP — v2 Core & Thay thế luồng chính):**
  1. Dựng hoàn chỉnh package `@mindkid/curriculum`: **100% Registry khung tĩnh** (10 nhóm, 7 phẩm chất, 30 chủ đề, 8 thể loại, 4 hồ sơ tuổi, 8 khung đề xuất + bộ kiểm thử Zod & trần tuổi).
  2. Biên soạn đầy đủ dữ liệu tĩnh sâu cho **trọn bộ 12 Chủ đề Cốt lõi GDMN VN (Vòng 1)** phủ đủ 4 nấc tuổi (`2–3`, `3–4`, `4–5`, `5–6`) và sử dụng đủ 8 thể loại hoạt động.
  3. Thêm 3 bảng DB mới + API + giao diện **Fork & Tweak** ở `/me` + **8 trình chạy web-native** ở `/play` (2 lối vào).
  4. **Cutover sang v2 & dọn bỏ v1:** Chuyển dứt điểm bề mặt `/play`, `/me` và API chương trình sang v2, sau đó gỡ bỏ toàn bộ package và bảng DB học–chơi v1 không còn dùng.
- **Đợt 2:** Biên soạn 10 Chủ đề Khám Phá & STEAM (Vòng 2) + hoàn thiện khung `steam-makers`.
- **Đợt 3:** Biên soạn 8 Chủ đề Tâm hồn & Thế kỷ 21 (Vòng 3) + hoàn thiện `global-inquiry`.

### 8.2. Giả định cốt lõi cần kiểm chứng (Key Assumptions)

- [ ] **Giả định 1 (Giá trị Fork & Tweak):** Giáo viên mầm non và phụ huynh thực sự dùng tính năng ẩn/đổi thứ tự/thay bài từ khung mẫu trong ≤ 3 phút thao tác — *kiểm chứng bằng prototype/user test với 5 phụ huynh + 3 giáo viên trước khi mở rộng tính năng custom.*
- [ ] **Giả định 2 (Trải nghiệm Web-Native thay Canvas 2D):** 8 thể loại hoạt động dựng bằng Vue 3 + SVG + WebAudio đủ mượt (60fps, chạm lớn ≥64px cho trẻ) trên tablet/mobile tầm trung — *kiểm chứng bằng bản dựng thử `think-play` và `literacy-trace` trên thiết bị thật.*
- [ ] **Giả định 3 (Nhóm 2–3 tuổi):** Phụ huynh sẵn sàng ngồi chơi cùng con qua `explore-card` và `real-world` thay vì kỳ vọng giao máy cho bé 2 tuổi tự bấm một mình — *kiểm chứng qua tỷ lệ hoàn thành phiên của nhóm `toddler-2-3`.*
- [ ] **Giả định 4 (Độ phủ 12 Chủ đề Vòng 1):** 12 chủ đề cốt lõi đủ phong phú để chạy trọn luồng từ Nhà trẻ đến Tiền tiểu học mà không bị lặp nhàm chán — *kiểm chứng khi thiết kế khung `pre-k-readiness-5-6` và `mam-discovery-3-4`.*

### 8.3. Danh sách "Không Làm" ở giai đoạn này (Not Doing)

- **Không duy trì vận hành song song hay tương thích ngược với v1:** Không viết bridge/`legacy-map` hay migrate dữ liệu level/phiên chơi v1 sang v2; code v1 chỉ giữ tạm để đối chiếu trong quá trình build và sẽ được dọn bỏ dứt điểm khi cutover v2.
- **Không xây kho upload ảnh/audio động hoặc CMS Admin CRUD:** Mọi nội dung học là dữ liệu tĩnh trong repo, kiểm soát chất lượng qua Zod & PR review.
- **Không dùng AI sinh bài học tự động trong runtime:** Đảm bảo an toàn sư phạm và kiểm soát chi phí cho trẻ 2–6 tuổi.
- **Không làm Custom Game Editor cho phép user sửa dữ liệu/câu hỏi bên trong từng bài:** Cá nhân hóa dừng ở mức tổ chức chương trình (bật/tắt, đổi thứ tự, thay thế `LearningUnit`/`Activity` có sẵn từ kho tĩnh, thêm ghi chú).
- **Không làm Multi-tenancy trường học / quản lý lớp học B2B:** Chỉ dùng 1 mô hình tài khoản `User` duy nhất; giáo viên dùng `UserProgram` gán cho nhóm hồ sơ trẻ trong tài khoản của mình.
- **Không seed ngược dữ liệu tĩnh mới vào các bảng DB quan hệ:** Dữ liệu chương trình đọc trực tiếp từ `@mindkid/curriculum` để giữ tốc độ truy vấn tức thì và dễ nâng cấp.
