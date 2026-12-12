import React, { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
} from "firebase/firestore";
import { db } from "../firebase";
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  Layers,
  Settings,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Download,
  RefreshCw,
  Search,
  Trash2,
  Crown,
  Server,
  Activity,
  BarChart3,
  FileJson,
  Sliders,
  Lock,
  Unlock,
} from "lucide-react";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

// 10 Lớp Rác Thực Tế Của Mô Hình YOLOv8 (backend/weights/best.pt)
export const SYSTEM_WASTE_CLASSES = [
  {
    id: "cardboard",
    name: "Bìa / Thùng Carton",
    category: "RECYCLABLE",
    group: "Rác Tái Chế",
    color: "#10b981",
    bg: "#ecfdf5",
    bin: "Thùng Xanh Lá",
    guide: "Gấp phẳng thùng giấy, giữ khô ráo, không dính dầu mỡ trước khi bỏ vào thùng tái chế.",
  },
  {
    id: "glass",
    name: "Chai Lọ Thủy Tinh",
    category: "RECYCLABLE",
    group: "Rác Tái Chế",
    color: "#10b981",
    bg: "#ecfdf5",
    bin: "Thùng Xanh Lá",
    guide: "Tráng sạch bên trong, tháo nắp kim loại/nhựa; nếu vỡ cần bọc kỹ bằng giấy báo.",
  },
  {
    id: "metal",
    name: "Đồ Kim Loại / Lon",
    category: "RECYCLABLE",
    group: "Rác Tái Chế",
    color: "#10b981",
    bg: "#ecfdf5",
    bin: "Thùng Xanh Lá",
    guide: "Đổ hết nước thừa, tráng sơ và bóp dẹp lon nhôm/sắt để tiết kiệm thể tích thu gom.",
  },
  {
    id: "paper",
    name: "Giấy Báo / Giấy In",
    category: "RECYCLABLE",
    group: "Rác Tái Chế",
    color: "#10b981",
    bg: "#ecfdf5",
    bin: "Thùng Xanh Lá",
    guide: "Xếp gọn, giữ khô sạch; tách riêng khỏi giấy ăn bẩn hoặc giấy dính dầu mỡ.",
  },
  {
    id: "plastic",
    name: "Đồ Nhựa Tái Chế (PET/HDPE)",
    category: "RECYCLABLE",
    group: "Rác Tái Chế",
    color: "#10b981",
    bg: "#ecfdf5",
    bin: "Thùng Xanh Lá",
    guide: "Đổ sạch chất lỏng, tháo nhãn và bóp dẹp chai nhựa trước khi bỏ vào thùng tái chế.",
  },
  {
    id: "battery",
    name: "Pin Gia Dụng (AA/AAA/Cúc áo)",
    category: "HAZARDOUS",
    group: "Rác Nguy Hại",
    color: "#ef4444",
    bg: "#fef2f2",
    bin: "Thùng Đỏ / Điểm Thu Hồi Pin",
    guide: "Tuyệt đối không bỏ chung rác sinh hoạt. Gom vào hộp kín mang tới điểm thu hồi pin tại Đà Nẵng.",
  },
  {
    id: "biological",
    name: "Rác Hữu Cơ / Thực Phẩm",
    category: "NON_RECYCLABLE",
    group: "Rác Sinh Hoạt",
    color: "#64748b",
    bg: "#f1f5f9",
    bin: "Thùng Xám / Ủ Phân Hữu Cơ",
    guide: "Tách nước thừa, có thể tận dụng ủ phân compost hoặc buộc kín bỏ vào thùng rác hữu cơ/sinh hoạt.",
  },
  {
    id: "clothes",
    name: "Quần Áo / Vải Vóc Cũ",
    category: "NON_RECYCLABLE",
    group: "Rác Sinh Hoạt",
    color: "#64748b",
    bg: "#f1f5f9",
    bin: "Quyên Góp / Thùng Xám",
    guide: "Nếu còn sử dụng được nên giặt sạch để quyên góp; vải rách/bẩn bỏ vào thùng rác sinh hoạt.",
  },
  {
    id: "shoes",
    name: "Giày Dép Cũ",
    category: "NON_RECYCLABLE",
    group: "Rác Sinh Hoạt",
    color: "#64748b",
    bg: "#f1f5f9",
    bin: "Quyên Góp / Thùng Xám",
    guide: "Giày dép còn tốt có thể quyên góp; nếu hư hỏng nặng bỏ vào thùng rác vô cơ/sinh hoạt.",
  },
  {
    id: "trash",
    name: "Rác Sinh Hoạt Chung",
    category: "NON_RECYCLABLE",
    group: "Rác Sinh Hoạt",
    color: "#64748b",
    bg: "#f1f5f9",
    bin: "Thùng Xám",
    guide: "Buộc kín miệng túi trước khi bỏ vào thùng rác sinh hoạt thông thường.",
  },
];

