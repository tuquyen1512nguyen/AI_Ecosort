# EcoSort AI - Intelligent Waste Classification & Segregation System

> **Hệ thống phân loại rác thải thông minh ứng dụng Thị giác máy tính (YOLOv8) và Trí tuệ Nhân tạo (AI) kết hợp kiến trúc phân tầng ReactJS, FastAPI và Firebase Cloud.**

[![Architecture](https://img.shields.io/badge/Architecture-3--Tier%20Cloud-blue.svg)](document/3.3_Phan_Tich_Yeu_Cau.md)
[![Frontend](https://img.shields.io/badge/Frontend-React%2018%20%7C%20Vite-61dafb.svg)](document/3.5_Dac_Ta_Tinh_Nang_Feature_Specification.md)
[![Backend](https://img.shields.io/badge/Backend-FastAPI%20%7C%20Python%203.10-009688.svg)](document/3.5_Dac_Ta_Tinh_Nang_Feature_Specification.md)
[![AI%20Model](https://img.shields.io/badge/AI%20Engine-YOLOv8%20Nano-ff6f00.svg)](document/3.2_Tai_Lieu_Yeu_Cau_San_Pham_PRD.md)
[![Database](https://img.shields.io/badge/Database-Firebase%20Firestore-FFA611.svg)](document/3.3_Phan_Tich_Yeu_Cau.md)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](#)

---

## 📌 Tổng Quan Dự Án (Project Overview)

**EcoSort AI** là nền tảng ứng dụng thông minh giải quyết bài toán cốt lõi của cuộc khủng hoảng môi trường đô thị: **Phân loại rác thải tại nguồn**. Nhằm đáp ứng các quy định nghiêm ngặt của Luật Bảo vệ Môi trường và tháo gỡ khó khăn nhận thức của người dân trước ma trận bao bì phức tạp, hệ thống mang đến trải nghiệm phân loại rác tức thời:

* **Phân loại ảnh rác:** Checkpoint mặc định **YOLOv8s-cls** (`backend/weights/best.pt`, SHA-256 `adf7010c...7eb`) nhận một ảnh và trả về nhãn Top-1 trong 10 lớp. Kết quả đo thực nghiệm trên CPU (`Intel Core i5-1235U`): **Top-1: 98.33%** (295/300), **Top-5: 99.67%** (299/300), độ trễ suy luận thuần **Median 27.22 ms / P95 39.93 ms**, độ trễ HTTP `/api/predict` **Median 46.16 ms / P95 66.42 ms** (xem minh chứng tại [`evidence/part7-model-eval/`](./evidence/part7-model-eval/) và [`document/3.6_Danh_Gia_Mo_Hinh.md`](./document/3.6_Danh_Gia_Mo_Hinh.md)).
* **Định chuẩn 3 Nhóm Rác Môi trường:** Tự động quy đổi và gắn mã màu nhận diện trực quan:
  * 🟢 **Rác Tái Chế (Recyclable - `#22c55e`):** Chai nhựa, lon kim loại, thùng carton, nắp chai, giấy tái chế.
  * ⚪ **Rác Không Tái Chế / Sinh Hoạt (Non-Recyclable - `#64748b`):** Túi nilon, hộp xốp, que gỗ, ống hút, vỏ bánh kẹo, đồ dùng một lần.
  * 🔴 **Rác Nguy Hại (Hazardous - `#ef4444`):** Pin, bóng đèn, bình xịt hóa chất nén khí, can hóa chất, vỏ sơn.
* **Chỉ dẫn Hành vi Dọn dẹp Thực chất:** Cung cấp các bước chuẩn bị (rửa sạch, bóp xẹp, cách ly rác độc hại) trước khi bỏ vào thùng, ngăn chặn triệt để hiện tượng nhiễm bẩn chéo lô rác tái chế.
* **Đo lường & Tích lũy Tác động Xanh (Eco-points & CO2):** Nhật ký đám mây Firebase Firestore ghi lại lịch sử phân loại, tổng hợp biểu đồ tỷ lệ rác cá nhân và quy đổi thành điểm thưởng sống xanh cùng chỉ số giảm phát thải $CO_2$.
* **Đa chế độ Thu nhận:** Hỗ trợ cả tính năng kéo-thả tải ảnh tĩnh và quét trực tiếp qua luồng camera Webcam với khả năng tương thích 100% trên trình duyệt điện thoại và máy tính.

---

## 📚 BỘ HỒ SƠ TÀI LIỆU KỸ THUẬT & ĐẶC TẢ HỆ THỐNG (DOCUMENTATION)

Toàn bộ tài liệu phân tích nghiệp vụ, kiến trúc phần mềm, câu chuyện người dùng và đặc tả kỹ thuật được biên soạn chi tiết trong thư mục [`/document`](./document/):

| STT | Tài Liệu | Tóm Tắt Nội Dung | Liên Kết Trực Tiếp |
| :---: | :--- | :--- | :---: |
| **3.1** | **Khám phá Sản phẩm (Product Discovery)** | Bối cảnh khủng hoảng rác thải đô thị; Khảo sát người dùng N=350; Bản đồ thấu cảm (Empathy Map); Ma trận cạnh tranh; Value Proposition Canvas & Lean Business Model Canvas (BMC). | 📄 [Xem File 3.1](./document/3.1_Kham_Pha_San_Pham_Product_Discovery.md) |
| **3.2** | **Tài liệu Yêu cầu Sản phẩm (PRD)** | Tuyên ngôn tầm nhìn & Mục tiêu chiến lược OKRs; 3 User Personas chi tiết; Bản đồ hành trình người dùng; Yêu cầu chức năng FR-1 đến FR-7; Yêu cầu phi chức năng NFR; Ma trận 10 nhãn; Lộ trình phát hành. | 📄 [Xem File 3.2](./document/3.2_Tai_Lieu_Yeu_Cau_San_Pham_PRD.md) |
| **3.3** | **Phân tích Yêu cầu Kỹ thuật Hệ thống** | Sơ đồ luồng dữ liệu DFD Level 0 & Level 1; Sequence Diagram quy trình nhận diện; Kiến trúc 3 tầng phân tách; Đánh đổi kỹ thuật (phân loại ảnh và phát hiện vật thể); Thiết kế Schema Firestore & Data Dictionary; Đặc tả API RESTful. | 📄 [Xem File 3.3](./document/3.3_Phan_Tich_Yeu_Cau.md) |
| **3.4** | **User Stories & Tiêu chí Chấp nhận** | Khung chuẩn mực Agile Scrum; 6 Epics; 13 User Stories hoàn chỉnh; Tiêu chí chấp nhận viết theo cú pháp Gherkin BDD (*Given-When-Then*); Definition of Done; Bảng ma trận truy vết (RTM). | 📄 [Xem File 3.4](./document/3.4_User_Stories_Va_Tieu_Chi_Chap_Nhan.md) |
| **3.5** | **Đặc tả Tính năng Chi tiết (Feature Spec)** | Cây component React, luồng suy luận, lịch sử, thống kê, cẩm nang và xác thực. | 📄 [Xem File 3.5](./document/3.5_Dac_Ta_Tinh_Nang_Feature_Specification.md) |
| **3.6** | **Đánh giá mô hình** | Chuẩn bị tập kiểm thử, đo Top-1/Top-5 và độ trễ. | [Xem File 3.6](./document/3.6_Danh_Gia_Mo_Hinh.md) |
| **4.0** | **Minh chứng sử dụng AI & Prompt Engineering** | Bảng chọn công cụ GenAI theo SDLC, nhật ký cải tiến 7 Prompt thực tế (v1 → v2 → Kiểm chứng) và nguyên tắc AI có trách nhiệm. | 📄 [Xem File 4.0](./document/4.0_Minh_Chung_Su_Dung_AI_Va_Prompt.md) |

---

## 🏛️ Kiến Trúc Kỹ Thuật Hệ Thống (System Architecture)

```text
[ CLIENT DEVICES (Web Browser / Mobile Safari / Android Chrome) ]
                     │
                     │ HTTPS / FormData Upload / Webcam Frame Capture
                     ▼
┌───────────────────────────────────────────────────────────────────┐
│ TẦNG TRÌNH DIỄN (CLIENT TIER - React 18, Vite, CSS Modules)       │
│ • Module Quét: Chuyển đổi Base64 Webcam -> Blob -> FormData      │
│ • Module Trực quan: ResultCard hiển thị 3 mã màu & Chỉ dẫn dọn dẹp│
│ • Module Cẩm nang: Tra cứu 8 chủ đề, lọc và tìm kiếm             │
│ • Module Thống kê: Dashboard tỷ lệ rác, CO2 giảm phát thải        │
└──────────────────┬─────────────────────────────┬──────────────────┘
                   │                             │
                   │ POST /api/predict           │ Firebase Client SDK
                   ▼                             ▼
┌──────────────────────────────────────┐  ┌─────────────────────────┐
│ TẦNG ỨNG DỤNG & SUY LUẬN AI          │  │ TẦNG DỮ LIỆU ĐÁM MÂY    │
│ (APPLICATION TIER - FastAPI/Uvicorn) │  │ (PERSISTENCE TIER)       │
│ • OpenCV / Pillow Image Preprocess   │  │ • Firebase Authentication│
│ • YOLOv8s-cls Inference Engine       │  │ • Cloud Firestore NoSQL │
│ • 10 lớp phân loại ảnh                │  │   - collection: users   │
│ • 3 Categories Business Mapper       │  │   - users/{uid}/history │
└──────────────────────────────────────┘  └─────────────────────────┘
```

---

## Checkpoint phân loại đang sử dụng

`backend/weights/best.pt` là mô hình phân loại toàn ảnh. API `POST /api/predict` trả nhãn Top-1, tên tiếng Việt, độ tin cậy dự đoán, nhóm xử lý và hướng dẫn. Với checkpoint mặc định, `detections[].box` là mảng rỗng.

| Nhóm xử lý | Mã màu | Nhãn của checkpoint |
| --- | --- | --- |
| RECYCLABLE | `#22c55e` | `cardboard`, `glass`, `metal`, `paper`, `plastic` |
| NON_RECYCLABLE | `#64748b` | `biological`, `clothes`, `shoes`, `trash` |
| HAZARDOUS | `#ef4444` | `battery` |

Xem [cách chuẩn bị dữ liệu và đo Top-1/Top-5, độ trễ](document/3.6_Danh_Gia_Mo_Hinh.md). mAP@0.5 theo IoU dùng cho checkpoint phát hiện vật thể. Checkpoint phân loại hiện tại được đánh giá bằng Top-1/Top-5.

---

## 🚀 Hướng Dẫn Cài Đặt & Chạy Cục Bộ (Quick Start)

### 1. Yêu Cầu Môi Trường
* **Python:** 3.10 trở lên
* **Node.js:** 18.x trở lên
* **npm:** 9.x trở lên

### 2. Khởi Động Backend AI Service
```bash
# Di chuyển vào thư mục backend
cd backend

# Khởi tạo môi trường ảo Python
python -m venv venv
source venv/bin/activate  # Trên Linux/macOS
# venv\Scripts\activate   # Trên Windows

# Cài đặt các thư viện phụ thuộc
pip install -r requirements.txt

# Khởi chạy máy chủ FastAPI với Uvicorn
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```
Backend API sẽ hoạt động tại: `http://127.0.0.1:8000` (Swagger UI tại: `http://127.0.0.1:8000/docs`).

### 3. Khởi Động Frontend Web Client
```bash
# Di chuyển vào thư mục frontend
cd frontend

# Cài đặt các dependencies
npm install

# Khởi chạy môi trường phát triển Vite
npm run dev
```
Frontend sẽ hoạt động tại: `http://localhost:5173`.

Luôn mở frontend dev bằng `http://localhost:5173`. Trình duyệt lưu phiên đăng nhập và lịch sử cục bộ riêng cho từng origin, kể cả khi hai địa chỉ trỏ đến cùng máy. Nếu dữ liệu cũ nằm ở `127.0.0.1:5173`, hãy mở lại địa chỉ đó một lần, đăng nhập đúng tài khoản Firebase và mở Lịch sử để đồng bộ trước khi chuyển sang `localhost`.

#### Lịch sử quét và quyền Firestore

Tài khoản Firebase lưu lịch sử tại `users/{uid}/history/{id}`. Tài khoản cục bộ vẫn dùng `localStorage`. Lịch sử cục bộ cũ của tài khoản Firebase được chuyển từ khóa `history_<uid>` khi mở Lịch sử hoặc lưu lượt quét đầu tiên. Bản ghi ảnh cũ dùng URL `blob:` sẽ hiện ảnh giữ chỗ.

Trước khi dùng với dự án Firebase thật, thêm khối quy tắc lịch sử trong `firestore.rules` vào bộ quy tắc đang triển khai và giữ các quy tắc cho những collection khác. Firestore cho phép truy cập nếu bất kỳ quy tắc trùng đường dẫn nào cấp quyền, vì vậy hãy kiểm tra cả các quy tắc wildcard đang áp dụng cho đường dẫn này. Kiểm tra bằng hai tài khoản trước khi phát hành.

---

## Kiểm tra từ checkout sạch

Chạy từ thư mục gốc của clone, với Python và Node đã cài. Checkout dùng để kiểm tra không cần cấu hình Firebase thật. Xem [kết quả lần chạy trên 649f39f](evidence/part3/README.md) và chạy lại trên commit nộp.

### Frontend

```powershell
npm --prefix frontend ci
npm --prefix frontend run build
```

Nếu bước cài đặt thất bại, giữ nguyên thông báo lỗi để đối chiếu với manifest và lockfile trước khi chạy lại.

### Kiểm thử backend

```powershell
python -m venv .venv-part3
.\.venv-part3\Scripts\python.exe -m pip install -r backend/requirements-test.txt
.\.venv-part3\Scripts\python.exe -X utf8 backend/test_backend_e2e.py
.\.venv-part3\Scripts\python.exe -X utf8 backend/tests/test_location_api.py
```

Chạy hai script trong môi trường thử nghiệm, không cung cấp credentials Firebase, file `.env` thật hay cấu hình API bên ngoài. Script backend dùng FastAPI TestClient. Script vị trí dùng tệp JSON tạm và nhánh xác thực local.

---

## Demo với Firebase Emulator

Chế độ Emulator mặc định tắt. Để demo lịch sử với project thử nghiệm, chạy từ thư mục gốc khi đã cài Firebase CLI và Java:

```powershell
firebase emulators:start --only 'auth,firestore' --project demo-ecosort-history --config firebase.history-emulator.json
```

Mở cửa sổ khác ở thư mục gốc. Khởi động FastAPI cục bộ theo hướng dẫn ở trên, rồi chạy:

```powershell
$env:VITE_USE_FIREBASE_EMULATORS = '1'
$env:VITE_API_URL = 'http://127.0.0.1:8000/api'
npm --prefix frontend run dev
```

Mở `http://127.0.0.1:5173`. Chế độ dev này dùng project `demo-ecosort-history`, Auth cổng `9099`, Firestore cổng `8080` và bỏ nạp các file `.env*`. Để quay lại cấu hình Firebase thông thường, xóa biến bằng `Remove-Item Env:VITE_USE_FIREBASE_EMULATORS` rồi khởi động lại Vite.

---

## 👥 Tác Giả & Giấy Phép Bản Quyền (License)

* **Nhóm phát triển:** EcoSort AI Development Team
* **Mục đích:** Nghiên cứu khoa học, giáo dục ý thức môi trường và ứng dụng trí tuệ nhân tạo phục vụ cộng đồng.
* **Giấy phép:** MIT License.
