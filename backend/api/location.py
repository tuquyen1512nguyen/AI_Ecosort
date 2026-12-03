"""
API Router: Quản lý và Cập nhật Vị trí Hiện tại của Người dùng (Update Current User Location).

Bảo mật & Quyền riêng tư:
- Mọi endpoint đều yêu cầu người dùng đã đăng nhập (`get_authenticated_user`).
- Chỉ thao tác trên tài khoản của chính người dùng đang đăng nhập (`current_user.uid`).
- Trả về HTTP 403 Forbidden nếu phát hiện cố tình gửi `target_uid` khác tài khoản đang đăng nhập.
- Yêu cầu cờ `consent_granted: true` xác nhận người dùng chủ động đồng ý lưu vị trí.
"""

from fastapi import APIRouter, Depends, HTTPException, status

from models.user import LocationUpdateRequest
from services.auth_dependency import AuthenticatedUser, get_authenticated_user
from services.location_service import (
    get_user_location,
    upsert_user_location,
    clear_user_location,
)

router = APIRouter(prefix="/users/me", tags=["User Location"])


@router.get("/location")
async def read_my_location(
    current_user: AuthenticatedUser = Depends(get_authenticated_user),
):
    """
    Lấy vị trí hiện tại đã lưu của chính người dùng đang đăng nhập.
    Không cho phép đọc vị trí của tài khoản khác.
    """
    location_data = get_user_location(current_user.uid)
    return {
        "status": "success",
        "has_location": location_data is not None,
        "data": location_data,
    }


@router.put("/location")
async def update_my_location(
    payload: LocationUpdateRequest,
    current_user: AuthenticatedUser = Depends(get_authenticated_user),
):
    """
    Cập nhật vị trí hiện tại (GPS hoặc địa chỉ thủ công) cho tài khoản đang đăng nhập.
    """
    # Chống cập nhật chéo tài khoản (IDOR protection)
    if payload.target_uid and payload.target_uid != current_user.uid:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Không có quyền cập nhật vị trí cho tài khoản khác.",
        )

    saved = upsert_user_location(
        uid=current_user.uid,
        email=current_user.email,
        latitude=payload.latitude,
        longitude=payload.longitude,
        address=payload.address,
        source=payload.source,
    )

    return {
        "status": "success",
        "message": "Cập nhật vị trí hiện tại thành công.",
        "data": saved,
    }


@router.delete("/location")
async def delete_my_location(
    current_user: AuthenticatedUser = Depends(get_authenticated_user),
):
    """
    Xóa dữ liệu vị trí đã lưu khỏi tài khoản đang đăng nhập (tôn trọng quyền riêng tư).
    """
    clear_user_location(current_user.uid)
    return {
        "status": "success",
        "message": "Đã xóa dữ liệu vị trí khỏi tài khoản của bạn.",
    }
