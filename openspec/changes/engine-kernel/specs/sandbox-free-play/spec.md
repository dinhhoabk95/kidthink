## ADDED Requirements

### Requirement: Cờ sandbox
Activity hoặc studio có cờ `sandbox` SHALL không có điều kiện thắng, không điểm số và không kết thúc cưỡng bức; phiên chỉ kết thúc khi người dùng thoát hoặc hết giới hạn thời lượng do phụ huynh đặt.

#### Scenario: Vẽ không giới hạn đúng sai
- **WHEN** trẻ vẽ trong studio sandbox
- **THEN** không có màn hình thắng, không có điểm và không có thông báo sai

### Requirement: Chỉ phát sự kiện sử dụng
Phiên sandbox SHALL chỉ phát sự kiện sử dụng ẩn danh (loại công cụ, thời lượng, số lần thao tác) cho báo cáo quan sát.

#### Scenario: Báo cáo sau phiên
- **WHEN** phiên sandbox kết thúc
- **THEN** báo cáo cho phụ huynh nêu thời lượng và loại hoạt động, không nêu đúng/sai

### Requirement: Gợi ý nhẹ
Sandbox SHALL có thể đề xuất ý tưởng (mẫu, thử thách mở) mà bé có thể bỏ qua.

#### Scenario: Bỏ qua gợi ý
- **WHEN** trẻ bỏ qua gợi ý ý tưởng
- **THEN** gợi ý biến mất và không xuất hiện lại trong phiên đó
