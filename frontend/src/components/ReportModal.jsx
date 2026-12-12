/**
 * ReportModal Component
 * Allows users to report AI misclassifications or suggest correct waste categories.
 * Feedback is stored in the Cloud Firestore "misclassifications" collection to assist in retraining YOLOv8.
 */

import { useState } from "react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import {
  AlertTriangle,
  X,
  Send,
  CheckCircle2,
  Recycle,
  Trash2,
  Biohazard,
  Loader2
} from "lucide-react";

import { auth, db } from "../firebase";

/**
 * Danh mục 10 lớp rác thực tế khớp với mô hình YOLOv8s-cls (backend/weights/best.pt)
 * và SYSTEM_WASTE_CLASSES trong AdminDashboard.jsx.
 */
const WASTE_OPTIONS = [
  { id: "cardboard", name: "Bìa / Thùng Carton", category: "RECYCLABLE" },
  { id: "glass", name: "Chai Lọ Thủy Tinh", category: "RECYCLABLE" },
  { id: "metal", name: "Đồ Kim Loại / Lon", category: "RECYCLABLE" },
  { id: "paper", name: "Giấy Báo / Giấy In", category: "RECYCLABLE" },
  { id: "plastic", name: "Đồ Nhựa Tái Chế (PET/HDPE)", category: "RECYCLABLE" },
  { id: "biological", name: "Rác Hữu Cơ / Thực Phẩm", category: "NON_RECYCLABLE" },
  { id: "clothes", name: "Quần Áo / Vải Vóc Cũ", category: "NON_RECYCLABLE" },
  { id: "shoes", name: "Giày Dép Cũ", category: "NON_RECYCLABLE" },
  { id: "trash", name: "Rác Sinh Hoạt Chung", category: "NON_RECYCLABLE" },
  { id: "battery", name: "Pin Gia Dụng (AA/AAA/Cúc áo)", category: "HAZARDOUS" },
];

/**
 * @param {Object} props
 * @param {boolean} props.isOpen - Trạng thái hiển thị modal
 * @param {Function} props.onClose - Hàm đóng modal
 * @param {Object} [props.currentResult] - Kết quả dự đoán AI gần nhất { class, type, confidence }
 * @param {string} [props.imagePreview] - URL ảnh vừa quét
 * @param {Object} [props.user] - Thông tin người dùng đăng nhập hiện tại
 */
