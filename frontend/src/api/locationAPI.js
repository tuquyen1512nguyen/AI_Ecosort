// ============================================================================
// User Location API Service - EcoSort AI
// Kết nối Backend FastAPI (/api/users/me/location), Firestore & Geolocation
// ============================================================================

import { doc, getDoc, updateDoc } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "../firebase";
import { ensureFirebaseProfile, getLocalSessionUser } from "../utils/authService";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

/**
 * Xây dựng header xác thực tương ứng với phiên đăng nhập hiện tại
 * (Firebase Auth ID Token hoặc Local Auth Fallback)
 */
async function buildAuthHeaders(user) {
  const headers = {
    "Content-Type": "application/json",
  };

  if (isFirebaseConfigured && auth.currentUser) {
    try {
      const idToken = await auth.currentUser.getIdToken();
      headers["Authorization"] = `Bearer ${idToken}`;
      return headers;
    } catch (err) {
      console.warn("Không thể lấy Firebase ID token:", err);
    }
  }

  const localUser = getLocalSessionUser() || (user?.isLocalAuth ? user : null);
  if (localUser?.uid && localUser?.email) {
    headers["X-Auth-Mode"] = "local";
    headers["X-User-Uid"] = localUser.uid;
    headers["X-User-Email"] = localUser.email;
    return headers;
  }

  return headers;
}

/**
 * Gọi navigator.geolocation.getCurrentPosition dạng Promise
 */
function getPositionPromise(options) {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

/**
 * Định vị gần đúng theo IP mạng thực tế (CHỈ dùng làm fallback khi người dùng đã bấm nút đồng ý
 * nhưng máy tính/laptop không có phần cứng GPS hoặc Windows Location Service không phản hồi)
 */
async function requestApproximateIpLocation() {
  const providers = [
    async () => {
      const res = await fetch("https://ipwho.is/", { headers: { Accept: "application/json" } });
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.success === false || data?.latitude == null || data?.longitude == null) return null;
      const parts = [data.city, data.region, data.country].filter(Boolean);
      return {
        latitude: Number(Number(data.latitude).toFixed(6)),
        longitude: Number(Number(data.longitude).toFixed(6)),
        approximateAddress: parts.join(", ") || null,
        isApproximate: true,
      };
    },
    async () => {
      const res = await fetch("https://ipapi.co/json/", { headers: { Accept: "application/json" } });
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.latitude == null || data?.longitude == null) return null;
      const parts = [data.city, data.region, data.country_name].filter(Boolean);
      return {
        latitude: Number(Number(data.latitude).toFixed(6)),
        longitude: Number(Number(data.longitude).toFixed(6)),
        approximateAddress: parts.join(", ") || null,
        isApproximate: true,
      };
    },
  ];

  for (const fetchProvider of providers) {
    try {
      const result = await fetchProvider();
      if (result) return result;
    } catch {
      // Thử provider tiếp theo
    }
  }
  return null;
}

/**
 * Kiểm tra trạng thái quyền Geolocation thực tế của trình duyệt:
 * "granted" | "prompt" | "denied" | "unknown"
 */
async function getGeolocationPermissionState() {
  try {
    if (typeof navigator !== "undefined" && navigator.permissions?.query) {
      const status = await navigator.permissions.query({ name: "geolocation" });
      return status.state;
    }
  } catch {
    // Một số trình duyệt không hỗ trợ Permissions API cho geolocation
  }
  return "unknown";
}

/**
 * Yêu cầu tọa độ GPS thực tế từ trình duyệt (CHỈ gọi khi người dùng chủ động nhấn nút)
 * - Phân biệt rõ giữa việc người dùng thực sự từ chối (permission === "denied")
 *   và việc Windows/OS Location Service bị tắt dù người dùng đã bấm Cho phép (permission === "granted").
 * - Tự động fallback từ High Accuracy sang Standard Accuracy trên laptop/PC.
 * - Nếu người dùng đã cấp quyền nhưng OS/phần cứng không trả tọa độ GPS: fallback định vị gần đúng theo IP mạng.
 * @returns {Promise<{ latitude: number, longitude: number, accuracy?: number, isApproximate?: boolean, approximateAddress?: string }>}
 */
