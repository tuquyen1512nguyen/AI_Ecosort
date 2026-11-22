import React, { useEffect, useState } from "react";
import { Routes, Route, Link } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";
import { Leaf, Heart, Shield, Cpu, ExternalLink, Crown, LogIn } from "lucide-react";

// Components
import Navbar from "./components/Navbar";
import ScrollToTop from "./components/ScrollToTop";
import AdminRoute from "./components/AdminRoute";

// Pages
import Home from "./pages/Home";
import Scan from "./pages/Scan";
import History from "./pages/History";
import Statistics from "./pages/Statistics";
import Guide from "./pages/Guide";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import AdminDashboard from "./pages/AdminDashboard";
import EcoMap from "./pages/EcoMap";

// Utilities
import { getUserRole, isAdminUser, getRoleBadgeConfig } from "./utils/authRoles";

/**
 * Ứng Dụng Chính - App Router & Layout Shell với Phân Quyền Đa Cấp (Guest / User / Admin)
 */
export default function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  // Lắng nghe thay đổi trạng thái đăng nhập Firebase Auth
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthChecking(false);
    });

    return () => unsubscribe();
  }, []);

  const role = getUserRole(user);
  const isAdmin = isAdminUser(user);
  const roleConfig = getRoleBadgeConfig(role);

  if (authChecking) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          gap: "1rem",
        }}
      >
        <div
          style={{
            width: "56px",
            height: "56px",
            borderRadius: "16px",
            background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#ffffff",
            boxShadow: "0 0 25px var(--primary-glow)",
            animation: "pulseGlow 2s infinite ease-in-out",
          }}
        >
          <Leaf size={28} />
        </div>
        <p style={{ color: "var(--text-muted)", fontSize: "0.95rem" }}>
          Đang khởi tạo hệ thống EcoSort AI...
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      {/* Thanh điều hướng toàn cục - Phân quyền trực quan Guest / User / Admin */}
      <Navbar user={user} />

      {/* Bộ định tuyến các trang kèm kiểm soát quyền truy cập */}
      <main style={{ flex: 1 }}>
        <Routes>
          {/* Nhóm công khai (Public) */}
          <Route path="/" element={<Home />} />
          <Route path="/scan" element={<Scan user={user} />} />
          <Route path="/map" element={<EcoMap user={user} />} />
          <Route path="/guide" element={<Guide />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Nhóm người dùng (User & Admin) */}
          <Route path="/history" element={<History user={user} />} />
          <Route path="/statistics" element={<Statistics user={user} />} />
          <Route path="/profile" element={<Profile user={user} />} />

          {/* Nhóm độc quyền Quản trị viên (Admin Protected Routes) */}
          <Route
            path="/admin"
            element={
              <AdminRoute user={user}>
                <AdminDashboard user={user} defaultTab="overview" />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/feedback"
            element={
              <AdminRoute user={user}>
                <AdminDashboard user={user} defaultTab="feedback" />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <AdminRoute user={user}>
                <AdminDashboard user={user} defaultTab="users" />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/classes"
            element={
              <AdminRoute user={user}>
                <AdminDashboard user={user} defaultTab="classes" />
              </AdminRoute>
            }
          />
        </Routes>
      </main>

      {/* Footer Bản Quyền & Điều Hướng Đồng Bộ Theo Phân Quyền */}
      <footer
        style={{
          borderTop: "1px solid var(--border-color)",
          background: "rgba(10, 15, 29, 0.95)",
          padding: "3rem 0 2rem 0",
          color: "var(--text-muted)",
          fontSize: "0.88rem",
        }}
      >
        <div className="container">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              flexWrap: "wrap",
              gap: "2rem",
              marginBottom: "2rem",
            }}
          >
            {/* Cột Thương Hiệu */}
            <div style={{ maxWidth: "360px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
                <div
                  style={{
                    width: "32px",
                    height: "32px",
                    borderRadius: "8px",
                    background: "var(--primary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#fff",
                  }}
                >
                  <Leaf size={18} />
                </div>
                <span style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--text-main)" }}>
                  EcoSort AI
                </span>
              </div>
              <p style={{ lineHeight: 1.6, fontSize: "0.85rem" }}>
                Hệ thống phân loại rác thông minh ứng dụng Thị giác máy tính YOLOv8 Nano và Trí tuệ nhân tạo, thúc đẩy lối sống xanh và kinh tế tuần hoàn đô thị.
              </p>
              <div style={{ marginTop: "0.85rem", display: "inline-flex", alignItems: "center", gap: "0.35rem", padding: "0.25rem 0.65rem", borderRadius: "6px", background: roleConfig.badgeBg, border: `1px solid ${roleConfig.badgeBorder}`, fontSize: "0.75rem", color: roleConfig.badgeColor }}>
                <span>{roleConfig.icon}</span>
                <span>Vai trò hiện tại: <strong>{roleConfig.label}</strong></span>
              </div>
            </div>

            {/* Cột Menu Chức Năng (Role-Aware) */}
            <div>
              <div style={{ fontWeight: 700, color: "var(--text-main)", marginBottom: "0.75rem" }}>
                Menu Chức Năng Phân Quyền
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", fontSize: "0.85rem" }}>
                <Link to="/scan" style={{ color: "var(--text-muted)" }}>Quét Rác Qua Camera / Ảnh</Link>
                <Link to="/map" style={{ color: "var(--text-muted)" }}>Bản Đồ Trạm Thu Gom (EcoMap)</Link>
                <Link to="/guide" style={{ color: "var(--text-muted)" }}>Bách Khoa 10 Nhóm Rác</Link>

                {/* Tính năng chỉ cho người đã đăng nhập */}
                {user ? (
                  <>
                    <Link to="/history" style={{ color: "var(--text-muted)" }}>Lịch Sử Cá Nhân</Link>
                    <Link to="/statistics" style={{ color: "var(--text-muted)" }}>Thống Kê Điểm Sống Xanh</Link>
                    <Link to="/profile" style={{ color: "var(--text-muted)" }}>Hồ Sơ Sống Xanh</Link>
                  </>
                ) : (
                  <Link to="/login" style={{ color: "var(--primary-light)", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                    <LogIn size={13} />
                    Đăng nhập để xem Lịch Sử & Điểm
                  </Link>
                )}

                {/* Tính năng chỉ cho Admin */}
                {isAdmin && (
                  <Link 
                    to="/admin" 
                    style={{ 
                      color: "#10b981", 
                      fontWeight: 700, 
                      display: "flex", 
                      alignItems: "center", 
                      gap: "0.3rem" 
                    }}
                  >
                    <Crown size={14} />
                    Quản Trị AI (Active Learning)
                  </Link>
                )}
              </div>
            </div>

            {/* Cột Công Nghệ & Tiêu Chuẩn */}
            <div>
              <div style={{ fontWeight: 700, color: "var(--text-main)", marginBottom: "0.75rem" }}>
                Kiến Trúc & Công Nghệ
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", maxWidth: "260px" }}>
                <span style={{ fontSize: "0.75rem", padding: "0.25rem 0.6rem", background: "rgba(30, 41, 59, 0.8)", border: "1px solid var(--border-color)", borderRadius: "6px" }}>
                  YOLOv8 Nano (10 Lớp)
                </span>
                <span style={{ fontSize: "0.75rem", padding: "0.25rem 0.6rem", background: "rgba(30, 41, 59, 0.8)", border: "1px solid var(--border-color)", borderRadius: "6px" }}>
                  FastAPI Python
                </span>
                <span style={{ fontSize: "0.75rem", padding: "0.25rem 0.6rem", background: "rgba(30, 41, 59, 0.8)", border: "1px solid var(--border-color)", borderRadius: "6px" }}>
                  React 18 + Vite
                </span>
                <span style={{ fontSize: "0.75rem", padding: "0.25rem 0.6rem", background: "rgba(30, 41, 59, 0.8)", border: "1px solid var(--border-color)", borderRadius: "6px" }}>
                  RBAC Phân Quyền 3 Cấp
                </span>
                <span style={{ fontSize: "0.75rem", padding: "0.25rem 0.6rem", background: "rgba(30, 41, 59, 0.8)", border: "1px solid var(--border-color)", borderRadius: "6px" }}>
                  Firebase Firestore & Auth
                </span>
              </div>
            </div>
          </div>

          {/* Dòng Bản Quyền Phía Dưới */}
          <div
            style={{
              borderTop: "1px solid var(--border-color)",
              paddingTop: "1.5rem",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.75rem",
              fontSize: "0.8rem",
            }}
          >
            <div>
              © 2026 <strong>EcoSort AI</strong>. Đồ án Chuyên ngành Khoa học Máy tính / Trí tuệ Nhân tạo.
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <span>Vì một môi trường đô thị xanh sạch</span>
              <Leaf size={14} style={{ color: "var(--primary)" }} />
            </div>
          </div>
        </div>
      </footer>

      {/* Nút Cuộn Lên Đầu Trang & Tự Động Reset Scroll Khi Đổi Route */}
      <ScrollToTop />
    </div>
  );
}
