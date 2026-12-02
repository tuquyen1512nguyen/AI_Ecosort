import React, { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  MapPin,
  Navigation,
  Compass,
  Clock,
  Phone,
  Gift,
  Recycle,
  AlertTriangle,
  Search,
  CheckCircle2,
  Award,
  ChevronRight,
  Map as MapIcon,
  List,
  Crosshair,
  Droplet,
  LocateFixed,
} from "lucide-react";

// Tọa độ trung tâm TP. Đà Nẵng (Khu vực Cầu Rồng - Sông Hàn) làm mốc mặc định khi chưa bật GPS
const DANANG_CENTER = { lat: 16.0611, lng: 108.2274 };

// Công thức Haversine tính khoảng cách thực tế (km) giữa 2 tọa độ GPS
function calculateDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// ============================================================================
// DỮ LIỆU THỰC TẾ CÁC ĐIỂM THU GOM & TRẠM TÁI CHẾ TẠI THÀNH PHỐ ĐÀ NẴNG
// ============================================================================
export const DROP_OFF_STATIONS = [
  {
    id: "dn_station_01",
    name: "Trạm Trung Chuyển & Phân Loại Rác Hiện Đại Lê Thanh Nghị",
    type: "RECYCLABLE",
    typeName: "Trạm Trung Chuyển & Tái Chế",
    color: "#10b981",
    city: "TP. Đà Nẵng",
    district: "Hải Châu",
    address: "370 Lê Thanh Nghị, Phường Hòa Cường Nam, Quận Hải Châu, TP. Đà Nẵng",
    coords: { lat: 16.0365, lng: 108.2194 },
    openingHours: "06:00 - 20:00 (Hàng ngày)",
    hotline: "0236 3621 460",
    acceptedWaste: [
      "Nhựa tái chế (PET/HDPE)",
      "Giấy bìa carton",
      "Lon kim loại (Nhôm/Sắt)",
      "Chai lọ thủy tinh",
      "Rác sinh hoạt đã phân loại",
    ],
    reward: "+15 Eco-points",
    giftDescription:
      "Trạm ép rác kín hiện đại công suất lớn tại Đà Nẵng (URENCO), hỗ trợ tiếp nhận rác đã phân loại sạch từ hộ gia đình.",
    verified: true,
  },
  {
    id: "dn_station_02",
    name: "Điểm Thu Hồi Pin & Ắc Quy Thải Bỏ - Pinaco Đà Nẵng",
    type: "HAZARDOUS",
    typeName: "Rác Nguy Hại & Pin Cũ",
    color: "#ef4444",
    city: "TP. Đà Nẵng",
    district: "Thanh Khê",
    address: "348 Điện Biên Phủ, Phường Thanh Khê Đông, Quận Thanh Khê, TP. Đà Nẵng",
    coords: { lat: 16.0654, lng: 108.1912 },
    openingHours: "07:30 - 17:30 (Thứ 2 - Thứ 7)",
    hotline: "0236 3722 868",
    acceptedWaste: [
      "Pin tiểu AA/AAA",
      "Pin đại / Pin vuông 9V",
      "Pin cúc áo",
      "Ắc quy xe máy / xe điện cũ",
    ],
    reward: "+25 Eco-points",
    giftDescription:
      "Điểm thu hồi chính hãng của Pinaco tại Đà Nẵng, chuyển xử lý kim loại nặng (chì, thủy ngân, cadimi) đúng quy chuẩn.",
    verified: true,
  },
  {
    id: "dn_station_03",
    name: "Mô Hình 'Ngôi Nhà Của Pin' - UBND Phường Phước Ninh",
    type: "HAZARDOUS",
    typeName: "Rác Nguy Hại & Pin Cũ",
    color: "#ef4444",
    city: "TP. Đà Nẵng",
    district: "Hải Châu",
    address: "Khu vực UBND Phường Phước Ninh, đường Hoàng Văn Thụ, Quận Hải Châu, TP. Đà Nẵng",
    coords: { lat: 16.0637, lng: 108.2216 },
    openingHours: "07:30 - 17:00 (Thứ 2 - Thứ 6, thùng công cộng 24/7)",
    hotline: "0236 3822 157",
    acceptedWaste: [
      "Pin AA/AAA đã qua sử dụng",
      "Pin đồng hồ / điều khiển",
      "Pin sạc dự phòng hỏng nhỏ",
    ],
    reward: "+20 Eco-points",
    giftDescription:
      "Mô hình thùng thu gom pin cộng đồng do Đoàn Thanh niên phường Phước Ninh triển khai giúp bảo vệ nguồn nước đô thị.",
    verified: true,
  },
  {
    id: "dn_station_04",
    name: "No Waste To Go - Trạm Refill & Sống Xanh Không Rác Thải",
    type: "REFILL_STATION",
    typeName: "Trạm Refill Sinh Thái",
    color: "#06b6d4",
    city: "TP. Đà Nẵng",
    district: "Ngũ Hành Sơn",
    address: "02 Mỹ An 19, Phường Bắc Mỹ An, Quận Ngũ Hành Sơn, TP. Đà Nẵng",
    coords: { lat: 16.0466, lng: 108.2458 },
    openingHours: "09:00 - 19:00 (Thứ 2 - Thứ 7)",
    hotline: "0905 686 919",
    acceptedWaste: [
      "Mang chai lọ rỗng làm đầy nước giặt/rửa chén",
      "Hũ thủy tinh sạch tái sử dụng",
      "Túi vải & hộp đựng thực phẩm khô",
    ],
    reward: "+20 Eco-points & Ưu Đãi Xanh",
    giftDescription:
      "Cửa hàng tiêu dùng không rác thải nổi tiếng khu vực An Thượng - Bắc Mỹ An. Khuyến khích tự mang chai lọ cá nhân để refill.",
    verified: true,
  },
  {
    id: "dn_station_05",
    name: "Điểm Thu Gom Pin & E-Waste - Siêu Thị GO! (Big C Đà Nẵng)",
    type: "HAZARDOUS",
    typeName: "Rác Nguy Hại & E-Waste",
    color: "#ef4444",
    city: "TP. Đà Nẵng",
    district: "Thanh Khê",
    address: "255 - 257 Hùng Vương, Phường Vĩnh Trung, Quận Thanh Khê, TP. Đà Nẵng",
    coords: { lat: 16.0668, lng: 108.2128 },
    openingHours: "08:00 - 22:00 (Hàng ngày theo giờ siêu thị)",
    hotline: "0236 3666 000",
    acceptedWaste: [
      "Pin tiểu các loại",
      "Điện thoại cũ / sạc cáp hỏng",
      "Linh kiện điện tử kích thước nhỏ",
      "Vỏ chai nhựa PET sạch",
    ],
    reward: "+15 Eco-points",
    giftDescription:
      "Thùng thu gom đặt gần quầy dịch vụ khách hàng tầng trệt, thuận tiện kết hợp khi đi mua sắm hàng ngày.",
    verified: true,
  },
  {
    id: "dn_station_06",
    name: "Điểm Đổi Rác Lấy Cây Xanh - Công Viên Biển Đông (Clean Up Sơn Trà)",
    type: "EXCHANGE_GIFT",
    typeName: "Đổi Rác Lấy Cây Xanh",
    color: "#8b5cf6",
    city: "TP. Đà Nẵng",
    district: "Sơn Trà",
    address: "Đường Võ Nguyên Giáp, Phường Phước Mỹ, Quận Sơn Trà, TP. Đà Nẵng",
    coords: { lat: 16.0695, lng: 108.2454 },
    openingHours: "07:00 - 11:00 (Các đợt Chủ Nhật Xanh & Chiến dịch định kỳ)",
    hotline: "0236 2218 878",
    acceptedWaste: [
      "Chai nhựa PET đã làm sạch",
      "Lon nhôm / vỏ hộp giấy",
      "Pin cũ đóng túi kín",
      "Giấy báo / sách vở cũ",
    ],
    reward: "+25 Eco-points & Chậu Sen Đá",
    giftDescription:
      "Khu vực tổ chức các chiến dịch đổi rác tái chế lấy cây xanh và làm sạch biển của BQL Bán đảo Sơn Trà & CLB Môi trường Đà Nẵng.",
    verified: true,
  },
  {
    id: "dn_station_07",
    name: "The Books Coffee - Góc Gom Pin Cộng Đồng Hải Châu",
    type: "HAZARDOUS",
    typeName: "Rác Nguy Hại & Pin Cũ",
    color: "#ef4444",
    city: "TP. Đà Nẵng",
    district: "Hải Châu",
    address: "12 Cao Thắng, Phường Thanh Bình, Quận Hải Châu, TP. Đà Nẵng",
    coords: { lat: 16.0774, lng: 108.2141 },
    openingHours: "07:30 - 21:30 (Hàng ngày)",
    hotline: "0905 321 456",
    acceptedWaste: [
      "Pin AA/AAA đã dùng hết",
      "Pin máy tính bỏ túi / remote",
      "Sách báo cũ quyên góp",
    ],
    reward: "+15 Eco-points",
    giftDescription:
      "Không gian cà phê sách thân thiện môi trường tại trung tâm Hải Châu có đặt hũ gom pin cũ định kỳ chuyển đi xử lý an toàn.",
    verified: true,
  },
  {
    id: "dn_station_08",
    name: "Trụ Sở Công Ty CP Môi Trường Đô Thị Đà Nẵng (URENCO)",
    type: "RECYCLABLE",
    typeName: "Rác Tái Chế & Tư Vấn Xử Lý",
    color: "#10b981",
    city: "TP. Đà Nẵng",
    district: "Hải Châu",
    address: "471 Núi Thành, Phường Hòa Cường Nam, Quận Hải Châu, TP. Đà Nẵng",
    coords: { lat: 16.0342, lng: 108.2212 },
    openingHours: "07:30 - 17:00 (Thứ 2 - Thứ 6)",
    hotline: "0236 3621 460",
    acceptedWaste: [
      "Giấy carton số lượng lớn",
      "Nhựa / Kim loại tái chế",
      "Đăng ký thu gom rác cồng kềnh",
      "Tư vấn xử lý chất thải nguy hại",
    ],
    reward: "+20 Eco-points",
    giftDescription:
      "Đơn vị chủ lực quản lý vệ sinh môi trường và thu gom phân loại rác tại nguồn trên toàn địa bàn TP. Đà Nẵng.",
    verified: true,
  },
  {
    id: "dn_station_09",
    name: "Trạm Thu Gom Rác Công Nghiệp & Tái Chế URENCO 15 - Hòa Khánh",
    type: "RECYCLABLE",
    typeName: "Trạm Rác Tái Chế & Công Nghiệp",
    color: "#10b981",
    city: "TP. Đà Nẵng",
    district: "Liên Chiểu",
    address: "Đường số 4, Khu Công Nghiệp Hòa Khánh, Quận Liên Chiểu, TP. Đà Nẵng",
    coords: { lat: 16.0764, lng: 108.1518 },
    openingHours: "07:30 - 17:00 (Thứ 2 - Thứ 7)",
    hotline: "0236 3736 115",
    acceptedWaste: [
      "Nhựa công nghiệp / HDPE / PET",
      "Kim loại phế liệu (Sắt/Nhôm/Đồng)",
      "Thùng carton & giấy văn phòng",
      "Chất thải nguy hại đóng gói chuẩn",
    ],
    reward: "+20 Eco-points",
    giftDescription:
      "Chi nhánh Miền Trung - URENCO 15 phục vụ thu gom, tái chế và xử lý môi trường khu vực Tây Bắc Đà Nẵng (Liên Chiểu).",
    verified: true,
  },
  {
    id: "dn_station_10",
    name: "Điểm Thu Gom Rác Tái Chế & Hộp Giấy - MM Mega Market Đà Nẵng",
    type: "EXCHANGE_GIFT",
    typeName: "Thu Gom Tái Chế & Đổi Quà",
    color: "#8b5cf6",
    city: "TP. Đà Nẵng",
    district: "Cẩm Lệ",
    address: "05 Cách Mạng Tháng Tám, Phường Khuê Trung, Quận Cẩm Lệ, TP. Đà Nẵng",
    coords: { lat: 16.0265, lng: 108.2116 },
    openingHours: "07:00 - 21:30 (Hàng ngày)",
    hotline: "0236 3644 933",
    acceptedWaste: [
      "Vỏ hộp sữa giấy đã làm sạch",
      "Chai nhựa PET & nắp nhựa",
      "Pin cũ sinh hoạt",
      "Thùng carton gấp gọn",
    ],
    reward: "+15 Eco-points & Quà Siêu Thị",
    giftDescription:
      "Điểm thu gom xanh phía Nam thành phố (Quận Cẩm Lệ), khuyến khích khách hàng sử dụng thùng carton thay túi nilon.",
    verified: true,
  },
];