export async function requestBrowserPosition() {
  if (typeof window !== "undefined" && window.isSecureContext === false) {
    throw new Error(
      "Trình duyệt chặn định vị GPS trên kết nối không bảo mật. Hãy truy cập qua http://localhost:5173 hoặc HTTPS, hoặc nhập địa chỉ thủ công."
    );
  }

  if (typeof navigator === "undefined" || !navigator.geolocation) {
    throw new Error(
      "Trình duyệt hoặc thiết bị của bạn không hỗ trợ Geolocation (GPS). Vui lòng nhập địa chỉ thủ công bên dưới."
    );
  }

  // Kiểm tra trước nếu người dùng đã chủ động chặn quyền trên trình duyệt
  const initialPerm = await getGeolocationPermissionState();
  if (initialPerm === "denied") {
    throw new Error(
      "Quyền vị trí đang bị chặn trong cài đặt trình duyệt. Hãy bấm vào biểu tượng ổ khóa trên thanh địa chỉ → chọn Cho phép (Allow) Vị trí, hoặc nhập địa chỉ thủ công bên dưới."
    );
  }

  // Bước 1: Thử GPS độ chính xác cao
  try {
    const position = await getPositionPromise({
      enableHighAccuracy: true,
      timeout: 7000,
      maximumAge: 30000,
    });
    return {
      latitude: Number(position.coords.latitude.toFixed(6)),
      longitude: Number(position.coords.longitude.toFixed(6)),
      accuracy: Math.round(position.coords.accuracy || 0),
      isApproximate: false,
    };
  } catch (firstErr) {
    // Kiểm tra lại trạng thái quyền thực tế sau khi popup hỏi quyền đóng lại
    const permAfterFirst = await getGeolocationPermissionState();
    if (firstErr?.code === 1 && permAfterFirst === "denied") {
      throw new Error(
        "Bạn đã từ chối quyền truy cập vị trí. Hãy cấp quyền trong cài đặt trình duyệt hoặc nhập địa chỉ thủ công bên dưới."
      );
    }

    // Bước 2: Thử lại với enableHighAccuracy: false (ổn định hơn nhiều trên Laptop/PC Windows)
    try {
      const fallbackPos = await getPositionPromise({
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000,
      });
      return {
        latitude: Number(fallbackPos.coords.latitude.toFixed(6)),
        longitude: Number(fallbackPos.coords.longitude.toFixed(6)),
        accuracy: Math.round(fallbackPos.coords.accuracy || 0),
        isApproximate: false,
      };
    } catch (secondErr) {
      const permAfterSecond = await getGeolocationPermissionState();
      if (secondErr?.code === 1 && permAfterSecond === "denied") {
        throw new Error(
          "Bạn đã từ chối quyền truy cập vị trí. Hãy cấp quyền trong cài đặt trình duyệt hoặc nhập địa chỉ thủ công bên dưới."
        );
      }

      // Bước 3: Người dùng ĐÃ cho phép (granted) nhưng Windows Location Service đang tắt hoặc máy không có GPS
      // -> Tự động fallback định vị khu vực gần đúng theo IP mạng thực tế
      const ipLoc = await requestApproximateIpLocation();
      if (ipLoc) {
        return ipLoc;
      }

      const detail = secondErr?.message ? ` (${secondErr.message})` : "";
      if (secondErr?.code === 1 && permAfterSecond === "granted") {
        throw new Error(
          `Trình duyệt đã được cấp quyền nhưng dịch vụ vị trí của Windows (Settings → Privacy → Location) đang bị tắt${detail}. Hãy bật Location trên Windows hoặc nhập địa chỉ thủ công bên dưới.`
        );
      }
      if (secondErr?.code === 2) {
        throw new Error(
          `Không thể xác định tín hiệu GPS trên thiết bị này${detail}. Hãy bật Location trong Windows Settings hoặc nhập địa chỉ thủ công bên dưới.`
        );
      }
      if (secondErr?.code === 3) {
        throw new Error(
          `Hết thời gian chờ tín hiệu GPS${detail}. Vui lòng thử lại hoặc nhập địa chỉ thủ công bên dưới.`
        );
      }
      throw new Error(
        `Không thể lấy vị trí từ trình duyệt${detail}. Vui lòng thử lại hoặc nhập địa chỉ thủ công bên dưới.`
      );
    }
  }
}

/**
 * Chuyển đổi tọa độ (latitude, longitude) sang địa chỉ thực tế bằng OpenStreetMap Nominatim
 */
export async function reverseGeocodeCoords(latitude, longitude) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      latitude
    )}&lon=${encodeURIComponent(longitude)}&accept-language=vi`;
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.display_name || null;
  } catch {
    return null;
  }
}

/**
 * Chuyển đổi địa chỉ nhập thủ công sang tọa độ (latitude, longitude) thực tế qua Nominatim
 * Ưu tiên khu vực Việt Nam để định vị chính xác trạm thu gom gần nhất
 */
export async function geocodeAddress(addressText) {
  const query = (addressText || "").trim();
  if (!query) return null;

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
      query
    )}&countrycodes=vn&limit=1&accept-language=vi`;
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const items = await res.json();
    if (!Array.isArray(items) || items.length === 0) return null;

    const first = items[0];
    const lat = parseFloat(first.lat);
    const lng = parseFloat(first.lon);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return null;

    return {
      latitude: Number(lat.toFixed(6)),
      longitude: Number(lng.toFixed(6)),
      displayName: first.display_name || query,
    };
  } catch {
    return null;
  }
}

