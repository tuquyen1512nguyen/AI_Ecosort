import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { logoutUser } from "../utils/authService";
import { 
  Scan, 
  BookOpen, 
  History, 
  BarChart3, 
  Leaf, 
  LogOut, 
  LogIn, 
  UserPlus, 
  Menu, 
  X,
  User,
  ShieldCheck,
  MapPin,
  Crown,
  Sparkles,
  ChevronDown
} from "lucide-react";
import { getUserRole, getRoleBadgeConfig } from "../utils/authRoles";

/**
 * Modern Glassmorphism Navbar - Thanh Menu Phân Quyền Đa Cấp
 * 
 * 3 Cấp Phân Quyền Menu:
 * 1. Khách Chưa Đăng Nhập : [Quét Rác AI, Bản Đồ Trạm, Cẩm Nang] + CTA Đăng Nhập / Đăng Ký
 * 2. Người Dùng Thường    : [Quét Rác AI, Bản Đồ Trạm, Cẩm Nang, Lịch Sử, Thống Kê] + Hồ Sơ & Đăng Xuất
 * 3. Quản Trị Viên (Admin): [Quét Rác AI, Bản Đồ Trạm, Cẩm Nang, Lịch Sử, Thống Kê, Quản Trị AI (👑)] + Quản Trị Viên & Đăng Xuất
 */
