"""
Dependency xác thực người dùng đang đăng nhập cho EcoSort AI Backend.

Hỗ trợ đồng bộ với kiến trúc xác thực hợp nhất của Frontend:
1. Firebase Auth ID Token (`Authorization: Bearer <idToken>`):
   - Xác thực qua Firebase Admin SDK nếu có credentials.
   - Hoặc xác thực trực tiếp qua Firebase Identity Toolkit REST API (`accounts:lookup`)
     sử dụng `firebase_config["apiKey"]` của dự án.
2. Local Auth Fallback (`X-Auth-Mode: local`, `X-User-Uid`, `X-User-Email`):
   - Hỗ trợ tài khoản cục bộ khi Frontend hoạt động ở chế độ Local Auth Fallback.
"""

import json
import os
import re
import urllib.request
import urllib.error
from dataclasses import dataclass
from typing import Optional
from fastapi import Header, HTTPException, status

try:
    from firebase_config import firebase_config
except ImportError:
    firebase_config = {}

LOCAL_UID_PATTERN = re.compile(r"^(local_[a-zA-Z0-9_]+|usr_[a-zA-Z0-9_]+)$")
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _is_local_auth_fallback_enabled() -> bool:
    """Chỉ cho phép Local Auth Fallback khi bật tường minh ALLOW_LOCAL_AUTH_FALLBACK=true (dev/test)."""
    return os.getenv("ALLOW_LOCAL_AUTH_FALLBACK", "false").strip().lower() in {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class AuthenticatedUser:
    """Thông tin tối thiểu của người dùng đã xác thực"""
    uid: str
    email: str
    auth_mode: str  # "firebase" | "local"


def _verify_firebase_token_via_admin(id_token: str) -> Optional[AuthenticatedUser]:
    """Thử xác thực Firebase ID Token bằng firebase_admin nếu đã khởi tạo credentials."""
    try:
        import firebase_admin
        from firebase_admin import auth as fb_auth

        if not firebase_admin._apps:
            return None

        decoded = fb_auth.verify_id_token(id_token)
        uid = decoded.get("uid") or decoded.get("user_id")
        email = decoded.get("email", "")
        if uid:
            return AuthenticatedUser(uid=uid, email=email, auth_mode="firebase")
    except Exception:
        return None
    return None


def _verify_firebase_token_via_rest(id_token: str) -> Optional[AuthenticatedUser]:
    """
    Xác thực Firebase ID Token thông qua Firebase Identity Toolkit REST API (accounts:lookup).
    Đảm bảo token thực sự được phát hành bởi Firebase project của EcoSort AI và còn hiệu lực.
    """
    api_key = firebase_config.get("apiKey")
    if not api_key:
        return None

    url = f"https://identitytoolkit.googleapis.com/v1/accounts:lookup?key={api_key}"
    payload = json.dumps({"idToken": id_token}).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            body = json.loads(resp.read().decode("utf-8"))
            users = body.get("users") or []
            if not users:
                return None
            user_info = users[0]
            uid = user_info.get("localId")
            email = user_info.get("email", "")
            if uid:
                return AuthenticatedUser(uid=uid, email=email, auth_mode="firebase")
    except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, json.JSONDecodeError):
        return None
    return None


async def get_authenticated_user(
    authorization: Optional[str] = Header(default=None),
    x_auth_mode: Optional[str] = Header(default=None, alias="X-Auth-Mode"),
    x_user_uid: Optional[str] = Header(default=None, alias="X-User-Uid"),
    x_user_email: Optional[str] = Header(default=None, alias="X-User-Email"),
) -> AuthenticatedUser:
    """
    Xác định người dùng đang đăng nhập từ header của request.
    Từ chối với HTTP 401 nếu không có thông tin xác thực hợp lệ.
    """
    # 1. Ưu tiên xác thực Bearer Token (Firebase Auth)
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization[7:].strip()
        if not token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token xác thực trống hoặc không hợp lệ.",
            )

        verified = _verify_firebase_token_via_admin(token) or _verify_firebase_token_via_rest(token)
        if verified:
            return verified

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Phiên đăng nhập Firebase đã hết hạn hoặc token không hợp lệ. Vui lòng đăng nhập lại.",
        )

    # 2. Hỗ trợ Local Auth Fallback (chỉ bật khi ALLOW_LOCAL_AUTH_FALLBACK=true ở môi trường dev/test)
    if (x_auth_mode or "").lower() == "local":
        if not _is_local_auth_fallback_enabled():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Chế độ xác thực cục bộ (Local Auth Fallback) đang bị tắt trên máy chủ.",
            )
        uid = (x_user_uid or "").strip()
        email = (x_user_email or "").strip().lower()

        if not uid or not LOCAL_UID_PATTERN.match(uid):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Mã định danh phiên đăng nhập cục bộ không hợp lệ.",
            )
        if not email or not EMAIL_PATTERN.match(email):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Email phiên đăng nhập cục bộ không hợp lệ.",
            )

        return AuthenticatedUser(uid=uid, email=email, auth_mode="local")

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Bạn cần đăng nhập để truy cập hoặc cập nhật vị trí tài khoản.",
    )
