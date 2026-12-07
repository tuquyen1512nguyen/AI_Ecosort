# Minh chứng trình duyệt Phần 1 — Lịch sử quét

**Kết quả: 5/5 bước đạt.** Playwright chạy từ **14:02:39 đến 14:02:47 ngày 07/12/2026 (UTC+7, Asia/Bangkok)**. Lệnh `git rev-parse HEAD` trả về `c48af283574ead81af566e32b894daf4ae310b9c`. Bản chạy gồm commit đó và [patch kết nối Emulator](emulator-demo.patch) trong working tree. Firestore dùng rules trong repo.

## Kết quả thực tế

| Bước | Kết quả mong đợi | Kết quả thực tế | Đạt/Không đạt | Ảnh |
|---|---|---|---|---|
| a · Đăng nhập và quét với A | Đăng nhập bằng Auth Emulator, tải ảnh và nhận kết quả từ FastAPI. | A đăng nhập bằng Auth Emulator. `POST /api/predict` trả HTTP `200`, lớp `cardboard`. | Đạt | [a.png](artifacts/screenshots/a.png) |
| b · Tải lại Lịch sử | Lượt quét vẫn xuất hiện sau khi tải lại. | Số thẻ trước và sau tải lại là `1/1`. Thẻ đầu vẫn là `cardboard`. | Đạt | [b.png](artifacts/screenshots/b.png) |
| c · Kiểm tra Thống kê | Tổng lượt tăng khi quay về Thống kê sau mỗi lần quét, không cần F5. | Tổng lượt `0 → 1 → 2`. Hai lần quay về Thống kê đều qua liên kết trong ứng dụng. | Đạt | [c.png](artifacts/screenshots/c.png) |
| d · Cách ly A và B | B thấy lịch sử của mình trống. Lệnh đọc trực tiếp lịch sử A bằng phiên B bị từ chối. | Giao diện Lịch sử của B trống. Firebase SDK trả mã `permission-denied` và thông báo bên dưới. | Đạt | [d.png](artifacts/screenshots/d.png) |
| e · Dashboard Admin | Hiển thị “Chưa có số liệu theo schema mới.” | Dashboard hiển thị đúng thông báo ở chỉ số lượt quét. | Đạt | [e.png](artifacts/screenshots/e.png) |

Lỗi nguyên văn của lần thử đọc chéo `users/TMniTNU8Fm1GOPhbKA0oWkzIky6W/history` bằng phiên B:

```text
permission-denied
false for 'list' @ L5
```

Video cả lượt chạy được lưu cục bộ tại `evidence/part1/artifacts/video/part1.webm`. Thư mục video bị loại khỏi Git. Kết quả từng ca và giờ UTC do script ghi vào `evidence/part1/artifacts/results.json`.

## Lệnh đã chạy và cách tái lập

Demo dùng Chrome với Playwright `1.58.2`, FastAPI cục bộ và project giả `demo-ecosort-history`. Ảnh đầu vào là [fixture minh họa hộp carton](samples/cardboard.png) do nhóm chạy kiểm thử tạo cho luồng tải ảnh. Kết quả của ảnh này minh chứng luồng lưu lịch sử và không dùng để đánh giá chất lượng mô hình.

Trên checkout của commit được kiểm thử, lấy thư mục bằng chứng từ commit evidence rồi áp dụng patch nếu cấu hình demo chưa có:

```powershell
git apply --unidiff-zero evidence/part1/emulator-demo.patch
```

Từ thư mục gốc, mở các cửa sổ PowerShell riêng cho từng dịch vụ:

```powershell
# Cửa sổ 1 — Auth Emulator và Firestore Emulator với rules trong repo
firebase emulators:start --only 'auth,firestore' --project demo-ecosort-history --config firebase.history-emulator.json
```

```powershell
# Cửa sổ 2 — giao diện demo, cờ này bỏ nạp mọi file .env*
Set-Location frontend
$env:VITE_USE_FIREBASE_EMULATORS = '1'
$env:VITE_API_URL = 'http://127.0.0.1:8000/api'
npm run dev -- --strictPort
```

```powershell
# Cửa sổ 3 — chạy với Python đã có dependencies backend
Set-Location backend
$env:PYTHONUTF8 = '1'
$env:YOLO_CONFIG_DIR = Join-Path $env:TEMP 'ecosort-part1-yolo'
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

```powershell
# Cửa sổ 4 — từ thư mục gốc
$demoTools = Join-Path $env:TEMP 'ecosort-part1-playwright'
npm install --prefix $demoTools --no-audit --no-fund playwright@1.58.2
node (Join-Path $demoTools 'node_modules/playwright/cli.js') install ffmpeg
$env:ECOSORT_PLAYWRIGHT = Join-Path $demoTools 'node_modules/playwright'
node evidence/part1/verify-browser.cjs
```

Chạy với bộ nhớ Emulator mới để tái lập số đếm `0 → 1 → 2`. Script tạo ba tài khoản thử nếu chưa có, đợi trạng thái hiển thị của từng bước, chụp ảnh kể cả khi assertion thất bại và chặn yêu cầu trình duyệt ra ngoài `127.0.0.1`. Firebase thật và các file `.env` nằm ngoài phạm vi lần chạy này. Số liệu tổng hợp Admin vẫn là việc tồn đọng; bước e xác nhận giao diện mô tả đúng trạng thái đó.
