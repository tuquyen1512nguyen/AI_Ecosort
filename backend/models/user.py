from pydantic import BaseModel, Field, model_validator
from typing import Optional, Literal


class UserProfile(BaseModel):
    """Mô hình dữ liệu hồ sơ người dùng thực tế EcoSort AI"""
    uid: str
    email: str
    displayName: Optional[str] = None
    phoneNumber: Optional[str] = None
    city: Optional[str] = "Đà Nẵng"
    district: Optional[str] = None
    address: Optional[str] = None
    latitude: Optional[float] = Field(default=None, ge=-90.0, le=90.0, description="Vĩ độ GPS (-90 đến 90)")
    longitude: Optional[float] = Field(default=None, ge=-180.0, le=180.0, description="Kinh độ GPS (-180 đến 180)")
    location_source: Optional[Literal["gps", "manual"]] = None
    location_updated_at: Optional[str] = None
    bio: Optional[str] = "Chung tay bảo vệ môi trường, phân loại rác đúng nơi quy định."
    ecoGoal: Optional[str] = "Phân loại 100% rác sinh hoạt hàng ngày"
    photoURL: Optional[str] = None
    ecoPoints: int = 0
    ecoStreak: int = 1
    role: str = "user"
    notificationsEnabled: bool = True


class LocationUpdateRequest(BaseModel):
    """Payload yêu cầu cập nhật vị trí hiện tại của người dùng đang đăng nhập"""
    latitude: Optional[float] = Field(default=None, ge=-90.0, le=90.0, description="Vĩ độ (-90 đến 90)")
    longitude: Optional[float] = Field(default=None, ge=-180.0, le=180.0, description="Kinh độ (-180 đến 180)")
    address: Optional[str] = Field(default=None, max_length=300, description="Địa chỉ hiện tại")
    source: Literal["gps", "manual"] = Field(default="gps", description="Nguồn vị trí: gps hoặc manual")
    consent_granted: bool = Field(
        default=False,
        description="Xác nhận người dùng chủ động đồng ý cung cấp và lưu vị trí",
    )
    target_uid: Optional[str] = Field(
        default=None,
        description="Nếu được truyền lên phải trùng khớp với tài khoản đang đăng nhập (chống cập nhật chéo)",
    )

    @model_validator(mode="after")
    def validate_location_fields(self):
        if not self.consent_granted:
            raise ValueError("Người dùng phải chủ động đồng ý trước khi lưu vị trí.")

        has_lat = self.latitude is not None
        has_lng = self.longitude is not None
        if has_lat != has_lng:
            raise ValueError("Vĩ độ (latitude) và kinh độ (longitude) phải được cung cấp đầy đủ cùng nhau.")

        cleaned_address = (self.address or "").strip()
        self.address = cleaned_address if cleaned_address else None

        if not has_lat and not self.address:
            raise ValueError("Cần cung cấp tọa độ (latitude, longitude) hoặc địa chỉ thủ công hợp lệ.")

        return self


class UserLocationData(BaseModel):
    """Dữ liệu vị trí trả về cho chính người dùng đang đăng nhập"""
    uid: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    address: Optional[str] = None
    source: Optional[Literal["gps", "manual"]] = None
    location_updated_at: Optional[str] = None
