/**
 * Tiện ích Xác định Phân Quyền Người Dùng (Role-Based Access Control - RBAC)
 * Hệ Thống EcoSort AI
 * 
 * Hỗ trợ 3 cấp bậc quyền hạn:
 * 1. "guest"  : Người chưa đăng nhập (Truy cập tính năng công khai: Quét rác, Bản đồ, Cẩm nang)
 * 2. "user"   : Người dùng đã đăng nhập (Bổ sung: Lịch sử cá nhân, Thống kê sống xanh, Hồ sơ cá nhân)
 * 3. "admin"  : Quản trị viên hệ thống (Toàn quyền + Quản trị AI, Quản lý tài khoản, Active Learning)
 */

// Danh sách email mặc định có quyền Quản trị viên
export const DEFAULT_ADMIN_EMAILS = [
  "admin@ecosort.ai",
  "admin@gmail.com",
  "trunghieu.iot@gmail.com",
  "huong.admin@ecosort.ai",
];

/**
 * Kiểm tra xem người dùng hiện tại có phải là Admin hay không
 * @param {object|null} user - Đối tượng user từ Firebase Auth
 * @returns {boolean}
 */
export function isAdminUser(user) {
  if (!user) return false;

  // 1. Kiểm tra email trong danh sách admin mặc định
  const email = (user.email || "").toLowerCase().trim();
  if (DEFAULT_ADMIN_EMAILS.includes(email) || email.endsWith("@ecosort.ai")) {
    return true;
  }

  // 2. Kiểm tra thuộc tính role gắn trực tiếp trên đối tượng user
  if (user.role === "admin") {
    return true;
  }

  // 3. Kiểm tra danh sách người dùng quản trị được lưu trong LocalStorage
  try {
    const localUsers = JSON.parse(localStorage.getItem("ecosort_admin_users") || "[]");
    const matched = localUsers.find(
      (u) => (u.uid && u.uid === user.uid) || (u.email && u.email.toLowerCase() === email)
    );
    if (matched && matched.role === "admin") {
      return true;
    }
  } catch (err) {
    console.warn("Lỗi kiểm tra ecosort_admin_users:", err);
  }

  // 4. Kiểm tra ghi đè quyền mô phỏng trong LocalStorage (hỗ trợ kiểm thử đồ án)
  const simulatedRole = localStorage.getItem("ecosort_current_role");
  if (simulatedRole === "admin") {
    return true;
  }

  return false;
}

/**
 * Lấy vai trò chuẩn của người dùng: "guest" | "user" | "admin"
 * @param {object|null} user 
 * @returns {"guest" | "user" | "admin"}
 */
export function getUserRole(user) {
  if (!user) {
    return "guest";
  }
  if (isAdminUser(user)) {
    return "admin";
  }
  return "user";
}

/**
 * Lấy cấu hình nhãn và màu sắc huy hiệu vai trò
 * @param {"guest" | "user" | "admin"} role 
 */
export function getRoleBadgeConfig(role) {
  switch (role) {
    case "admin":
      return {
        label: "Quản Trị Viên",
        shortLabel: "Admin",
        icon: "👑",
        badgeBg: "rgba(16, 185, 129, 0.18)",
        badgeBorder: "rgba(16, 185, 129, 0.45)",
        badgeColor: "#10b981",
        glow: "0 0 10px rgba(16, 185, 129, 0.35)",
        desc: "Toàn quyền quản trị AI & người dùng",
      };
    case "user":
      return {
        label: "Thành Viên Sống Xanh",
        shortLabel: "Thành Viên",
        icon: "🌱",
        badgeBg: "rgba(59, 130, 246, 0.15)",
        badgeBorder: "rgba(59, 130, 246, 0.35)",
        badgeColor: "#60a5fa",
        glow: "0 0 10px rgba(59, 130, 246, 0.25)",
        desc: "Đã đăng nhập - Có lịch sử & điểm thưởng",
      };
    case "guest":
    default:
      return {
        label: "Khách Vãng Lai",
        shortLabel: "Khách",
        icon: "👤",
        badgeBg: "rgba(148, 163, 184, 0.12)",
        badgeBorder: "rgba(148, 163, 184, 0.25)",
        badgeColor: "#94a3b8",
        glow: "none",
        desc: "Chưa đăng nhập - Trải nghiệm công khai",
      };
  }
}