export default function ReportModal({ isOpen, onClose, currentResult, imagePreview, user }) {
  const [reason, setReason] = useState("wrong_item");
  const [correctClass, setCorrectClass] = useState("");
  const [correctCategory, setCorrectCategory] = useState("RECYCLABLE");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const close = () => {
    setError("");
    setSubmitted(false);
    onClose();
  };

  const firebaseUid = auth.currentUser?.uid;
  const canReport = Boolean(firebaseUid && firebaseUid === user?.uid);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canReport || submitting) return;
    setError("");
    setSubmitting(true);

    try {
      const confidence = Number(currentResult?.confidence);
      await addDoc(collection(db, "misclassifications"), {
        reporterUid: firebaseUid,
        predictedClass: currentResult?.class || "Unknown",
        predictedType: currentResult?.type || "Unknown",
        confidence: Number.isFinite(confidence) ? Math.min(100, Math.max(0, confidence)) : 0,
        reason,
        suggestedClass: correctClass || "Chưa nêu",
        suggestedCategory: correctCategory,
        userNote: note.trim(),
        serverTimestamp: serverTimestamp(),
        status: "PENDING",
      });
      setNote("");
      setSubmitted(true);
    } catch (err) {
      setError(err.code ? `${err.code}: ${err.message}` : err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="edit-user-modal-overlay">
      <div className="edit-user-card" style={{ maxWidth: "520px" }}>
        <div className="edit-card-head">
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <AlertTriangle size={20} color="#f59e0b" />
            <h4>Báo Cáo Nhận Diện AI Chưa Đúng</h4>
          </div>
          <button type="button" className="btn-close-modal" onClick={close} disabled={submitting}>
            <X size={18} />
          </button>
        </div>

        {submitted ? (
          <div style={{ textAlign: "center", padding: "30px 10px" }}>
            <div style={{ color: "#10b981", marginBottom: "12px" }}>
              <CheckCircle2 size={48} />
            </div>
            <h3>Cảm ơn đóng góp của bạn!</h3>
            <p style={{ color: "var(--text-muted)", fontSize: "14px", marginTop: "6px" }}>
              Dữ liệu phản hồi này sẽ giúp chúng tôi tinh chỉnh mô hình YOLOv8 chuẩn xác hơn.
            </p>
            <button type="button" className="secondary-btn" onClick={close}>Đóng</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="modern-form">
            <div className="form-group">
              <label>1. Kết quả AI vừa nhận diện:</label>
              <div style={{ background: "#f8fafc", padding: "10px 14px", borderRadius: "8px", fontSize: "13.5px" }}>
                <strong>{currentResult?.class || "Chưa rõ"}</strong> ({currentResult?.confidence || 0}% tin cậy)
              </div>
            </div>

            <div className="form-group">
              <label>2. Lý do báo cáo:</label>
              <select value={reason} onChange={(e) => setReason(e.target.value)}>
                <option value="wrong_item">Nhận diện nhầm sang vật thể khác</option>
                <option value="wrong_category">Đúng vật thể nhưng sai nhóm phân loại (màu thùng)</option>
                <option value="low_confidence">Ảnh rõ nét nhưng độ tự tin quá thấp</option>
                <option value="other">Lý do khác</option>
              </select>
            </div>

            <div className="form-group">
              <label>3. Loại rác thực tế theo bạn là gì?</label>
              <select
                value={correctClass}
                onChange={(e) => {
                  const selectedName = e.target.value;
                  setCorrectClass(selectedName);
                  const matched = WASTE_OPTIONS.find((opt) => opt.name === selectedName);
                  if (matched) {
                    setCorrectCategory(matched.category);
                  }
                }}
              >
                <option value="">-- Chọn loại rác chuẩn xác --</option>
                {WASTE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.name}>
                    {opt.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>4. Nhóm phân loại chính xác:</label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
                <button
                  type="button"
                  className={`filter-tab green ${correctCategory === "RECYCLABLE" ? "active" : ""}`}
                  onClick={() => setCorrectCategory("RECYCLABLE")}
                  style={{ width: "100%", justifyContent: "center" }}
                >
                  <Recycle size={14} /> Tái Chế
                </button>
                <button
                  type="button"
                  className={`filter-tab gray ${correctCategory === "NON_RECYCLABLE" ? "active" : ""}`}
                  onClick={() => setCorrectCategory("NON_RECYCLABLE")}
                  style={{ width: "100%", justifyContent: "center" }}
                >
                  <Trash2 size={14} /> Sinh Hoạt
                </button>
                <button
                  type="button"
                  className={`filter-tab red ${correctCategory === "HAZARDOUS" ? "active" : ""}`}
                  onClick={() => setCorrectCategory("HAZARDOUS")}
                  style={{ width: "100%", justifyContent: "center" }}
                >
                  <Biohazard size={14} /> Nguy Hại
                </button>
              </div>
            </div>

            <div className="form-group">
              <label>5. Ghi chú thêm (tùy chọn):</label>
              <input
                type="text"
                placeholder="Ví dụ: Chai dính nhiều dầu mỡ dơ bẩn..."
                maxLength={2000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            {!canReport && <p role="alert">Đăng nhập bằng Firebase để gửi báo cáo.</p>}
            {error && <p role="alert">{error}</p>}

            <div className="edit-form-actions mt-4">
              <button type="button" className="secondary-btn" onClick={close} disabled={submitting}>
                Hủy Bỏ
              </button>
              <button type="submit" className="primary-btn" disabled={submitting || !canReport}>
                {submitting ? (
                  <>
                    <Loader2 size={16} className="spin-slow" />
                    <span>Đang gửi...</span>
                  </>
                ) : (
                  <>
                    <Send size={16} />
                    <span>Gửi Báo Cáo</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
