import React from "react";
import { Link } from "react-router-dom";
import { ShieldAlert, ArrowLeft, LogIn, Crown } from "lucide-react";
import { isAdminUser } from "../utils/authRoles";

/**
 * Component Bảo Vệ Tuyến Đường Quản Trị Viên (Admin Route Guard - Light Eco Theme)
 */
export default function AdminRoute({ user, children }) {
  const isAdmin = isAdminUser(user);

  const handleEnableDemoAdmin = () => {
    localStorage.setItem("ecosort_current_role", "admin");
    window.location.reload();
  };

  if (!isAdmin) {
    return (
      <div
        style={{
          maxWidth: "600px",
          margin: "4rem auto",
          padding: "0 1.25rem",
        }}
      >
        <div
          style={{
            background: "#ffffff",
            padding: "2.5rem 2rem",
            borderRadius: "20px",
            textAlign: "center",
            border: "1px solid #fecaca",
            boxShadow: "0 10px 30px rgba(15, 23, 42, 0.06)",
          }}
        >
          <div
            style={{
              width: "64px",
              height: "64px",
              borderRadius: "16px",
              background: "#fef2f2",
              border: "1px solid #fecaca",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#dc2626",
              marginBottom: "1.25rem",
            }}
          >
            <ShieldAlert size={34} />
          </div>

          <h2 style={{ fontSize: "1.55rem", fontWeight: 800, color: "#0f172a", marginBottom: "0.5rem" }}>
            Yêu Cầu Quyền Quản Trị Viên (Admin)
          </h2>

          <p style={{ color: "#475569", fontSize: "0.95rem", lineHeight: 1.6, marginBottom: "1.5rem" }}>
            Trang <strong>Quản Trị AI</strong> chỉ dành riêng cho tài khoản Quản trị viên hệ thống.
            {!user ? (
              <span> Bạn hiện đang ở chế độ <strong>Khách vãng lai (Chưa đăng nhập)</strong>.</span>
            ) : (
              <span> Tài khoản <strong>{user.email}</strong> của bạn đang có vai trò <strong>Người dùng thường (User)</strong>.</span>
            )}
          </p>

          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "1rem 1.2rem",
              marginBottom: "1.75rem",
              textAlign: "left",
              fontSize: "0.86rem",
              color: "#475569",
            }}
          >
            <div style={{ fontWeight: 700, color: "#0f172a", marginBottom: "0.4rem" }}>
              Cơ chế phân quyền hệ thống EcoSort AI:
            </div>
            <ul style={{ paddingLeft: "1.2rem", margin: 0, display: "flex", flexDirection: "column", gap: "0.3rem" }}>
              <li><strong>Khách:</strong> Trang Chủ, Quét AI, Bản Đồ Trạm Đà Nẵng, Cẩm Nang.</li>
              <li><strong>Người dùng (User):</strong> Thêm Lịch Sử quét, Thống Kê và Hồ Sơ.</li>
              <li><strong>Quản trị viên (Admin):</strong> Toàn quyền kiểm duyệt nhãn và quản lý người dùng.</li>
            </ul>
          </div>

          <div style={{ display: "flex", justifyContent: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <Link to="/" className="secondary-btn" style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
              <ArrowLeft size={16} />
              Về Trang Chủ
            </Link>

            {!user && (
              <Link to="/login" className="primary-btn" style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                <LogIn size={16} />
                Đăng Nhập
              </Link>
            )}

            <button
              type="button"
              onClick={handleEnableDemoAdmin}
              style={{
                padding: "0.65rem 1.15rem",
                background: "#ecfdf5",
                border: "1px solid #a7f3d0",
                color: "#047857",
                borderRadius: "10px",
                fontSize: "0.88rem",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.4rem",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              <Crown size={16} />
              Bật Quyền Admin (Demo)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
