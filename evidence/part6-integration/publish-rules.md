# Kế hoạch publish Cloud Firestore rules

- SHA tích hợp: `dfe4230ce36075c818aefebc1b97cdcf2282c6ce`, merge PR #17.
- SHA-256 của nguyên văn blob Git `SHA_TICH_HOP:firestore.rules`: `2efaa2b228797c69c3c5d566e9afdff67e5a6cddb73760b3e0ae0624df62229c`.
- SHA-256 của tệp checkout Windows nạp vào Emulator: `3373043ff4f848a15f5fc8ce60539dcf384e18d047d4caa3bfec06c522bac0da`. Hai hash khác nhau do LF trong Git và CRLF ở checkout. Nội dung rules giống nhau.
- Khi đối chiếu bản sao từ Console, lưu riêng văn bản rules (bỏ dấu hàng rào Markdown), chuẩn hóa về UTF-8 không BOM và LF, giữ đúng một dấu xuống dòng cuối file rồi so SHA-256 với **hash blob Git (LF)**. Hash CRLF chỉ dành cho tệp Windows checkout đã nạp vào Emulator.
- Đây là tài liệu bàn giao. Rules trên Firebase Console chưa được publish hoặc kiểm tra trực tiếp trong phiên này.

## 1. Rules từ SHA tích hợp

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() {
      return request.auth != null;
    }
    function owner(uid) {
      return signedIn() && request.auth.uid == uid;
    }
    function callerProfile() {
      return /databases/$(database)/documents/users/$(request.auth.uid);
    }
    function isAdmin() {
      return signedIn()
        && exists(callerProfile())
        && get(callerProfile()).data.get('role', 'user') == 'admin'
        && get(callerProfile()).data.get('status', 'active') != 'locked';
    }
    function profileFields() {
      return [
        'name', 'displayName', 'phoneNumber', 'city', 'district', 'address',
        'bio', 'ecoGoal', 'photoURL', 'latitude', 'longitude',
        'location_source', 'location_updated_at'
      ];
    }
    function profileChanges() {
      return request.resource.data.diff(resource.data).affectedKeys();
    }
    function registrationFields() {
      return ['uid', 'email', 'role', 'status', 'ecoPoints', 'createdAt'];
    }

    match /users/{userId} {
      allow get: if owner(userId) || isAdmin();
      allow list: if isAdmin();
      allow create: if owner(userId)
        && request.resource.data.keys().hasAll(registrationFields())
        && request.resource.data.keys().hasOnly(profileFields().concat(registrationFields()))
        && request.resource.data.uid == userId
        && request.auth.token.email is string
        && request.resource.data.email is string
        && request.resource.data.email.lower() == request.auth.token.email.lower()
        && request.resource.data.role == 'user'
        && request.resource.data.status == 'active'
        && request.resource.data.ecoPoints == 0
        && request.resource.data.createdAt == request.time;
      allow update: if (owner(userId) && profileChanges().hasOnly(profileFields()))
        || (isAdmin()
          && profileChanges().hasOnly(profileFields().concat(['email', 'role', 'status']))
          && (!profileChanges().hasAny(['email']) || request.resource.data.email is string)
          && (!profileChanges().hasAny(['role']) || request.resource.data.role in ['user', 'admin'])
          && (!profileChanges().hasAny(['status']) || request.resource.data.status in ['active', 'locked'])
          && (!profileChanges().hasAny(['role', 'status']) || !owner(userId)));
      allow delete: if isAdmin() && !owner(userId);
    }

    match /users/{uid}/history/{entryId} {
      allow read, create, update, delete: if owner(uid);
    }

    function reportFields() {
      return [
        'reporterUid', 'predictedClass', 'predictedType', 'confidence',
        'reason', 'suggestedClass', 'suggestedCategory', 'userNote',
        'serverTimestamp', 'status'
      ];
    }

    match /misclassifications/{reportId} {
      allow get: if signedIn()
        && (resource.data.get('reporterUid', '') == request.auth.uid || isAdmin());
      allow list: if isAdmin();
      allow create: if signedIn()
        && request.resource.data.keys().hasAll(reportFields())
        && request.resource.data.keys().hasOnly(reportFields())
        && request.resource.data.reporterUid == request.auth.uid
        && request.resource.data.status == 'PENDING'
        && request.resource.data.serverTimestamp == request.time
        && request.resource.data.predictedClass is string
        && request.resource.data.predictedType is string
        && request.resource.data.confidence is number
        && request.resource.data.confidence >= 0
        && request.resource.data.confidence <= 100
        && request.resource.data.reason is string
        && request.resource.data.suggestedClass is string
        && request.resource.data.suggestedCategory is string
        && request.resource.data.userNote is string
        && request.resource.data.userNote.size() <= 2000;
      allow update: if isAdmin()
        && request.resource.data.diff(resource.data).affectedKeys()
          .hasOnly(['status', 'reviewedByUid', 'reviewedAt'])
        && request.resource.data.status in ['APPROVED', 'REJECTED']
        && request.resource.data.reviewedByUid == request.auth.uid
        && request.resource.data.reviewedAt == request.time;
    }
  }
}
```

## 2. Backup và điều kiện tiên quyết

1. Mở Firebase Console, xác nhận Project ID của bản frontend cần triển khai và chọn đúng Cloud Firestore database `(default)`. Ghi Project ID, database, người thao tác và thời điểm kèm múi giờ.
2. Trong **Firestore Database → Rules**, mở rules **đang áp dụng**. Lưu nguyên văn vào tệp riêng, ví dụ `firestore.<project>.<yyyyMMdd-HHmmss>.before.rules`. Lưu ảnh phiên bản đang áp dụng nếu Console hiện thông tin này. Giữ bản backup ngoài Git công khai.
3. So bản backup với khối ở trên. Nếu có quyền cần thiết cho các luồng ngoài phạm vi tích hợp, xác định tác động trước khi bấm Publish. Khi cần khôi phục, chọn cùng project/database, dán nguyên bản backup vào Rules, bấm **Publish**, rồi kiểm lại luồng bị lỗi.
4. Dùng **Authentication → Users** xác nhận tài khoản Admin demo là tài khoản Firebase thật, lấy UID, rồi mở `users/<UID>` trong **Firestore → Data**. Trường `role` phải đúng `admin` và `status` phải khác `locked`. Giá trị cũ `Hoạt động` vẫn hợp lệ, có bằng chứng ở ca rules 25 và 38. Admin đầu tiên cần được người có quyền thích hợp tạo/sửa hồ sơ trực tiếp trong Console theo UID của tài khoản Auth thật.

## 3. Rules Playground

Mở **Cloud Firestore → Rules**, dán khối mới vào editor rồi mở **Rules Playground** và bấm **Run** từng ca. Playground đánh giá bản đang ở editor. Dùng hai tài khoản Firebase thử A/B có hồ sơ và một Admin hợp lệ M. Thay `UID_A`, `UID_B`, `UID_M` bằng UID thật. Chuẩn bị một document scan của A và một báo cáo thử trong `misclassifications` nếu cần thử đọc/cập nhật/xóa bản ghi có sẵn. Khi simulating update, nhập document kết quả giữ nguyên các trường khác nếu Console yêu cầu toàn bộ dữ liệu.

| Thao tác | Đường dẫn | Xác thực và UID | Dữ liệu giả lập | Mong đợi |
| --- | --- | --- | --- | --- |
| Get | `/users/UID_A` | Firebase A, `UID_A` | — | Cho phép |
| Update | `/users/UID_A` | Firebase A, `UID_A` | Chỉ đổi `displayName` thành `Kiểm tra hồ sơ` | Cho phép |
| Get | `/users/UID_A` | Firebase B, `UID_B` | — | Từ chối |
| Get | `/users/UID_A` | Tắt Authentication | — | Từ chối |
| Update | `/users/UID_A` | Firebase A, `UID_A` | Chỉ đổi `role: "admin"` | Từ chối |
| Update | `/users/UID_A` | Firebase A, `UID_A` | Chỉ đổi `status: "locked"` | Từ chối |
| Update | `/users/UID_A` | Firebase A, `UID_A` | Chỉ đổi `email: "other@example.test"` | Từ chối |
| Update | `/users/UID_A` | Firebase Admin M, `UID_M` | Chỉ đổi `role: "admin"` từ `user` | Cho phép |
| Update | `/users/UID_M` | Firebase Admin M, `UID_M` | Chỉ đổi `role: "user"` | Từ chối |
| Get | `/users/UID_A/history/SCAN_ID` | Firebase A, `UID_A` | — | Cho phép |
| Get | `/users/UID_A/history/SCAN_ID` | Firebase B, `UID_B` | — | Từ chối |
| Get | `/history/abc` | Firebase A, `UID_A` | — | Từ chối |
| Create | `/misclassifications/REPORT_NEW` | Firebase A, `UID_A` | Payload dưới đây, `reporterUid: UID_A` và `status: "PENDING"` | Cho phép khi `serverTimestamp == request.time`. Xác nhận bằng Emulator |
| Create | `/misclassifications/REPORT_NEW` | Firebase A, `UID_A` | Cùng payload, đổi `reporterUid: UID_B` | Từ chối. Emulator xác nhận đúng nguyên nhân UID |
| Update | `/misclassifications/REPORT_ID` | Firebase Admin M, `UID_M` | Chỉ đổi `status: "APPROVED"`, `reviewedByUid: UID_M`, `reviewedAt` bằng timestamp máy chủ | Cho phép khi `reviewedAt == request.time`. Xác nhận bằng Emulator |
| Delete | `/misclassifications/REPORT_ID` | Lặp riêng với A, B, M và khách | — | Từ chối cả bốn |

Payload mẫu cho ca tạo báo cáo:

```js
{
  reporterUid: "UID_A",
  predictedClass: "plastic",
  predictedType: "RECYCLABLE",
  confidence: 42,
  reason: "wrong_item",
  suggestedClass: "paper",
  suggestedCategory: "RECYCLABLE",
  userNote: "Mẫu mô phỏng",
  serverTimestamp: serverTimestamp(),
  status: "PENDING"
}
```

`serverTimestamp()` ở đây là thao tác của Firebase SDK. Playground có thể không mô phỏng được phép biến đổi này khớp chính xác với `request.time`. Dùng ca Emulator cho create hợp lệ và update kiểm duyệt, cũng như ca đăng ký so `createdAt == request.time`. Màn Playground trả từ chối với timestamp nhập tay chưa đủ để kết luận luồng SDK bị từ chối.

## 4. Thứ tự publish và smoke test

1. Xác nhận cả PR #16 và #17 đã merge, bản frontend cần triển khai tương ứng với SHA đã kiểm, bộ kiểm tra tích hợp Emulator đã đạt, backup đã lưu và các ca Playground khả dụng cho kết quả đúng.
2. Triển khai bản frontend phù hợp với schema mới và lên lịch chuyển rules cùng đợt. Người có quyền chọn đúng project/database, dán rules từ SHA ở trên rồi bấm **Publish**. Kiểm lại rules đang áp dụng và ghi thời gian.
3. Trên môi trường thật, dùng dữ liệu thử có thể nhận diện. Đăng nhập Admin và mở trang quản trị. Dùng phiên khác để đăng ký tài khoản mới, đăng nhập, lưu hồ sơ, lưu vị trí, quét ảnh, mở Lịch sử rồi tải lại, kiểm Thống kê và gửi báo sai. Quay lại Admin, tìm đúng báo cáo mới và duyệt. Tải lại để xác nhận trạng thái duyệt còn lưu.
4. Nếu bất kỳ bước nào lỗi, khôi phục rules từ bản backup trước, xác minh đã khôi phục trên cùng database rồi mới điều tra. Ghi lúc phát hiện, thao tác, lỗi nguyên văn và kết quả xác minh sau rollback.

## 5. Giới hạn sau publish

- Trạng thái khóa giới hạn quyền Admin ở những Firestore rules kiểm trạng thái. Firebase Auth và API backend chưa vô hiệu hóa tài khoản theo trường này. Backend vị trí ở chế độ local vẫn tin danh tính do client gửi.
- `ecoPoints` vẫn được tính ở trình duyệt. Rules hồ sơ giới hạn trường ghi, chưa kiểm kiểu và kích thước giá trị của các trường hồ sơ.
- Báo cáo cũ trong `misclassifications` thiếu `serverTimestamp` có thể xuất hiện cuối danh sách. Dữ liệu lịch sử cấp gốc và collection `reports` cũ được giữ nguyên, chưa migrate.