const DANANG_DISTRICTS = [
  "ALL",
  "Hải Châu",
  "Thanh Khê",
  "Sơn Trà",
  "Ngũ Hành Sơn",
  "Liên Chiểu",
  "Cẩm Lệ",
];

export default function EcoMap({ user }) {
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get("type") || "ALL";

  // Bộ lọc danh mục, quận & tìm kiếm
  const [selectedType, setSelectedType] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("ALL");
  const [viewMode, setViewMode] = useState("map"); // "map" | "list"

  // Vị trí GPS thực tế của người dùng (mặc định trung tâm Đà Nẵng)
  const [userCoords, setUserCoords] = useState(DANANG_CENTER);
  const [usingRealGps, setUsingRealGps] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);

  // Trạm đang được chọn để xem chi tiết & ghim trên Google Maps
  const [activeStationId, setActiveStationId] = useState(DROP_OFF_STATIONS[0].id);

  // Modal Check-in nhận thưởng
  const [checkInModalOpen, setCheckInModalOpen] = useState(false);
  const [checkInSuccess, setCheckInSuccess] = useState(false);
  const [selectedWasteType, setSelectedWasteType] = useState("pin");

  // Đổi danh mục khi có URL query params
  useEffect(() => {
    const qType = searchParams.get("type");
    if (qType) {
      setSelectedType(qType);
    }
  }, [searchParams]);

  // Tính khoảng cách thực tế (km) cho từng trạm dựa trên tọa độ GPS
  const stationsWithDistance = useMemo(() => {
    return DROP_OFF_STATIONS.map((s) => {
      const km = calculateDistanceKm(
        userCoords.lat,
        userCoords.lng,
        s.coords.lat,
        s.coords.lng
      );
      return {
        ...s,
        distanceKm: km,
        distance: `${km.toFixed(1)} km`,
      };
    }).sort((a, b) => a.distanceKm - b.distanceKm);
  }, [userCoords]);

  // Lọc danh sách trạm thu gom tại TP. Đà Nẵng
  const filteredStations = useMemo(() => {
    return stationsWithDistance.filter((s) => {
      if (selectedType !== "ALL" && s.type !== selectedType) return false;
      if (selectedDistrict !== "ALL" && s.district !== selectedDistrict) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = s.name.toLowerCase().includes(q);
        const matchAddr = s.address.toLowerCase().includes(q);
        const matchDistrict = s.district.toLowerCase().includes(q);
        const matchWaste = s.acceptedWaste.some((w) => w.toLowerCase().includes(q));
        return matchName || matchAddr || matchDistrict || matchWaste;
      }
      return true;
    });
  }, [stationsWithDistance, selectedType, selectedDistrict, searchQuery]);

  // Tự động chọn trạm đầu tiên nếu trạm hiện tại không nằm trong kết quả lọc
  const activeStation = useMemo(() => {
    const found = filteredStations.find((s) => s.id === activeStationId);
    return found || filteredStations[0] || null;
  }, [filteredStations, activeStationId]);

  // Định vị GPS thực tế từ trình duyệt
  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      alert("Trình duyệt của bạn không hỗ trợ định vị GPS.");
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setUsingRealGps(true);
        setGpsLoading(false);
      },
      () => {
        setUserCoords(DANANG_CENTER);
        setUsingRealGps(false);
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  // Xử lý xác nhận Check-in giao nộp rác
  const handleConfirmCheckIn = () => {
    const currentPoints = parseInt(localStorage.getItem("ecosort_bonus_points") || "0", 10);
    localStorage.setItem("ecosort_bonus_points", String(currentPoints + 15));
    setCheckInSuccess(true);
    setTimeout(() => {
      setCheckInSuccess(false);
      setCheckInModalOpen(false);
    }, 2800);
  };

  // URL Google Maps Embed thực tế tại TP. Đà Nẵng theo tọa độ trạm đang chọn
  const googleMapsEmbedUrl = activeStation
    ? `https://maps.google.com/maps?q=${activeStation.coords.lat},${activeStation.coords.lng}&hl=vi&z=15&output=embed`
    : `https://maps.google.com/maps?q=${DANANG_CENTER.lat},${DANANG_CENTER.lng}&hl=vi&z=13&output=embed`;

  return (
    <div className="page-wrapper container animate-fade-in" style={{ paddingBottom: "5rem" }}>
      {/* Top Banner Header */}
      <div
        className="glass-card"
        style={{
          padding: "2rem 2.25rem",
          marginBottom: "1.75rem",
          borderRadius: "var(--radius-xl)",
          position: "relative",
          overflow: "hidden",
          border: "1px solid rgba(16, 185, 129, 0.25)",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: "-40px",
            right: "-40px",
            width: "240px",
            height: "240px",
            background: "radial-gradient(circle, rgba(16, 185, 129, 0.15) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "1.25rem",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem", flexWrap: "wrap" }}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  padding: "0.25rem 0.75rem",
                  borderRadius: "9999px",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  background: "rgba(16, 185, 129, 0.15)",
                  color: "var(--primary-light)",
                  border: "1px solid rgba(16, 185, 129, 0.3)",
                }}
              >
                <MapPin size={13} /> Bản Đồ Thực Tế TP. Đà Nẵng
              </span>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  padding: "0.25rem 0.75rem",
                  borderRadius: "9999px",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  background: "rgba(59, 130, 246, 0.15)",
                  color: "#60a5fa",
                }}
              >
                <Compass size={13} /> {DROP_OFF_STATIONS.length} Điểm / 6 Quận Nội Thành
              </span>
            </div>

            <h1
              style={{
                fontSize: "clamp(1.6rem, 3.8vw, 2.2rem)",
                fontWeight: 800,
                color: "#ffffff",
                marginBottom: "0.4rem",
              }}
            >
              Bản Đồ Trạm Thu Gom & Tái Chế Đà Nẵng
            </h1>
            <p style={{ color: "var(--text-muted)", fontSize: "0.92rem", maxWidth: "700px", lineHeight: 1.6 }}>
              Tra cứu vị trí thực tế các điểm nộp pin cũ, rác điện tử nguy hại, trạm trung chuyển URENCO, cửa hàng Refill và điểm đổi rác lấy cây xanh trên địa bàn Thành phố Đà Nẵng.
            </p>
          </div>

          {/* Nút chuyển đổi View Mode & Định vị GPS */}
          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              onClick={handleLocateMe}
              disabled={gpsLoading}
              style={{
                padding: "0.6rem 0.95rem",
                borderRadius: "10px",
                fontSize: "0.83rem",
                fontWeight: 600,
                background: usingRealGps ? "rgba(16, 185, 129, 0.2)" : "rgba(30, 41, 59, 0.8)",
                color: usingRealGps ? "#34d399" : "#e2e8f0",
                border: usingRealGps
                  ? "1px solid rgba(16, 185, 129, 0.45)"
                  : "1px solid var(--border-color)",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.4rem",
              }}
              title="Lấy tọa độ GPS hiện tại để tính khoảng cách chính xác đến các trạm tại Đà Nẵng"
            >
              <LocateFixed size={15} />
              {gpsLoading
                ? "Đang định vị..."
                : usingRealGps
                ? "Đã bật GPS thực tế"
                : "Định vị gần tôi"}
            </button>

            <div
              style={{
                display: "inline-flex",
                background: "rgba(15, 23, 42, 0.8)",
                padding: "0.35rem",
                borderRadius: "12px",
                border: "1px solid var(--border-color)",
              }}
            >
              <button
                type="button"
                onClick={() => setViewMode("map")}
                style={{
                  padding: "0.5rem 0.95rem",
                  borderRadius: "8px",
                  fontSize: "0.84rem",
                  fontWeight: 600,
                  background: viewMode === "map" ? "rgba(16, 185, 129, 0.25)" : "transparent",
                  color: viewMode === "map" ? "#34d399" : "var(--text-muted)",
                  border: viewMode === "map" ? "1px solid rgba(16, 185, 129, 0.4)" : "1px solid transparent",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.4rem",
                }}
              >
                <MapIcon size={15} /> Bản Đồ
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                style={{
                  padding: "0.5rem 0.95rem",
                  borderRadius: "8px",
                  fontSize: "0.84rem",
                  fontWeight: 600,
                  background: viewMode === "list" ? "rgba(59, 130, 246, 0.25)" : "transparent",
                  color: viewMode === "list" ? "#60a5fa" : "var(--text-muted)",
                  border: viewMode === "list" ? "1px solid rgba(59, 130, 246, 0.4)" : "1px solid transparent",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.4rem",
                }}
              >
                <List size={15} /> Danh Sách ({filteredStations.length})
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Toolbar Tìm Kiếm & Bộ Lọc Theo Quận Đà Nẵng */}
      <div
        className="glass-card"
        style={{
          padding: "1.25rem",
          marginBottom: "1.75rem",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem",
        }}
      >
        {/* Ô Tìm Kiếm */}
        <div style={{ position: "relative", flex: "1 1 260px" }}>
          <Search
            size={18}
            style={{
              position: "absolute",
              left: "14px",
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--text-muted)",
            }}
          />
          <input
            type="text"
            placeholder="Tìm theo đường, phường, quận Đà Nẵng hoặc loại rác (pin, nhựa, carton)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: "100%",
              padding: "0.65rem 1rem 0.65rem 2.6rem",
              background: "rgba(15, 23, 42, 0.6)",
              border: "1px solid var(--border-color)",
              borderRadius: "10px",
              color: "#ffffff",
              fontSize: "0.88rem",
            }}
          />
        </div>

        {/* Bộ chọn Quận tại TP. Đà Nẵng */}
        <select
          value={selectedDistrict}
          onChange={(e) => setSelectedDistrict(e.target.value)}
          style={{
            padding: "0.65rem 1rem",
            borderRadius: "10px",
            background: "rgba(15, 23, 42, 0.85)",
            border: "1px solid var(--border-color)",
            color: "#ffffff",
            fontSize: "0.85rem",
            cursor: "pointer",
          }}
        >
          {DANANG_DISTRICTS.map((dist) => (
            <option key={dist} value={dist}>
              {dist === "ALL" ? "Toàn TP. Đà Nẵng (6 Quận)" : `Quận ${dist}`}
            </option>
          ))}
        </select>

        {/* Các tab phân loại rác */}
        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
          {[
            { id: "ALL", label: "Tất Cả Trạm" },
            { id: "HAZARDOUS", label: "Pin & Rác Nguy Hại", color: "#ef4444" },
            { id: "RECYCLABLE", label: "URENCO & Tái Chế", color: "#10b981" },
            { id: "EXCHANGE_GIFT", label: "Đổi Rác Lấy Cây", color: "#8b5cf6" },
            { id: "REFILL_STATION", label: "Trạm Refill Xanh", color: "#06b6d4" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedType(tab.id)}
              style={{
                padding: "0.5rem 0.85rem",
                borderRadius: "8px",
                fontSize: "0.8rem",
                fontWeight: 600,
                background:
                  selectedType === tab.id
                    ? "rgba(16, 185, 129, 0.2)"
                    : "rgba(30, 41, 59, 0.5)",
                color: selectedType === tab.id ? "var(--primary-light)" : "var(--text-muted)",
                border:
                  selectedType === tab.id
                    ? "1px solid rgba(16, 185, 129, 0.4)"
                    : "1px solid transparent",
                cursor: "pointer",
                transition: "all 0.2s",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Container: Map View hoặc List View */}
      {viewMode === "map" ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
            gap: "1.5rem",
            alignItems: "stretch",
          }}
        >
          {/* Cột Trái: Bản Đồ Google Maps Thực Tế TP. Đà Nẵng + Thanh Chọn Trạm Nhanh */}
          <div
            className="glass-card"
            style={{
              padding: "0",
              overflow: "hidden",
              borderRadius: "16px",
              background: "#080e1a",
              border: "1px solid rgba(255, 255, 255, 0.12)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Header bản đồ */}
            <div
              style={{
                padding: "0.75rem 1.1rem",
                background: "rgba(15, 23, 42, 0.95)",
                borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.5rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.82rem", color: "#f8fafc", fontWeight: 700 }}>
                <Compass size={15} style={{ color: "var(--primary)" }} />
                <span>
                  Bản Đồ Số TP. Đà Nẵng • {selectedDistrict === "ALL" ? "6 Quận" : `Quận ${selectedDistrict}`}
                </span>
              </div>
              <span style={{ fontSize: "0.74rem", color: "#94a3b8", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                <Crosshair size={13} style={{ color: "#3b82f6" }} />
                {usingRealGps ? "Khoảng cách từ GPS của bạn" : "Mốc tính: Trung tâm Cầu Rồng"}
              </span>
            </div>

            {/* Iframe Google Maps thực tế tại Đà Nẵng */}
            <div style={{ position: "relative", width: "100%", height: "380px", background: "#0f172a" }}>
              <iframe
                title={activeStation ? activeStation.name : "Bản đồ TP. Đà Nẵng"}
                src={googleMapsEmbedUrl}
                width="100%"
                height="100%"
                style={{ border: 0, display: "block" }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>

            {/* Danh sách chọn nhanh các điểm trạm tại Đà Nẵng ngay dưới bản đồ */}
            <div
              style={{
                padding: "0.9rem 1rem",
                background: "rgba(15, 23, 42, 0.92)",
                borderTop: "1px solid rgba(255, 255, 255, 0.08)",
                display: "flex",
                flexDirection: "column",
                gap: "0.6rem",
              }}
            >
              <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Chọn nhanh trạm tại Đà Nẵng ({filteredStations.length} điểm gần nhất):
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.45rem",
                  maxHeight: "195px",
                  overflowY: "auto",
                  paddingRight: "0.25rem",
                }}
              >
                {filteredStations.map((station) => {
                  const isActive = activeStation?.id === station.id;
                  return (
                    <button
                      key={station.id}
                      type="button"
                      onClick={() => setActiveStationId(station.id)}
                      style={{
                        width: "100%",
                        textAlign: "left",
                        padding: "0.6rem 0.8rem",
                        borderRadius: "10px",
                        background: isActive ? "rgba(16, 185, 129, 0.16)" : "rgba(30, 41, 59, 0.55)",
                        border: isActive
                          ? `1px solid ${station.color}`
                          : "1px solid rgba(255, 255, 255, 0.06)",
                        color: "#ffffff",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "0.65rem",
                        transition: "all 0.2s ease",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", minWidth: 0 }}>
                        <span
                          style={{
                            width: "28px",
                            height: "28px",
                            borderRadius: "8px",
                            background: `${station.color}25`,
                            color: station.color,
                            border: `1px solid ${station.color}50`,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          {station.type === "HAZARDOUS" ? (
                            <AlertTriangle size={14} />
                          ) : station.type === "EXCHANGE_GIFT" ? (
                            <Gift size={14} />
                          ) : station.type === "REFILL_STATION" ? (
                            <Droplet size={14} />
                          ) : (
                            <Recycle size={14} />
                          )}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: "0.83rem",
                              fontWeight: 700,
                              color: isActive ? "#ffffff" : "#e2e8f0",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {station.name}
                          </div>
                          <div style={{ fontSize: "0.72rem", color: "#94a3b8" }}>
                            Quận {station.district} • {station.typeName}
                          </div>
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          color: "var(--primary-light)",
                          whiteSpace: "nowrap",
                          flexShrink: 0,
                        }}
                      >
                        {station.distance}
                      </span>
                    </button>
                  );
                })}
                {filteredStations.length === 0 && (
                  <div style={{ fontSize: "0.82rem", color: "var(--text-muted)", padding: "0.75rem 0", textAlign: "center" }}>
                    Không tìm thấy trạm phù hợp với bộ lọc hiện tại.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Cột Phải: Thẻ Chi Tiết Điểm Thu Gom Đang Chọn */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {activeStation ? (
              <div
                className="glass-card"
                style={{
                  padding: "1.75rem",
                  borderRadius: "16px",
                  borderLeft: `5px solid ${activeStation.color}`,
                  display: "flex",
                  flexDirection: "column",
                  gap: "1.25rem",
                  height: "100%",
                }}
              >
                {/* Header Trạm */}
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem", marginBottom: "0.45rem" }}>
                    <span
                      style={{
                        padding: "0.22rem 0.65rem",
                        borderRadius: "9999px",
                        fontSize: "0.74rem",
                        fontWeight: 700,
                        background: `${activeStation.color}20`,
                        color: activeStation.color,
                        border: `1px solid ${activeStation.color}40`,
                      }}
                    >
                      {activeStation.typeName}
                    </span>
                    <span style={{ fontSize: "0.82rem", color: "var(--primary-light)", fontWeight: 700, whiteSpace: "nowrap" }}>
                      Cách {usingRealGps ? "bạn" : "Cầu Rồng"}: {activeStation.distance}
                    </span>
                  </div>

                  <h3 style={{ fontSize: "1.25rem", fontWeight: 800, color: "#ffffff", marginBottom: "0.45rem" }}>
                    {activeStation.name}
                  </h3>

                  <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", display: "flex", alignItems: "flex-start", gap: "0.4rem", lineHeight: 1.5 }}>
                    <MapPin size={15} style={{ color: "var(--primary)", flexShrink: 0, marginTop: "2px" }} />
                    <span>{activeStation.address}</span>
                  </div>
                </div>

                {/* Giờ mở cửa, Liên hệ & Tọa độ */}
                <div
                  style={{
                    padding: "0.85rem 1rem",
                    borderRadius: "10px",
                    background: "rgba(15, 23, 42, 0.6)",
                    border: "1px solid var(--border-color)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.5rem",
                    fontSize: "0.82rem",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#f8fafc" }}>
                    <Clock size={15} style={{ color: "#f59e0b", flexShrink: 0 }} />
                    <span>Giờ mở cửa: <strong>{activeStation.openingHours}</strong></span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#f8fafc" }}>
                    <Phone size={15} style={{ color: "#3b82f6", flexShrink: 0 }} />
                    <span>Hotline liên hệ: <strong>{activeStation.hotline}</strong></span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#94a3b8", fontSize: "0.78rem" }}>
                    <Crosshair size={14} style={{ color: "#10b981", flexShrink: 0 }} />
                    <span>
                      Tọa độ GPS: {activeStation.coords.lat.toFixed(4)}° N, {activeStation.coords.lng.toFixed(4)}° E (Quận {activeStation.district})
                    </span>
                  </div>
                </div>

                {/* Danh mục rác tiếp nhận */}
                <div>
                  <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--text-muted)", marginBottom: "0.5rem" }}>
                    CÁC LOẠI RÁC TIẾP NHẬN TẠI ĐÂY:
                  </div>
                  <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                    {activeStation.acceptedWaste.map((item, idx) => (
                      <span
                        key={idx}
                        style={{
                          padding: "0.25rem 0.6rem",
                          borderRadius: "6px",
                          fontSize: "0.76rem",
                          fontWeight: 600,
                          background: "rgba(255, 255, 255, 0.06)",
                          color: "#ffffff",
                          border: "1px solid rgba(255, 255, 255, 0.1)",
                        }}
                      >
                        ✓ {item}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Điểm thưởng & Thông tin thực tế */}
                <div
                  style={{
                    padding: "1rem",
                    borderRadius: "10px",
                    background: "linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(6, 182, 212, 0.15) 100%)",
                    border: "1px solid rgba(16, 185, 129, 0.3)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.3rem" }}>
                    <Award size={18} style={{ color: "var(--primary-light)" }} />
                    <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#ffffff" }}>
                      Quyền Lợi & Thông Tin Trạm: {activeStation.reward}
                    </span>
                  </div>
                  <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", margin: 0, lineHeight: 1.5 }}>
                    {activeStation.giftDescription}
                  </p>
                </div>

                {/* Hàng nút hành động: Check-in & Chỉ Đường Google Maps chuẩn tọa độ */}
                <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "auto" }}>
                  <button
                    type="button"
                    onClick={() => setCheckInModalOpen(true)}
                    className="btn btn-primary"
                    style={{
                      flex: 1,
                      padding: "0.75rem 1rem",
                      fontSize: "0.88rem",
                      fontWeight: 700,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "0.4rem",
                      boxShadow: "0 4px 15px var(--primary-glow)",
                    }}
                  >
                    <CheckCircle2 size={17} /> Giao Nộp Rác (+15 pts)
                  </button>

                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${activeStation.coords.lat},${activeStation.coords.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn"
                    style={{
                      padding: "0.75rem 1rem",
                      fontSize: "0.85rem",
                      fontWeight: 600,
                      background: "rgba(30, 41, 59, 0.8)",
                      color: "#ffffff",
                      border: "1px solid var(--border-color)",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.4rem",
                    }}
                  >
                    <Navigation size={16} /> Chỉ Đường Maps
                  </a>
                </div>
              </div>
            ) : (
              <div className="glass-card" style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)" }}>
                Không có điểm thu gom nào khớp với bộ lọc. Hãy thử chọn "Toàn TP. Đà Nẵng (6 Quận)".
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Chế độ Danh Sách (List View) */
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
            gap: "1.25rem",
          }}
        >
          {filteredStations.map((station) => (
            <div
              key={station.id}
              className="glass-card card-interactive"
              style={{
                padding: "1.5rem",
                borderRadius: "14px",
                borderLeft: `4px solid ${station.color}`,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "1rem",
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.5rem" }}>
                  <span
                    style={{
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      padding: "0.15rem 0.55rem",
                      borderRadius: "9999px",
                      background: `${station.color}20`,
                      color: station.color,
                      border: `1px solid ${station.color}40`,
                    }}
                  >
                    {station.typeName}
                  </span>
                  <span style={{ fontSize: "0.78rem", color: "var(--primary-light)", fontWeight: 700 }}>
                    {station.distance} • Q. {station.district}
                  </span>
                </div>

                <h4 style={{ fontSize: "1.05rem", fontWeight: 700, color: "#ffffff", marginBottom: "0.4rem" }}>
                  {station.name}
                </h4>

                <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", display: "flex", alignItems: "flex-start", gap: "0.3rem", marginBottom: "0.6rem" }}>
                  <MapPin size={14} style={{ color: "var(--primary)", flexShrink: 0, marginTop: "2px" }} />
                  <span>{station.address}</span>
                </div>

                <div style={{ fontSize: "0.76rem", color: "var(--text-dim)", lineHeight: 1.4 }}>
                  ⏰ {station.openingHours}
                </div>
              </div>

              <div style={{ paddingTop: "0.75rem", borderTop: "1px solid rgba(255, 255, 255, 0.08)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#10b981" }}>
                  {station.reward}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    setActiveStationId(station.id);
                    setViewMode("map");
                  }}
                  style={{
                    padding: "0.35rem 0.75rem",
                    borderRadius: "6px",
                    fontSize: "0.78rem",
                    fontWeight: 600,
                    background: "rgba(16, 185, 129, 0.15)",
                    color: "var(--primary-light)",
                    border: "1px solid rgba(16, 185, 129, 0.3)",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.25rem",
                  }}
                >
                  <span>Xem Trên Bản Đồ</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL CHECK-IN GIAO NỘP RÁC NHẬN ECO-POINTS */}
      {/* ==================================================================== */}
      {checkInModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            backgroundColor: "rgba(3, 7, 18, 0.85)",
            backdropFilter: "blur(10px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
            animation: "fadeIn 0.2s ease-out",
          }}
          onClick={() => !checkInSuccess && setCheckInModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-card"
            style={{
              width: "100%",
              maxWidth: "500px",
              padding: "2rem",
              borderRadius: "20px",
              border: "1px solid rgba(16, 185, 129, 0.35)",
              boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.8), 0 0 35px rgba(16, 185, 129, 0.25)",
              textAlign: "center",
            }}
          >
            {checkInSuccess ? (
              <div style={{ padding: "1rem 0" }}>
                <div
                  style={{
                    width: "68px",
                    height: "68px",
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, #10b981, #059669)",
                    color: "#ffffff",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 0 30px var(--primary-glow)",
                    marginBottom: "1rem",
                    animation: "scaleIn 0.3s ease-out",
                  }}
                >
                  <CheckCircle2 size={38} />
                </div>
                <h3 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#ffffff", marginBottom: "0.5rem" }}>
                  Check-in Giao Nộp Thành Công!
                </h3>
                <p style={{ fontSize: "0.92rem", color: "var(--primary-light)", fontWeight: 700, marginBottom: "0.5rem" }}>
                  +15 Eco-points đã được cộng vào tài khoản của bạn! 🎉
                </p>
                <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", maxWidth: "380px", margin: "0 auto" }}>
                  Cảm ơn bạn đã chung tay xây dựng Thành phố Đà Nẵng xanh - sạch - đẹp.
                </p>
              </div>
            ) : (
              <div>
                <div
                  style={{
                    width: "56px",
                    height: "56px",
                    borderRadius: "16px",
                    background: "rgba(16, 185, 129, 0.15)",
                    color: "var(--primary)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "1rem",
                  }}
                >
                  <Award size={28} />
                </div>

                <h3 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#ffffff", marginBottom: "0.4rem" }}>
                  Xác Nhận Giao Nộp Rác
                </h3>
                <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1.25rem" }}>
                  Tại: <strong>{activeStation?.name}</strong>
                </p>

                <div style={{ textAlign: "left", marginBottom: "1.25rem" }}>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, color: "#ffffff", marginBottom: "0.5rem" }}>
                    CHỌN LOẠI RÁC BẠN ĐÃ MANG ĐẾN:
                  </label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                    {[
                      { id: "pin", label: "Pin & Rác điện tử" },
                      { id: "plastic", label: "Chai / Hộp nhựa" },
                      { id: "can", label: "Lon kim loại" },
                      { id: "paper", label: "Giấy / Thùng carton" },
                    ].map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setSelectedWasteType(w.id)}
                        style={{
                          padding: "0.6rem",
                          borderRadius: "8px",
                          fontSize: "0.8rem",
                          fontWeight: 600,
                          background: selectedWasteType === w.id ? "rgba(16, 185, 129, 0.25)" : "rgba(15, 23, 42, 0.6)",
                          color: selectedWasteType === w.id ? "#34d399" : "var(--text-main)",
                          border: selectedWasteType === w.id ? "1px solid rgba(16, 185, 129, 0.45)" : "1px solid var(--border-color)",
                          cursor: "pointer",
                        }}
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: "flex", gap: "0.65rem" }}>
                  <button
                    type="button"
                    onClick={handleConfirmCheckIn}
                    className="btn btn-primary"
                    style={{
                      flex: 1,
                      padding: "0.75rem",
                      fontSize: "0.9rem",
                      fontWeight: 700,
                      boxShadow: "0 4px 15px var(--primary-glow)",
                    }}
                  >
                    Xác Nhận (+15 pts)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckInModalOpen(false)}
                    style={{
                      padding: "0.75rem 1.25rem",
                      borderRadius: "8px",
                      background: "rgba(30, 41, 59, 0.6)",
                      color: "var(--text-muted)",
                      border: "1px solid var(--border-color)",
                      fontSize: "0.85rem",
                      cursor: "pointer",
                    }}
                  >
                    Đóng
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
