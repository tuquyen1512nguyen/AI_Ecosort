# Phần 3 — Kiểm tra từ checkout sạch

- **Commit gốc được chạy thử:** `649f39ff38596823ce73482d9039c0e9ba7dca6f` từ `git rev-parse HEAD`.
- **Bắt đầu kiểm tra:** 07/12/2026, khoảng 14:26 (UTC+7, Asia/Bangkok).
- **Ghi nhận kết quả:** 14:36:43 ngày 07/12/2026 (UTC+7, Asia/Bangkok).
- **Môi trường:** Windows NT `10.0.26300.0`, Node.js `v22.15.0`, npm `10.9.2`, Python `3.10.11`, pip `23.0.1`.
- **Phạm vi:** Clone mới, nhánh `codex/clean-checkout-verification`. Git báo checkout sạch trước khi chạy và chưa có `frontend/node_modules`. Ba thay đổi Emulator ở checkout gốc nằm ngoài clone này.
- **Chạy lại trên commit nộp cuối cùng.** Lần kiểm tra này dùng commit gốc nêu trên, bổ sung khai báo dependency kiểm thử và hướng dẫn trong working tree của clone. Các lần chạy frontend dùng manifest và lockfile nguyên trạng của commit gốc.

## Lệnh và kết quả

| Lệnh | Thư mục | Kết quả |
| --- | --- | --- |
| `git rev-parse HEAD`, `git status --short` | Gốc clone | **Đạt.** Đúng commit gốc, checkout sạch. |
| `npm ci` | `frontend/` | **Không đạt**, exit 1, `ERESOLVE`. |
| `npm run build` | `frontend/` | **Không đạt**, exit 1, không có executable `vite` sau khi bước cài thất bại. |
| `python -m venv .venv-part3` | Gốc clone | **Đạt.** Tạo venv mới với Python 3.10.11. |
| `.\.venv-part3\Scripts\python.exe -m pip --disable-pip-version-check install -r backend/requirements-test.txt` | Gốc clone | **Đạt**, exit 0. Cài được `httpx 0.28.1` và các dependency backend. |
| `python -X utf8 backend/test_backend_e2e.py` | Gốc clone, Python từ venv | **Đạt 6/6**, exit 0. |
| `python -X utf8 backend/tests/test_location_api.py` | Gốc clone, Python từ venv | **Đạt 9/9**, exit 0. |

## Frontend — lỗi nguyên văn

`npm ci`:

```text
npm error code ERESOLVE
npm error ERESOLVE could not resolve
npm error
npm error While resolving: ecosort-frontend@1.0.0
npm error Found: lucide-react@0.511.0
npm error node_modules/lucide-react
npm error   lucide-react@"^0.344.0" from the root project
npm error
npm error Could not resolve dependency:
npm error lucide-react@"^0.344.0" from the root project
npm error
npm error Conflicting peer dependency: react@18.3.1
npm error node_modules/react
npm error   peer react@"^16.5.1 || ^17.0.0 || ^18.0.0" from lucide-react@0.344.0
npm error   node_modules/lucide-react
npm error     lucide-react@"^0.344.0" from the root project
npm error
npm error Fix the upstream dependency conflict, or retry
npm error this command with --force or --legacy-peer-deps
npm error to accept an incorrect (and potentially broken) dependency resolution.
npm error
npm error
npm error For a full report see:
npm error C:\Users\Laptop K1\AppData\Local\npm-cache\_logs\2026-12-07T07_26_05_713Z-eresolve-report.txt
npm error A complete log of this run can be found in: C:\Users\Laptop K1\AppData\Local\npm-cache\_logs\2026-12-07T07_26_05_713Z-debug-0.log
```

`npm run build`:

```text
> ecosort-frontend@1.0.0 build
> vite build

'vite' is not recognized as an internal or external command,
operable program or batch file.
```

## Phương án frontend chờ duyệt

Lockfile đang ghim React 19.2.6, React DOM 19.2.6, React Router DOM 7.15.1, Firebase 12.13.0, Lucide React 0.511.0, plugin React 4.7.0 và Vite 6.4.2. Manifest khai báo dải phiên bản khác với phần phụ thuộc gốc trong lockfile. `react-webcam` là dải duy nhất khớp trong lần kiểm tra.

Đề xuất đồng bộ các dải phiên bản trong manifest theo manifest gốc ghi trong lockfile, vì đây là bộ phụ thuộc đã dùng cho lần demo Phần 1. Sau khi được duyệt, chạy lại `npm ci` và `npm run build` từ một checkout sạch để xác minh chính lockfile đó. Nếu nhóm chủ đích giữ các major version trong manifest hiện tại, cần tái tạo lockfile theo manifest rồi chạy lại build và kiểm thử trình duyệt vì bộ phụ thuộc sẽ thay đổi.

## Backend — kết quả nguyên văn

