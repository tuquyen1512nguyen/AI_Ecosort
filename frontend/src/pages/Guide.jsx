import React, { useState } from "react";
import GuideCard from "../components/GuideCard";
import { Search, X, BookOpen, Sparkles, Filter } from "lucide-react";

// Danh mục bách khoa 22 loại rác chuẩn mực của hệ sinh thái EcoSort AI
const WASTE_CATALOG = [
  // 5 Recyclables
  { 
    id: 0, 
    class: "cardboard_box", 
    name: "Thùng carton", 
    type: "RECYCLABLE", 
    badge: "Tái chế", 
    decomposition: "~2 tháng",
    guide: "Gấp phẳng, giữ khô ráo, loại bỏ băng keo dính và bỏ vào thùng tái chế.",
    tip: "Gấp dẹt thùng để tiết kiệm 80% thể tích chứa của thùng gom rác."
  },
  { 
    id: 1, 
    class: "can", 
    name: "Lon kim loại (nhôm/sắt)", 
    type: "RECYCLABLE", 
    badge: "Tái chế", 
    decomposition: "~200 năm",
    guide: "Rửa sạch cặn nước ngọt, ép xẹp để tiết kiệm diện tích và bỏ vào thùng tái chế.",
    tip: "Lon nhôm có thể tái sinh vô hạn lần mà không giảm chất lượng."
  },
  { 
    id: 2, 
    class: "plastic_bottle_cap", 
    name: "Nắp chai nhựa", 
    type: "RECYCLABLE", 
    badge: "Tái chế", 
    decomposition: "~450 năm",
    guide: "Tháo rời nắp khỏi thân chai, xúc sạch và gom chung vào túi đựng đồ tái chế.",
    tip: "Nắp thường làm từ nhựa HDPE hoặc PP cao cấp hơn thân chai."
  },
  { 
    id: 3, 
    class: "plastic_bottle", 
    name: "Chai nhựa (PET/HDPE)", 
    type: "RECYCLABLE", 
    badge: "Tái chế", 
    decomposition: "~450 năm",
    guide: "Đổ sạch chất lỏng thừa, tráng sơ bằng nước, bóp xẹp trước khi vứt.",
    tip: "Giữ sạch chai nhựa giúp tăng 90% khả năng được nhà máy thu mua tái chế."
  },
  { 
    id: 4, 
    class: "reuseable_paper", 
    name: "Giấy in / Giấy vở sạch", 
    type: "RECYCLABLE", 
    badge: "Tái chế", 
    decomposition: "~2 - 6 tuần",
    guide: "Gom thành xấp, tránh để dính dầu mỡ hoặc nước bẩn làm hư bột giấy.",
    tip: "1 tấn giấy tái chế giúp cứu sống 17 cây xanh trưởng thành."
  },

  // 11 Non-Recyclables
  { 
    id: 5, 
    class: "plastic_bag", 
    name: "Túi nilon sinh hoạt", 
    type: "NON_RECYCLABLE", 
    badge: "Rác sinh hoạt", 
    decomposition: "~500 năm",
    guide: "Buộc gọn gàng, bỏ vào thùng rác vô cơ / rác sinh hoạt thông thường.",
    tip: "Nên tái sử dụng nhiều lần để đựng đồ hoặc lót thùng rác gia đình."
  },
  { 
    id: 6, 
    class: "scrap_paper", 
    name: "Giấy dơ / Khăn ăn dính dầu", 
    type: "NON_RECYCLABLE", 
    badge: "Rác sinh hoạt", 
    decomposition: "~2 - 4 tuần",
    guide: "Giấy đã dính dầu mỡ thực phẩm không thể thu hồi bột giấy, bỏ vào rác sinh hoạt.",
    tip: "Có thể ủ làm phân compost vi sinh nếu không dính hóa chất tẩy."
  },
  { 
    id: 7, 
    class: "stick", 
    name: "Que gỗ / Que kem", 
    type: "NON_RECYCLABLE", 
    badge: "Rác sinh hoạt", 
    decomposition: "~1 - 3 năm",
    guide: "Bỏ vào túi rác sinh hoạt gia đình.",
    tip: "Vật liệu tự nhiên có thể phân hủy hữu cơ trong đất ẩm."
  },
  { 
    id: 8, 
    class: "plastic_cup", 
    name: "Cốc nhựa dùng một lần", 
    type: "NON_RECYCLABLE", 
    badge: "Rác sinh hoạt", 
    decomposition: "~450 năm",
    guide: "Đổ bỏ đá và nước thừa, bỏ vào thùng rác sinh hoạt.",
    tip: "Ưu tiên mang theo ly hoặc bình giữ nhiệt cá nhân khi đi mua cà phê."
  },
  { 
    id: 9, 
    class: "snack_bag", 
    name: "Vỏ bánh kẹo / Bao bì bim bim", 
    type: "NON_RECYCLABLE", 
    badge: "Rác sinh hoạt", 
    decomposition: "~100 năm",
    guide: "Bao bì màng phức hợp nhôm nhựa khó tách lớp, bỏ vào rác thông thường.",
    tip: "Gấp gọn hoặc thắt nút để bao bì không bay vương vãi ra môi trường."
  },
  { 
    id: 10, 
    class: "plastic_box", 
    name: "Hộp xốp đựng cơm", 
    type: "NON_RECYCLABLE", 
    badge: "Rác sinh hoạt", 
    decomposition: "~500 - 1000 năm",
    guide: "Hộp xốp dính dầu mỡ thức ăn, vét sạch cơm thừa và vứt rác sinh hoạt.",
    tip: "Xốp Polystyrene (PS) rất khó phân hủy và giải phóng vi nhựa độc hại."
  },
  { 
    id: 11, 
    class: "straw", 
    name: "Ống hút nhựa", 
    type: "NON_RECYCLABLE", 
    badge: "Rác sinh hoạt", 
    decomposition: "~200 năm",
    guide: "Kích thước quá nhỏ dễ lọt qua lưới phân loại, bỏ thùng rác sinh hoạt.",
    tip: "Nên chuyển sang dùng ống hút cỏ bàng, ống hút inox hoặc thủy tinh."
  },
  { 
    id: 12, 
    class: "plastic_cup_lid", 
    name: "Nắp cốc trà sữa mang đi", 
    type: "NON_RECYCLABLE", 
    badge: "Rác sinh hoạt", 
    decomposition: "~450 năm",
    guide: "Bỏ vào thùng rác sinh hoạt.",
    tip: "Thường làm từ nhựa PS giòn khó thu gom và tái chế."
  },
  { 
    id: 13, 
    class: "scrap_plastic", 
    name: "Mảnh nhựa vỡ vụn", 
    type: "NON_RECYCLABLE", 
    badge: "Rác sinh hoạt", 
    decomposition: "~400 năm",
    guide: "Gói cẩn thận tránh làm rách bao rác sinh hoạt.",
    tip: "Nhựa vỡ vụn không có mã phân loại cụ thể nên đưa về xử lý nhiệt bãi rác."
  },
  { 
    id: 14, 
    class: "cardboard_bowl", 
    name: "Tô giấy thức ăn", 
    type: "NON_RECYCLABLE", 
    badge: "Rác sinh hoạt", 
    decomposition: "~5 - 10 năm",
    guide: "Tô giấy có tráng màng chống thấm dầu mỡ, không tái chế được.",
    tip: "Lớp màng PE ép nhiệt vào lòng tô ngăn cản rã bột giấy trong nước."
  },
  { 
    id: 15, 
    class: "plastic_cultery", 
    name: "Muỗng đũa dao nhựa", 
    type: "NON_RECYCLABLE", 
    badge: "Rác sinh hoạt", 
    decomposition: "~400 năm",
    guide: "Đồ nhựa dùng một lần dính thức ăn, bỏ vào túi rác sinh hoạt.",
    tip: "Nên từ chối nhận đồ dùng nhựa dùng 1 lần khi đặt đồ ăn giao tận nơi."
  },

  // 6 Hazardous
  { 
    id: 16, 
    class: "battery", 
    name: "Pin các loại (AA, AAA, cúc áo)", 
    type: "HAZARDOUS", 
    badge: "Nguy hại", 
    decomposition: "~100 năm (chứa kim loại nặng)",
    guide: "Dán băng dính cách điện 2 cực, không vứt chung rác nhà, nộp tại điểm thu gom pin.",
    tip: "1 viên pin cúc áo có thể làm ô nhiễm 500 lít nước ngầm trong 50 năm."
  },
  { 
    id: 17, 
    class: "chemical_spray_can", 
    name: "Bình xịt côn trùng / Bình nén khí", 
    type: "HAZARDOUS", 
    badge: "Nguy hại", 
    decomposition: "~50 năm",
    guide: "Bình nén khí dễ nổ khi gặp nhiệt độ cao, giao cho đơn vị xử lý độc hại.",
    tip: "Tuyệt đối không đục lỗ hoặc ném vào đống lửa rác."
  },
  { 
    id: 18, 
    class: "chemical_plastic_bottle", 
    name: "Chai đựng hóa chất tẩy rửa", 
    type: "HAZARDOUS", 
    badge: "Nguy hại", 
    decomposition: "~500 năm",
    guide: "Vặn chặt nắp đậy, không súc xả hóa chất độc trực tiếp ra môi trường nước.",
    tip: "Tồn dư dung môi Clo hoặc axit có thể gây hại nghiêm trọng cho vi sinh vật."
  },
  { 
    id: 19, 
    class: "chemical_plastic_gallon", 
    name: "Can nhựa hóa chất công nghiệp", 
    type: "HAZARDOUS", 
    badge: "Nguy hại", 
    decomposition: "~500 năm",
    guide: "Thu gom và bàn giao theo quy trình xử lý chất thải nguy hại nghiêm ngặt.",
    tip: "Cần lưu trữ ở nơi khô ráo, có khay hứng chống rò rỉ dung môi."
  },
  { 
    id: 20, 
    class: "light_bulb", 
    name: "Bóng đèn huỳnh quang / LED", 
    type: "HAZARDOUS", 
    badge: "Nguy hại", 
    decomposition: "Không phân hủy",
    guide: "Chứa hơi thủy ngân độc hại; bọc xốp mềm tránh rơi vỡ và giao điểm thu gom.",
    tip: "Nếu bóng vỡ, mở toang cửa sổ thông khí 15 phút trước khi quét dọn."
  },
  { 
    id: 21, 
    class: "paint_bucket", 
    name: "Thùng vỏ sơn tường", 
    type: "HAZARDOUS", 
    badge: "Nguy hại", 
    decomposition: "~100 năm",
    guide: "Tồn dư dung môi kim loại nặng; không dùng chứa nước ăn, giao cơ sở chuyên trách.",
    tip: "Để sơn thừa khô hoàn toàn thành mảng đặc trước khi giao điểm thu hồi."
  },
  // Nhóm mở rộng từ tập dữ liệu mới
  {
    id: 22,
    class: "glass",
    name: "Chai lọ thủy tinh",
    type: "RECYCLABLE",
    badge: "Tái chế",
    decomposition: "~1 triệu năm",
    guide: "Rửa sạch cặn bẩn bên trong, tránh va đập vỡ vụn và bỏ vào thùng tái chế hoặc bán ve chai.",
    tip: "Thủy tinh có thể tái chế vô hạn lần mà không làm suy giảm chất lượng vật liệu."
  },
  {
    id: 23,
    class: "metal",
    name: "Đồ kim loại / Phế liệu sắt thép",
    type: "RECYCLABLE",
    badge: "Tái chế",
    decomposition: "~50 - 500 năm",
    guide: "Rửa sạch, ép xẹp nếu có thể, gom chung vào bao tái chế hoặc chuyển giao vựa thu mua.",
    tip: "Kim loại là tài nguyên tái chế có giá trị kinh tế và tiết kiệm năng lượng cao nhất."
  },
  {
    id: 24,
    class: "clothes",
    name: "Quần áo / Vải vóc cũ hỏng",
    type: "NON_RECYCLABLE",
    badge: "Rác sinh hoạt",
    decomposition: "~20 - 200 năm",
    guide: "Vải rách nát bỏ vào thùng rác sinh hoạt. Nếu quần áo còn lành lặn, hãy quyên góp từ thiện.",
    tip: "Có thể cắt làm giẻ lau nhà hoặc tái chế thành túi vải tote thủ công."
  },
  {
    id: 25,
    class: "shoes",
    name: "Giày dép cũ hỏng",
    type: "NON_RECYCLABLE",
    badge: "Rác sinh hoạt",
    decomposition: "~25 - 80 năm",
    guide: "Cấu tạo từ cao su, da nhân tạo và keo dán phức hợp, cần bỏ vào thùng rác sinh hoạt.",
    tip: "Vệ sinh sạch trước khi thải bỏ để tránh bốc mùi hôi."
  },
  {
    id: 26,
    class: "biological",
    name: "Rác hữu cơ / Thức ăn thừa",
    type: "NON_RECYCLABLE",
    badge: "Rác sinh hoạt",
    decomposition: "~1 - 4 tuần",
    guide: "Vắt ráo nước thừa trước khi cho vào túi rác hữu cơ hoặc ủ phân vi sinh bón cây.",
    tip: "Ủ phân compost từ thức ăn thừa giúp giảm 50% khối lượng rác thải sinh hoạt gia đình."
  },
  {
    id: 27,
    class: "trash",
    name: "Rác sinh hoạt hỗn hợp",
    type: "NON_RECYCLABLE",
    badge: "Rác sinh hoạt",
    decomposition: "Tùy thành phần",
    guide: "Buộc chặt miệng bao rác và bỏ vào thùng chứa rác sinh hoạt đúng giờ thu gom đô thị.",
    tip: "Phân loại trước khi vứt giúp công nhân môi trường xử lý an toàn và nhanh chóng hơn."
  },
];

