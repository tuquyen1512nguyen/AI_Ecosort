"""
Service quản lý vị trí hiện tại của người dùng (User Location Service).

Chiến lược lưu trữ tương thích ngược, không tạo bảng mới và không làm mất dữ liệu cũ:
- Lưu bền vững vào tệp JSON cục bộ `backend/data/user_locations.json` theo khóa `uid`.
- Tự động đồng bộ (merge) vào Firestore collection `users/{uid}` nếu Firebase Admin SDK
  được khởi tạo credentials trên server.
- Mỗi truy vấn chỉ đọc/ghi đúng bản ghi của `uid` đã xác thực.
"""

import json
import os
import threading
from datetime import datetime, timezone
from typing import Dict, Any, Optional

import settings

DATA_DIR = os.path.join(settings.BASE_DIR, "data")
LOCATIONS_FILE = os.path.join(DATA_DIR, "user_locations.json")

_file_lock = threading.Lock()


def _ensure_storage_dir() -> None:
    os.makedirs(DATA_DIR, exist_ok=True)


def _read_all_locations() -> Dict[str, Dict[str, Any]]:
    _ensure_storage_dir()
    if not os.path.exists(LOCATIONS_FILE):
        return {}
    try:
        with open(LOCATIONS_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, dict) else {}
    except (json.JSONDecodeError, OSError):
        return {}


def _write_all_locations(data: Dict[str, Dict[str, Any]]) -> None:
    _ensure_storage_dir()
    tmp_path = f"{LOCATIONS_FILE}.tmp"
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(tmp_path, LOCATIONS_FILE)


def _sync_location_to_firestore(uid: str, fields: Dict[str, Any]) -> None:
    """Đồng bộ merge vào document users/{uid} trên Firestore nếu Firebase Admin đã sẵn sàng."""
    try:
        import firebase_admin
        from firebase_admin import firestore

        if not firebase_admin._apps:
            return
        db_client = firestore.client()
        db_client.collection("users").document(uid).set(fields, merge=True)
    except Exception:
        # Không làm gián đoạn luồng chính nếu server chạy offline hoặc chưa cấu hình service account
        pass


def get_user_location(uid: str) -> Optional[Dict[str, Any]]:
    """Trả về vị trí đã lưu của chính người dùng `uid`, hoặc None nếu chưa lưu."""
    with _file_lock:
        all_locations = _read_all_locations()
        record = all_locations.get(uid)
        if not record:
            return None
        return dict(record)


def upsert_user_location(
    uid: str,
    email: str,
    latitude: Optional[float],
    longitude: Optional[float],
    address: Optional[str],
    source: str,
) -> Dict[str, Any]:
    """
    Cập nhật vị trí hiện tại cho tài khoản `uid` (không làm mất các trường dữ liệu khác của user).
    """
    now_iso = datetime.now(timezone.utc).isoformat()
    record: Dict[str, Any] = {
        "uid": uid,
        "latitude": round(float(latitude), 6) if latitude is not None else None,
        "longitude": round(float(longitude), 6) if longitude is not None else None,
        "address": address,
        "source": source,
        "location_updated_at": now_iso,
    }

    with _file_lock:
        all_locations = _read_all_locations()
        all_locations[uid] = record
        _write_all_locations(all_locations)

    firestore_fields = {
        "latitude": record["latitude"],
        "longitude": record["longitude"],
        "address": record["address"],
        "location_source": record["source"],
        "location_updated_at": record["location_updated_at"],
        "email": email,
    }
    _sync_location_to_firestore(uid, firestore_fields)
    return record


def clear_user_location(uid: str) -> bool:
    """Xóa thông tin vị trí đã lưu của người dùng `uid` (quyền riêng tư)."""
    removed = False
    with _file_lock:
        all_locations = _read_all_locations()
        if uid in all_locations:
            del all_locations[uid]
            _write_all_locations(all_locations)
            removed = True

    _sync_location_to_firestore(
        uid,
        {
            "latitude": None,
            "longitude": None,
            "location_source": None,
            "location_updated_at": None,
        },
    )
    return removed
