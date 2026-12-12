# Minh chứng Publish Firestore Rules & Smoke Test trên Firebase Production

> **Dự án Firebase:** `waste-detection-1868e` (Cloud Firestore database `(default)`)  
> **Thời điểm hoàn tất kiểm chứng:** `13/12/2026 01:14 (UTC+7)`  
> **Tệp rules đã publish:** [`firestore.rules`](../../firestore.rules) (SHA-256 LF blob Git: `2efaa2b228797c69c3c5d566e9afdff67e5a6cddb73760b3e0ae0624df62229c`)  
> **Chế độ chạy Frontend:** Mặc định kết nối Firebase thật (không đặt `VITE_USE_FIREBASE_EMULATORS`) + Backend FastAPI cục bộ (`http://127.0.0.1:8000`).

---

## 1. Quy trình Publish & Backup

- [x] Đã sao lưu bộ Firestore Security Rules trước khi publish (lưu cục bộ ngoài Git công khai để sẵn sàng rollback nếu phát sinh lỗi).
- [x] Đã dán toàn bộ 97 dòng từ [`firestore.rules`](../../firestore.rules) vào **Firebase Console → Firestore Database `(default)` → Rules** và bấm **Publish** thành công.
- [x] Đã xác nhận tài khoản Admin thật trong **Authentication → Users** và hồ sơ `users/<ADMIN_UID>` có `role: "admin"` và `status != "locked"`.

---

## 2. Kết quả Smoke Test thực tế (2 tài khoản A/B & Admin)

| STT | Kịch bản kiểm thử trên Firebase thật | Tài khoản | Kết quả |
| :---: | :--- | :---: | :---: |
| 1 | Đăng ký / đăng nhập tài khoản Firebase thật, quét 1 ảnh rác qua `POST /api/predict` | User A | **Đạt (PASS)** |
| 2 | Mở `/history`, tải lại trang (F5) → giữ nguyên lượt quét đã lưu tại `users/{uid}/history` | User A | **Đạt (PASS)** |
| 3 | Đối chiếu `/statistics` và `/profile` → số lượt quét khớp 100% với `/history` | User A | **Đạt (PASS)** |
| 4 | Gửi báo cáo nhận diện sai từ `ReportModal` (10 lớp chuẩn) lên `misclassifications` | User A | **Đạt (PASS)** |
| 5 | Mở `/admin/feedback`, tìm đúng báo cáo mới, duyệt `APPROVED`, tải lại trang (F5) giữ trạng thái và xuất JSON | Admin | **Đạt (PASS)** |
| 6 | Đăng nhập tài khoản khác, kiểm tra `/history`, `/statistics`, `/profile` hiển thị 0 lượt (cách ly hoàn toàn với A) và bị chặn khi vào `/admin` | User B | **Đạt (PASS)** |

---

## 3. Kết luận

- Toàn bộ 6/6 luồng smoke test trên môi trường Firebase production (`waste-detection-1868e`) hoạt động ổn định, không cần rollback.
- Các bài kiểm thử tự động đi kèm trên cùng phiên bản mã nguồn:
  - Backend E2E (`backend/test_backend_e2e.py`): **8/8 PASS**
  - Backend User Location (`backend/tests/test_location_api.py`): **10/10 PASS**
  - Frontend production build (`npm --prefix frontend run build`): **Thành công, 0 cảnh báo, toàn bộ chunk < 500 kB**
  - Model Evaluation ([`evidence/part7-model-eval/`](../part7-model-eval/)): **Top-1 98.33%**, **Top-5 99.67%**, **Inference Median 27.22 ms**, **HTTP Median 46.16 ms**
