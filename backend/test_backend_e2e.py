"""
EcoSort AI - Backend End-to-End & Integration Test Suite
Kiểm thử toàn diện mô hình YOLOv8, các endpoint FastAPI, cấu hình dữ liệu và kết nối
"""

import sys
import os
import io
from PIL import Image
import numpy as np

# Đảm bảo đường dẫn backend nằm trong sys.path
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

# Thiết lập thư mục Ultralytics tạm để tránh lỗi ghi phân quyền
os.environ["YOLO_CONFIG_DIR"] = os.path.join(BASE_DIR, ".ultralytics")
os.environ["YOLO_OFFLINE"] = "True"
os.environ["YOLO_VERBOSE"] = "False"

from fastapi.testclient import TestClient
from main import app
from services.ai_service import get_model, classify_waste_type
import settings

client = TestClient(app)

def create_synthetic_image_bytes(width=256, height=256, color=(100, 180, 100)):
    """Tạo tệp ảnh JPEG hợp lệ trong bộ nhớ RAM phục vụ kiểm thử"""
    img = Image.new("RGB", (width, height), color=color)
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    buf.seek(0)
    return buf.getvalue()

def test_01_health_check_endpoint():
    """Kiểm tra endpoint /api/health đảm bảo máy chủ và mô hình đã tải"""
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "EcoSort AI Backend"
    assert data["model_loaded"] is True
    assert data["classes_count"] == 10
    print("\n[TEST 1 PASSED] /api/health phản hồi chính xác, mô hình đã nạp 10 lớp.")

def test_02_model_10_classes():
    """Kiểm tra mô hình YOLOv8 nạp đủ 10 lớp dataset chuẩn"""
    model = get_model()
    assert model is not None, "Không tìm thấy mô hình YOLOv8"
    assert len(model.names) == 10
    
    expected_classes = {
        "battery", "biological", "cardboard", "clothes", 
        "glass", "metal", "paper", "plastic", "shoes", "trash"
    }
    loaded_classes = set(model.names.values())
    assert expected_classes == loaded_classes, f"Các lớp không khớp: {loaded_classes}"
    print(f"\n[TEST 2 PASSED] Mô hình chứa chính xác 10 lớp: {sorted(list(loaded_classes))}")

def test_03_classify_waste_type_mapping():
    """Kiểm tra ánh xạ 10 lớp rác vào 3 nhóm môi trường quy chuẩn Việt Nam"""
    # Nhóm Tái Chế
    for cls in ["cardboard", "glass", "metal", "paper", "plastic"]:
        w_type, color, _ = classify_waste_type(cls)
        assert w_type == "RECYCLABLE"
        assert color == "#22c55e"

    # Nhóm Nguy Hại
    w_type, color, _ = classify_waste_type("battery")
    assert w_type == "HAZARDOUS"
    assert color == "#ef4444"

    # Nhóm Sinh Hoạt / Khó Tái Chế
    for cls in ["biological", "clothes", "shoes", "trash"]:
        w_type, color, _ = classify_waste_type(cls)
        assert w_type == "NON_RECYCLABLE"
        assert color == "#64748b"

    print("\n[TEST 3 PASSED] Toàn bộ 10 lớp được phân bổ chuẩn xác vào 3 nhóm môi trường.")

def test_04_predict_valid_image():
    """Kiểm thử gửi ảnh multipart/form-data lên /api/predict nhận kết quả phân loại"""
    img_bytes = create_synthetic_image_bytes(256, 256)
    files = {"file": ("test_sample.jpg", img_bytes, "image/jpeg")}
    
    response = client.post("/api/predict", files=files)
    assert response.status_code == 200
    data = response.json()

    # Kiểm tra cấu trúc trường dữ liệu trả về theo đúng chuẩn Frontend mong đợi
    assert "class" in data
    assert "type" in data
    assert "confidence" in data
    assert "color" in data
    assert "guide" in data
    assert "vietnamese_name" in data
    assert "total_detected" in data
    assert "detections" in data

    assert data["type"] in ["RECYCLABLE", "NON_RECYCLABLE", "HAZARDOUS", "UNKNOWN"]
    assert isinstance(data["confidence"], (int, float))
    assert 0 <= data["confidence"] <= 100
    print(f"\n[TEST 4 PASSED] /api/predict suy luận thành công: {data['vietnamese_name']} ({data['class']}) - Độ tin cậy: {data['confidence']}%")

