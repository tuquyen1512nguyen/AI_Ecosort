import { useEffect, useState } from "react";
import {
  Activity,
  Biohazard,
  Camera,
  Cpu,
  Database,
  Download,
  Recycle,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { getHistory } from "../services/historyService";

export default function Statistics({ user }) {
  const uid = user?.uid ?? "guest";
  return <PersonalStatistics key={uid} uid={uid} email={user?.email} />;
}

function PersonalStatistics({ uid, email }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [toastMsg, setToastMsg] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const reload = () => {
    setLoading(true);
    setLoadError(false);
    setLoadAttempt((attempt) => attempt + 1);
  };

  useEffect(() => {
    let active = true;

    async function loadHistory() {
      try {
        const records = await getHistory(uid);
        if (active) setHistory(records);
      } catch (error) {
        if (active) {
          console.error("Không thể tải thống kê cá nhân:", error);
          setLoadError(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadHistory();
    return () => {
      active = false;
    };
  }, [uid, loadAttempt]);

  // Stats Calculations
  const totalScans = history.length;
  const recyclable = history.filter((item) => item.type === "RECYCLABLE").length;
  const nonRecyclable = history.filter((item) => item.type === "NON_RECYCLABLE").length;
  const hazardous = history.filter((item) => item.type === "HAZARDOUS").length;
  const recyclePercent = totalScans > 0 ? Math.round((recyclable / totalScans) * 100) : 0;
  const nonRecyclePercent = totalScans > 0 ? Math.round((nonRecyclable / totalScans) * 100) : 0;
  const hazardousPercent = totalScans > 0 ? Math.round((hazardous / totalScans) * 100) : 0;

  // Export CSV
  const exportReport = () => {
    try {
      const rows = [
        ["ID", "Email", "Vat pham", "Nhom rac", "Do tin cay (%)", "Huong dan"],
        ...history.map((item) => [
          item.id || "",
          `"${email || "guest"}"`,
          `"${item.class || "Unknown"}"`,
          `"${item.type || "NON_RECYCLABLE"}"`,
          item.confidence || 0,
          `"${(item.guide || "").replace(/"/g, '""')}"`,
        ]),
      ];

      const csv = rows.map((row) => row.join(",")).join("\n");
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ecosort-report-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Đã xuất báo cáo CSV thành công!");
    } catch (e) {
      showToast("Lỗi khi tạo file CSV.");
    }
  };

  return (
    <main className="admin-page-container">
      {/* TOAST FEEDBACK */}
      {toastMsg && (
        <div className="admin-toast">
          <Sparkles size={16} />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ADMIN HEADER */}
      <div className="admin-header-row">
        <div>
          <div className="badge-pill">
            <ShieldCheck size={14} />
            <span>Lịch sử của bạn</span>
          </div>
          <h1>Thống kê cá nhân</h1>
          <p>Theo dõi các lượt quét và nhóm rác bạn đã phân loại.</p>
        </div>

        <div className="admin-header-buttons">
          <button className="secondary-btn" onClick={reload} disabled={loading}>
            <RefreshCw size={16} className={loading ? "spin-slow" : ""} />
            <span>Làm Mới</span>
          </button>
          <button className="primary-btn" onClick={exportReport} disabled={loading || loadError || history.length === 0}>
            <Download size={16} />
            <span>Xuất Báo Cáo CSV</span>
          </button>
        </div>
      </div>

      {loading && <p role="status">Đang tải thống kê cá nhân…</p>}
      {!loading && loadError && (
        <p role="alert">Không thể tải thống kê cá nhân. Hãy chọn Làm mới để thử lại.</p>
      )}
      {!loading && !loadError && history.length === 0 && (
        <p role="status">Bạn chưa có lượt quét nào.</p>
      )}
      {!loading && !loadError && history.length > 0 && (
        <>
          <section className="admin-kpi-grid">
            <div className="admin-kpi-card emerald-theme">
              <div className="kpi-top">
                <span className="kpi-card-label">Tổng Lượt Quét</span>
                <div className="kpi-icon-bubble">
                  <Camera size={20} />
                </div>
              </div>
              <h2>{totalScans}</h2>
              <div className="kpi-bottom">
                <span className="kpi-tag green">Lượt quét đã lưu</span>
              </div>
            </div>

            <div className="admin-kpi-card green-theme">
              <div className="kpi-top">
                <span className="kpi-card-label">Rác Tái Chế</span>
                <div className="kpi-icon-bubble">
                  <Recycle size={20} />
                </div>
              </div>
              <h2>{recyclable}</h2>
              <div className="kpi-bottom">
                <span className="kpi-tag green">{recyclePercent}% Tổng số</span>
              </div>
            </div>

            <div className="admin-kpi-card gray-theme">
              <div className="kpi-top">
                <span className="kpi-card-label">Rác Sinh Hoạt</span>
                <div className="kpi-icon-bubble">
                  <Trash2 size={20} />
                </div>
              </div>
              <h2>{nonRecyclable}</h2>
              <div className="kpi-bottom">
                <span className="kpi-tag gray">{nonRecyclePercent}% Tổng số</span>
              </div>
            </div>

            <div className="admin-kpi-card red-theme">
              <div className="kpi-top">
                <span className="kpi-card-label">Rác Nguy Hại</span>
                <div className="kpi-icon-bubble">
                  <Biohazard size={20} />
                </div>
              </div>
              <h2>{hazardous}</h2>
              <div className="kpi-bottom">
                <span className="kpi-tag red">{hazardousPercent}% Cần cách ly</span>
              </div>
            </div>
          </section>

          {/* ANALYTICS SPLIT SECTION */}
          <section className="admin-two-cols">
            {/* LEFT: CATEGORY DISTRIBUTION PROGRESS */}
            <div className="admin-panel-card">
              <div className="panel-title-bar">
                <h3>Phân Phối Danh Mục Rác</h3>
                <span className="panel-sub">Tỷ lệ theo kết quả YOLOv8</span>
              </div>

              <div className="dist-list">
                <div className="dist-item">
                  <div className="dist-info">
                    <span className="dist-dot green"></span>
                    <div className="dist-text">
                      <strong>Rác Tái Chế (Nhựa, Lon, Giấy)</strong>
                      <p>Thu hồi làm sạch để tái chế</p>
                    </div>
                    <div className="dist-nums">
                      <b>{recyclable} lượt</b>
                      <span>({recyclePercent}%)</span>
                    </div>
                  </div>
                  <div className="dist-bar-track">
                    <div
                      className="dist-bar-fill bg-green"
                      style={{ width: `${recyclePercent}%` }}
                    ></div>
                  </div>
                </div>

                <div className="dist-item">
                  <div className="dist-info">
                    <span className="dist-dot gray"></span>
                    <div className="dist-text">
                      <strong>Rác Sinh Hoạt / Tiêu Hao</strong>
                      <p>Túi nilon bẩn, hộp xốp, màng bọc</p>
                    </div>
                    <div className="dist-nums">
                      <b>{nonRecyclable} lượt</b>
                      <span>({nonRecyclePercent}%)</span>
                    </div>
                  </div>
                  <div className="dist-bar-track">
                    <div
                      className="dist-bar-fill bg-gray"
                      style={{ width: `${nonRecyclePercent}%` }}
                    ></div>
                  </div>
                </div>

                <div className="dist-item">
                  <div className="dist-info">
                    <span className="dist-dot red"></span>
                    <div className="dist-text">
                      <strong>Chất Thải Nguy Hại</strong>
                      <p>Pin, bóng đèn huỳnh quang, hóa chất</p>
                    </div>
                    <div className="dist-nums">
                      <b>{hazardous} lượt</b>
                      <span>({hazardousPercent}%)</span>
                    </div>
                  </div>
                  <div className="dist-bar-track">
                    <div
                      className="dist-bar-fill bg-red"
                      style={{ width: `${hazardousPercent}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT: RECENT SCAN ACTIVITY FEED */}
            <div className="admin-panel-card">
              <div className="panel-title-bar">
                <h3>Hoạt Động Quét Gần Đây</h3>
                <span className="panel-sub">5 lượt gần nhất</span>
              </div>

              <div className="activity-stream">
                {history.slice(0, 5).map((item) => (
                  <div className="activity-stream-item" key={item.id}>
                    <div
                      className={`activity-bullet ${
                        item.type === "RECYCLABLE"
                          ? "bullet-green"
                          : item.type === "HAZARDOUS"
                          ? "bullet-red"
                          : "bullet-gray"
                      }`}
                    >
                      {item.type === "RECYCLABLE" ? (
                        <Recycle size={14} />
                      ) : item.type === "HAZARDOUS" ? (
                        <Biohazard size={14} />
                      ) : (
                        <Trash2 size={14} />
                      )}
                    </div>
                    <div className="activity-content">
                      <div className="act-line-1">
                        <strong>{item.class || "Vật phẩm rác"}</strong>
                        <span className="act-conf-tag">{item.confidence || 0}%</span>
                      </div>
                      <div className="act-line-2">
                        <span>{item.time || "Chưa rõ thời gian"}</span>
                        <span>•</span>
                        <span>{item.type || "Chưa phân loại"}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}

      {/* SYSTEM INFRASTRUCTURE STATUS */}
      <section className="admin-panel-card mt-6">
        <div className="panel-title-bar">
          <h3>Hạ Tầng Kỹ Thuật & Công Nghệ</h3>
          <span className="panel-sub">Kiến trúc hệ thống vận hành EcoSort AI</span>
        </div>

        <div className="system-specs-grid">
          <div className="spec-card">
            <div className="spec-icon-box bg-emerald">
              <Cpu size={22} />
            </div>
            <div>
              <span className="spec-label">Mô hình Nhận Diện</span>
              <strong className="spec-name">YOLOv8 Computer Vision</strong>
              <p>Phân loại 22 nhóm nhãn với độ trễ &lt; 0.5s</p>
            </div>
          </div>

          <div className="spec-card">
            <div className="spec-icon-box bg-cyan">
              <Server size={22} />
            </div>
            <div>
              <span className="spec-label">Backend API Service</span>
              <strong className="spec-name">FastAPI Python 3.10+</strong>
              <p>RESTful API xử lý hình ảnh và đa luồng</p>
            </div>
          </div>

          <div className="spec-card">
            <div className="spec-icon-box bg-purple">
              <Activity size={22} />
            </div>
            <div>
              <span className="spec-label">Frontend Framework</span>
              <strong className="spec-name">React 19 + Vite 6</strong>
              <p>Single Page Application hiệu năng cao</p>
            </div>
          </div>

          <div className="spec-card">
            <div className="spec-icon-box bg-amber">
              <Database size={22} />
            </div>
            <div>
              <span className="spec-label">Cơ Sở Dữ Liệu</span>
              <strong className="spec-name">Google Cloud Firestore</strong>
              <p>Lưu trữ thời gian thực nhật ký & tài khoản</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}