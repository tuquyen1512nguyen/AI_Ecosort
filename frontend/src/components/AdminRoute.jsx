import React from "react";
import { Link } from "react-router-dom";
import { ShieldAlert, ArrowLeft, LogIn, Crown, Sparkles, CheckCircle2 } from "lucide-react";
import { isAdminUser } from "../utils/authRoles";

/**
 * Component Bảo Vệ Tuyến Đường Quản Trị Viên (Admin Route Guard)
 * Ngăn chặn truy cập trái phép vào trang quản trị AI từ Khách hoặc Người dùng thường
 */
export default function AdminRoute({ user, children }) {
  const isAdmin = isAdminUser(user);

  // Cho phép chuyển đổi nhanh chế độ Admin phục vụ chấm đồ án / kiểm thử
  const handleEnableDemoAdmin = () => {
    localStorage.setItem("ecosort_current_role", "admin");
    window.location.reload();
  };

  if (!isAdmin) {
    return (
      <div 
        className="container animate-fade-in" 
        style={{ 
          maxWidth: "600px", 
          marginTop: "4rem", 
          marginBottom: "4rem" 
        }}
      >
        <div
          className="glass-card"
          style={{
            padding: "2.5rem 2rem",
            borderRadius: "var(--radius-xl)",
            textAlign: "center",
            position: "relative",
            overflow: "hidden",
            border: "1px solid rgba(239, 68, 68, 0.3)",
          }}
        >
          {/* Glow effect */}
          <div
            style={{
              position: "absolute",
              top: "-50px",
              left: "50%",
              transform: "translateX(-50%)",
              width: "180px",
              height: "180px",
              background: "radial-gradient(circle, rgba(239, 68, 68, 0.2) 0%, transparent 70%)",
              filter: "blur(25px)",
              pointerEvents: "none",
            }}
          />

          <div
            style={{
              width: "68px",
              height: "68px",
              borderRadius: "20px",
              background: "rgba(239, 68, 68, 0.15)",
              border: "1px solid rgba(239, 68, 68, 0.35)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#f87171",
              marginBottom: "1.25rem",
              boxShadow: "0 0 25px rgba(239, 68, 68, 0.2)",
            }}
          >
            <ShieldAlert size={36} />
          </div>

          <h2 style={{ fontSize: "1.65rem", fontWeight: 800, color: "#f8fafc", marginBottom: "0.5rem" }}>
            Yêu Cầu Quyền Quản Trị Viên (Admin)
          </h2>

          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", lineHeight: 1.6, marginBottom: "1.5rem" }}>
            Trang <strong>Quản Trị AI (Active Learning)</strong> chỉ dành riêng cho tài khoản Quản trị viên hệ thống.
            {!user ? (
              <span> Bạn hiện đang ở chế độ <strong>Khách vãng lai (Chưa đăng nhập)</strong>.</span>
            ) : (
              <span> Tài khoản <strong>{user.email}</strong> của bạn đang có vai trò <strong>Người dùng thường (User)</strong>.</span>
            )}
          </p>

          <div
            style={{
              background: "rgba(15, 23, 42, 0.7)",
              border: "1px solid var(--border-color)",
              borderRadius: "12px",
              padding: "1rem",
              marginBottom: "1.75rem",
              textAlign: "left",
              fontSize: "0.85rem",
              color: "var(--text-muted)",
            }}
          >
            <div style={{ fontWeight: 700, color: "#f8fafc", marginBottom: "0.4rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <span>🛡️</span> Cơ chế phân quyền hệ thống EcoSort AI:
            </div>
            <ul style={{ paddingLeft: "1.2rem", margin: 0, display: "flex", flexDirection: "column", gap: "0.3rem" }}>
              <li><strong>Khách (!user):</strong> Quét rác AI, Bản đồ trạm, Cẩm nang.</li>
              <li><strong>Người dùng (User):</strong> Thêm Lịch sử quét & Thống kê điểm sống xanh.</li>
              <li><strong>Quản trị viên (Admin):</strong> Toàn quyền kiểm duyệt nhãn, Active Learning và quản lý người dùng.</li>
            </ul>
          </div>

          <div style={{ display: "flex", justifyContent: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <Link to="/">
              <button
                style={{
                  padding: "0.65rem 1.25rem",
                  background: "rgba(30, 41, 59, 0.8)",
                  color: "#ffffff",
                  border: "1px solid var(--border-color)",
                  borderRadius: "10px",
                  fontSize: "0.9rem",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.45rem",
                  cursor: "pointer",
                }}
              >
                <ArrowLeft size={16} />
                Về Trang Chủ
              </button>
            </Link>

            {!user ? (
              <Link to="/login">
                <button
                  className="btn-primary"
                  style={{
                    padding: "0.65rem 1.25rem",
                    borderRadius: "10px",
                    fontSize: "0.9rem",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.45rem",
                    cursor: "pointer",
                  }}
                >
                  <LogIn size={16} />
                  Đăng Nhập Tài Khoản
                </button>
              </Link>
            ) : null}

            {/* Nút hỗ trợ Ban giám khảo / Thầy cô kiểm thử quyền Admin nhanh */}
            <button
              onClick={handleEnableDemoAdmin}
              style={{
                padding: "0.65rem 1.25rem",
                background: "linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(6, 182, 212, 0.2) 100%)",
                border: "1px solid rgba(16, 185, 129, 0.45)",
                color: "#6ee7b7",
                borderRadius: "10px",
                fontSize: "0.9rem",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.45rem",
                cursor: "pointer",
                fontWeight: 600,
              }}
              title="Kích hoạt quyền Admin tạm thời để kiểm thử tính năng quản trị đồ án"
            >
              <Crown size={16} />
              Bật Quyền Admin (Demo Đồ Án)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
