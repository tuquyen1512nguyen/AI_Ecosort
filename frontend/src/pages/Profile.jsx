import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  updateProfile,
  updatePassword,
  sendEmailVerification,
} from "firebase/auth";
import {
  doc,
  getDoc,
  updateDoc,
} from "firebase/firestore";
import { auth, db } from "../firebase";
import { ensureFirebaseProfile, logoutUser } from "../utils/authService";
import { getUserRole, getRoleBadgeConfig } from "../utils/authRoles";
import { getCurrentUserLocation } from "../api/locationAPI";
import { getHistory } from "../services/historyService";
import LocationManager from "../components/LocationManager";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Target,
  Award,
  Shield,
  Lock,
  CheckCircle2,
  AlertCircle,
  Save,
  LogOut,
  Recycle,
  Download,
  Crown,
  Sparkles,
} from "lucide-react";

const AVATAR_OPTIONS = ["🌱", "🌿", "♻️", "🌍", "🌳", "🌻", "🚲", "🐢", "👑", "✨"];

function getEcoRankDetails(points) {
  if (points >= 500) {
    return { title: "Đại Sứ Sống Xanh", level: 4, nextPoints: 1000, color: "#059669", bg: "#ecfdf5" };
  }
  if (points >= 200) {
    return { title: "Chiến Binh Tái Chế", level: 3, nextPoints: 500, color: "#0284c7", bg: "#f0f9ff" };
  }
  if (points >= 50) {
    return { title: "Công Dân Xanh", level: 2, nextPoints: 200, color: "#10b981", bg: "#ecfdf5" };
  }
  return { title: "Người Mới Khởi Đầu", level: 1, nextPoints: 50, color: "#64748b", bg: "#f1f5f9" };
}

/**
 * Trang Hồ Sơ Cá Nhân Sống Xanh (Light Eco Theme - Sạch đẹp, Đồng bộ Firestore & LocationManager)
 */
export default function Profile({ user }) {
  return <ProfilePage key={user?.uid ?? "guest"} user={user} />;
}

