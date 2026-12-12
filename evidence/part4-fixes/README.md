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

## Nhánh 2 — Bảo vệ hồ sơ và quyền Admin

- Nhánh thử nghiệm `codex/harden-user-rules`, SHA nền `d8fd98c7b67db4110e485cb55103fd771547c4e6`. Các lệnh chạy trong clone riêng trên bản sửa chưa commit. Cả `a2ffdb2` và `ce89c59` trả exit 0 khi kiểm tra tổ tiên của `origin/main`.
- Playwright bắt đầu lúc 16:05:29 ngày 12/12/2026 (UTC+7). Windows, Node v22.15.0, npm 10.9.2, Python 3.10.11. Backend dùng venv kiểm thử của lượt trước và source trong clone mới.
- `firebase.history-emulator.json` trỏ đến `firestore.rules` của nhánh. SHA-256 của rules là `EBB4632B9063FE0256AB8E0795044D0807F64B84B496CC406459F2E42C68A752`. Emulator nạp và biên dịch rules thành công. Các dòng `PERMISSION_DENIED` trong ca phủ định là kết quả dự kiến.

| Lệnh hoặc bước kiểm tra | Exit code | Kết quả |
| --- | ---: | --- |
| `npm ci` trong `frontend/` | 0 | Đạt. npm báo `12 vulnerabilities (1 low, 2 moderate, 8 high, 1 critical)`. |
| `npm run build` trong `frontend/` | 0 | Đạt. Vite báo `Some chunks are larger than 500 kB after minification`. |
| `firebase emulators:start --only 'auth,firestore' --project demo-ecosort-history --config firebase.history-emulator.json` | — | Sẵn sàng trên localhost. Dịch vụ giữ mở trong khi kiểm thử. |
| `node --test frontend/tests/history.rules.test.mjs frontend/tests/user-and-report.rules.test.mjs` với `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080` | 0 | 37/37, trượt 0. Hồ sơ 21, báo sai 12, lịch sử 4. Context đăng nhập có token email. |
| Seed quyền Admin bằng Firebase Admin SDK trên Auth/Firestore Emulator | 0 | Hồ sơ Admin có `role: admin` và trạng thái cũ `Hoạt động`. |
| `node evidence/part4-fixes/verify-user-rules.cjs` | 0 | 3/3. Đăng ký với email có chữ hoa, đăng nhập lại và lưu hồ sơ; lưu/xóa vị trí lần đầu; Admin đổi quyền, khóa/mở khóa tài khoản khác, và bị từ chối khi tự hạ quyền. |
| `node evidence/part1/verify-browser.cjs` | 0 | 5/5. Lượt quét còn sau tải lại; tổng ở Lịch sử, Thống kê và Hồ sơ cùng là 2; B bị từ chối đọc lịch sử A; Admin thấy thông báo chưa có số liệu theo schema mới. |
| `python -X utf8 backend/test_backend_e2e.py` | 0 | 6/6. |
| `python -X utf8 backend/tests/test_location_api.py` | 0 | 9/9. SDK cảnh báo về hỗ trợ Python 3.10. |

Playwright dùng Vite với `VITE_USE_FIREBASE_EMULATORS=1` và `VITE_API_URL=http://127.0.0.1:8000/api`. Backend chạy với checkpoint trong clone và kết nối Auth/Firestore Emulator qua Admin SDK. Báo cáo và ảnh Phần 1 giữ nguyên. Ca báo sai kiểm tra ở lớp rules, giao diện và xuất JSON thuộc nhánh tiếp theo.

Ghi nhận cho Phần 5: PR #15 đã merge, giữ SHA, review **NHÓM BỔ SUNG**. Hồ sơ gộp `NON_RECYCLABLE` và `UNKNOWN` trong cách tính điểm, còn Thống kê đếm `NON_RECYCLABLE` riêng. Tổng lượt khớp, số theo loại có thể khác khi có `UNKNOWN`.

### Kiểm tra bổ sung trước commit (12/12/2026, UTC+7)

- 16:23, chạy lại lệnh rules ở bảng trên trên cùng SHA nền và cùng file rules. **40/40**, exit 0 (23 hồ sơ, 13 báo sai, 4 lịch sử). Ba ca thêm xác nhận hồ sơ cũ thiếu `createdAt`, `ecoPoints`, `status`; tài khoản có phiên Auth nhưng thiếu document hồ sơ; và payload duyệt cũ dùng `reviewedBy`. Hai lần ghi APPROVED/REJECTED đều trả `permission-denied`, bản ghi vẫn PENDING.
- Chạy lại `node evidence/part4-fixes/verify-user-rules.cjs`, **3/3**, exit 0. Test xóa document bằng quyền seed Emulator trước khi bấm Lưu hồ sơ và trước khi bấm Lưu vị trí để kiểm tra khôi phục từ phiên Firebase Auth đã tồn tại.
- Chạy kiểm tra chẩn đoán Playwright riêng trên Admin với báo cáo seed. Lần đầu exit 1: `locator.click: Timeout 15000ms exceeded.` vì script dùng sai tab. Sau khi đổi sang tab Kiểm Duyệt AI, exit 0, 4/4 ca kiểm tra, trong đó ca chẩn đoán tái hiện lỗi: nút Duyệt, Từ chối và Xóa đều hiện thông báo thành công trong khi Firestore giữ bản ghi ở PENDING. Kết quả này xác nhận lỗi giao diện, chưa xác nhận chức năng báo sai hoạt động.
- Chỉ publish Console sau khi nhánh 2 và nhánh 3 đều merge, và sau khi Playwright cho luồng báo sai chạy đạt trên bản tích hợp với Emulator.

