# BỘ HỒ SƠ TÀI LIỆU KỸ THUẬT HỆ THỐNG ECOSORT AI
## HỆ THỐNG PHÂN LOẠI RÁC THẢI THÔNG MINH ỨNG DỤNG THỊ GIÁC MÁY TÍNH VÀ TRÍ TUỆ NHÂN TẠO

Hồ sơ tài liệu kỹ thuật này được thiết kế và biên soạn theo chuẩn mực phân tích hệ thống công nghệ cao, phản ánh toàn diện quá trình từ nghiên cứu khám phá sản phẩm (Product Discovery), xác lập tài liệu yêu cầu (PRD), phân tích kiến trúc kỹ thuật (System Requirements), danh mục câu chuyện người dùng (User Stories & Acceptance Criteria), cho tới đặc tả chi tiết từng tính năng (Feature Specification).

---

## 📑 DANH MỤC TÀI LIỆU CHI TIẾT

| Mã Tài Liệu | Tên Tài Liệu Kỹ Thuật | Nội Dung Trọng Tâm | Tệp Tài Liệu |
| :---: | :--- | :--- | :---: |
| **3.1** | **Khám phá Sản phẩm (Product Discovery)** | Phân tích không gian vấn đề khủng hoảng rác thải đô thị; Luật BVMT 2020; Khảo sát người dùng thực tế (N=350); Bản đồ thấu cảm (Empathy Map); Ma trận đối thủ cạnh tranh; Khung đề xuất giá trị (VPC) và Mô hình kinh doanh tinh gọn (BMC). | [Xem Tài liệu 3.1](./3.1_Kham_Pha_San_Pham_Product_Discovery.md) |
| **3.2** | **Tài liệu Yêu cầu Sản phẩm (PRD)** | Tầm nhìn & Mục tiêu chiến lược (OKRs); Chân dung người dùng (User Personas); Hành trình người dùng (User Journey); Phân hệ yêu cầu chức năng (FR-1 đến FR-7); Yêu cầu phi chức năng (NFR); Ma trận 10 nhãn rác; Lộ trình phát hành (Roadmap). | [Xem Tài liệu 3.2](./3.2_Tai_Lieu_Yeu_Cau_San_Pham_PRD.md) |
| **3.3** | **Phân tích Yêu cầu Kỹ thuật Hệ thống** | Sơ đồ luồng dữ liệu DFD Cấp 0 & Cấp 1; Sơ đồ tuần tự UML (Sequence Diagram); Kiến trúc 3 tầng phân tách (ReactJS - FastAPI - Firebase); Phân tích đánh đổi kỹ thuật (phân loại ảnh và phát hiện vật thể); Từ điển dữ liệu (Data Dictionary); Đặc tả API REST. | [Xem Tài liệu 3.3](./3.3_Phan_Tich_Yeu_Cau.md) |
| **3.4** | **User Stories & Tiêu chí Chấp nhận** | Khung chuẩn mực Agile Scrum & INVEST; Cấu trúc 6 Epics lớn; 13 User Stories chi tiết viết theo cú pháp Gherkin BDD (*Given - When - Then*); Định nghĩa Hoàn thành (DoD); Ma trận truy vết yêu cầu (Requirements Traceability Matrix - RTM). | [Xem Tài liệu 3.4](./3.4_User_Stories_Va_Tieu_Chi_Chap_Nhan.md) |
| **3.5** | **Đặc tả Tính năng Chi tiết (Feature Specification)** | Kiến trúc Component Frontend; Máy trạng thái (State Machine); Đặc tả kỹ thuật FS-01 (Scanner/Webcam), FS-02 (AI Service & OpenCV), FS-03 (Firestore Sync), FS-04 (Analytics & Eco-points), FS-05 (Eco-Guide), FS-06 (Auth); Benchmark hiệu năng suy luận. | [Xem Tài liệu 3.5](./3.5_Dac_Ta_Tinh_Nang_Feature_Specification.md) |
| **3.6** | **Đánh giá Mô hình AI (Model Evaluation)** | Quy trình chuẩn bị tập test 10 lớp, đo Top-1/Top-5 Accuracy, Inference Latency và HTTP Latency bằng `backend/evaluate_checkpoint.py`. | [Xem Tài liệu 3.6](./3.6_Danh_Gia_Mo_Hinh.md) |
| **4.0** | **Minh chứng Sử dụng AI & Prompt Engineering** | Lựa chọn công cụ Generative AI theo SDLC, nhật ký cải tiến 7 Prompt thực tế (v1 → phản biện → v2 → kiểm chứng) và nguyên tắc AI có trách nhiệm. | [Xem Tài liệu 4.0](./4.0_Minh_Chung_Su_Dung_AI_Va_Prompt.md) |

