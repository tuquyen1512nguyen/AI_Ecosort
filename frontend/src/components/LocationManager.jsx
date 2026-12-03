import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  MapPin,
  LocateFixed,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Edit3,
  Trash2,
  ShieldCheck,
  Navigation,
  Clock,
} from "lucide-react";
import {
  requestBrowserPosition,
  reverseGeocodeCoords,
  geocodeAddress,
  updateUserLocation,
  deleteUserLocation,
} from "../api/locationAPI";

/**
 * Component Quản Lý & Cập Nhật Vị Trí Hiện Tại Của Người Dùng (LocationManager)
 *
 * Nguyên tắc bảo mật & quyền riêng tư:
 * - KHÔNG tự động yêu cầu GPS khi trang vừa tải.
 * - Chỉ lấy vị trí khi người dùng chủ động nhấn "Cập nhật vị trí" hoặc nhập địa chỉ thủ công.
 * - Nếu đã đăng nhập: gửi lên Backend API PUT /api/users/me/location để lưu vào tài khoản.
 * - Nếu là khách: chỉ áp dụng cho phiên hiện tại trên bản đồ và không lưu vào máy chủ.
 */
export default function LocationManager({
  user,
  locationData,
  onLocationUpdated,
  onLocationCleared,
  mode = "compact", // "compact" (dùng trên EcoMap) | "full" (dùng trên Profile)
}) {
  const [status, setStatus] = useState("idle"); // "idle" | "loading" | "success" | "error"
  const [statusMessage, setStatusMessage] = useState("");
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualAddress, setManualAddress] = useState(locationData?.address || "");

  const hasCoords =
    locationData?.latitude !== null &&
    locationData?.latitude !== undefined &&
    locationData?.longitude !== null &&
    locationData?.longitude !== undefined;

  const hasLocation = Boolean(hasCoords || locationData?.address);

  // Định dạng thời gian cập nhật thân thiện
  const formattedUpdatedAt = locationData?.location_updated_at
    ? new Date(locationData.location_updated_at).toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : null;

  // 1. Cập nhật vị trí bằng GPS / Geolocation API của trình duyệt
  const handleUpdateViaGps = async () => {
    setStatus("loading");
    setStatusMessage("Đang yêu cầu quyền truy cập và xác định tọa độ GPS...");

    try {
      const { latitude, longitude, isApproximate, approximateAddress } =
        await requestBrowserPosition();
      setStatusMessage("Đã lấy được tọa độ. Đang xác định địa chỉ và lưu vị trí...");

      const resolvedAddress =
        (await reverseGeocodeCoords(latitude, longitude)) || approximateAddress;
      const addressText =
        resolvedAddress || `Tọa độ (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`;

      if (user) {
        const saved = await updateUserLocation(user, {
          latitude,
          longitude,
          address: addressText,
          source: "gps",
        });
        setManualAddress(saved.address || addressText);
        if (onLocationUpdated) onLocationUpdated(saved);
        setStatus("success");
        setStatusMessage(
          isApproximate
            ? "Thiết bị không có tín hiệu GPS trực tiếp — đã định vị khu vực gần đúng theo mạng và lưu thành công! Bạn có thể chỉnh lại địa chỉ cụ thể nếu muốn."
            : "Cập nhật vị trí GPS và lưu vào tài khoản thành công!"
        );
      } else {
        const sessionLoc = {
          latitude,
          longitude,
          address: addressText,
          source: "gps",
          location_updated_at: new Date().toISOString(),
        };
        setManualAddress(addressText);
        if (onLocationUpdated) onLocationUpdated(sessionLoc);
        setStatus("success");
        setStatusMessage(
          isApproximate
            ? "Đã định vị khu vực gần đúng theo mạng cho phiên hiện tại. Đăng nhập để lưu vị trí vào tài khoản."
            : "Đã định vị GPS cho phiên hiện tại. Đăng nhập để lưu vị trí vào tài khoản của bạn."
        );
      }
      setShowManualForm(false);
    } catch (err) {
      setStatus("error");
      setStatusMessage(
        err?.message || "Không thể lấy vị trí GPS. Bạn có thể nhập địa chỉ thủ công bên dưới."
      );
      setShowManualForm(true);
    }
  };

  // 2. Cập nhật vị trí bằng cách nhập địa chỉ thủ công
  const handleManualSubmit = async (e) => {
    if (e) e.preventDefault();
    const trimmed = manualAddress.trim();
    if (!trimmed) {
      setStatus("error");
      setStatusMessage("Vui lòng nhập địa chỉ (ví dụ: đường, phường, quận, thành phố).");
      return;
    }

    setStatus("loading");
    setStatusMessage("Đang xác định tọa độ từ địa chỉ bạn nhập...");

    try {
      const geocoded = await geocodeAddress(trimmed);
      const payload = {
        latitude: geocoded?.latitude ?? null,
        longitude: geocoded?.longitude ?? null,
        address: trimmed,
        source: "manual",
      };

      if (user) {
        const saved = await updateUserLocation(user, payload);
        if (onLocationUpdated) onLocationUpdated(saved);
        setStatus("success");
        setStatusMessage(
          geocoded
            ? "Đã lưu địa chỉ và định vị tọa độ tương ứng thành công!"
            : "Đã lưu địa chỉ thủ công vào tài khoản của bạn!"
        );
      } else {
        const sessionLoc = {
          ...payload,
          location_updated_at: new Date().toISOString(),
        };
        if (onLocationUpdated) onLocationUpdated(sessionLoc);
        setStatus("success");
        setStatusMessage(
          geocoded
            ? "Đã áp dụng địa chỉ thủ công cho phiên bản đồ hiện tại."
            : "Đã ghi nhận địa chỉ thủ công (không tìm thấy tọa độ chính xác trên bản đồ)."
        );
      }
      setShowManualForm(false);
    } catch (err) {
      setStatus("error");
      setStatusMessage(err?.message || "Không thể lưu địa chỉ thủ công. Vui lòng thử lại.");
    }
  };

  // 3. Xóa vị trí đã lưu (quyền riêng tư)
  const handleClearLocation = async () => {
    setStatus("loading");
    setStatusMessage("Đang xóa vị trí đã lưu...");
    try {
      if (user) {
        await deleteUserLocation(user);
      }
      setManualAddress("");
      if (onLocationCleared) onLocationCleared();
      setStatus("success");
      setStatusMessage("Đã xóa vị trí hiện tại khỏi tài khoản.");
    } catch (err) {
      setStatus("error");
      setStatusMessage(err?.message || "Không thể xóa vị trí lúc này.");
    }
  };

  const isCompact = mode === "compact";

  return (
    <div
      className="glass-card"
      style={{
        padding: isCompact ? "1.15rem 1.35rem" : "1.5rem",
        borderRadius: "14px",
        border: hasLocation
          ? "1px solid rgba(16, 185, 129, 0.35)"
          : "1px solid var(--border-color)",
        background: "rgba(15, 23, 42, 0.72)",
        marginBottom: isCompact ? "1.5rem" : "1.5rem",
      }}
    >
      {/* Header + Nút hành động chính */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "0.85rem",
        }}
      >
        <div style={{ flex: "1 1 280px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.45rem",
              marginBottom: "0.3rem",
              flexWrap: "wrap",
            }}
          >
            <MapPin size={17} style={{ color: "var(--primary)" }} />
            <h3
              style={{
                fontSize: isCompact ? "0.98rem" : "1.08rem",
                fontWeight: 700,
                color: "#ffffff",
                margin: 0,
              }}
            >
              Vị Trí Hiện Tại Của Bạn
            </h3>
            {hasLocation && (
              <span
                style={{
                  fontSize: "0.7rem",
                  fontWeight: 700,
                  padding: "0.15rem 0.55rem",
                  borderRadius: "9999px",
                  background:
                    locationData.source === "gps"
                      ? "rgba(16, 185, 129, 0.18)"
                      : "rgba(59, 130, 246, 0.18)",
                  color: locationData.source === "gps" ? "#34d399" : "#60a5fa",
                  border:
                    locationData.source === "gps"
                      ? "1px solid rgba(16, 185, 129, 0.35)"
                      : "1px solid rgba(59, 130, 246, 0.35)",
                }}
              >
                {locationData.source === "gps" ? "GPS Trình Duyệt" : "Nhập Thủ Công"}
              </span>
            )}
          </div>

          {hasLocation ? (
            <div style={{ fontSize: "0.84rem", color: "#e2e8f0", lineHeight: 1.5 }}>
              {locationData.address && (
                <div style={{ fontWeight: 600, marginBottom: "0.2rem" }}>
                  {locationData.address}
                </div>
              )}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "0.85rem",
                  fontSize: "0.76rem",
                  color: "var(--text-muted)",
                }}
              >
                {hasCoords && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                    <Navigation size={12} style={{ color: "var(--primary-light)" }} />
                    Lat: {Number(locationData.latitude).toFixed(5)}, Lng:{" "}
                    {Number(locationData.longitude).toFixed(5)}
                  </span>
                )}
                {formattedUpdatedAt && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                    <Clock size={12} />
                    Cập nhật: {formattedUpdatedAt}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <p
              style={{
                fontSize: "0.82rem",
                color: "var(--text-muted)",
                margin: 0,
                lineHeight: 1.5,
              }}
            >
              Chưa cập nhật vị trí. Nhấn <strong>"Cập nhật vị trí"</strong> để định vị GPS hoặc
              nhập địa chỉ thủ công giúp hệ thống gợi ý trạm vứt rác phù hợp gần bạn nhất.
            </p>
          )}
        </div>

        {/* Cụm nút điều khiển */}
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            onClick={handleUpdateViaGps}
            disabled={status === "loading"}
            className="btn-primary"
            style={{
              padding: "0.55rem 0.95rem",
              borderRadius: "9px",
              fontSize: "0.82rem",
              fontWeight: 600,
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              cursor: status === "loading" ? "wait" : "pointer",
              opacity: status === "loading" ? 0.75 : 1,
            }}
          >
            {status === "loading" ? (
              <Loader2 size={15} className="spin" />
            ) : hasLocation ? (
              <RefreshCw size={15} />
            ) : (
              <LocateFixed size={15} />
            )}
            {status === "loading"
              ? "Đang lấy vị trí..."
              : hasLocation
              ? "Cập nhật lại vị trí"
              : "Cập nhật vị trí"}
          </button>

          <button
            type="button"
            onClick={() => {
              setManualAddress(locationData?.address || "");
              setShowManualForm((prev) => !prev);
            }}
            disabled={status === "loading"}
            style={{
              padding: "0.55rem 0.85rem",
              borderRadius: "9px",
              fontSize: "0.8rem",
              fontWeight: 600,
              background: showManualForm
                ? "rgba(59, 130, 246, 0.2)"
                : "rgba(30, 41, 59, 0.75)",
              color: showManualForm ? "#60a5fa" : "#e2e8f0",
              border: showManualForm
                ? "1px solid rgba(59, 130, 246, 0.45)"
                : "1px solid var(--border-color)",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "0.35rem",
            }}
          >
            <Edit3 size={14} />
            Nhập địa chỉ thủ công
          </button>

          {hasLocation && (
            <button
              type="button"
              onClick={handleClearLocation}
              disabled={status === "loading"}
              title="Xóa vị trí đã lưu"
              style={{
                padding: "0.55rem 0.7rem",
                borderRadius: "9px",
                fontSize: "0.8rem",
                background: "rgba(239, 68, 68, 0.12)",
                color: "#f87171",
                border: "1px solid rgba(239, 68, 68, 0.3)",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.3rem",
              }}
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Form nhập địa chỉ thủ công (Fallback khi không cấp quyền GPS hoặc thiết bị không hỗ trợ) */}
      {showManualForm && (
        <div
          style={{
            marginTop: "0.95rem",
            paddingTop: "0.95rem",
            borderTop: "1px solid rgba(255, 255, 255, 0.08)",
            display: "flex",
            gap: "0.6rem",
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <input
            type="text"
            value={manualAddress}
            onChange={(e) => setManualAddress(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleManualSubmit();
              }
            }}
            placeholder="Nhập địa chỉ hiện tại (VD: 54 Nguyễn Lương Bằng, Liên Chiểu, Đà Nẵng)"
            style={{
              flex: "1 1 260px",
              padding: "0.6rem 0.9rem",
              borderRadius: "8px",
              background: "rgba(9, 13, 22, 0.75)",
              border: "1px solid var(--border-color)",
              color: "#ffffff",
              fontSize: "0.85rem",
              outline: "none",
            }}
          />
          <button
            type="button"
            onClick={handleManualSubmit}
            disabled={status === "loading"}
            className="btn-primary"
            style={{
              padding: "0.6rem 1.05rem",
              borderRadius: "8px",
              fontSize: "0.82rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Lưu địa chỉ
          </button>
        </div>
      )}

      {/* Thanh trạng thái (Đang lấy / Thành công / Thất bại) */}
      {statusMessage && (
        <div
          style={{
            marginTop: "0.85rem",
            padding: "0.6rem 0.85rem",
            borderRadius: "8px",
            fontSize: "0.8rem",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            background:
              status === "success"
                ? "rgba(16, 185, 129, 0.14)"
                : status === "error"
                ? "rgba(239, 68, 68, 0.14)"
                : "rgba(59, 130, 246, 0.14)",
            color:
              status === "success"
                ? "#34d399"
                : status === "error"
                ? "#f87171"
                : "#93c5fd",
            border:
              status === "success"
                ? "1px solid rgba(16, 185, 129, 0.3)"
                : status === "error"
                ? "1px solid rgba(239, 68, 68, 0.3)"
                : "1px solid rgba(59, 130, 246, 0.3)",
          }}
        >
          {status === "success" ? (
            <CheckCircle2 size={15} style={{ flexShrink: 0 }} />
          ) : status === "error" ? (
            <AlertCircle size={15} style={{ flexShrink: 0 }} />
          ) : (
            <Loader2 size={15} style={{ flexShrink: 0 }} />
          )}
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Cam kết quyền riêng tư & Gợi ý đăng nhập nếu là khách */}
      <div
        style={{
          marginTop: "0.75rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.5rem",
          fontSize: "0.73rem",
          color: "var(--text-muted)",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
          <ShieldCheck size={13} style={{ color: "var(--primary)" }} />
          Vị trí chỉ được thu thập khi bạn chủ động đồng ý và chỉ hiển thị riêng cho tài khoản của bạn.
        </span>
        {!user && (
          <Link to="/login" style={{ color: "var(--primary-light)", fontWeight: 600 }}>
            Đăng nhập để lưu vị trí vĩnh viễn →
          </Link>
        )}
      </div>
    </div>
  );
}