export default function Navbar({ user }) {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Xác định vai trò hiện tại: "guest" | "user" | "admin"
  const role = getUserRole(user);
  const roleConfig = getRoleBadgeConfig(role);

  const handleLogout = async () => {
    try {
      await logoutUser();
      setMobileMenuOpen(false);
      navigate("/login");
    } catch (error) {
      console.error("Lỗi đăng xuất:", error);
    }
  };

  // Định nghĩa danh sách các chức năng hệ thống theo phân quyền RBAC
  const getNavLinks = () => {
    // 1. Nhóm chức năng công khai (Public) - Cho tất cả mọi người kể cả khách chưa đăng nhập
    const publicLinks = [
      { to: "/scan", label: "Quét Rác AI", icon: <Scan size={18} /> },
      { to: "/map", label: "Bản Đồ Trạm", icon: <MapPin size={18} /> },
      { to: "/guide", label: "Cẩm Nang", icon: <BookOpen size={18} /> },
    ];

    // Khách chưa đăng nhập: chỉ thấy tính năng công khai
    if (role === "guest") {
      return publicLinks;
    }

    // 2. Nhóm chức năng người dùng cá nhân (Authenticated User)
    const userLinks = [
      ...publicLinks,
      { to: "/history", label: "Lịch Sử", icon: <History size={18} /> },
      { to: "/statistics", label: "Thống Kê", icon: <BarChart3 size={18} /> },
    ];

    // Người dùng thường: thấy chức năng công khai + cá nhân
    if (role === "user") {
      return userLinks;
    }

    // 3. Nhóm chức năng Quản trị viên (Admin)
    return [
      ...userLinks,
      { 
        to: "/admin", 
        label: "Quản Trị AI", 
        icon: <ShieldCheck size={18} />, 
        isAdminOnly: true,
        badge: "Admin" 
      },
    ];
  };

  const currentNavLinks = getNavLinks();

  return (
    <nav
      style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        background: "rgba(9, 13, 22, 0.85)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        borderBottom: "1px solid var(--border-color)",
        transition: "all 0.3s ease",
      }}
    >
      <div
        className="container navbar-inner"
        style={{
          maxWidth: "1380px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "0.75rem",
          height: "72px",
          flexWrap: "nowrap",
        }}
      >
        {/* Brand Logo & Trạng Thái Hệ Thống */}
        <Link
          to="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.6rem",
            textDecoration: "none",
            flexShrink: 0,
            whiteSpace: "nowrap",
          }}
        >
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "12px",
              background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 0 20px var(--primary-glow)",
              color: "#ffffff",
            }}
          >
            <Leaf size={22} />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <span
                style={{
                  fontSize: "1.35rem",
                  fontWeight: 800,
                  letterSpacing: "-0.03em",
                  color: "#f8fafc",
                }}
              >
                EcoSort
              </span>
              <span
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  background: "linear-gradient(135deg, #10b981, #06b6d4)",
                  color: "#fff",
                  padding: "0.15rem 0.45rem",
                  borderRadius: "6px",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                AI
              </span>
            </div>
            <div 
              className="brand-subtitle" 
              style={{ 
                fontSize: "0.68rem", 
                color: "var(--text-muted)", 
                marginTop: "-2px", 
                display: "flex", 
                alignItems: "center", 
                gap: "0.35rem" 
              }}
            >
              <span>Phân Loại Rác Thông Minh</span>
              <span 
                style={{ 
                  display: "inline-flex", 
                  alignItems: "center", 
                  gap: "0.2rem", 
                  fontSize: "0.62rem", 
                  color: "var(--primary-light)", 
                  background: "rgba(16, 185, 129, 0.12)", 
                  padding: "0.1rem 0.35rem", 
                  borderRadius: "4px", 
                  border: "1px solid rgba(16, 185, 129, 0.25)" 
                }}
              >
                <span 
                  style={{ 
                    width: "5px", 
                    height: "5px", 
                    borderRadius: "50%", 
                    background: "#10b981", 
                    animation: "statusBlink 1.5s infinite" 
                  }} 
                />
                <span>v8n 10-Class</span>
              </span>
            </div>
          </div>
        </Link>

        {/* Desktop Nav Links - Phân Quyền Động Theo Vai Trò */}
        <div
          style={{
            display: "none",
            gap: "0.3rem",
            alignItems: "center",
            flexWrap: "nowrap",
            minWidth: 0,
          }}
          className="desktop-nav-container"
        >
          {currentNavLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className="desktop-nav-link"
              style={({ isActive }) => {
                const isAdminItem = link.isAdminOnly;
                return {
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.38rem",
                  padding: isAdminItem ? "0.42rem 0.7rem" : "0.45rem 0.72rem",
                  borderRadius: "8px",
                  fontSize: "0.87rem",
                  fontWeight: isActive ? 600 : 500,
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                  color: isActive 
                    ? "#ffffff" 
                    : isAdminItem 
                      ? "#a7f3d0" 
                      : "var(--text-muted)",
                  background: isActive 
                    ? isAdminItem 
                      ? "rgba(16, 185, 129, 0.25)" 
                      : "rgba(16, 185, 129, 0.15)" 
                    : isAdminItem 
                      ? "rgba(16, 185, 129, 0.08)" 
                      : "transparent",
                  border: isActive 
                    ? "1px solid rgba(16, 185, 129, 0.45)" 
                    : isAdminItem 
                      ? "1px solid rgba(16, 185, 129, 0.2)" 
                      : "1px solid transparent",
                  boxShadow: isActive ? "0 0 12px rgba(16, 185, 129, 0.25)" : "none",
                  transition: "all 0.2s ease",
                };
              }}
            >
              {link.icon}
              <span>{link.label}</span>
              {link.isAdminOnly && (
                <span
                  style={{
                    fontSize: "0.62rem",
                    fontWeight: 700,
                    background: "rgba(16, 185, 129, 0.25)",
                    color: "#10b981",
                    padding: "0.1rem 0.35rem",
                    borderRadius: "4px",
                    border: "1px solid rgba(16, 185, 129, 0.4)",
                    letterSpacing: "0.04em",
                    textTransform: "uppercase",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.15rem",
                  }}
                >
                  <Crown size={10} />
                  Admin
                </span>
              )}
            </NavLink>
          ))}
        </div>

        {/* Desktop Auth Controls & Vai Trò Người Dùng */}
        <div
          style={{
            display: "none",
            alignItems: "center",
            gap: "0.6rem",
            flexShrink: 0,
            whiteSpace: "nowrap",
          }}
          className="desktop-auth-container"
        >
          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "nowrap" }}>
              {/* Profile Pill kèm Huy hiệu Phân Quyền */}
              <Link
                to="/profile"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  padding: "0.32rem 0.72rem",
                  background: role === "admin" 
                    ? "rgba(16, 185, 129, 0.12)" 
                    : "rgba(30, 41, 59, 0.75)",
                  border: role === "admin"
                    ? "1px solid rgba(16, 185, 129, 0.4)"
                    : "1px solid rgba(16, 185, 129, 0.25)",
                  borderRadius: "9999px",
                  textDecoration: "none",
                  transition: "all 0.2s ease",
                  cursor: "pointer",
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                }}
                className="navbar-profile-pill"
                title={`Vai trò: ${roleConfig.label} - Bấm để xem hồ sơ`}
              >
                <div
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "50%",
                    background: role === "admin"
                      ? "linear-gradient(135deg, #10b981, #059669)"
                      : "linear-gradient(135deg, #10b981, #06b6d4)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.95rem",
                    color: "#ffffff",
                    overflow: "hidden",
                    boxShadow: roleConfig.glow,
                  }}
                >
                  {role === "admin" ? (
                    "👑"
                  ) : user.photoURL && user.photoURL.startsWith("http") ? (
                    <img src={user.photoURL} alt="Avatar" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    localStorage.getItem("ecosort_user_avatar") || (user.displayName || user.email || "U")[0].toUpperCase()
                  )}
                </div>

                <div style={{ display: "flex", flexDirection: "column", textAlign: "left" }}>
                  <span
                    style={{
                      fontSize: "0.84rem",
                      fontWeight: 600,
                      color: "#f8fafc",
                      maxWidth: "125px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {user.displayName || user.email?.split("@")[0]}
                  </span>
                  <span 
                    style={{ 
                      fontSize: "0.68rem", 
                      color: roleConfig.badgeColor, 
                      marginTop: "-2px",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.2rem",
                      fontWeight: 600,
                    }}
                  >
                    <span>{roleConfig.icon}</span>
                    <span>{roleConfig.shortLabel}</span>
                  </span>
                </div>
              </Link>

              {/* Nút Đăng Xuất */}
              <button
                onClick={handleLogout}
                className="navbar-logout-btn"
                style={{
                  padding: "0.45rem 0.75rem",
                  background: "rgba(239, 68, 68, 0.12)",
                  color: "#f87171",
                  border: "1px solid rgba(239, 68, 68, 0.25)",
                  borderRadius: "8px",
                  fontSize: "0.82rem",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                }}
                title="Đăng xuất khỏi hệ thống"
              >
                <LogOut size={15} />
                <span>Đăng Xuất</span>
              </button>
            </div>
          ) : (
            // Trạng thái Chưa đăng nhập (Khách)
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "nowrap" }}>
              <span
                style={{
                  fontSize: "0.75rem",
                  color: "var(--text-muted)",
                  padding: "0.3rem 0.6rem",
                  background: "rgba(30, 41, 59, 0.5)",
                  borderRadius: "6px",
                  border: "1px solid var(--border-color)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.3rem",
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                }}
                title="Bạn đang truy cập ở chế độ Khách công khai"
              >
                👤 Khách
              </span>

              <Link to="/login" style={{ flexShrink: 0 }}>
                <button
                  style={{
                    padding: "0.48rem 0.9rem",
                    background: "rgba(30, 41, 59, 0.8)",
                    color: "var(--text-main)",
                    border: "1px solid var(--border-color)",
                    borderRadius: "8px",
                    fontSize: "0.85rem",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.38rem",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  <LogIn size={16} />
                  Đăng Nhập
                </button>
              </Link>

              <Link to="/register" style={{ flexShrink: 0 }}>
                <button
                  className="btn-primary"
                  style={{
                    padding: "0.48rem 1rem",
                    borderRadius: "8px",
                    fontSize: "0.85rem",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.38rem",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  <UserPlus size={16} />
                  Đăng Ký
                </button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Toggle Button */}
        <button
          className="mobile-toggle-btn"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          style={{
            background: "rgba(30, 41, 59, 0.8)",
            color: "var(--text-main)",
            border: "1px solid var(--border-color)",
            padding: "0.5rem",
            borderRadius: "8px",
            cursor: "pointer",
          }}
          aria-label="Toggle Navigation Menu"
        >
          {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile Drawer Menu - Đồng bộ chính xác phân quyền 3 cấp */}
      {mobileMenuOpen && (
        <div
          className="mobile-nav-drawer"
          style={{
            background: "rgba(15, 23, 42, 0.98)",
            borderBottom: "1px solid var(--border-color)",
            padding: "1rem 1.25rem 1.5rem 1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.6rem",
            animation: "fadeIn 0.25s ease-out",
          }}
        >
          {/* Header trạng thái phân quyền trên Mobile */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              paddingBottom: "0.6rem",
              borderBottom: "1px solid var(--border-color)",
              marginBottom: "0.25rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <span style={{ fontSize: "1rem" }}>{roleConfig.icon}</span>
              <span
                style={{
                  fontSize: "0.8rem",
                  fontWeight: 700,
                  color: roleConfig.badgeColor,
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                }}
              >
                {roleConfig.label}
              </span>
            </div>

            <span
              style={{
                fontSize: "0.72rem",
                color: "var(--text-muted)",
                background: "rgba(30, 41, 59, 0.6)",
                padding: "0.2rem 0.5rem",
                borderRadius: "4px",
              }}
            >
              {currentNavLinks.length} Mục chức năng
            </span>
          </div>

          {/* Danh sách link menu di động đã phân quyền */}
          {currentNavLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => setMobileMenuOpen(false)}
              style={({ isActive }) => {
                const isAdminItem = link.isAdminOnly;
                return {
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "0.75rem 1rem",
                  borderRadius: "8px",
                  fontSize: "0.95rem",
                  color: isActive 
                    ? "#ffffff" 
                    : isAdminItem 
                      ? "#a7f3d0" 
                      : "var(--text-muted)",
                  background: isActive 
                    ? isAdminItem 
                      ? "rgba(16, 185, 129, 0.22)" 
                      : "rgba(16, 185, 129, 0.15)" 
                    : isAdminItem 
                      ? "rgba(16, 185, 129, 0.08)" 
                      : "transparent",
                  border: isActive 
                    ? "1px solid rgba(16, 185, 129, 0.35)" 
                    : isAdminItem 
                      ? "1px solid rgba(16, 185, 129, 0.2)" 
                      : "1px solid transparent",
                };
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                {link.icon}
                <span>{link.label}</span>
              </div>
              {link.isAdminOnly && (
                <span
                  style={{
                    fontSize: "0.68rem",
                    fontWeight: 700,
                    background: "rgba(16, 185, 129, 0.25)",
                    color: "#10b981",
                    padding: "0.15rem 0.45rem",
                    borderRadius: "4px",
                    border: "1px solid rgba(16, 185, 129, 0.35)",
                  }}
                >
                  Admin Portal
                </span>
              )}
            </NavLink>
          ))}

          {/* Gợi ý đăng nhập nếu là khách */}
          {role === "guest" && (
            <div
              style={{
                marginTop: "0.25rem",
                padding: "0.75rem",
                borderRadius: "8px",
                background: "rgba(30, 41, 59, 0.4)",
                border: "1px dashed var(--border-color)",
                fontSize: "0.8rem",
                color: "var(--text-muted)",
                lineHeight: 1.5,
              }}
            >
              💡 <em>Đăng nhập tài khoản để mở khóa <strong>Lịch Sử quét rác</strong> và <strong>Thống Kê điểm sống xanh</strong> cá nhân.</em>
            </div>
          )}

          {/* Mobile Auth Actions Footer */}
          <div
            style={{
              borderTop: "1px solid var(--border-color)",
              paddingTop: "1rem",
              marginTop: "0.5rem",
            }}
          >
            {user ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.75rem 1rem",
                    borderRadius: "8px",
                    background: role === "admin" 
                      ? "rgba(16, 185, 129, 0.15)" 
                      : "rgba(30, 41, 59, 0.8)",
                    border: role === "admin" 
                      ? "1px solid rgba(16, 185, 129, 0.35)" 
                      : "1px solid var(--border-color)",
                    color: "#ffffff",
                    textDecoration: "none",
                  }}
                >
                  <User size={20} style={{ color: role === "admin" ? "#10b981" : "var(--primary)" }} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>
                      {user.displayName || user.email?.split("@")[0]}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: roleConfig.badgeColor }}>
                      {roleConfig.label} • Xem & Chỉnh sửa hồ sơ
                    </div>
                  </div>
                </Link>

                <button
                  onClick={handleLogout}
                  style={{
                    width: "100%",
                    padding: "0.75rem",
                    background: "rgba(239, 68, 68, 0.15)",
                    color: "#f87171",
                    border: "1px solid rgba(239, 68, 68, 0.3)",
                    borderRadius: "8px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "0.5rem",
                    cursor: "pointer",
                  }}
                >
                  <LogOut size={18} />
                  Đăng Xuất
                </button>
              </div>
            ) : (
              <div style={{ display: "flex", gap: "0.75rem" }}>
                <Link
                  to="/login"
                  style={{ flex: 1 }}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <button
                    style={{
                      width: "100%",
                      padding: "0.75rem",
                      background: "rgba(30, 41, 59, 0.8)",
                      color: "#fff",
                      border: "1px solid var(--border-color)",
                      borderRadius: "8px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "0.4rem",
                      cursor: "pointer",
                    }}
                  >
                    <LogIn size={16} />
                    Đăng Nhập
                  </button>
                </Link>
                <Link
                  to="/register"
                  style={{ flex: 1 }}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <button
                    className="btn-primary"
                    style={{ 
                      width: "100%", 
                      padding: "0.75rem",
                      borderRadius: "8px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "0.4rem",
                      cursor: "pointer",
                    }}
                  >
                    <UserPlus size={18} />
                    Đăng Ký
                  </button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