---

## 🏛️ SƠ ĐỒ KIẾN TRÚC TỔNG THỂ HỆ THỐNG

```mermaid
flowchart TD
    subgraph Client["TẦNG TRÌNH DIỄN (CLIENT TIER - ReactJS + Vite)"]
        UI_Home["Trang chủ (Home.jsx)"]
        UI_Scan["Trung tâm Quét Rác (Scan.jsx)<br/>- UploadCard (Drag & Drop)<br/>- Webcam (react-webcam)"]
        UI_Result["Thẻ Kết quả (ResultCard.jsx)<br/>- 3 Mã màu chuẩn<br/>- Chỉ dẫn dọn dẹp"]
        UI_History["Lịch sử Quét (History.jsx)"]
        UI_Stats["Dashboard Thống kê (Statistics.jsx)<br/>- Biểu đồ tỷ lệ rác<br/>- Điểm Eco-points & CO2"]
        UI_Guide["Cẩm nang 8 chủ đề (Guide.jsx)"]
    end

    subgraph Backend["TẦNG SUY LUẬN AI & ỨNG DỤNG (APPLICATION TIER - FastAPI)"]
        API_Route["FastAPI Ingress Router (/api/predict)"]
        CV_Module["Tiền xử lý Ảnh (OpenCV & Pillow)<br/>- RGB to BGR matrix<br/>- Resize & Normalization"]
        YOLO_Engine["YOLOv8s-cls (best.pt)<br/>- Phân loại ảnh 10 nhãn<br/>- Trả nhãn Top-1"]
        Classifier["Bộ Phân loại 3 Nhóm (settings.py)<br/>- RECYCLABLE (Xanh)<br/>- NON_RECYCLABLE (Xám)<br/>- HAZARDOUS (Đỏ)"]
    end

    subgraph Cloud["TẦNG DỮ LIỆU ĐÁM MÂY (PERSISTENCE TIER - Firebase Cloud)"]
        FB_Auth["Firebase Authentication<br/>(Quản lý phiên & bảo mật danh tính)"]
        FB_Firestore[("Cloud Firestore NoSQL<br/>- Collection: users<br/>- Collection: history")]
    end

    UI_Scan -->|"1. Gửi ảnh (FormData multipart)"| API_Route
    API_Route -->|"2. Binary Stream"| CV_Module
    CV_Module -->|"3. Ma trận Tensor"| YOLO_Engine
    YOLO_Engine -->|"4. Class ID & Confidence"| Classifier
    Classifier -->|"5. JSON Kết quả (Class, Type, Guide, Color)"| API_Route
    API_Route -->|"6. HTTP 200 Response"| UI_Result
    
    UI_Result -.->|"7. Ghi nhật ký quét (Async)"| FB_Firestore
    UI_History <-->|"Truy vấn nhật ký cá nhân"| FB_Firestore
    UI_Stats <-->|"Đọc dữ liệu tổng hợp"| FB_Firestore
    UI_Home -.->|"Xác thực phiên"| FB_Auth
```

---

## Nhóm xử lý của checkpoint mặc định

| Nhóm xử lý | Mã màu | Nhãn của checkpoint |
| --- | --- | --- |
| RECYCLABLE | `#22c55e` | `cardboard`, `glass`, `metal`, `paper`, `plastic` |
| NON_RECYCLABLE | `#64748b` | `biological`, `clothes`, `shoes`, `trash` |
| HAZARDOUS | `#ef4444` | `battery` |

[Xem hướng dẫn đánh giá checkpoint](3.6_Danh_Gia_Mo_Hinh.md).
