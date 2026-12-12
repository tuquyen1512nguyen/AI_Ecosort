# Kiểm tra tích hợp sau PR #17

> SHA mã nguồn đã kiểm thử: `dfe4230ce36075c818aefebc1b97cdcf2282c6ce`. Kiểm tra chạy trên Firebase Emulator. Kết quả chưa kiểm chứng Firebase thật. Commit bàn giao sau SHA này chỉ thêm hoặc cập nhật evidence.

- `SHA_TICH_HOP=dfe4230ce36075c818aefebc1b97cdcf2282c6ce`. `git fetch origin` rồi `git rev-parse origin/main` xác nhận đây là đầu main khi bắt đầu. `git merge-base --is-ancestor <SHA> SHA_TICH_HOP` trả exit 0 cho `7a62b89`, `5a26368`, `97ff029`, `a321899`, `ce06c1c`. Git log xác nhận PR #17 và #16 là merge commit, giữ SHA.
- Checkout tách HEAD đúng SHA trong clone mới từ GitHub. `git status --porcelain` ban đầu trống. Không mang node_modules, venv hoặc thay đổi cục bộ từ checkout trước. Thư mục log, venv và artifact trình duyệt nằm ngoài repo.
- Windows 11 Home, Node v22.15.0, npm 10.9.2, Python 3.12.7. Bắt đầu lúc 17:12 ngày 12/12/2026, UTC+7.
- Dùng Auth và Cloud Firestore Emulator qua loopback. Các kết quả dưới đây chưa kiểm chứng Firebase thật.

| Lệnh hoặc bước | Thời điểm (UTC+7) | Exit | Kết quả |
| --- | --- | ---: | --- |
| `npm --prefix frontend ci` | 17:12 | 0 | Cài 156 gói, audit 157 gói. |
| `npm --prefix frontend run build`, bỏ `VITE_USE_FIREBASE_EMULATORS` | 17:12 | 0 | Vite 6.4.2, bundle `index-eAqdwMb9.js`. |
| Kiểm tra bundle mặc định bằng Node đọc `frontend/dist/assets/*.js` | 17:14 | 0 | Domain Auth mặc định có trong bundle. Không có project `demo-ecosort-history`, endpoint Auth `127.0.0.1:9099` hoặc cấu hình Firestore `127.0.0.1`, cổng 8080. Đây là kiểm tra artifact tĩnh, không gọi Firebase thật. |
| `py -3.12 -m venv <venv-mới>` | 17:13 | 0 | Venv mới. |
| `python -m pip install --no-cache-dir -r backend/requirements-test.txt` | 17:13–17:21 | 0 | Cài thành công, gồm httpx 0.28.1. |
| `python -X utf8 backend/test_backend_e2e.py` | 17:21 | 0 | 6/6. |
| `python -X utf8 backend/tests/test_location_api.py` | 17:21 | 0 | 9/9. |
| `firebase emulators:start --only 'auth,firestore' --project demo-ecosort-history --config firebase.history-emulator.json` | 17:19–17:20 | — | Dịch vụ nền sẵn sàng tại 9099 và 8080, không thoát trong lúc kiểm thử. Config trỏ đúng `firestore.rules` của clone. |
| `node --test frontend/tests/history.rules.test.mjs frontend/tests/user-and-report.rules.test.mjs` | 17:20 | 0 | 45/45, 0 trượt. 28 ca hồ sơ, 13 báo sai, 4 lịch sử. |
| Seed Admin bằng Firebase Admin SDK rồi khởi động FastAPI trên port 8000 | 17:22 | — | Seed thành công với `role: admin` và `status: Hoạt động`. FastAPI báo healthy và đã nạp checkpoint 10 lớp. |
| `node evidence/part1/verify-browser.cjs` | 17:22 | 0 | 5/5. Lịch sử giữ lượt quét sau reload. |
| `node evidence/part4-fixes/verify-user-rules.cjs` | 17:22 | 0 | 3/3. |
| `node evidence/part4-fixes/verify-misclassification.cjs` | 17:22 | 0 | 6/6. |
| `node evidence/part6-integration/verify-integrated.cjs` | 17:23 | 0 | 5/5 mốc, một lượt chạy liên tục. |

## Môi trường Emulator

`firebase.history-emulator.json` trỏ `firestore.rules`. SHA-256 của file checkout Windows là `3373043ff4f848a15f5fc8ce60539dcf384e18d047d4caa3bfec06c522bac0da`. Nội dung đối chiếu với blob Git khớp sau khi chuẩn hóa CRLF. Emulator khởi động thành công và rules được thực thi qua các ca cho phép và từ chối.

- Rules dùng `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080`. Backend dùng thêm `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`, project `demo-ecosort-history` và Admin SDK trỏ localhost với `AnonymousCredentials`.
- Từ `frontend/`, chạy `node node_modules/vite/bin/vite.js --strictPort` với `VITE_USE_FIREBASE_EMULATORS=1` và `VITE_API_URL=http://127.0.0.1:8000/api`. Các ca browser dùng `ECOSORT_BASE_URL=http://127.0.0.1:5173`, Playwright từ bộ cài cục bộ và chặn truy cập ngoài loopback. `ECOSORT_EVIDENCE_DIR` lưu artifact Phần 1 ra ngoài repo.
- Kịch bản tích hợp kiểm tra A đăng ký và đăng nhập lại, quét một ảnh, Lịch sử giữ lượt sau reload, Thống kê và Hồ sơ đều hiển thị 1 lượt, A gửi báo cáo và Admin duyệt. Đọc lại Firestore xác nhận `APPROVED`, UID người gửi, UID Admin và thời gian duyệt. B thấy 0 lượt và hai lần đọc chéo lịch sử/báo cáo đều trả `permission-denied`.

## Cảnh báo và kết quả từ chối dự kiến

```text
12 vulnerabilities (1 low, 2 moderate, 8 high, 1 critical)
(!) Some chunks are larger than 500 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rollupOptions.output.manualChunks to improve chunking: https://rollupjs.org/configuration-options/#output-manualchunks
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
[notice] A new release of pip is available: 24.2 -> 26.3.1
!  emulators: It seems that you are running multiple instances of the emulator suite for project demo-ecosort-history. This may result in unexpected behavior.
!  emulators: The Emulator UI is not starting, either because none of the running emulators have a UI component or the Emulator UI cannot determine the Project ID. Pass the --project flag to specify a project.
```

Auth/Firestore đều báo sẵn sàng trên cổng của phiên mới. Lỗi từ chối trong các ca âm là kết quả dự kiến. Hồi quy Phần 1 ghi `permission-denied: false for 'list' @ L58`. Hai lần kiểm duyệt sau khi thu hồi quyền đều hiện `Không thể cập nhật báo cáo: permission-denied`. Không có ca kiểm thử thất bại trong lần tích hợp này.

Xem [kế hoạch publish và rollback](publish-rules.md) trước khi thao tác Console, và [kết quả smoke test trên Firebase thật](production-smoke-test.md) sau khi publish.
