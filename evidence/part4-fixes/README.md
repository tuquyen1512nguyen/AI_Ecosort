# Minh chứng sửa luồng EcoSort AI

## Nhánh 1 — Hồ sơ dùng lịch sử theo UID

- **Nhánh thử nghiệm:** `codex/fix-profile-history-source`.
- **SHA từ git rev-parse HEAD:** `ff965e43624b8422cf1579136c5b0b0663f6c5cf`. Test chạy trên working tree của clone mới với hai file sửa, trước commit.
- **SHA mã nguồn của bản sửa:** `a2ffdb22db9e17b29908bfa44a2ab52e3a1c96b3`.
- **Phiên bản script Playwright:** Lần chạy dùng bản sửa chưa commit trên SHA nền `ff965e4`. Mở rộng `evidence/part1/verify-browser.cjs` được lưu trong cùng commit evidence với tài liệu này. Lệnh `git log -1 --format=%H -- evidence/part1/verify-browser.cjs` lấy SHA chính xác trong nhánh này.
- **SHA-256 diff hai file được kiểm thử:** `26c504e245eb264826525e0fec210140cb250b068b19e9b08ba0a182414dddef`.
- **Rules:** `firebase.history-emulator.json` trỏ đến `firestore.rules`, blob `43f7652ddae39a8fba2fcc7b7fda981355276bf6`. Emulator khởi động và nạp rules hiện có thành công. Phần siết rules người dùng và báo sai thuộc nhánh sau.
- **Thời gian Playwright:** 13:33:38 ngày 12/12/2026 đến 13:34:18 ngày 12/12/2026 (UTC+7, Asia/Bangkok).

| Lệnh hoặc bước kiểm tra | Kết quả |
| --- | --- |
| `npm ci` trong `frontend/`, clone mới | **Đạt**, exit 0. npm báo 12 lỗ hổng (1 low, 2 moderate, 8 high, 1 critical). |
| `npm run build` trong `frontend/` | **Đạt**, exit 0. Vite cảnh báo chunk lớn hơn 500 kB. |
| `firebase emulators:start --only 'auth,firestore' --project demo-ecosort-history --config firebase.history-emulator.json` | Emulator báo sẵn sàng trên localhost. Dịch vụ chạy nền trong khi kiểm thử. |
| `node --test frontend/tests/history.rules.test.mjs`, với `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080` | **Đạt 4/4**, exit 0. Các dòng `PERMISSION_DENIED` là kết quả dự kiến của ca phủ định. |
| Seed Admin bằng Firebase Admin SDK | **Đạt**, exit 0. Dùng Auth Emulator cổng 9099 để tạo/lấy tài khoản rồi ghi `users/{uid}` với `role: admin`, `status: active` vào Firestore Emulator cổng 8080. |
| `node evidence/part1/verify-browser.cjs` | **Đạt 5/5**, exit 0. Đặt `ECOSORT_EVIDENCE_DIR` sang thư mục artifact riêng để giữ ảnh Phần 1. |

Backend chạy bằng `python -X utf8 -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8000` với checkpoint trong clone và Python của venv đã dùng cho lần xác minh trước. Vite chạy bằng `node node_modules/vite/bin/vite.js --strictPort` từ `frontend/`, có `VITE_USE_FIREBASE_EMULATORS=1` và URL API localhost.

### Kết quả trình duyệt

Script giữ năm bước Phần 1 và mở rộng ca C để so tổng lượt giữa Lịch sử, Thống kê và Hồ sơ. Ca D xác nhận Hồ sơ của B hiển thị 0 lượt. Báo cáo, ảnh và kết quả gốc của Phần 1 được giữ nguyên.

```text
a PASS: A đăng nhập bằng Auth Emulator; /api/predict trả 200; lớp trả về: cardboard.
b PASS: Số thẻ trước/sau tải lại: 1/1; thẻ đầu vẫn là cardboard.
c PASS: Tổng lượt quét: 0 → 1 → 2. Lịch sử: 2; Hồ sơ: 2 lần.
d PASS: Lịch sử của B trống, Hồ sơ hiển thị 0 lượt. SDK đọc users/X9lSgKtGPqMoL2oSyv6QVkuIJDRb/history bằng phiên B trả permission-denied:
false for 'list' @ L5
e PASS: Chưa có số liệu theo schema mới.
```

Ảnh và video lần chạy mới được lưu cục bộ. Ca Hồ sơ đối chiếu lượt quét qua Lịch sử, Thống kê và Hồ sơ. Lệnh đọc vị trí được chặn trong ca này vì ngoài phạm vi sửa nguồn lịch sử. Ca Admin xác nhận dashboard hiện trạng thái thiếu tổng lượt quét, còn quyền quản trị trên Firestore thuộc nhánh rules.

### Giới hạn đã biết và việc chờ các nhánh sau

- Đăng ký/lưu hồ sơ lần đầu và lưu/xóa vị trí lần đầu chưa được kiểm thử ở nhánh này. Cũng chưa kiểm thử, đổi quyền Admin hoặc gửi/duyệt báo sai với rules mới. Các ca này chạy sau khi nhánh bảo vệ hồ sơ và nhánh báo sai được triển khai.
- Khóa bằng Firestore chỉ có hiệu lực ở rules dùng trạng thái đó. Firebase Auth và API backend chưa bị khóa theo trường này. API vị trí vẫn tin danh tính client ở chế độ local. Đồng bộ email trong `location_service.py` để lại cho lượt riêng.
- Phạm vi luồng báo sai tiếp theo yêu cầu tài khoản Firebase, giữ báo cáo cũ, bỏ nút xóa có chủ đích và lưu ý báo cáo thiếu `serverTimestamp` có thể không hiện. Vai trò Admin trong luồng mới phải dựa vào hồ sơ Firebase đã xác thực.
- EcoPoints tính ở trình duyệt chưa phải số dư đã xác minh. Dữ liệu lịch sử cũ ở collection cấp gốc được giữ nguyên.
