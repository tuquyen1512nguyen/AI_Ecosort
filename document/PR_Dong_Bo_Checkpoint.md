# Đồng bộ tài liệu với checkpoint phân loại 10 nhãn

## Lỗi

Tài liệu và một số dòng giao diện vẫn mô tả mô hình detection 22 lớp và công bố số đo độ chính xác, độ trễ chưa có minh chứng cho `best.pt`. Checkpoint dùng trong demo trả về `task=classify` và 10 nhãn từ `model.names`.

## Cách sửa

- Đồng bộ README, bộ tài liệu 3.1–3.5 và các dòng giao diện liên quan với checkpoint YOLOv8s-cls. Phân biệt nhãn dự đoán, cẩm nang xử lý rác và nhóm xử lý nghiệp vụ.
- Chuyển Top-1, Top-5 và độ trễ sang trạng thái chưa đo. Giải thích phạm vi áp dụng mAP@0.5 theo IoU. Giữ cấu hình detection 22 lớp trong `data.yaml` và dùng đường dẫn dataset tương đối.
- Thêm script đánh giá ảnh có nhãn và đo riêng thời gian suy luận, HTTP. [Hướng dẫn chạy](3.6_Danh_Gia_Mo_Hinh.md)

## Cách kiểm tra

- Nạp `backend/weights/best.pt` bằng Ultralytics và đối chiếu `model.task`, `model.names` với ma trận PRD và kỳ vọng của test backend.
- Chạy `python backend/evaluate_checkpoint.py --help`, kiểm tra giao diện build được và rà các dòng còn nhắc 22 lớp, YOLOv8 Nano hoặc tuyên bố hiệu năng chưa đo.
- Dùng [quy trình đánh giá](3.6_Danh_Gia_Mo_Hinh.md) với tập kiểm thử độc lập và ghi lại JSON, phần cứng, kích thước ảnh và hash checkpoint.

## Việc còn tồn đọng

Nhóm chưa cung cấp kết quả đánh giá Top-1/Top-5 hoặc độ trễ suy luận và HTTP. Chỉ cập nhật số đo sau khi có output từ quy trình trên.

Nhánh này dựa trên `bc104b4`, commit bằng chứng trình duyệt Phần 1. Nếu Phần 1 chưa vào nhánh đích, chọn nhánh Phần 1 làm base khi mở PR nối tiếp để phần review chỉ gồm thay đổi của Phần 2.
