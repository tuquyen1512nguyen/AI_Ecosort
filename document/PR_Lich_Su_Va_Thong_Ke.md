# Đồng bộ Thống kê với lịch sử quét theo tài khoản

## Lỗi

Lịch sử đã chuyển sang `users/{uid}/history`, nhưng Thống kê và dashboard Admin vẫn đọc `history` cấp gốc. Thống kê còn truy vấn danh sách người dùng và tải dữ liệu một lần lúc mở trang, nên không theo dõi tài khoản hiện tại.

## Cách sửa

- Thống kê dùng `getHistory(uid)` để lấy dữ liệu cùng nguồn với trang Lịch sử. Mỗi UID có một phiên hiển thị riêng. Kết quả tải cũ bị bỏ qua khi rời trang hoặc đổi tài khoản. Trang tự tải lại khi trở về từ Quét và có nút Làm mới, trạng thái đang tải, trống và lỗi.
- Danh sách tài khoản, tìm kiếm, lọc vai trò, đổi vai trò và khóa/mở khóa nằm ở Admin. Hai thao tác còn thiếu là sửa tên/email trong hồ sơ Firestore và xóa document hồ sơ đã được đưa vào bảng Người dùng ở đó. Hai thao tác này phụ thuộc quyền hồ sơ đang triển khai. Email hồ sơ độc lập với email đăng nhập Firebase Auth. Việc xóa hồ sơ chỉ xóa document `users/{uid}`.
- Dashboard Admin hiện **Chưa có số liệu theo schema mới** tại chỉ số lượt quét.

### Hợp nhất Firestore rules

Chèn khối sau vào bên trong `match /databases/{database}/documents` của bộ rules đang triển khai. Nếu đã có khối lịch sử tương ứng, thay khối cũ. Đặt cạnh các khối hồ sơ `match /users/{uid}` và phản hồi `match /misclassifications/{reportId}`. Giữ các quy tắc hồ sơ và phản hồi đang có. Rà soát mọi `allow` trùng đường dẫn lịch sử và thu hẹp những rule đang cấp quyền chéo tài khoản, vì Firestore cho phép thao tác khi bất kỳ rule khớp nào cấp quyền.

```firestore
match /users/{uid}/history/{entryId} {
  allow read, create, update, delete: if request.auth != null && request.auth.uid == uid;
}
```

File [firestore.rules](../firestore.rules) chứa bộ rules độc lập để kiểm thử riêng lịch sử. Bản ghi `_local_migration_v1` tuân theo cùng điều kiện UID, phục vụ transaction nhập dữ liệu từ trình duyệt.

### Dữ liệu cũ

Giữ collection `history` cấp gốc tại chỗ để đối chiếu. Khi hợp nhất rules, gỡ mọi `allow` cấp quyền truy cập collection gốc cho client và kiểm tra các rule trùng đường dẫn. Bản sửa dùng lịch sử dưới UID và cơ chế nhập từ localStorage hiện có. Nếu cần nhập dữ liệu từ collection gốc, thực hiện một tác vụ riêng ở backend sau khi đối chiếu chủ sở hữu qua UID đáng tin cậy. Dùng ID ổn định để chạy lại an toàn, báo riêng bản ghi thiếu UID và xác nhận số lượng sau khi nhập.

## Cách kiểm tra

### Build frontend và kiểm thử Firestore Emulator

Từ thư mục gốc, với dependencies frontend, Firebase CLI và Java đã được cài:

```powershell
npm --prefix frontend run build
firebase emulators:exec --only firestore --project demo-ecosort-history --config firebase.history-emulator.json 'node --test frontend/tests/history.rules.test.mjs'
```

Bộ test dùng project ID demo và yêu cầu Firestore Emulator cục bộ. Bốn ca kiểm tra CRUD của chủ tài khoản, truy cập chéo, khách chưa đăng nhập và transaction ghi biên nhận migration. Sau khi hợp nhất rules, có thể chạy lại với bản hợp nhất bằng cách đổi trường `firestore.rules` trong một bản sao của file cấu hình emulator để kiểm tra cả các rule trùng đường dẫn.

### Kiểm tra 5 bước trên trình duyệt

Dùng Firebase project thử nghiệm đã có rules hợp nhất và backend đang chạy. Khởi động giao diện với `npm --prefix frontend run dev`.

| Bước | Thao tác | Kết quả mong đợi |
|---|---|---|
| 1 | Đăng nhập A, mở Thống kê để ghi số lượt hiện tại, rồi quét một ảnh hợp lệ. | Trang Quét hiển thị kết quả và lưu lượt quét. |
| 2 | Mở Lịch sử và tải lại trang. | Lượt quét của A vẫn xuất hiện. |
| 3 | Mở Thống kê, quay lại Quét để quét thêm rồi mở lại Thống kê mà không dùng F5. | Tổng số và lượt gần đây cập nhật theo từng lần quét. |
| 4 | Bật mạng chậm trong DevTools, mở Thống kê của A rồi đăng xuất và đăng nhập B. Với B mới, kiểm tra thêm trạng thái khi mất mạng rồi bật lại và bấm Làm mới. | Dữ liệu A không xuất hiện trong phiên B. B thấy trạng thái tải, trống hoặc lỗi tương ứng. |
| 5 | Mở dashboard bằng tài khoản Admin. | Chỉ số lượt quét báo chưa có số liệu theo schema mới. Tab Người dùng có sửa và xóa hồ sơ Firestore với tài khoản được rules hồ sơ cho phép. |

## Việc còn tồn đọng

- Thêm API tổng hợp cho Admin trong lượt sau. Backend xác thực Firebase ID token và quyền Admin bằng custom claim do server cấp hoặc nguồn quyền do server quản lý. API dùng Firebase Admin SDK để tổng hợp `users/{uid}/history`, bỏ `_local_migration_v1` và trả số liệu tổng hợp. Quy tắc đọc lịch sử trực tiếp của client vẫn kiểm tra UID chủ sở hữu.
- Rà soát và kiểm thử bản rules sau khi hợp nhất với hồ sơ, phản hồi trên project thử nghiệm. Chạy checklist trình duyệt và lưu kết quả kèm mã commit.