Dùng Python trong `.venv-part3`, biến dự án giả `demo-ecosort-part3`, checkpoint trong clone và cấu hình xác thực local của bài test. Không cung cấp thông tin xác thực Firebase hay nạp file `.env` thật. Các phiên bản được pip resolve trong lần chạy gồm FastAPI 0.162.5, Starlette 1.7.0, httpx 0.28.1, Ultralytics 8.4.229, Torch 2.14.1 và firebase-admin 7.8.0.

`python -X utf8 backend/test_backend_e2e.py`:

```text
C:\Users\Laptop K1\AppData\Local\Temp\ecosort-part3-7837feaec3214a69ab23eb349c248f9d\.venv-part3\lib\site-packages\fastapi\testclient.py:1: StarletteDeprecationWarning: Using `httpx` with `starlette.testclient` is deprecated; install `httpx2` instead.
  from starlette.testclient import TestClient as TestClient  # noqa
======================================================================
🚀 BẮT ĐẦU CHẠY BỘ KIỂM THỬ KẾT NỐI HỆ THỐNG ECO-SORT AI...
======================================================================
[EcoSort AI] Đang tải mô hình YOLOv8 từ: C:\Users\Laptop K1\AppData\Local\Temp\ecosort-part3-7837feaec3214a69ab23eb349c248f9d\backend\weights\best.pt
[EcoSort AI] Mô hình đã sẵn sàng với 10 lớp nhận diện.

[TEST 1 PASSED] /api/health phản hồi chính xác, mô hình đã nạp 10 lớp.

[TEST 2 PASSED] Mô hình chứa chính xác 10 lớp: ['battery', 'biological', 'cardboard', 'clothes', 'glass', 'metal', 'paper', 'plastic', 'shoes', 'trash']

[TEST 3 PASSED] Toàn bộ 10 lớp được phân bổ chuẩn xác vào 3 nhóm môi trường.

[TEST 4 PASSED] /api/predict suy luận thành công: Đồ Nhựa Tái Chế (plastic) - Độ tin cậy: 26.08%

[TEST 5 PASSED] Backend chặn đúng tệp không hợp lệ với mã lỗi 400.

[TEST 6 PASSED] /api/me hoạt động và route lịch sử cũ đã được gỡ.

======================================================================
🎉 TẤT CẢ 6 BÀI KIỂM THỬ ĐÃ VƯỢT QUA 100%! HỆ THỐNG HOẠT ĐỘNG HOÀN HẢO!
======================================================================
```

`python -X utf8 backend/tests/test_location_api.py`:

```text
C:\Users\Laptop K1\AppData\Local\Temp\ecosort-part3-7837feaec3214a69ab23eb349c248f9d\.venv-part3\lib\site-packages\firebase_admin\__init__.py:29: FutureWarning: Support for Python 3.10 in firebase-admin is deprecated and will be dropped in a future minor release. Please upgrade to Python 3.11 or higher to continue receiving updates.
  _python_version_support.check_python_version()
C:\Users\Laptop K1\AppData\Local\Temp\ecosort-part3-7837feaec3214a69ab23eb349c248f9d\.venv-part3\lib\site-packages\google\api_core\_python_version_support.py:212: FutureWarning: You are using a non-supported Python version (3.10.11). Google will not post any further updates to google.api_core supporting this Python version. Please upgrade to the latest Python version, or at least Python 3.11, and then update google.api_core.
  warnings.warn(message, FutureWarning)
C:\Users\Laptop K1\AppData\Local\Temp\ecosort-part3-7837feaec3214a69ab23eb349c248f9d\.venv-part3\lib\site-packages\google\api_core\_python_version_support.py:212: FutureWarning: You are using a non-supported Python version (3.10.11). Google will not post any further updates to google.cloud.firestore_v1 supporting this Python version. Please upgrade to the latest Python version, or at least Python 3.11, and then update google.cloud.firestore_v1.
  warnings.warn(message, FutureWarning)
ALL 9 USER LOCATION API TESTS PASSED!
```

Các cảnh báo Starlette về vòng đời `httpx` trong TestClient và cảnh báo hỗ trợ Python 3.10 được giữ trong kết quả. Tỷ lệ 100% do script in chỉ nói về sáu bài test. Độ tin cậy 26,08% là điểm cho một ảnh tổng hợp, không phải độ chính xác đã đo của mô hình.

## Đối chiếu tiêu chí hoàn thành

- **Đạt:** Checkout sạch đúng SHA, dùng virtualenv mới và ghi nguyên văn kết quả frontend.
- **Chưa đạt:** Cài/build frontend trên bản 649f39f. Chờ duyệt chỉnh dependency, sau đó chạy lại cả hai lệnh.
- **Đạt:** Cài dependencies trong virtualenv sạch và chạy cả hai script backend, đạt 6/6 và 9/9.
- **Đạt:** Có lệnh chạy và kết quả thực tế trong README và hồ sơ bằng chứng.
- **Còn phải chạy lại:** Kiểm tra trên commit nộp cuối cùng và lưu chứng cứ với SHA mới nếu nhóm squash merge.