/**
 * Trang Cẩm Nang Phân Loại Rác 22 Nhãn Chuẩn Mực
 */
export default function Guide() {
  const [activeTab, setActiveTab] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredItems = WASTE_CATALOG.filter((item) => {
    const matchesTab = activeTab === "ALL" ? true : item.type === activeTab;
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.class.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.guide.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.tip && item.tip.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesTab && matchesSearch;
  });

  return (
    <div className="page-wrapper container animate-fade-in">
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: "2.75rem" }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.45rem",
            padding: "0.35rem 0.95rem",
            borderRadius: "9999px",
            background: "rgba(16, 185, 129, 0.12)",
            border: "1px solid rgba(16, 185, 129, 0.3)",
            color: "var(--primary-light)",
            fontSize: "0.82rem",
            fontWeight: 600,
            marginBottom: "0.85rem",
          }}
        >
          <BookOpen size={15} />
          <span>Bách Khoa Tra Cứu Toàn Diện</span>
        </div>

        <h1 style={{ fontSize: "clamp(1.75rem, 5vw, 2.35rem)", fontWeight: 800, marginBottom: "0.5rem" }}>
          Cẩm Nang Phân Loại Rác Thông Minh
        </h1>
        <p style={{ color: "var(--text-muted)", maxWidth: "640px", margin: "0 auto", fontSize: "0.98rem" }}>
          Quy chuẩn phân loại 22 loại rác đô thị theo Luật Bảo vệ Môi trường, kèm thời gian phân hủy và mẹo dọn dẹp thực tế.
        </p>

        {/* Thanh Tìm Kiếm Động */}
        <div
          style={{
            maxWidth: "520px",
            margin: "1.75rem auto 1.25rem auto",
            position: "relative",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: "1rem",
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--text-muted)",
              display: "flex",
              alignItems: "center",
            }}
          >
            <Search size={18} />
          </div>

          <input
            type="text"
            placeholder="Tìm kiếm rác theo tên (vd: chai nhựa, lon, pin, hộp xốp...)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: "100%",
              padding: "0.85rem 2.75rem 0.85rem 2.85rem",
              borderRadius: "12px",
              border: "1px solid var(--border-color)",
              backgroundColor: "rgba(22, 30, 49, 0.8)",
              color: "#ffffff",
              fontSize: "0.95rem",
              outline: "none",
              backdropFilter: "blur(8px)",
              transition: "border-color 0.2s ease",
            }}
            onFocus={(e) => (e.target.style.borderColor = "var(--primary)")}
            onBlur={(e) => (e.target.style.borderColor = "var(--border-color)")}
          />

          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              style={{
                position: "absolute",
                right: "0.85rem",
                top: "50%",
                transform: "translateY(-50%)",
                background: "transparent",
                color: "var(--text-muted)",
                padding: "0.25rem",
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Bộ Lọc Tab Phân Loại */}
        <div
          className="guide-tabs-container"
          style={{
            display: "inline-flex",
            gap: "0.5rem",
            flexWrap: "wrap",
            justifyContent: "center",
            background: "rgba(15, 23, 42, 0.6)",
            padding: "6px",
            borderRadius: "12px",
            border: "1px solid var(--border-color)",
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab("ALL")}
            style={{
              padding: "0.5rem 1rem",
              borderRadius: "8px",
              background: activeTab === "ALL" ? "rgba(16, 185, 129, 0.2)" : "transparent",
              color: activeTab === "ALL" ? "#ffffff" : "var(--text-muted)",
              border: activeTab === "ALL" ? "1px solid rgba(16, 185, 129, 0.4)" : "1px solid transparent",
              fontSize: "0.88rem",
            }}
          >
            Tất Cả ({WASTE_CATALOG.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("RECYCLABLE")}
            style={{
              padding: "0.5rem 1rem",
              borderRadius: "8px",
              background: activeTab === "RECYCLABLE" ? "var(--recyclable-bg)" : "transparent",
              color: activeTab === "RECYCLABLE" ? "var(--recyclable)" : "var(--text-muted)",
              border: activeTab === "RECYCLABLE" ? `1px solid var(--recyclable-border)` : "1px solid transparent",
              fontSize: "0.88rem",
            }}
          >
            🟢 Tái Chế (5)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("NON_RECYCLABLE")}
            style={{
              padding: "0.5rem 1rem",
              borderRadius: "8px",
              background: activeTab === "NON_RECYCLABLE" ? "var(--non-recyclable-bg)" : "transparent",
              color: activeTab === "NON_RECYCLABLE" ? "#cbd5e1" : "var(--text-muted)",
              border: activeTab === "NON_RECYCLABLE" ? `1px solid var(--non-recyclable-border)` : "1px solid transparent",
              fontSize: "0.88rem",
            }}
          >
            ⚪ Sinh Hoạt (11)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("HAZARDOUS")}
            style={{
              padding: "0.5rem 1rem",
              borderRadius: "8px",
              background: activeTab === "HAZARDOUS" ? "var(--hazardous-bg)" : "transparent",
              color: activeTab === "HAZARDOUS" ? "var(--hazardous)" : "var(--text-muted)",
              border: activeTab === "HAZARDOUS" ? `1px solid var(--hazardous-border)` : "1px solid transparent",
              fontSize: "0.88rem",
            }}
          >
            🔴 Nguy Hại (6)
          </button>
        </div>
      </div>

      {/* Grid Danh Sách 22 Loại Rác */}
      {filteredItems.length === 0 ? (
        <div className="glass-card" style={{ textAlign: "center", padding: "3.5rem 1.5rem" }}>
          <div style={{ fontSize: "2.5rem", marginBottom: "0.75rem" }}>🔍</div>
          <h3>Không tìm thấy loại rác phù hợp</h3>
          <p style={{ color: "var(--text-muted)", margin: "0.5rem 0 1.25rem 0" }}>
            Thử tìm kiếm với từ khóa khác như "chai", "lon", "pin", hoặc xóa bộ lọc tìm kiếm.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setActiveTab("ALL");
            }}
            className="btn-secondary"
            style={{ padding: "0.5rem 1.25rem", borderRadius: "8px" }}
          >
            Đặt Lại Tìm Kiếm
          </button>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 280px), 1fr))",
            gap: "1.25rem",
          }}
        >
          {filteredItems.map((item) => (
            <GuideCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}