/**
 * Lấy vị trí đã lưu của chính người dùng đang đăng nhập từ Backend API (kèm đồng bộ Firestore nếu offline)
 */
export async function getCurrentUserLocation(user) {
  if (!user?.uid) return null;

  try {
    const headers = await buildAuthHeaders(user);
    const response = await fetch(`${API_BASE_URL}/users/me/location`, {
      method: "GET",
      headers,
    });

    if (response.ok) {
      const json = await response.json();
      if (json?.has_location && json?.data) {
        return json.data;
      }
    }
  } catch (err) {
    console.warn("Không thể tải vị trí từ Backend API, thử đọc từ Firestore:", err);
  }

  // Fallback đọc từ Firestore document users/{uid} nếu người dùng đã đăng nhập Firebase
  if (isFirebaseConfigured && auth.currentUser && auth.currentUser.uid === user.uid) {
    try {
      const snap = await getDoc(doc(db, "users", user.uid));
      if (snap.exists()) {
        const d = snap.data();
        if (d.latitude != null || d.address) {
          return {
            uid: user.uid,
            latitude: d.latitude ?? null,
            longitude: d.longitude ?? null,
            address: d.address ?? null,
            source: d.location_source || "manual",
            location_updated_at: d.location_updated_at || null,
          };
        }
      }
    } catch (fbErr) {
      console.warn("Không thể đọc vị trí từ Firestore:", fbErr);
    }
  }

  return null;
}

/**
 * Gửi cập nhật vị trí hiện tại lên Backend API (`PUT /api/users/me/location`)
 * và đồng bộ vào hồ sơ Firestore `users/{uid}` (merge, không ghi đè dữ liệu cũ).
 */
export async function updateUserLocation(user, { latitude, longitude, address, source = "gps" }) {
  if (!user?.uid) {
    throw new Error("Bạn cần đăng nhập để lưu vị trí vào tài khoản.");
  }

  const payload = {
    latitude: latitude !== undefined && latitude !== null ? Number(latitude) : null,
    longitude: longitude !== undefined && longitude !== null ? Number(longitude) : null,
    address: (address || "").trim() || null,
    source,
    consent_granted: true,
    target_uid: user.uid,
  };

  const headers = await buildAuthHeaders(user);
  if (isFirebaseConfigured && auth.currentUser?.uid === user.uid) {
    await ensureFirebaseProfile(auth.currentUser);
  }

  const response = await fetch(`${API_BASE_URL}/users/me/location`, {
    method: "PUT",
    headers,
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let errMsg = `Không thể cập nhật vị trí (HTTP ${response.status}).`;
    try {
      const errJson = await response.json();
      if (typeof errJson?.detail === "string") {
        errMsg = errJson.detail;
      } else if (Array.isArray(errJson?.detail) && errJson.detail[0]?.msg) {
        errMsg = errJson.detail[0].msg;
      }
    } catch {
      // giữ thông báo mặc định
    }
    throw new Error(errMsg);
  }

  const result = await response.json();
  const savedData = result.data;

  // Đồng bộ merge vào Firestore users/{uid} nếu đăng nhập Firebase
  if (isFirebaseConfigured && auth.currentUser && auth.currentUser.uid === user.uid) {
    try {
      await updateDoc(
        doc(db, "users", user.uid),
        {
          latitude: savedData.latitude,
          longitude: savedData.longitude,
          address: savedData.address,
          location_source: savedData.source,
          location_updated_at: savedData.location_updated_at,
        }
      );
    } catch (fbErr) {
      console.warn("Đã lưu vị trí trên Backend, đồng bộ Firestore gặp sự cố:", fbErr);
    }
  }

  return savedData;
}

/**
 * Xóa vị trí đã lưu khỏi tài khoản hiện tại (`DELETE /api/users/me/location`)
 */
export async function deleteUserLocation(user) {
  if (!user?.uid) return;

  const headers = await buildAuthHeaders(user);
  if (isFirebaseConfigured && auth.currentUser?.uid === user.uid) {
    await ensureFirebaseProfile(auth.currentUser);
  }

  const response = await fetch(`${API_BASE_URL}/users/me/location`, {
    method: "DELETE",
    headers,
  });

  if (!response.ok) {
    throw new Error(`Không thể xóa vị trí (HTTP ${response.status}).`);
  }

  if (isFirebaseConfigured && auth.currentUser && auth.currentUser.uid === user.uid) {
    try {
      await updateDoc(
        doc(db, "users", user.uid),
        {
          latitude: null,
          longitude: null,
          location_source: null,
          location_updated_at: null,
        }
      );
    } catch {
      // bỏ qua nếu Firestore offline
    }
  }
}
