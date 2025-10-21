import os
import json

# Đường dẫn thư mục chứa các file sản phẩm
DETAILS_DIR = "../laptop_details"
INDEX_FILE = os.path.join(DETAILS_DIR, "index.json")

# Lấy danh sách file json (bỏ qua file index.json nếu có)
files = [f for f in os.listdir(DETAILS_DIR) if f.endswith('.json') and f != 'index.json']
files.sort()

with open(INDEX_FILE, "w", encoding="utf-8") as f:
    json.dump(files, f, ensure_ascii=False, indent=2)

print(f"Đã tạo index.json với {len(files)} sản phẩm.")