const DEMO_USERS = [
  {
    uid: "usr_admin_master",
    email: "admin@ecosort.ai",
    displayName: "Admin EcoSort AI",
    role: "admin",
    ecoPoints: 500,
    status: "active",
    joinedAt: "2026-09-01T08:00:00.000Z",
  },
  {
    uid: "usr_green_citizen_01",
    email: "hoangnam.eco@gmail.com",
    displayName: "Lê Hoàng Nam",
    role: "user",
    ecoPoints: 385,
    status: "active",
    joinedAt: "2026-09-12T10:15:00.000Z",
  },
];

/**
 * Trang Quản Trị Hệ Thống EcoSort AI (Light Eco Theme - Gọn gàng, Dễ quản lý)
 */
export default function AdminDashboard({ user, defaultTab = "overview" }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get("tab") || defaultTab || "overview");

  // Dữ liệu quản trị
  const [usersList, setUsersList] = useState([]);
  const [reports, setReports] = useState([]);
  const [editingProfile, setEditingProfile] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [loading, setLoading] = useState(true);

  // Bộ lọc
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [feedbackSearch, setFeedbackSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [classSearch, setClassSearch] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");

  // Cấu hình & sức khỏe Backend AI
  const [confidenceThreshold, setConfidenceThreshold] = useState(() => {
    const saved = localStorage.getItem("ecosort_conf_threshold");
    return saved ? parseFloat(saved) : 0.5;
  });
  const [backendHealth, setBackendHealth] = useState({
    status: "checking",
    latency: 0,
    classesCount: 10,
    modelLoaded: false,
  });

  // Toast thông báo
  const [toastMsg, setToastMsg] = useState("");
  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3000);
  };

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId });
  };

  // Kiểm tra sức khỏe Backend FastAPI thực tế (/api/health)
  const checkBackendHealth = async () => {
    setBackendHealth((prev) => ({ ...prev, status: "checking" }));
    const t0 = performance.now();
    try {
      const res = await fetch(`${API_BASE_URL}/health`);
      const latency = Math.round(performance.now() - t0);
      if (res.ok) {
        const data = await res.json();
        setBackendHealth({
          status: "online",
          latency,
          classesCount: data.classes_count || 10,
          modelLoaded: Boolean(data.model_loaded),
        });
      } else {
        setBackendHealth({ status: "offline", latency: 0, classesCount: 0, modelLoaded: false });
      }
    } catch {
      setBackendHealth({ status: "offline", latency: 0, classesCount: 0, modelLoaded: false });
    }
  };

  // Tải dữ liệu thật từ Firestore + LocalStorage
  const loadAdminData = async () => {
    setLoading(true);
    try {
      // 1. Tải danh sách người dùng
      const mergedUsersMap = new Map();
      try {
        const localUsers = JSON.parse(localStorage.getItem("ecosort_admin_users") || "[]");
        if (Array.isArray(localUsers)) {
          localUsers.forEach((u) => {
            if (u?.uid) mergedUsersMap.set(u.uid, u);
          });
        }
      } catch {
        // ignore
      }

      if (db) {
        try {
          const usersSnap = await getDocs(collection(db, "users"));
          usersSnap.docs.forEach((d) => {
            const data = d.data();
            mergedUsersMap.set(d.id, {
              uid: d.id,
              email: data.email || "",
              displayName: data.displayName || data.name || data.email?.split("@")[0] || "Người dùng",
              role: data.role || "user",
              ecoPoints: data.ecoPoints || 0,
              status: data.status === "locked" ? "locked" : "active",
              joinedAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : data.createdAt || new Date().toISOString(),
              fromFirestore: true,
            });
          });
        } catch (err) {
          console.warn("Không thể tải collection users từ Firestore:", err);
        }
      }

      if (mergedUsersMap.size === 0) {
        DEMO_USERS.forEach((u) => mergedUsersMap.set(u.uid, u));
      }

      const finalUsers = Array.from(mergedUsersMap.values());
      setUsersList(finalUsers);
      localStorage.setItem("ecosort_admin_users", JSON.stringify(finalUsers));

      // 2. Tải báo cáo phản hồi AI (misclassifications)
      const mergedReports = [];
      const seenReportIds = new Set();

      if (db) {
        try {
          const q = query(collection(db, "misclassifications"), orderBy("serverTimestamp", "desc"));
          const snap = await getDocs(q);
          snap.docs.forEach((d) => {
            seenReportIds.add(d.id);
            mergedReports.push({ id: d.id, ...d.data(), fromFirestore: true });
          });
        } catch {
          try {
            const snap = await getDocs(collection(db, "misclassifications"));
            snap.docs.forEach((d) => {
              seenReportIds.add(d.id);
              mergedReports.push({ id: d.id, ...d.data(), fromFirestore: true });
            });
          } catch {
            // ignore
          }
        }
      }

      try {
        const localReports = JSON.parse(localStorage.getItem("ecosort_feedback_reports") || "[]");
        if (Array.isArray(localReports)) {
          localReports.forEach((r) => {
            if (r?.id && !seenReportIds.has(r.id)) {
              mergedReports.push(r);
            }
          });
        }
      } catch {
        // ignore
      }
      setReports(mergedReports);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
    checkBackendHealth();
  }, []);

  const saveProfile = async (event) => {
    event.preventDefault();
    const { uid, displayName, email } = editingProfile;
    const name = displayName.trim();
    if (!name || !email.trim()) return;
    setSavingProfile(true);
    try {
      await updateDoc(doc(db, "users", uid), { name, displayName: name, email: email.trim() });
      setEditingProfile(null);
      await loadAdminData();
      showToast("Đã cập nhật hồ sơ.");
    } catch (error) {
      console.error("Không thể cập nhật hồ sơ:", error);
      showToast("Không thể cập nhật hồ sơ Firestore.");
    } finally {
      setSavingProfile(false);
    }
  };

  const deleteProfile = async (target) => {
    if (!window.confirm(`Xóa hồ sơ Firestore của ${target.displayName}? Tài khoản đăng nhập và lịch sử quét vẫn được giữ lại.`)) return;
    setSavingProfile(true);
    try {
      await deleteDoc(doc(db, "users", target.uid));
      const remaining = usersList.filter(({ uid }) => uid !== target.uid);
      setUsersList(remaining);
      localStorage.setItem("ecosort_admin_users", JSON.stringify(remaining));
      showToast("Đã xóa hồ sơ Firestore.");
    } catch (error) {
      console.error("Không thể xóa hồ sơ:", error);
      showToast("Không thể xóa hồ sơ Firestore.");
    } finally {
      setSavingProfile(false);
    }
  };

  // Đổi vai trò người dùng (Admin <-> User) đồng bộ Firestore + LocalStorage
  const handleToggleUserRole = async (targetUser) => {
    const nextRole = targetUser.role === "admin" ? "user" : "admin";
    const updated = usersList.map((u) =>
      u.uid === targetUser.uid ? { ...u, role: nextRole } : u
    );
    setUsersList(updated);
    localStorage.setItem("ecosort_admin_users", JSON.stringify(updated));

    if (db && targetUser.fromFirestore) {
      try {
        await updateDoc(doc(db, "users", targetUser.uid), { role: nextRole });
      } catch (err) {
        console.warn("Cập nhật role Firestore không thành công:", err);
      }
    }
    showToast(`Đã cập nhật quyền ${targetUser.displayName} thành ${nextRole === "admin" ? "Admin" : "Người dùng"}.`);
  };

  // Khóa / Mở khóa tài khoản
  const handleToggleUserStatus = async (targetUser) => {
    const nextStatus = targetUser.status === "locked" ? "active" : "locked";
    const updated = usersList.map((u) =>
      u.uid === targetUser.uid ? { ...u, status: nextStatus } : u
    );
    setUsersList(updated);
    localStorage.setItem("ecosort_admin_users", JSON.stringify(updated));

    if (db && targetUser.fromFirestore) {
      try {
        await updateDoc(doc(db, "users", targetUser.uid), { status: nextStatus });
      } catch {
        // ignore
      }
    }
    showToast(nextStatus === "locked" ? `Đã tạm khóa tài khoản ${targetUser.displayName}.` : `Đã mở khóa tài khoản ${targetUser.displayName}.`);
  };

  // Duyệt / Từ chối báo cáo nhận diện sai
  const handleUpdateReportStatus = async (report, nextStatus) => {
    const updated = reports.map((r) =>
      r.id === report.id ? { ...r, status: nextStatus, reviewedBy: user?.email || "admin@ecosort.ai" } : r
    );
    setReports(updated);
    localStorage.setItem("ecosort_feedback_reports", JSON.stringify(updated));

    if (db && report.fromFirestore) {
      try {
        await updateDoc(doc(db, "misclassifications", report.id), {
          status: nextStatus,
          reviewedBy: user?.email || "admin@ecosort.ai",
        });
      } catch {
        // ignore
      }
    }
    showToast(nextStatus === "APPROVED" ? "Đã duyệt mẫu vào tập dữ liệu Retrain YOLOv8." : "Đã đánh dấu từ chối báo cáo.");
  };

  // Xóa báo cáo
  const handleDeleteReport = async (report) => {
    const updated = reports.filter((r) => r.id !== report.id);
    setReports(updated);
    localStorage.setItem("ecosort_feedback_reports", JSON.stringify(updated));

    if (db && report.fromFirestore) {
      try {
        await deleteDoc(doc(db, "misclassifications", report.id));
      } catch {
        // ignore
      }
    }
    showToast("Đã xóa báo cáo phản hồi.");
  };

  // Xuất file JSON dữ liệu Retrain Active Learning
  const handleExportRetrainJSON = () => {
    const approved = reports.filter((r) => r.status === "APPROVED");
    const payload = {
      exported_at: new Date().toISOString(),
      exported_by: user?.email || "admin@ecosort.ai",
      model: "YOLOv8s-cls-10class",
      total_approved_samples: approved.length,
      samples: approved,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ecosort_retrain_dataset_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất ${approved.length} mẫu Retrain ra tệp JSON.`);
  };

  // Lưu ngưỡng tin cậy suy luận
  const handleSaveThreshold = () => {
    localStorage.setItem("ecosort_conf_threshold", String(confidenceThreshold));
    showToast(`Đã lưu ngưỡng độ tin cậy AI: ${(confidenceThreshold * 100).toFixed(0)}%.`);
  };

  // Dữ liệu đã lọc
  const filteredUsers = useMemo(() => {
    return usersList.filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (userSearch.trim()) {
        const q = userSearch.toLowerCase();
        return (
          (u.displayName || "").toLowerCase().includes(q) ||
          (u.email || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [usersList, roleFilter, userSearch]);

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const st = r.status || "PENDING";
      if (statusFilter !== "ALL" && st !== statusFilter) return false;
      if (feedbackSearch.trim()) {
        const q = feedbackSearch.toLowerCase();
        return (
          (r.predictedClass || "").toLowerCase().includes(q) ||
          (r.suggestedClass || "").toLowerCase().includes(q) ||
          (r.userNote || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [reports, statusFilter, feedbackSearch]);

  const filteredClasses = useMemo(() => {
    return SYSTEM_WASTE_CLASSES.filter((c) => {
      if (classFilter !== "ALL" && c.category !== classFilter) return false;
      if (classSearch.trim()) {
        const q = classSearch.toLowerCase();
        return c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q);
      }
      return true;
    });
  }, [classFilter, classSearch]);

  const pendingReportsCount = reports.filter((r) => !r.status || r.status === "PENDING").length;
  const adminCount = usersList.filter((u) => u.role === "admin").length;

  const tabs = [
    { id: "overview", label: "Tổng Quan", icon: <LayoutDashboard size={16} /> },
    { id: "users", label: `Người Dùng (${usersList.length})`, icon: <Users size={16} /> },
    { id: "feedback", label: `Kiểm Duyệt AI (${pendingReportsCount})`, icon: <AlertTriangle size={16} /> },
    { id: "classes", label: "10 Lớp Rác AI", icon: <Layers size={16} /> },
    { id: "settings", label: "Cấu Hình", icon: <Settings size={16} /> },
  ];

  return (
    <div className="admin-page-container">
      {/* Toast thông báo */}
      {toastMsg && (
        <div className="admin-toast" style={{ zIndex: 1000 }}>
          <CheckCircle2 size={16} style={{ color: "#10b981" }} />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header quản trị gọn gàng */}
      <div className="admin-header-row" style={{ flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              padding: "0.25rem 0.75rem",
              borderRadius: "9999px",
              fontSize: "0.76rem",
              fontWeight: 700,
              background: "#f5f3ff",
              color: "#6d28d9",
              border: "1px solid #ddd6fe",
            }}
          >
            <ShieldCheck size={14} /> Trung Tâm Quản Trị EcoSort AI
          </span>
          <h1 style={{ color: "#0f172a" }}>Bảng Điều Khiển Quản Trị</h1>
          <p>Quản lý tài khoản người dùng, kiểm duyệt dữ liệu Active Learning và giám sát mô hình YOLOv8 10 lớp.</p>
        </div>

        <div className="admin-header-buttons">
          <button
            type="button"
            className="secondary-btn"
            onClick={() => {
              loadAdminData();
              checkBackendHealth();
              showToast("Đã làm mới dữ liệu quản trị.");
            }}
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
          >
            <RefreshCw size={15} /> Làm Mới
          </button>
          <button
            type="button"
            className="primary-btn"
            onClick={handleExportRetrainJSON}
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
          >
            <Download size={15} /> Xuất Dữ Liệu Retrain
          </button>
        </div>
      </div>

      {/* Thanh Tab Điều Hướng (1 hàng gọn đẹp) */}
      <div
        style={{
          display: "flex",
          gap: "0.5rem",
          flexWrap: "wrap",
          padding: "0.45rem",
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          marginBottom: "1.75rem",
          boxShadow: "0 2px 8px rgba(15, 23, 42, 0.03)",
        }}
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.45rem",
                padding: "0.6rem 1rem",
                borderRadius: "10px",
                border: "none",
                background: isActive ? "#10b981" : "transparent",
                color: isActive ? "#ffffff" : "#475569",
                fontWeight: isActive ? 700 : 600,
                fontSize: "0.88rem",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================================================================== */}
      {/* TAB 1: TỔNG QUAN HỆ THỐNG */}
      {/* ================================================================== */}
      {activeTab === "overview" && (
        <>
          <div className="admin-kpi-grid">
            <div className="admin-kpi-card emerald-theme">
              <div className="kpi-top">
                <span style={{ color: "#64748b", fontSize: "0.85rem", fontWeight: 600 }}>Tổng Người Dùng</span>
                <Users size={20} style={{ color: "#10b981" }} />
              </div>
              <h2 style={{ color: "#0f172a" }}>{usersList.length}</h2>
              <span style={{ fontSize: "0.8rem", color: "#059669", fontWeight: 600 }}>
                {adminCount} Quản trị viên • {usersList.length - adminCount} Thành viên
              </span>
            </div>

            <div className="admin-kpi-card green-theme">
              <div className="kpi-top">
                <span style={{ color: "#64748b", fontSize: "0.85rem", fontWeight: 600 }}>Lượt Quét Rác AI</span>
                <BarChart3 size={20} style={{ color: "#059669" }} />
              </div>
              <p role="status">Chưa có số liệu theo schema mới.</p>
            </div>

            <div className="admin-kpi-card red-theme">
              <div className="kpi-top">
                <span style={{ color: "#64748b", fontSize: "0.85rem", fontWeight: 600 }}>Báo Cáo Chờ Duyệt</span>
                <AlertTriangle size={20} style={{ color: "#ef4444" }} />
              </div>
              <h2 style={{ color: "#0f172a" }}>{pendingReportsCount}</h2>
              <span style={{ fontSize: "0.8rem", color: "#dc2626", fontWeight: 600 }}>
                Tổng {reports.length} phản hồi Active Learning
              </span>
            </div>

            <div className="admin-kpi-card gray-theme">
              <div className="kpi-top">
                <span style={{ color: "#64748b", fontSize: "0.85rem", fontWeight: 600 }}>Máy Chủ AI Backend</span>
                <Server size={20} style={{ color: backendHealth.status === "online" ? "#10b981" : "#ef4444" }} />
              </div>
              <h2 style={{ color: backendHealth.status === "online" ? "#059669" : "#dc2626", fontSize: "1.65rem" }}>
                {backendHealth.status === "online" ? "Trực Tuyến" : backendHealth.status === "checking" ? "Đang kiểm tra..." : "Ngoại Tuyến"}
              </h2>
              <span style={{ fontSize: "0.8rem", color: "#64748b" }}>
                {backendHealth.status === "online"
                  ? `YOLOv8 (${backendHealth.classesCount} lớp) • ${backendHealth.latency} ms`
                  : "Kiểm tra cổng http://127.0.0.1:8000"}
              </span>
            </div>
          </div>

          <div className="admin-two-cols">
            {/* Phân bổ 10 lớp theo 3 nhóm môi trường */}
            <div className="admin-panel-card">
              <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#0f172a", marginBottom: "1rem" }}>
                Phân Bổ 10 Lớp Mô Hình YOLOv8 Theo Luật Môi Trường
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {[
                  { label: "Rác Tái Chế (Thùng Xanh Lá)", count: 5, pct: 50, color: "#10b981", desc: "cardboard, glass, metal, paper, plastic" },
                  { label: "Rác Sinh Hoạt / Vô Cơ (Thùng Xám)", count: 4, pct: 40, color: "#64748b", desc: "biological, clothes, shoes, trash" },
                  { label: "Rác Nguy Hại (Thùng Đỏ)", count: 1, pct: 10, color: "#ef4444", desc: "battery" },
                ].map((row) => (
                  <div key={row.label}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.88rem", marginBottom: "0.35rem" }}>
                      <strong style={{ color: "#0f172a" }}>{row.label}</strong>
                      <span style={{ color: row.color, fontWeight: 700 }}>{row.count} lớp ({row.pct}%)</span>
                    </div>
                    <div style={{ height: "10px", background: "#f1f5f9", borderRadius: "9999px", overflow: "hidden" }}>
                      <div style={{ width: `${row.pct}%`, height: "100%", background: row.color, borderRadius: "9999px" }} />
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "#64748b", marginTop: "0.25rem" }}>{row.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Thao tác quản trị nhanh */}
            <div className="admin-panel-card">
              <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#0f172a", marginBottom: "1rem" }}>
                Thao Tác Quản Lý Nhanh
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                <button
                  type="button"
                  onClick={() => handleTabChange("users")}
                  style={{
                    padding: "0.9rem 1rem",
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                    color: "#0f172a",
                    textAlign: "left",
                    cursor: "pointer",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontWeight: 600,
                  }}
                >
                  <span>👥 Phân quyền & quản lý tài khoản ({usersList.length})</span>
                  <span style={{ color: "#10b981", fontSize: "0.82rem" }}>Mở →</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTabChange("feedback")}
                  style={{
                    padding: "0.9rem 1rem",
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                    color: "#0f172a",
                    textAlign: "left",
                    cursor: "pointer",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontWeight: 600,
                  }}
                >
                  <span>🛡️ Kiểm duyệt báo cáo nhận diện sai ({pendingReportsCount} chờ)</span>
                  <span style={{ color: "#10b981", fontSize: "0.82rem" }}>Mở →</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTabChange("classes")}
                  style={{
                    padding: "0.9rem 1rem",
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                    color: "#0f172a",
                    textAlign: "left",
                    cursor: "pointer",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontWeight: 600,
                  }}
                >
                  <span>📦 Xem danh mục 10 lớp mô hình YOLOv8</span>
                  <span style={{ color: "#10b981", fontSize: "0.82rem" }}>Mở →</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTabChange("settings")}
                  style={{
                    padding: "0.9rem 1rem",
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                    color: "#0f172a",
                    textAlign: "left",
                    cursor: "pointer",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontWeight: 600,
                  }}
                >
                  <span>⚙️ Cấu hình ngưỡng tin cậy & kiểm tra Backend</span>
                  <span style={{ color: "#10b981", fontSize: "0.82rem" }}>Mở →</span>
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ================================================================== */}
      {/* TAB 2: QUẢN LÝ NGƯỜI DÙNG */}
      {/* ================================================================== */}
      {activeTab === "users" && editingProfile && (
        <div className="edit-user-modal-overlay">
          <form className="edit-user-card" role="dialog" aria-modal="true" aria-labelledby="edit-profile-title" onSubmit={saveProfile}>
            <div className="edit-card-head">
              <h4 id="edit-profile-title">Chỉnh sửa hồ sơ Firestore</h4>
            </div>
            <div className="edit-form-grid">
              <label className="form-group">
                Họ và tên
                <input required value={editingProfile.displayName} onChange={(event) => setEditingProfile({ ...editingProfile, displayName: event.target.value })} />
              </label>
              <label className="form-group">
                Email hồ sơ
                <input required type="email" value={editingProfile.email} onChange={(event) => setEditingProfile({ ...editingProfile, email: event.target.value })} />
              </label>
            </div>
            <div className="edit-form-actions">
              <button type="button" className="secondary-btn" disabled={savingProfile} onClick={() => setEditingProfile(null)}>Hủy</button>
              <button type="submit" className="primary-btn" disabled={savingProfile}>Lưu hồ sơ</button>
            </div>
          </form>
        </div>
      )}

      {activeTab === "users" && (
        <div className="admin-panel-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1.25rem" }}>
            <h3 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#0f172a" }}>
              Danh Sách Tài Khoản Hệ Thống ({filteredUsers.length})
            </h3>
            <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
              <div style={{ position: "relative" }}>
                <Search size={16} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
                <input
                  type="text"
                  placeholder="Tìm tên hoặc email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  style={{
                    padding: "0.55rem 0.9rem 0.55rem 2.2rem",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: "#f8fafc",
                    color: "#0f172a",
                    fontSize: "0.86rem",
                  }}
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                style={{
                  padding: "0.55rem 0.9rem",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                  color: "#0f172a",
                  fontSize: "0.86rem",
                }}
              >
                <option value="ALL">Tất cả vai trò</option>
                <option value="admin">Quản trị viên (Admin)</option>
                <option value="user">Người dùng (User)</option>
              </select>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.88rem" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #e2e8f0", textAlign: "left", color: "#64748b" }}>
                  <th style={{ padding: "0.75rem" }}>Tài Khoản</th>
                  <th style={{ padding: "0.75rem" }}>Vai Trò</th>
                  <th style={{ padding: "0.75rem" }}>Điểm Xanh</th>
                  <th style={{ padding: "0.75rem" }}>Trạng Thái</th>
                  <th style={{ padding: "0.75rem", textAlign: "right" }}>Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => {
                  const isAdm = u.role === "admin";
                  const isLocked = u.status === "locked";
                  return (
                    <tr key={u.uid} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "0.85rem 0.75rem" }}>
                        <div style={{ fontWeight: 700, color: "#0f172a" }}>{u.displayName}</div>
                        <div style={{ fontSize: "0.78rem", color: "#64748b" }}>{u.email}</div>
                      </td>
                      <td style={{ padding: "0.85rem 0.75rem" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.3rem",
                            padding: "0.22rem 0.65rem",
                            borderRadius: "9999px",
                            fontSize: "0.76rem",
                            fontWeight: 700,
                            background: isAdm ? "#f5f3ff" : "#ecfdf5",
                            color: isAdm ? "#6d28d9" : "#047857",
                            border: isAdm ? "1px solid #ddd6fe" : "1px solid #a7f3d0",
                          }}
                        >
                          {isAdm ? <Crown size={12} /> : <Users size={12} />}
                          {isAdm ? "Admin" : "User"}
                        </span>
                      </td>
                      <td style={{ padding: "0.85rem 0.75rem", fontWeight: 700, color: "#059669" }}>
                        {u.ecoPoints || 0} pts
                      </td>
                      <td style={{ padding: "0.85rem 0.75rem" }}>
                        <span
                          style={{
                            padding: "0.2rem 0.6rem",
                            borderRadius: "6px",
                            fontSize: "0.76rem",
                            fontWeight: 600,
                            background: isLocked ? "#fef2f2" : "#ecfdf5",
                            color: isLocked ? "#dc2626" : "#059669",
                          }}
                        >
                          {isLocked ? "Tạm khóa" : "Hoạt động"}
                        </span>
                      </td>
                      <td style={{ padding: "0.85rem 0.75rem", textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: "0.45rem" }}>
                          {u.fromFirestore && (
                            <>
                              <button type="button" className="secondary-btn" disabled={savingProfile} onClick={() => setEditingProfile(u)}>
                                Sửa hồ sơ
                              </button>
                              <button type="button" className="secondary-btn" disabled={savingProfile} onClick={() => deleteProfile(u)}>
                                Xóa hồ sơ
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleUserRole(u)}
                            style={{
                              padding: "0.38rem 0.7rem",
                              borderRadius: "6px",
                              border: "1px solid #cbd5e1",
                              background: "#ffffff",
                              color: "#334155",
                              fontSize: "0.78rem",
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            {isAdm ? "Hạ User" : "Gán Admin"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleUserStatus(u)}
                            style={{
                              padding: "0.38rem 0.65rem",
                              borderRadius: "6px",
                              border: isLocked ? "1px solid #a7f3d0" : "1px solid #fecaca",
                              background: isLocked ? "#ecfdf5" : "#fef2f2",
                              color: isLocked ? "#047857" : "#dc2626",
                              fontSize: "0.78rem",
                              fontWeight: 600,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.25rem",
                            }}
                          >
                            {isLocked ? <Unlock size={13} /> : <Lock size={13} />}
                            {isLocked ? "Mở" : "Khóa"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!loading && filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ padding: "2rem", textAlign: "center", color: "#64748b" }}>
                      Không tìm thấy tài khoản nào phù hợp.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* TAB 3: KIỂM DUYỆT BÁO CÁO NHẬN DIỆN SAI (ACTIVE LEARNING) */}
      {/* ================================================================== */}
      {activeTab === "feedback" && (
        <div className="admin-panel-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1.25rem" }}>
            <h3 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#0f172a" }}>
              Báo Cáo Nhận Diện Sai ({filteredReports.length})
            </h3>
            <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
              <input
                type="text"
                placeholder="Tìm nhãn rác hoặc ghi chú..."
                value={feedbackSearch}
                onChange={(e) => setFeedbackSearch(e.target.value)}
                style={{
                  padding: "0.55rem 0.9rem",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                  color: "#0f172a",
                  fontSize: "0.86rem",
                }}
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{
                  padding: "0.55rem 0.9rem",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                  color: "#0f172a",
                  fontSize: "0.86rem",
                }}
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="PENDING">Chờ duyệt</option>
                <option value="APPROVED">Đã duyệt</option>
                <option value="REJECTED">Từ chối</option>
              </select>
            </div>
          </div>

          {filteredReports.length === 0 ? (
            <div style={{ padding: "3rem 1rem", textAlign: "center", color: "#64748b" }}>
              Chưa có báo cáo nhận diện sai nào trong bộ lọc này.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
              {filteredReports.map((r) => {
                const st = r.status || "PENDING";
                return (
                  <div
                    key={r.id}
                    style={{
                      padding: "1rem 1.25rem",
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      background: "#f8fafc",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "1rem",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.3rem" }}>
                        <span style={{ fontWeight: 700, color: "#dc2626" }}>AI đoán: {r.predictedClass || "N/A"}</span>
                        <span style={{ color: "#94a3b8" }}>→</span>
                        <span style={{ fontWeight: 700, color: "#059669" }}>Đề xuất: {r.suggestedClass || "N/A"}</span>
                        <span
                          style={{
                            fontSize: "0.74rem",
                            fontWeight: 700,
                            padding: "0.15rem 0.55rem",
                            borderRadius: "9999px",
                            background: st === "APPROVED" ? "#ecfdf5" : st === "REJECTED" ? "#fef2f2" : "#fffbeb",
                            color: st === "APPROVED" ? "#047857" : st === "REJECTED" ? "#dc2626" : "#b45309",
                          }}
                        >
                          {st === "APPROVED" ? "Đã duyệt" : st === "REJECTED" ? "Từ chối" : "Chờ duyệt"}
                        </span>
                      </div>
                      <div style={{ fontSize: "0.84rem", color: "#475569" }}>
                        {r.userNote || "Người dùng báo cáo sai lệch phân loại."}
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "0.45rem" }}>
                      <button
                        type="button"
                        onClick={() => handleUpdateReportStatus(r, "APPROVED")}
                        style={{
                          padding: "0.45rem 0.75rem",
                          borderRadius: "8px",
                          border: "1px solid #a7f3d0",
                          background: "#ecfdf5",
                          color: "#047857",
                          fontSize: "0.8rem",
                          fontWeight: 600,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.3rem",
                        }}
                      >
                        <CheckCircle2 size={14} /> Duyệt
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateReportStatus(r, "REJECTED")}
                        style={{
                          padding: "0.45rem 0.75rem",
                          borderRadius: "8px",
                          border: "1px solid #fecaca",
                          background: "#fef2f2",
                          color: "#dc2626",
                          fontSize: "0.8rem",
                          fontWeight: 600,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.3rem",
                        }}
                      >
                        <XCircle size={14} /> Từ chối
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteReport(r)}
                        style={{
                          padding: "0.45rem 0.65rem",
                          borderRadius: "8px",
                          border: "1px solid #e2e8f0",
                          background: "#ffffff",
                          color: "#64748b",
                          cursor: "pointer",
                        }}
                        title="Xóa báo cáo"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================== */}
      {/* TAB 4: DANH MỤC 10 LỚP RÁC YOLOV8 */}
      {/* ================================================================== */}
      {activeTab === "classes" && (
        <div className="admin-panel-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1.25rem" }}>
            <h3 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#0f172a" }}>
              Danh Mục 10 Lớp Mô Hình YOLOv8 ({filteredClasses.length})
            </h3>
            <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
              <input
                type="text"
                placeholder="Tìm tên lớp hoặc mã nhãn..."
                value={classSearch}
                onChange={(e) => setClassSearch(e.target.value)}
                style={{
                  padding: "0.55rem 0.9rem",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                  color: "#0f172a",
                  fontSize: "0.86rem",
                }}
              />
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                style={{
                  padding: "0.55rem 0.9rem",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                  color: "#0f172a",
                  fontSize: "0.86rem",
                }}
              >
                <option value="ALL">Tất cả 3 nhóm</option>
                <option value="RECYCLABLE">Rác Tái Chế</option>
                <option value="NON_RECYCLABLE">Rác Sinh Hoạt</option>
                <option value="HAZARDOUS">Rác Nguy Hại</option>
              </select>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: "1rem" }}>
            {filteredClasses.map((cls) => (
              <div
                key={cls.id}
                style={{
                  padding: "1.15rem",
                  borderRadius: "12px",
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderLeft: `4px solid ${cls.color}`,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.45rem" }}>
                  <code style={{ fontSize: "0.78rem", background: "#f1f5f9", color: "#334155", padding: "0.15rem 0.45rem", borderRadius: "6px" }}>
                    {cls.id}
                  </code>
                  <span style={{ fontSize: "0.74rem", fontWeight: 700, padding: "0.15rem 0.55rem", borderRadius: "9999px", background: cls.bg, color: cls.color }}>
                    {cls.group}
                  </span>
                </div>
                <div style={{ fontSize: "1rem", fontWeight: 700, color: "#0f172a", marginBottom: "0.3rem" }}>
                  {cls.name}
                </div>
                <div style={{ fontSize: "0.8rem", fontWeight: 600, color: cls.color, marginBottom: "0.4rem" }}>
                  Quy định: {cls.bin}
                </div>
                <p style={{ fontSize: "0.82rem", color: "#475569", margin: 0, lineHeight: 1.5 }}>
                  {cls.guide}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* TAB 5: CẤU HÌNH HỆ THỐNG & GIÁM SÁT AI */}
      {/* ================================================================== */}
      {activeTab === "settings" && (
        <div className="admin-two-cols">
          <div className="admin-panel-card">
            <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#0f172a", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <Sliders size={18} style={{ color: "#10b981" }} /> Tham Số Suy Luận YOLOv8
            </h3>
            <p style={{ fontSize: "0.88rem", color: "#475569", marginBottom: "1rem" }}>
              Điều chỉnh ngưỡng độ tin cậy tối thiểu (Confidence Threshold) cho kết quả phân loại:
            </p>
            <div style={{ marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, marginBottom: "0.5rem" }}>
                <span style={{ color: "#334155" }}>Ngưỡng tin cậy hiện tại:</span>
                <span style={{ color: "#059669" }}>{(confidenceThreshold * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="0.9"
                step="0.05"
                value={confidenceThreshold}
                onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
                style={{ width: "100%", accentColor: "#10b981" }}
              />
            </div>
            <button type="button" className="primary-btn" onClick={handleSaveThreshold}>
              Lưu Cấu Hình AI
            </button>
          </div>

          <div className="admin-panel-card">
            <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#0f172a", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <Activity size={18} style={{ color: "#10b981" }} /> Kiểm Tra Kết Nối Backend FastAPI
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem", fontSize: "0.88rem", marginBottom: "1.25rem" }}>
              <div><strong>Endpoint:</strong> <code>{API_BASE_URL}/health</code></div>
              <div>
                <strong>Trạng thái:</strong>{" "}
                <span style={{ color: backendHealth.status === "online" ? "#059669" : "#dc2626", fontWeight: 700 }}>
                  {backendHealth.status === "online" ? "Đang hoạt động (Healthy)" : "Không kết nối được"}
                </span>
              </div>
              <div><strong>Độ trễ HTTP /api/health:</strong> {backendHealth.latency} ms</div>
              <div><strong>Số lớp mô hình đã nạp:</strong> {backendHealth.classesCount} lớp (YOLOv8)</div>
            </div>
            <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
              <button type="button" className="secondary-btn" onClick={checkBackendHealth} style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                <RefreshCw size={15} /> Kiểm Tra Lại
              </button>
              <button type="button" className="secondary-btn" onClick={handleExportRetrainJSON} style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                <FileJson size={15} /> Tải Retrain JSON
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
