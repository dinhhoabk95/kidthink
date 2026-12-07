# Domain Docs

Quy tắc đọc và cập nhật tài liệu miền (domain docs) khi các engineering skill khảo sát codebase của repo này.

## Đọc trước khi khảo sát

- **`GLOSSARY.md`** tại gốc repo (hoặc **`GLOSSARY-MAP.md`** nếu có để trỏ tới `GLOSSARY.md` theo từng ngữ cảnh).
- **`docs/adr/`**: đọc các ADR liên quan tới khu vực chuẩn bị chạm vào.
- **`docs/SPEC.md` §0 và `docs/specs/`**: bảng quyết định kiến trúc `D*`, luật nghiệp vụ `BR-*` và contract từng module của MindKid.

Nếu `GLOSSARY.md` hoặc `docs/adr/` chưa tồn tại, **tiếp tục làm việc bình thường trong im lặng**. Không báo thiếu và không tự ý tạo trước. Skill `/domain-modeling` (gọi thông qua `/grill-with-docs` và `/improve-codebase-architecture`) sẽ tự tạo khi có thuật ngữ hoặc quyết định cần chốt.

## Cấu trúc thư mục (Single-context)

```
/
├── GLOSSARY.md
├── docs/
│   ├── SPEC.md
│   ├── specs/
│   └── adr/
│       └── NNNN-<slug>.md
├── apps/
└── packages/
```

## Dùng đúng từ vựng của glossary

Khi đặt tên khái niệm miền (trong tiêu đề issue, đề xuất refactor, giả thuyết, tên test), dùng đúng thuật ngữ đã định nghĩa trong `GLOSSARY.md` (và `docs/specs/`). Tránh tự đổi sang từ đồng nghĩa không thống nhất.

Nếu khái niệm cần dùng chưa có trong glossary, đó là tín hiệu cần cân nhắc lại tên gọi hoặc ghi nhận để bổ sung qua `/domain-modeling`.

## Cảnh báo xung đột ADR / Quyết định `D*`

Nếu phương án đề xuất mâu thuẫn với một ADR hiện có hoặc quyết định `D*` trong `docs/SPEC.md` §0, phải nêu rõ thay vì âm thầm ghi đè:

> _Mâu thuẫn với ADR-XXXX / Quyết định D* (...), nhưng đáng mở lại vì..._
