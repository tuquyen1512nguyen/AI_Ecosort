"""
Kiểm thử tích hợp chức năng Cập Nhật Vị Trí Người Dùng (Update Current User Location)
- Xác thực 401 khi chưa đăng nhập
- Validate tọa độ (-90..90, -180..180) & yêu cầu consent_granted=True
- Chống cập nhật chéo tài khoản (HTTP 403)
- Lưu GPS & địa chỉ thủ công, đọc lại, cách ly quyền riêng tư và xóa vị trí
"""

import asyncio
import os
import sys
import tempfile

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from fastapi import HTTPException
from pydantic import ValidationError

from models.user import LocationUpdateRequest
from services.auth_dependency import get_authenticated_user
from services import location_service
from api.location import read_my_location, update_my_location, delete_my_location


async def run_all_tests():
    orig_file = location_service.LOCATIONS_FILE
    orig_local_fallback = os.environ.get("ALLOW_LOCAL_AUTH_FALLBACK")
    with tempfile.TemporaryDirectory() as tmpdir:
        location_service.LOCATIONS_FILE = os.path.join(tmpdir, "test_locations.json")
        try:
            # 0. Khi ALLOW_LOCAL_AUTH_FALLBACK tắt (mặc định) -> chặn giả mạo X-Auth-Mode: local bằng 401
            os.environ["ALLOW_LOCAL_AUTH_FALLBACK"] = "false"
            try:
                await get_authenticated_user(
                    authorization=None,
                    x_auth_mode="local",
                    x_user_uid="usr_green_citizen_01",
                    x_user_email="hoangnam.eco@gmail.com",
                )
                assert False, "Expected 401 when ALLOW_LOCAL_AUTH_FALLBACK is false"
            except HTTPException as exc:
                assert exc.status_code == 401

            # Bật ALLOW_LOCAL_AUTH_FALLBACK=true cho các ca kiểm thử môi trường dev/test
            os.environ["ALLOW_LOCAL_AUTH_FALLBACK"] = "true"

            # 1. Chưa đăng nhập -> 401
            try:
                await get_authenticated_user(None, None, None, None)
                assert False, "Expected 401 when unauthenticated"
            except HTTPException as exc:
                assert exc.status_code == 401

            # Xác thực User A và User B (Local Auth Fallback)
            user_a = await get_authenticated_user(
                authorization=None,
                x_auth_mode="local",
                x_user_uid="usr_green_citizen_01",
                x_user_email="hoangnam.eco@gmail.com",
            )
            user_b = await get_authenticated_user(
                authorization=None,
                x_auth_mode="local",
                x_user_uid="usr_admin_master",
                x_user_email="admin@ecosort.ai",
            )

            # 2. Chưa có vị trí -> has_location=False
            res = await read_my_location(current_user=user_a)
            assert res["has_location"] is False

            # 3. Từ chối nếu consent_granted=False -> ValidationError
            try:
                LocationUpdateRequest(
                    latitude=16.0611, longitude=108.2274, consent_granted=False
                )
                assert False, "Expected ValidationError when consent_granted=False"
            except ValidationError:
                pass

            # 4. Từ chối tọa độ ngoài phạm vi hợp lệ -> ValidationError
            try:
                LocationUpdateRequest(
                    latitude=120.0, longitude=108.2274, consent_granted=True
                )
                assert False, "Expected ValidationError for out-of-range latitude"
            except ValidationError:
                pass

            # 5. Chống cập nhật chéo tài khoản (IDOR) -> 403
            try:
                cross_payload = LocationUpdateRequest(
                    latitude=16.0611,
                    longitude=108.2274,
                    address="Đà Nẵng",
                    consent_granted=True,
                    target_uid="usr_admin_master",
                )
                await update_my_location(payload=cross_payload, current_user=user_a)
                assert False, "Expected 403 for cross-account update"
            except HTTPException as exc:
                assert exc.status_code == 403

            # 6. Cập nhật GPS thành công cho User A
            gps_payload = LocationUpdateRequest(
                latitude=16.0611,
                longitude=108.2274,
                address="Cầu Rồng, Hải Châu, Đà Nẵng",
                source="gps",
                consent_granted=True,
                target_uid="usr_green_citizen_01",
            )
            res = await update_my_location(payload=gps_payload, current_user=user_a)
            assert res["status"] == "success"
            assert res["data"]["latitude"] == 16.0611
            assert res["data"]["longitude"] == 108.2274
            assert res["data"]["source"] == "gps"
            assert res["data"]["location_updated_at"] is not None

            # 7. User B không thấy vị trí của User A (cách ly quyền riêng tư)
            res_b = await read_my_location(current_user=user_b)
            assert res_b["has_location"] is False

            # 8. Cập nhật địa chỉ thủ công không cần GPS
            manual_payload = LocationUpdateRequest(
                address="54 Nguyễn Lương Bằng, Liên Chiểu, Đà Nẵng",
                source="manual",
                consent_granted=True,
            )
            res_m = await update_my_location(payload=manual_payload, current_user=user_a)
            assert res_m["data"]["address"] == "54 Nguyễn Lương Bằng, Liên Chiểu, Đà Nẵng"
            assert res_m["data"]["source"] == "manual"

            # 9. Xóa vị trí đã lưu -> has_location=False
            del_res = await delete_my_location(current_user=user_a)
            assert del_res["status"] == "success"
            res_after = await read_my_location(current_user=user_a)
            assert res_after["has_location"] is False

            print("ALL 10 USER LOCATION API TESTS PASSED!")
        finally:
            location_service.LOCATIONS_FILE = orig_file
            if orig_local_fallback is None:
                os.environ.pop("ALLOW_LOCAL_AUTH_FALLBACK", None)
            else:
                os.environ["ALLOW_LOCAL_AUTH_FALLBACK"] = orig_local_fallback


if __name__ == "__main__":
    asyncio.run(run_all_tests())