function ProfilePage({ user }) {
  const navigate = useNavigate();
  const role = getUserRole(user);
  const roleConfig = getRoleBadgeConfig(role);

  const [activeTab, setActiveTab] = useState("info"); // "info" | "badges" | "security"
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Form thông tin cá nhân
  const [displayName, setDisplayName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [city, setCity] = useState("TP. Đà Nẵng");
  const [district, setDistrict] = useState("Hải Châu");
  const [address, setAddress] = useState("");
  const [bio, setBio] = useState("Hành động nhỏ tạo thay đổi lớn vì một thành phố xanh sạch.");
  const [ecoGoal, setEcoGoal] = useState("Phân loại đúng 100% rác thải sinh hoạt hàng ngày");
  const [selectedAvatar, setSelectedAvatar] = useState(() => localStorage.getItem("ecosort_user_avatar") || "🌱");

  // Dữ liệu vị trí (LocationManager)
  const [locationData, setLocationData] = useState(null);

  // Thống kê cá nhân
  const [stats, setStats] = useState({
    totalScans: 0,
    recyclableCount: 0,
    hazardousCount: 0,
    ecoPoints: 0,
  });

  const [historyStatus, setHistoryStatus] = useState(user ? "loading" : "ready");

  // Đổi mật khẩu
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Tải hồ sơ + thống kê + vị trí
  useEffect(() => {
    if (!user) return;
    let active = true;

    async function loadProfile() {
      setHistoryStatus("loading");
      setDisplayName(user.displayName || user.name || user.email?.split("@")[0] || "Thành viên");

      // 1. Đọc hồ sơ Firestore users/{uid}
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (active && snap.exists()) {
          const data = snap.data();
          if (data.displayName || data.name) setDisplayName(data.displayName || data.name);
          if (data.phoneNumber) setPhoneNumber(data.phoneNumber);
          if (data.city) setCity(data.city);
          if (data.district) setDistrict(data.district);
          if (data.address) setAddress(data.address);
          if (data.bio) setBio(data.bio);
          if (data.ecoGoal) setEcoGoal(data.ecoGoal);
          if (data.photoURL && !data.photoURL.startsWith("http")) {
            setSelectedAvatar(data.photoURL);
          }
          if (data.ecoPoints) {
            setStats((prev) => ({ ...prev, ecoPoints: Math.max(prev.ecoPoints, data.ecoPoints) }));
          }
        }
      } catch (err) {
        console.warn("Không thể đọc hồ sơ Firestore:", err);
      }

      // 2. Dùng cùng nguồn lịch sử với trang Lịch sử và Thống kê.
      if (!active) return;
      try {
        const records = await getHistory(user.uid);
        if (!active) return;
        let recyclableCount = 0;
        let hazardousCount = 0;
        let scanPoints = 0;
        records.forEach((item) => {
          if (item.type === "RECYCLABLE") {
            recyclableCount++;
            scanPoints += 10;
          } else if (item.type === "HAZARDOUS") {
            hazardousCount++;
            scanPoints += 15;
          } else {
            scanPoints += 2;
          }
        });
        const bonus = parseInt(localStorage.getItem("ecosort_bonus_points") || "0", 10);
        setStats((prev) => ({
          totalScans: records.length,
          recyclableCount,
          hazardousCount,
          ecoPoints: Math.max(prev.ecoPoints, scanPoints + bonus),
        }));
        setHistoryStatus("ready");
      } catch (error) {
        if (active) {
          console.warn("Không thể tải lịch sử quét:", error);
          setHistoryStatus("error");
        }
      }

      // 3. Tải vị trí đã lưu từ Backend Location API
      if (!active) return;
      try {
        const loc = await getCurrentUserLocation(user);
        if (active && loc) setLocationData(loc);
      } catch {
        // ignore if backend location not set
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, [user]);

  const showNotice = (msg, isError = false) => {
    if (isError) {
      setErrorMsg(msg);
      setSuccessMsg("");
    } else {
      setSuccessMsg(msg);
      setErrorMsg("");
    }
    setTimeout(() => {
      setSuccessMsg("");
      setErrorMsg("");
    }, 3500);
  };

  // Lưu thông tin cá nhân
  const handleSaveProfile = async (e) => {
    if (e) e.preventDefault();
    if (!user) {
      showNotice("Vui lòng đăng nhập để lưu hồ sơ cá nhân.", true);
      return;
    }

    setLoading(true);
    try {
      localStorage.setItem("ecosort_user_avatar", selectedAvatar);

      if (auth.currentUser?.uid === user.uid) {
        try {
          await updateProfile(auth.currentUser, { displayName });
        } catch {
          // ignore
        }
      }

      if (auth.currentUser?.uid === user.uid) {
        await ensureFirebaseProfile(auth.currentUser);
        await updateDoc(doc(db, "users", user.uid), {
          name: displayName,
          displayName,
          phoneNumber,
          city,
          district,
          address,
          bio,
          ecoGoal,
          photoURL: selectedAvatar,
        });
        showNotice("Đã cập nhật hồ sơ cá nhân và đồng bộ lên Firestore thành công!");
      } else {
        showNotice("Đã lưu ảnh đại diện cục bộ.");
      }
    } catch (err) {
      console.error(err);
      showNotice("Không thể đồng bộ hồ sơ Firestore lúc này.", true);
    } finally {
      setLoading(false);
    }
  };

  // Đổi mật khẩu
  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!user || !auth.currentUser) {
      showNotice("Vui lòng đăng nhập tài khoản Firebase thực để đổi mật khẩu.", true);
      return;
    }
    if (newPassword.length < 6) {
      showNotice("Mật khẩu mới phải có ít nhất 6 ký tự.", true);
      return;
    }
    if (newPassword !== confirmPassword) {
      showNotice("Mật khẩu xác nhận không khớp.", true);
      return;
    }

    setLoading(true);
    try {
      await updatePassword(auth.currentUser, newPassword);
      setNewPassword("");
      setConfirmPassword("");
      showNotice("Đổi mật khẩu thành công!");
    } catch (err) {
      if (err.code === "auth/requires-recent-login") {
        showNotice("Vui lòng đăng xuất và đăng nhập lại trước khi đổi mật khẩu.", true);
      } else {
        showNotice(err.message || "Không thể đổi mật khẩu lúc này.", true);
      }
    } finally {
      setLoading(false);
    }
  };

  // Gửi email xác minh
  const handleSendVerification = async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    try {
      await sendEmailVerification(auth.currentUser);
      showNotice(`Đã gửi email xác thực đến ${user.email}.`);
    } catch (err) {
      showNotice(err.message || "Không thể gửi email xác thực lúc này.", true);
    } finally {
      setLoading(false);
    }
  };

  // Xuất hồ sơ JSON
  const handleExportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile: { displayName, email: user?.email || "guest", role, phoneNumber, city, district, address, bio, ecoGoal },
      stats,
      location: locationData,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ecosort_profile_${(displayName || "user").replace(/\s+/g, "_")}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice("Đã xuất hồ sơ cá nhân ra tệp JSON!");
  };

  // Đăng xuất
  const handleLogout = async () => {
    await logoutUser();
    navigate("/login");
  };

  const rankInfo = getEcoRankDetails(stats.ecoPoints);
  const rankProgress = Math.min(100, Math.round((stats.ecoPoints / rankInfo.nextPoints) * 100));

  const achievements = [
    { id: "first_scan", title: "Khởi Đầu Xanh", desc: "Thực hiện lượt phân loại rác AI đầu tiên", unlocked: stats.totalScans >= 1, icon: "🌱" },
    { id: "recycler_5", title: "Người Bạn Tái Chế", desc: "Phân loại từ 5 vật phẩm tái chế trở lên", unlocked: stats.recyclableCount >= 5, icon: "♻️" },
    { id: "hazard_guard", title: "Bảo Vệ Nguồn Nước", desc: "Nhận diện & xử lý đúng rác nguy hại (pin)", unlocked: stats.hazardousCount >= 1, icon: "🛡️" },
    { id: "eco_100", title: "Công Dân Xanh 100+", desc: "Đạt mốc 100 Eco-points tích lũy", unlocked: stats.ecoPoints >= 100, icon: "🏆" },
  ];

  const inputStyle = {
    width: "100%",
    padding: "0.68rem 0.9rem",
    borderRadius: "10px",
    border: "1px solid #cbd5e1",
    background: "#f8fafc",
    color: "#0f172a",
    fontSize: "0.9rem",
    outline: "none",
  };

  const labelStyle = {
    display: "block",
    fontSize: "0.82rem",
    fontWeight: 700,
    color: "#334155",
    marginBottom: "0.35rem",
  };

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "2rem 1.5rem 5rem 1.5rem" }}>
      {/* Banner thông báo khi là Khách */}
      {!user && (
        <div
          style={{
            background: "#fffbeb",
            border: "1px solid #fde68a",
            borderRadius: "14px",
            padding: "1rem 1.25rem",
            marginBottom: "1.5rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "1rem",
          }}
        >
          <div style={{ color: "#92400e", fontSize: "0.9rem" }}>
            <strong>Chế độ Khách:</strong> Đăng nhập để lưu thông tin cá nhân, vị trí và điểm sống xanh lên đám mây.
          </div>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <Link to="/login" className="secondary-btn" style={{ padding: "0.45rem 0.9rem", fontSize: "0.85rem" }}>
              Đăng Nhập
            </Link>
            <Link to="/register" className="primary-btn" style={{ padding: "0.45rem 0.9rem", fontSize: "0.85rem" }}>
              Đăng Ký
            </Link>
          </div>
        </div>
      )}

      {/* Thông báo thành công / lỗi */}
      {successMsg && (
        <div
          style={{
            padding: "0.85rem 1.15rem",
            borderRadius: "12px",
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            color: "#065f46",
            marginBottom: "1.25rem",
            display: "flex",
            alignItems: "center",
            gap: "0.55rem",
            fontSize: "0.9rem",
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={18} style={{ color: "#059669", flexShrink: 0 }} />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          style={{
            padding: "0.85rem 1.15rem",
            borderRadius: "12px",
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#991b1b",
            marginBottom: "1.25rem",
            display: "flex",
            alignItems: "center",
            gap: "0.55rem",
            fontSize: "0.9rem",
            fontWeight: 600,
          }}
        >
          <AlertCircle size={18} style={{ color: "#dc2626", flexShrink: 0 }} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Profile Header Card */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: "20px",
          border: "1px solid #e2e8f0",
          boxShadow: "0 4px 20px rgba(15, 23, 42, 0.04)",
          padding: "1.75rem 2rem",
          marginBottom: "1.5rem",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "1.25rem", flexWrap: "wrap" }}>
            <div
              style={{
                width: "76px",
                height: "76px",
                borderRadius: "20px",
                background: role === "admin" ? "#f5f3ff" : "#ecfdf5",
                border: role === "admin" ? "2px solid #c4b5fd" : "2px solid #a7f3d0",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "2.25rem",
                flexShrink: 0,
              }}
            >
              {selectedAvatar}
            </div>

            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap", marginBottom: "0.25rem" }}>
                <h1 style={{ fontSize: "1.55rem", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                  {displayName || "Công Dân Xanh"}
                </h1>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.25rem",
                    padding: "0.2rem 0.65rem",
                    borderRadius: "9999px",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    background: role === "admin" ? "#f5f3ff" : "#ecfdf5",
                    color: role === "admin" ? "#6d28d9" : "#047857",
                    border: role === "admin" ? "1px solid #ddd6fe" : "1px solid #a7f3d0",
                  }}
                >
                  {role === "admin" ? <Crown size={12} /> : <Sparkles size={12} />}
                  {roleConfig.label}
                </span>
              </div>

              <div style={{ fontSize: "0.88rem", color: "#64748b", display: "flex", alignItems: "center", gap: "0.85rem", flexWrap: "wrap" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                  <Mail size={14} /> {user?.email || "Chưa đăng nhập"}
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                  <MapPin size={14} style={{ color: "#10b981" }} /> {district}, {city}
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={handleExportData}
              className="secondary-btn"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.55rem 0.95rem", fontSize: "0.85rem" }}
            >
              <Download size={15} /> Xuất JSON
            </button>
            {user && (
              <button
                type="button"
                onClick={handleLogout}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  padding: "0.55rem 0.95rem",
                  borderRadius: "10px",
                  border: "1px solid #fecaca",
                  background: "#fef2f2",
                  color: "#dc2626",
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <LogOut size={15} /> Đăng Xuất
              </button>
            )}
          </div>
        </div>

        {historyStatus === "loading" && <p role="status">Đang tải lịch sử quét…</p>}
        {historyStatus === "error" && <p role="alert">Không thể tải lịch sử quét cho hồ sơ.</p>}
        {/* 3 Thẻ thống kê nhanh + Thanh cấp bậc Eco-Rank */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem", marginTop: "1.5rem", paddingTop: "1.25rem", borderTop: "1px solid #f1f5f9" }}>
          <div style={{ padding: "0.9rem 1rem", borderRadius: "12px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: 600 }}>Điểm Sống Xanh</div>
            <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#059669" }}>{stats.ecoPoints} pts</div>
          </div>
          <div style={{ padding: "0.9rem 1rem", borderRadius: "12px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: 600 }}>Lượt Phân Loại AI</div>
            <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#0f172a" }}>{historyStatus === "ready" ? `${stats.totalScans} lần` : "—"}</div>
          </div>
          <div style={{ padding: "0.9rem 1rem", borderRadius: "12px", background: rankInfo.bg, border: "1px solid #e2e8f0" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", fontWeight: 700, color: rankInfo.color, marginBottom: "0.35rem" }}>
              <span>Cấp {rankInfo.level}: {rankInfo.title}</span>
              <span>{rankProgress}%</span>
            </div>
            <div style={{ height: "8px", background: "#ffffff", borderRadius: "9999px", overflow: "hidden" }}>
              <div style={{ width: `${rankProgress}%`, height: "100%", background: rankInfo.color, borderRadius: "9999px" }} />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div
        style={{
          display: "flex",
          gap: "0.5rem",
          flexWrap: "wrap",
          background: "#ffffff",
          padding: "0.45rem",
          borderRadius: "14px",
          border: "1px solid #e2e8f0",
          marginBottom: "1.5rem",
        }}
      >
        {[
          { id: "info", label: "Thông Tin & Vị Trí", icon: <User size={16} /> },
          { id: "badges", label: "Huy Hiệu Sống Xanh", icon: <Award size={16} /> },
          { id: "security", label: "Bảo Mật Tài Khoản", icon: <Shield size={16} /> },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.45rem",
                padding: "0.6rem 1.05rem",
                borderRadius: "10px",
                border: "none",
                background: isActive ? "#10b981" : "transparent",
                color: isActive ? "#ffffff" : "#475569",
                fontWeight: isActive ? 700 : 600,
                fontSize: "0.88rem",
                cursor: "pointer",
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: THÔNG TIN CÁ NHÂN & VỊ TRÍ */}
      {activeTab === "info" && (
        <div>
          <LocationManager
            user={user}
            locationData={locationData}
            onLocationUpdated={(loc) => setLocationData(loc)}
            onLocationCleared={() => setLocationData(null)}
            mode="full"
          />

          <form
            onSubmit={handleSaveProfile}
            style={{
              background: "#ffffff",
              borderRadius: "18px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 4px 16px rgba(15, 23, 42, 0.04)",
              padding: "1.75rem 2rem",
            }}
          >
            <h3 style={{ fontSize: "1.12rem", fontWeight: 700, color: "#0f172a", marginBottom: "1.25rem" }}>
              Chỉnh Sửa Thông Tin Cá Nhân
            </h3>

            {/* Chọn biểu tượng Avatar */}
            <div style={{ marginBottom: "1.25rem" }}>
              <label style={labelStyle}>Biểu tượng đại diện</label>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                {AVATAR_OPTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setSelectedAvatar(emoji)}
                    style={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "10px",
                      border: selectedAvatar === emoji ? "2px solid #10b981" : "1px solid #e2e8f0",
                      background: selectedAvatar === emoji ? "#ecfdf5" : "#f8fafc",
                      fontSize: "1.25rem",
                      cursor: "pointer",
                    }}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
              <div>
                <label style={labelStyle}>Họ và tên hiển thị</label>
                <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Số điện thoại</label>
                <input type="text" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="0905 xxx xxx" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Tỉnh / Thành phố</label>
                <input type="text" value={city} onChange={(e) => setCity(e.target.value)} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Quận / Huyện</label>
                <input type="text" value={district} onChange={(e) => setDistrict(e.target.value)} style={inputStyle} />
              </div>
            </div>

            <div style={{ marginBottom: "1rem" }}>
              <label style={labelStyle}>Địa chỉ chi tiết</label>
              <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Số nhà, tên đường, phường..." style={inputStyle} />
            </div>

            <div style={{ marginBottom: "1rem" }}>
              <label style={labelStyle}>Mục tiêu sống xanh</label>
              <input type="text" value={ecoGoal} onChange={(e) => setEcoGoal(e.target.value)} style={inputStyle} />
            </div>

            <div style={{ marginBottom: "1.5rem" }}>
              <label style={labelStyle}>Giới thiệu ngắn</label>
              <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} style={{ ...inputStyle, resize: "vertical" }} />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="primary-btn"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", padding: "0.7rem 1.35rem" }}
            >
              <Save size={16} />
              <span>{loading ? "Đang lưu..." : "Lưu Thay Đổi"}</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: HUY HIỆU & THÀNH TỰU */}
      {activeTab === "badges" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "1.15rem" }}>
          {achievements.map((item) => (
            <div
              key={item.id}
              style={{
                background: "#ffffff",
                borderRadius: "16px",
                border: item.unlocked ? "1px solid #a7f3d0" : "1px solid #e2e8f0",
                padding: "1.5rem",
                opacity: item.unlocked ? 1 : 0.65,
                boxShadow: "0 4px 12px rgba(15, 23, 42, 0.03)",
              }}
            >
              <div style={{ fontSize: "2rem", marginBottom: "0.65rem" }}>{item.icon}</div>
              <div style={{ fontSize: "1.02rem", fontWeight: 700, color: "#0f172a", marginBottom: "0.3rem" }}>
                {item.title}
              </div>
              <p style={{ fontSize: "0.84rem", color: "#475569", margin: "0 0 0.75rem 0", lineHeight: 1.5 }}>
                {item.desc}
              </p>
              <span
                style={{
                  display: "inline-block",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  padding: "0.2rem 0.6rem",
                  borderRadius: "9999px",
                  background: item.unlocked ? "#ecfdf5" : "#f1f5f9",
                  color: item.unlocked ? "#047857" : "#64748b",
                }}
              >
                {item.unlocked ? "Đã đạt được" : "Chưa mở khóa"}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: BẢO MẬT TÀI KHOẢN */}
      {activeTab === "security" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.5rem" }}>
          <form
            onSubmit={handleChangePassword}
            style={{
              background: "#ffffff",
              borderRadius: "18px",
              border: "1px solid #e2e8f0",
              padding: "1.75rem",
              boxShadow: "0 4px 16px rgba(15, 23, 42, 0.04)",
            }}
          >
            <h3 style={{ fontSize: "1.08rem", fontWeight: 700, color: "#0f172a", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <Lock size={18} style={{ color: "#10b981" }} /> Đổi Mật Khẩu Đăng Nhập
            </h3>
            <div style={{ marginBottom: "1rem" }}>
              <label style={labelStyle}>Mật khẩu mới (tối thiểu 6 ký tự)</label>
              <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="••••••••" style={inputStyle} />
            </div>
            <div style={{ marginBottom: "1.25rem" }}>
              <label style={labelStyle}>Xác nhận mật khẩu mới</label>
              <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••" style={inputStyle} />
            </div>
            <button type="submit" disabled={loading} className="primary-btn">
              Cập Nhật Mật Khẩu
            </button>
          </form>

          <div
            style={{
              background: "#ffffff",
              borderRadius: "18px",
              border: "1px solid #e2e8f0",
              padding: "1.75rem",
              boxShadow: "0 4px 16px rgba(15, 23, 42, 0.04)",
            }}
          >
            <h3 style={{ fontSize: "1.08rem", fontWeight: 700, color: "#0f172a", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <Shield size={18} style={{ color: "#10b981" }} /> Trạng Thái Xác Thực Firebase
            </h3>
            <p style={{ fontSize: "0.88rem", color: "#475569", lineHeight: 1.6, marginBottom: "1rem" }}>
              Email đăng nhập: <strong>{user?.email || "Chưa đăng nhập"}</strong>
              <br />
              Trạng thái email:{" "}
              <strong style={{ color: user?.emailVerified ? "#059669" : "#d97706" }}>
                {user?.emailVerified ? "Đã xác minh" : "Chưa xác minh"}
              </strong>
            </p>
            {user && !user.emailVerified && auth.currentUser && (
              <button type="button" onClick={handleSendVerification} disabled={loading} className="secondary-btn">
                Gửi Email Xác Minh
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
