import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Recycle,
  Home,
  Camera,
  MapPin,
  BookOpen,
  History,
  BarChart3,
  ShieldCheck,
  LogOut,
  LogIn,
  UserPlus,
  Menu,
  X,
  User,
  Crown,
} from "lucide-react";
import { getUserRole, getRoleBadgeConfig } from "../utils/authRoles";
import { logoutUser } from "../utils/authService";

/**
 * Thanh điều hướng chính (Light Eco Theme) - Phân quyền 3 cấp & 1 dòng chuẩn đẹp
 * - Khách (!user): Trang Chủ, Quét AI, Bản Đồ Trạm, Cẩm Nang + Đăng Nhập / Đăng Ký
 * - User (role="user"): + Lịch Sử, Thống Kê + Hồ Sơ & Đăng Xuất
 * - Admin (role="admin"): + Quản Trị AI + Hồ Sơ Admin & Đăng Xuất
 */
export default function Navbar({ user }) {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const role = getUserRole(user);
  const roleConfig = getRoleBadgeConfig(role);
  const closeMenu = () => setMobileMenuOpen(false);

  const handleLogout = async () => {
    try {
      await logoutUser();
      closeMenu();
      navigate("/login");
    } catch (error) {
      console.error("Lỗi đăng xuất:", error);
    }
  };

  const getNavLinks = () => {
    const publicLinks = [
      { to: "/", label: "Trang Chủ", icon: <Home size={16} />, end: true },
      { to: "/scan", label: "Quét AI", icon: <Camera size={16} /> },
      { to: "/map", label: "Bản Đồ Trạm", icon: <MapPin size={16} /> },
      { to: "/guide", label: "Cẩm Nang", icon: <BookOpen size={16} /> },
    ];

    if (role === "guest") return publicLinks;

    const userLinks = [
      ...publicLinks,
      { to: "/history", label: "Lịch Sử", icon: <History size={16} /> },
      { to: "/statistics", label: "Thống Kê", icon: <BarChart3 size={16} /> },
    ];

    if (role === "user") return userLinks;

    return [
      ...userLinks,
      {
        to: "/admin",
        label: "Quản Trị",
        icon: <ShieldCheck size={16} />,
        isAdminOnly: true,
      },
    ];
  };

  const navLinks = getNavLinks();
  const displayName = user?.displayName || user?.name || user?.email?.split("@")[0] || "Thành viên";

  return (
    <nav className="navbar">
      <div
        className="nav-container"
        style={{
          maxWidth: "1360px",
          gap: "0.75rem",
          flexWrap: "nowrap",
        }}
      >
        {/* Brand Logo */}
        <div
          className="brand"
          style={{ flexShrink: 0, whiteSpace: "nowrap" }}
          onClick={() => {
            navigate("/");
            closeMenu();
          }}
        >
          <div className="brand-icon">
            <Recycle size={22} className="spin-slow" />
          </div>
          <div className="brand-text">
            <span>EcoSort</span>
            <span className="brand-ai">AI</span>
          </div>
        </div>

        {/* Desktop Navigation (1 dòng duy nhất) */}
        <div
          className="nav-links desktop-only"
          style={{
            gap: "0.25rem",
            flexWrap: "nowrap",
            whiteSpace: "nowrap",
            minWidth: 0,
          }}
        >
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                isActive ? "nav-item active" : "nav-item"
              }
              style={{
                whiteSpace: "nowrap",
                flexShrink: 0,
                padding: "0.48rem 0.72rem",
                fontSize: "0.875rem",
                gap: "0.38rem",
              }}
            >
              {link.icon}
              <span>{link.label}</span>
              {link.isAdminOnly && (
                <span
                  style={{
                    fontSize: "0.65rem",
                    fontWeight: 700,
                    background: "#d1fae5",
                    color: "#047857",
                    padding: "0.1rem 0.35rem",
                    borderRadius: "4px",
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

        {/* Desktop Auth Controls */}
        <div
          className="nav-actions desktop-only"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.55rem",
            flexShrink: 0,
            whiteSpace: "nowrap",
          }}
        >
          {user ? (
            <>
              <Link
                to="/profile"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  padding: "0.35rem 0.75rem",
                  borderRadius: "9999px",
                  background: role === "admin" ? "#ecfdf5" : "#f8fafc",
                  border: role === "admin" ? "1px solid #a7f3d0" : "1px solid #e2e8f0",
                  textDecoration: "none",
                  color: "#0f172a",
                  fontSize: "0.84rem",
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                }}
                title={`Vai trò: ${roleConfig.label} - Xem hồ sơ`}
              >
                <span
                  style={{
                    width: "26px",
                    height: "26px",
                    borderRadius: "50%",
                    background: "#10b981",
                    color: "#ffffff",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                  }}
                >
                  {role === "admin" ? "👑" : displayName[0].toUpperCase()}
                </span>
                <span
                  style={{
                    maxWidth: "105px",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {displayName}
                </span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  padding: "0.46rem 0.78rem",
                  borderRadius: "8px",
                  border: "1px solid #fecaca",
                  background: "#fef2f2",
                  color: "#dc2626",
                  fontSize: "0.84rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
                title="Đăng xuất"
              >
                <LogOut size={15} />
                <span>Đăng Xuất</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="secondary-btn"
                style={{
                  padding: "0.46rem 0.85rem",
                  fontSize: "0.85rem",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  whiteSpace: "nowrap",
                }}
              >
                <LogIn size={15} />
                <span>Đăng Nhập</span>
              </Link>
              <Link
                to="/register"
                className="primary-btn"
                style={{
                  padding: "0.46rem 0.95rem",
                  fontSize: "0.85rem",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  whiteSpace: "nowrap",
                }}
              >
                <UserPlus size={15} />
                <span>Đăng Ký</span>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          className="mobile-menu-btn mobile-only"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Mở menu điều hướng"
        >
          {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="mobile-drawer">
          <div className="mobile-drawer-links">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={closeMenu}
                className={({ isActive }) =>
                  isActive ? "mobile-nav-item active" : "mobile-nav-item"
                }
              >
                {link.icon}
                <span>{link.label}</span>
              </NavLink>
            ))}

            {user ? (
              <>
                <NavLink
                  to="/profile"
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    isActive ? "mobile-nav-item active" : "mobile-nav-item"
                  }
                >
                  <User size={16} />
                  <span>Hồ Sơ ({displayName})</span>
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mobile-nav-item"
                  style={{
                    border: "none",
                    background: "#fef2f2",
                    color: "#dc2626",
                    width: "100%",
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  <LogOut size={16} />
                  <span>Đăng Xuất</span>
                </button>
              </>
            ) : (
              <div style={{ display: "flex", gap: "0.6rem", marginTop: "0.5rem" }}>
                <Link to="/login" onClick={closeMenu} className="secondary-btn" style={{ flex: 1, justifyContent: "center" }}>
                  Đăng Nhập
                </Link>
                <Link to="/register" onClick={closeMenu} className="primary-btn" style={{ flex: 1, justifyContent: "center" }}>
                  Đăng Ký
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