### Kiểm tra bổ sung trước khi tạo ba commit

Ngày 12/12/2026, lúc 16:43 (UTC+7), chạy lại bộ rules trên Auth/Firestore Emulator. Exit 0, 45/45 ca đạt (28 hồ sơ, 13 báo sai, 4 lịch sử). Năm ca bổ sung nhận permission-denied như dự kiến: owner sửa uid, createdAt hoặc ecoPoints; Admin đặt role hoặc status ngoài danh sách cho phép.

## Nhánh 3 — Gửi và kiểm duyệt báo cáo sai

- Nhánh `codex/fix-misclassification-flow`, SHA nền `ceeff9cc4903e2ffa9c6e3616cdde613f905642c` (merge PR #16). Kiểm thử trên worktree của nhánh với bản sửa chưa commit. Rules và cấu hình Emulator giữ nguyên từ nhánh 2.
- Chạy ngày 12/12/2026, khoảng 16:52–16:57 (UTC+7). Hồi quy Playwright cuối bắt đầu lúc 16:56:40. Vite của nhánh chạy với `VITE_USE_FIREBASE_EMULATORS=1` tại cổng 5174 và gọi API thử nghiệm cổng 8000. Auth/Firestore Emulator cổng 9099/8080, project `demo-ecosort-history`. Seed Admin qua Firebase Admin SDK trong project Emulator, với trạng thái `Hoạt động`.

| Lệnh hoặc bộ kiểm tra | Exit code | Kết quả |
| --- | ---: | --- |
| `npm ci` trong `frontend/` ở worktree sạch | 0 | Cài thành công. npm báo 12 lỗ hổng (1 low, 2 moderate, 8 high, 1 critical). |
| `npm run build` trong `frontend/`, chạy lại sau thay đổi cuối | 0 | Vite cảnh báo chunk lớn hơn 500 kB. |
| `node --test frontend/tests/history.rules.test.mjs frontend/tests/user-and-report.rules.test.mjs`, `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080` | 0 | 45/45, 0 trượt. |
| `node evidence/part4-fixes/verify-misclassification.cjs` | 0 | 5/5, gồm khách/local, gửi đúng schema, Admin duyệt và xuất JSON, từ chối, và hai lần ghi bị Firestore từ chối khi thu hồi quyền. |
| `node evidence/part1/verify-browser.cjs` | 0 | 5/5. Tổng lượt ở Lịch sử, Thống kê và Hồ sơ cùng là 2. |
| `node evidence/part4-fixes/verify-user-rules.cjs` | 0 | 3/3, gồm phục hồi hồ sơ, vị trí và quản trị. |
| `python -X utf8 backend/test_backend_e2e.py` | 0 | 6/6. |
| `python -X utf8 backend/tests/test_location_api.py` | 0 | 9/9. SDK cảnh báo về hỗ trợ Python 3.10. |

Hai script hồi quy Playwright ở bảng được nạp qua wrapper kiểm thử cục bộ, chỉ thay cổng Vite từ 5173 sang 5174 và dùng email ngẫu nhiên cho A/B của Phần 1 để giữ cách ly dữ liệu. Backend chạy source từ worktree này khi kiểm thử E2E và vị trí, dùng lại venv kiểm thử. Kiểm tra build theo từng SHA commit thực hiện sau khi duyệt commit.

Đã đọc lại document từ Firestore sau khi gửi, duyệt và từ chối. Báo cáo thiếu `serverTimestamp` vẫn hiện. JSON chứa đúng danh sách trường đã kiểm. Khi quyền Admin bị thu hồi, cả hai thao tác báo `Không thể cập nhật báo cáo: permission-denied`, Firestore và giao diện giữ trạng thái `REJECTED`. Nút xóa đã bỏ có chủ đích.

Lần Playwright đầu exit 1, 1/5. Lỗi nút gửi cho khách: `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: false !== true`. Bước chuyển Admin gặp `locator.click: Timeout 15000ms exceeded.` vì test chưa đóng modal, hai bước sau thiếu dữ liệu từ bước Admin. Lần thứ hai exit 1: `locator.waitFor: Timeout 15000ms exceeded.` khi chờ báo cáo cũ; import `getDocsFromServer` và `serverTimestamp` chưa được cập nhật. Sau khi sửa và chạy lại toàn bộ, kết quả cuối như bảng.

Dữ liệu ở collection cũ `reports` giữ nguyên. Quy trình publish Console chỉ thực hiện sau khi nhánh 2 và 3 đã merge và Playwright báo sai đạt trên bản tích hợp với Emulator.

### Kiểm tra sau khi duyệt diff nhánh 3

- Ngày 12/12/2026, khoảng 17:04 (UTC+7), trên SHA nền ceeff9c và bản sửa được duyệt trước commit. Chạy `node evidence/part4-fixes/verify-misclassification.cjs` trên Emulator: exit 0, 6/6, 0 trượt.
- Gửi báo cáo mà không đổi lý do hay danh mục thành công. Firestore lưu `reason: wrong_item`, `suggestedClass: Chưa nêu`, `suggestedCategory: RECYCLABLE` và `status: PENDING`. Nút Đóng trên màn hình thành công đóng modal.
- Ảnh kiểm thử cho 99.94% ở trang Quét, Firestore lưu số 99.94 và giao diện Admin hiển thị 99.94%. Backend đã đổi xác suất sang phần trăm trước khi trả API. Nút mở báo sai đã bỏ chữ cộng 5 điểm.