def test_05_predict_invalid_file_extension():
    """Kiểm thử từ chối tệp không phải định dạng ảnh hợp lệ"""
    fake_txt = io.BytesIO(b"Day khong phai la anh")
    files = {"file": ("document.txt", fake_txt, "text/plain")}
    
    response = client.post("/api/predict", files=files)
    assert response.status_code == 400
    print("\n[TEST 5 PASSED] Backend chặn đúng tệp không hợp lệ với mã lỗi 400.")

def test_06_removed_demo_and_legacy_routes():
    """Xác nhận các route demo không xác thực (/api/me, /api/profile) và route lịch sử cũ đã được gỡ."""
    res_me = client.get("/api/me")
    assert res_me.status_code == 404

    res_profile = client.put("/api/profile", json={"uid": "demo", "email": "demo@example.com"})
    assert res_profile.status_code == 404

    res_hist = client.get("/api/history?user_id=demo-user-123")
    assert res_hist.status_code == 404
    print("\n[TEST 6 PASSED] Các route demo (/api/me, /api/profile) và /api/history đã được gỡ.")

def test_07_predict_confidence_threshold_filtering():
    """Kiểm thử ngưỡng tin cậy conf_threshold: ảnh trơn với ngưỡng 0.95 phải trả về UNKNOWN thay vì đoán bừa."""
    img_bytes = create_synthetic_image_bytes(256, 256, color=(128, 128, 128))
    files = {"file": ("blank_sample.jpg", img_bytes, "image/jpeg")}

    response = client.post("/api/predict?confidence=0.95", files=files)
    assert response.status_code == 200
    data = response.json()
    assert data["type"] == "UNKNOWN", f"Kỳ vọng UNKNOWN nhưng nhận: {data}"
    assert data["total_detected"] == 0
    assert data["detections"] == []
    print("\n[TEST 7 PASSED] Bộ lọc conf_threshold hoạt động đúng: ảnh độ tin cậy thấp trả về UNKNOWN.")

def test_08_predict_rejects_oversized_image():
    """Kiểm thử chặn tệp ảnh vượt quá giới hạn dung lượng tối đa 10 MB."""
    oversized_bytes = b"\xff\xd8\xff" + (b"\x00" * (10 * 1024 * 1024 + 1024))
    files = {"file": ("huge_image.jpg", oversized_bytes, "image/jpeg")}

    response = client.post("/api/predict", files=files)
    assert response.status_code == 400
    assert "10 MB" in response.json().get("detail", "")
    print("\n[TEST 8 PASSED] Backend chặn đúng tệp ảnh vượt quá 10 MB với mã lỗi 400.")

if __name__ == "__main__":
    print("=" * 70)
    print("🚀 BẮT ĐẦU CHẠY BỘ KIỂM THỬ KẾT NỐI HỆ THỐNG ECO-SORT AI...")
    print("=" * 70)
    test_01_health_check_endpoint()
    test_02_model_10_classes()
    test_03_classify_waste_type_mapping()
    test_04_predict_valid_image()
    test_05_predict_invalid_file_extension()
    test_06_removed_demo_and_legacy_routes()
    test_07_predict_confidence_threshold_filtering()
    test_08_predict_rejects_oversized_image()
    print("\n" + "=" * 70)
    print("🎉 TẤT CẢ 8 BÀI KIỂM THỬ ĐÃ VƯỢT QUA 100%! HỆ THỐNG HOẠT ĐỘNG HOÀN HẢO!")
    print("=" * 70)
